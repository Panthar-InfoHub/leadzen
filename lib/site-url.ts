const DEFAULT_SITE_URL = "http://localhost:3000";

/**
 * Resolves the canonical site URL from BETTER_AUTH_URL for metadata, robots,
 * and sitemap generation without throwing if omitted in static tooling.
 */
export function getSiteUrl(): URL {
  const raw = process.env.BETTER_AUTH_URL?.trim();
  if (!raw) {
    return new URL(DEFAULT_SITE_URL);
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return new URL(parsed.origin);
    }
  } catch {
    // Fall back to default local URL when malformed.
  }
  return new URL(DEFAULT_SITE_URL);
}

