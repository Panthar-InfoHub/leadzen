import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";

import { hashClientIp } from "@/lib/ip-hash";
import {
  DuplicateSubmissionError,
  InvalidVerticalError,
} from "@/lib/leads-db";
import { extractSafePgErrorMetadata } from "@/lib/pg-errors";
import { checkAndConsumeRateLimit } from "@/lib/rate-limit";
import { getServerSession } from "@/lib/session";

const MAX_JSON_BODY_BYTES = 16 * 1024; // 16 KB

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
};

function jsonResponse(
  body: unknown,
  status: number,
  extraHeaders?: Record<string, string>
) {
  return NextResponse.json(body, {
    status,
    headers: {
      ...NO_STORE_HEADERS,
      ...extraHeaders,
    },
  });
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstHop = forwarded.split(",")[0]?.trim();
    if (firstHop) return firstHop;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

function formatZodFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export async function handleLeadSubmission<
  TSchema extends z.ZodType<{ website?: string }>,
  TResult extends Record<string, unknown>,
>(
  request: NextRequest,
  options: {
    routeKey: string;
    schema: TSchema;
    persist: (
      parsed: z.output<TSchema>,
      context: { userId: string | null; sourceIpHash: string }
    ) => Promise<TResult>;
  }
) {
  const requestId = crypto.randomUUID();
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonResponse(
      { error: "Unsupported media type. Send application/json." },
      415,
      { "X-Request-Id": requestId }
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse(
      { error: "Unable to read request body." },
      400,
      { "X-Request-Id": requestId }
    );
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_JSON_BODY_BYTES) {
    return jsonResponse(
      { error: "Request payload is too large." },
      413,
      { "X-Request-Id": requestId }
    );
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(rawBody);
  } catch {
    return jsonResponse(
      { error: "Invalid JSON request body." },
      400,
      { "X-Request-Id": requestId }
    );
  }

  const parsedResult = options.schema.safeParse(rawJson);
  if (!parsedResult.success) {
    return jsonResponse(
      {
        error: "Please review the highlighted fields and try again.",
        fieldErrors: formatZodFieldErrors(parsedResult.error),
      },
      422,
      { "X-Request-Id": requestId }
    );
  }

  if (parsedResult.data.website && parsedResult.data.website.trim().length > 0) {
    return jsonResponse(
      { error: "Invalid form submission." },
      400,
      { "X-Request-Id": requestId }
    );
  }

  let stage = "ip_hash";

  try {
    const ipHash = hashClientIp(getClientIp(request));

    stage = "rate_limit";
    const rateLimit = await checkAndConsumeRateLimit(options.routeKey, ipHash);
    if (!rateLimit.allowed) {
      return jsonResponse(
        {
          error:
            "Too many requests were sent from your connection. Please wait a few minutes and try again.",
        },
        429,
        {
          "Retry-After": String(rateLimit.retryAfterSeconds),
          "X-Request-Id": requestId,
        }
      );
    }

    stage = "session_lookup";
    const session = await getServerSession();
    const userId = session?.user?.id ?? null;

    stage = "persist_transaction";
    const result = await options.persist(parsedResult.data, {
      userId,
      sourceIpHash: ipHash,
    });

    return jsonResponse(
      { ok: true, ...result },
      201,
      { "X-Request-Id": requestId }
    );
  } catch (err) {
    if (err instanceof DuplicateSubmissionError) {
      return jsonResponse(
        { error: err.message },
        409,
        { "X-Request-Id": requestId }
      );
    }
    if (err instanceof InvalidVerticalError) {
      return jsonResponse(
        {
          error: err.message,
          fieldErrors: {
            service: err.message,
            vertical: err.message,
          },
        },
        422,
        { "X-Request-Id": requestId }
      );
    }

    console.error(`[api:${options.routeKey}] Lead persistence failed:`, {
      requestId,
      ...extractSafePgErrorMetadata(err, stage),
    });

    return jsonResponse(
      {
        error:
          "We could not save your request right now. Please try again in a moment.",
      },
      503,
      { "X-Request-Id": requestId }
    );
  }
}
