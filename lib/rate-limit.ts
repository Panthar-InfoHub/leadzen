import type { Pool } from "pg";

import { pool } from "@/lib/db";
import { hashClientIp } from "@/lib/ip-hash";

if (typeof window !== "undefined") {
  throw new Error("lib/rate-limit.ts must only be imported on the server.");
}

export { hashClientIp };

export const RATE_LIMIT_WINDOW_SECONDS = 15 * 60; // 15 minutes
export const RATE_LIMIT_MAX_HITS = 10;

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

/**
 * Atomically records one hit against `(routeKey, ipHash)` inside PostgreSQL.
 * Concurrent requests are serialized by PostgreSQL's row lock on `ON CONFLICT DO UPDATE`.
 */
export async function checkAndConsumeRateLimit(
  routeKey: string,
  ipHash: string,
  options?: {
    db?: Pool;
    windowSeconds?: number;
    maxHits?: number;
  }
): Promise<RateLimitResult> {
  const db = options?.db ?? pool;
  const windowSeconds = options?.windowSeconds ?? RATE_LIMIT_WINDOW_SECONDS;
  const maxHits = options?.maxHits ?? RATE_LIMIT_MAX_HITS;
  const bucketKey = `${routeKey}:${ipHash}`;

  const res = await db.query<{ hit_count: number; retry_after: number }>(
    `
    INSERT INTO rate_limit_buckets (bucket_key, window_start, hit_count, expires_at)
    VALUES ($1, NOW(), 1, NOW() + make_interval(secs => $2))
    ON CONFLICT (bucket_key) DO UPDATE SET
      window_start = CASE
        WHEN rate_limit_buckets.expires_at <= NOW() THEN NOW()
        ELSE rate_limit_buckets.window_start
      END,
      hit_count = CASE
        WHEN rate_limit_buckets.expires_at <= NOW() THEN 1
        ELSE rate_limit_buckets.hit_count + 1
      END,
      expires_at = CASE
        WHEN rate_limit_buckets.expires_at <= NOW() THEN NOW() + make_interval(secs => $2)
        ELSE rate_limit_buckets.expires_at
      END
    RETURNING
      hit_count,
      GREATEST(1, CEIL(EXTRACT(EPOCH FROM (expires_at - NOW()))))::int AS retry_after
    `,
    [bucketKey, windowSeconds]
  );

  // Opportunistic bounded cleanup (~5% of requests) so expired buckets do not accumulate.
  if (Math.random() < 0.05) {
    await db
      .query(
        `
        DELETE FROM rate_limit_buckets
        WHERE bucket_key IN (
          SELECT bucket_key
          FROM rate_limit_buckets
          WHERE expires_at <= NOW()
          LIMIT 50
        )
        `
      )
      .catch(() => {
        // Non-critical cleanup failure must not block request processing.
      });
  }

  const row = res.rows[0];
  const hitCount = row?.hit_count ?? 1;
  const retryAfterSeconds = row?.retry_after ?? windowSeconds;
  const allowed = hitCount <= maxHits;

  return {
    allowed,
    remaining: Math.max(0, maxHits - hitCount),
    retryAfterSeconds: allowed ? 0 : retryAfterSeconds,
  };
}
