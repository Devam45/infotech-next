/**
 * HTTP utilities — pure helpers for request handling.
 *
 * Currently just IP extraction, but any future request-processing
 * helpers (parsing user-agent, extracting locale from Accept-Language,
 * etc.) live here alongside.
 */

/** Anything with a Headers-like getter: NextRequest, Request, or next/headers(). */
export interface HeaderSource {
  headers: { get(name: string): string | null };
}

/**
 * Extract the client IP address from a proxied request.
 *
 * On Vercel and behind most reverse proxies, `req.ip` isn't reliably
 * populated. The client IP is in a header, and different proxies use
 * different headers. We check them in order of specificity:
 *
 *   1. `x-vercel-forwarded-for` — set by Vercel's edge, if present
 *      it's the most authoritative
 *   2. `x-forwarded-for` — the standard proxy header. Comma-separated
 *      list; the FIRST entry is the client, subsequent entries are
 *      each proxy hop
 *   3. `x-real-ip` — set by some reverse proxies (nginx defaults)
 *
 * If none are present (direct connection, misconfigured proxy, or a
 * probe crafted to omit them), we return "unknown" so the caller
 * still has a stable identifier to rate-limit against. All such
 * requests share the "unknown" bucket, which effectively rate-limits
 * anonymized traffic as a group.
 *
 * @param req - Any request-like object exposing headers.get()
 * @returns Client IP as a string, or "unknown" if not extractable
 */
export function extractClientIp(req: HeaderSource): string {
  // Vercel-specific header is most authoritative when present
  const vercelForwarded = req.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const first = vercelForwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  // Standard proxy header
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  // Fallback used by some reverse proxies (e.g., nginx)
  const realIp = req.headers.get("x-real-ip");
  if (realIp) {
    const trimmed = realIp.trim();
    if (trimmed) return trimmed;
  }

  return "unknown";
}
