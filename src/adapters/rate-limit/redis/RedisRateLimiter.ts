/**
 * Sliding-window rate limiter on Upstash Redis (REST), shared by every
 * serverless instance — unlike InMemoryRateLimiter, whose counts are per
 * instance and reset on cold starts.
 *
 * One request per check: a Lua script (atomic in Redis) drops timestamps
 * older than the window, counts what is left and records this request
 * when there is room. Same semantics as the in-memory limiter.
 *
 * Identifiers (client IPs, email+IP) are stored only as SHA-256 hashes.
 * When Redis is unreachable or slow, the check falls back to the given
 * in-memory limiter, so limits never switch off.
 */

import type { IRateLimiter, RateLimitResult } from "@/ports/IRateLimiter";
import { logger } from "@/lib/logger";

// KEYS[1] = bucket; ARGV = now, windowMs, maxRequests, unique member.
// Returns {allowed (0|1), count after this check, retryAfterMs}.
const SLIDING_WINDOW = `
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local max = tonumber(ARGV[3])
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - window)
local count = redis.call('ZCARD', KEYS[1])
if count >= max then
  local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
  return {0, count, tonumber(oldest[2]) + window - now}
end
redis.call('ZADD', KEYS[1], now, ARGV[4])
redis.call('PEXPIRE', KEYS[1], window)
return {1, count + 1, 0}`;

export interface RedisRateLimiterOptions {
  /** Upstash REST URL and token. */
  url: string;
  token: string;
  /** Namespace for this limiter's keys, e.g. "chat-burst". */
  name: string;
  maxRequests: number;
  windowMs: number;
  /** Used while Redis is unreachable. */
  fallback: IRateLimiter;
  timeoutMs?: number;
  fetch?: typeof fetch;
  now?: () => number;
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export class RedisRateLimiter implements IRateLimiter {
  private readonly fetch: typeof fetch;
  private readonly now: () => number;

  constructor(private readonly options: RedisRateLimiterOptions) {
    this.fetch = options.fetch ?? fetch;
    this.now = options.now ?? Date.now;
  }

  async check(identifier: string): Promise<RateLimitResult> {
    const { url, token, name, maxRequests, windowMs } = this.options;
    try {
      const now = this.now();
      const key = `rl:${name}:${await sha256(identifier)}`;
      const member = `${now}-${crypto.randomUUID()}`;
      const res = await this.fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(
          ["EVAL", SLIDING_WINDOW, 1, key, now, windowMs, maxRequests, member].map(String),
        ),
        signal: AbortSignal.timeout(this.options.timeoutMs ?? 1500),
      });
      const body = (await res.json()) as { result?: unknown; error?: string };
      const result = body.result;
      if (!res.ok || !Array.isArray(result) || result.length !== 3) {
        throw new Error(body.error ?? `unexpected Redis reply (HTTP ${res.status})`);
      }
      const [allowed, count, retryAfterMs] = result.map(Number) as [number, number, number];
      return {
        allowed: allowed === 1,
        limit: maxRequests,
        remaining: allowed === 1 ? Math.max(0, maxRequests - count) : 0,
        retryAfterMs: allowed === 1 ? 0 : Math.max(1, retryAfterMs),
      };
    } catch (err) {
      logger.warn("rate limit store unavailable, using in-memory limits", {
        limiter: name,
        err: err instanceof Error ? err.message : String(err),
      });
      return this.options.fallback.check(identifier);
    }
  }
}
