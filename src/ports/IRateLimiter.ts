/**
 * Port for rate limiting.
 *
 * The route handler calls this before doing any real work to keep
 * a single client from monopolizing scarce resources (LLM tokens,
 * Supabase writes) or DDOS-ing the service.
 *
 * Implementations:
 *  - InMemoryRateLimiter (default) — sliding-window counter in a Map.
 *    Fast, zero-dependency; state doesn't survive server restarts and
 *    doesn't share across serverless instances (each cold function
 *    has its own counter). Adequate for low traffic; upgrade path is
 *    documented in the adapter.
 *  - (future) RedisRateLimiter — shared state via Upstash Redis. The
 *    upgrade is a container-line swap; consumers don't change.
 *
 * The identifier is arbitrary: currently the client IP, but the port
 * accepts any string so authenticated users, tenants, or API keys can
 * be rate-limited with the same primitive in the future.
 */

/**
 * Result of a rate limit check.
 *
 * Semantics:
 *   - allowed: true  -> caller may proceed; remaining tokens is
 *                       informational (frontend could surface it)
 *   - allowed: false -> caller must reject; retryAfterMs indicates
 *                       when the identifier's window has room again
 *
 * The `limit` and `remaining` fields let callers set the standard
 * X-RateLimit-* response headers if they want to (optional).
 */
export interface RateLimitResult {
  allowed: boolean;
  /** Total requests permitted in the current window. */
  limit: number;
  /**
   * Requests permitted in the CURRENT window that remain after this
   * check. Zero when `allowed: false`.
   */
  remaining: number;
  /**
   * Milliseconds until the caller may retry. Zero when `allowed: true`.
   * Callers set the Retry-After header from this (converted to seconds).
   */
  retryAfterMs: number;
}

export interface IRateLimiter {
  /**
   * Consume one request from the identifier's budget.
   *
   * @param identifier - Arbitrary string (typically client IP)
   * @returns Whether the request may proceed, plus quota metadata
   */
  check(identifier: string): Promise<RateLimitResult>;
}
