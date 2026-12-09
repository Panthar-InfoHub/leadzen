import crypto from "node:crypto";

if (typeof window !== "undefined") {
  throw new Error("lib/ip-hash.ts must only be imported on the server.");
}

function getRateLimitSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error(
      "BETTER_AUTH_SECRET must be set (32+ chars) for secure rate-limit IP hashing."
    );
  }
  return secret;
}

/**
 * Hashes a client IP with HMAC-SHA-256 so raw IP addresses are never stored.
 */
export function hashClientIp(ip: string, secret?: string): string {
  const hmacKey = secret ?? getRateLimitSecret();
  return crypto
    .createHmac("sha256", hmacKey)
    .update(ip.trim() || "unknown")
    .digest("hex");
}

