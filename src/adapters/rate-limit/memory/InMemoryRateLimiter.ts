/**
 * In-memory sliding-window rate limiter (INF-077).
 *
 * Algorithm:
 *   Each identifier has a list of request timestamps within the
 *   current window. On each check():
 *     1. Drop timestamps older than (now - windowMs)
 *     2. If remaining count < maxRequests, record now and allow
 *     3. Else deny and return time until the OLDEST timestamp ages out
 *
 * True sliding window (not fixed window) — no "burst at boundary"
 * where a user can send 2*max requests around a minute boundary.
 *
 * State: in-memory Map. Survives across requests within a single
 * process, but NOT across serverless cold starts or between
 * concurrent instances. On Vercel's serverless runtime, an attacker
 * routing requests to different instances effectively multiplies
 * their budget by the number of live instances.
 *
 * For production traffic where sharded per-instance limits become
 * inadequate, the upgrade path is a Redis-backed adapter behind the
 * same IRateLimiter port. The route handler and container require
 * NO changes — just swap the adapter in container.ts.
 *
 * Cleanup: to prevent unbounded Map growth from a burst of unique
 * identifiers (e.g., an attacker cycling IPs), the limiter runs an
 * opportunistic sweep on every check that removes identifiers whose
 * timestamp lists are empty AND haven't been touched recently. This
 * keeps memory bounded in the common case; a determined attacker
 * cycling millions of IPs would still bloat memory, but that's the
 * price of not having a real store.
 */

import type { IRateLimiter, RateLimitResult } from "@/ports/IRateLimiter";

/** Housekeeping constants — internal, not part of the public config. */
const SWEEP_INTERVAL_MS = 60_000; // sweep at most once per minute per instance

export interface InMemoryRateLimiterOptions {
  /** Maximum requests permitted per identifier per window. */
  maxRequests: number;
  /** Window duration in milliseconds. */
  windowMs: number;
  /**
   * Optional clock override for tests. Production uses Date.now();
   * tests inject a controllable clock so timing assertions are
   * deterministic.
   */
  now?: () => number;
}

export class InMemoryRateLimiter implements IRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly now: () => number;

  /**
   * identifier -> sorted list of timestamps (oldest first) within
   * or recently outside the window. We sort at insert time so the
   * expiry check can bail early on the first non-expired entry.
   */
  private readonly buckets = new Map<string, number[]>();
  private lastSweepAt = 0;

  constructor(options: InMemoryRateLimiterOptions) {
    if (options.maxRequests <= 0) {
      throw new Error(
        `InMemoryRateLimiter: maxRequests must be positive, got ${options.maxRequests}`,
      );
    }
    if (options.windowMs <= 0) {
      throw new Error(`InMemoryRateLimiter: windowMs must be positive, got ${options.windowMs}`);
    }
    this.maxRequests = options.maxRequests;
    this.windowMs = options.windowMs;
    this.now = options.now ?? Date.now;
  }

  async check(identifier: string): Promise<RateLimitResult> {
    const now = this.now();
    const windowStart = now - this.windowMs;

    // Housekeeping: opportunistic sweep of empty buckets so an
    // attacker cycling identifiers can't grow the Map indefinitely.
    // Runs at most once per SWEEP_INTERVAL_MS to keep the hot path fast.
    if (now - this.lastSweepAt > SWEEP_INTERVAL_MS) {
      this.sweepStaleBuckets(windowStart);
      this.lastSweepAt = now;
    }

    let timestamps = this.buckets.get(identifier);
    if (!timestamps) {
      timestamps = [];
      this.buckets.set(identifier, timestamps);
    }

    // Drop timestamps that have aged out of the window.
    // Since the array is sorted ascending, we can slice from the first
    // non-expired index.
    let firstValidIdx = 0;
    while (firstValidIdx < timestamps.length && timestamps[firstValidIdx]! <= windowStart) {
      firstValidIdx++;
    }
    if (firstValidIdx > 0) {
      timestamps.splice(0, firstValidIdx);
    }

    const currentCount = timestamps.length;

    if (currentCount >= this.maxRequests) {
      // Denied. The retry-after is how long until the OLDEST
      // in-window timestamp ages out, freeing one slot.
      const oldest = timestamps[0]!;
      const retryAfterMs = Math.max(1, oldest + this.windowMs - now);
      return {
        allowed: false,
        limit: this.maxRequests,
        remaining: 0,
        retryAfterMs,
      };
    }

    // Allowed. Record this timestamp.
    timestamps.push(now);

    return {
      allowed: true,
      limit: this.maxRequests,
      remaining: this.maxRequests - timestamps.length,
      retryAfterMs: 0,
    };
  }

  /**
   * Remove buckets with no in-window timestamps. Called opportunistically
   * to prevent unbounded Map growth from short-lived identifiers.
   *
   * Uses Map.forEach rather than for...of so this compiles cleanly under
   * older tsconfig targets (ES5) without requiring downlevelIteration.
   */
  private sweepStaleBuckets(windowStart: number): void {
    const toDelete: string[] = [];
    this.buckets.forEach((timestamps, identifier) => {
      // A bucket is stale if its last timestamp is already outside
      // the window (all entries would be dropped on next check).
      const last = timestamps[timestamps.length - 1];
      if (last === undefined || last <= windowStart) {
        toDelete.push(identifier);
      }
    });
    for (const id of toDelete) {
      this.buckets.delete(id);
    }
  }

  /**
   * TEST HELPER — reset all state. Not exported on the port
   * (production code should never need to clear the limiter).
   */
  _resetForTests(): void {
    this.buckets.clear();
    this.lastSweepAt = 0;
  }

  /**
   * TEST HELPER — inspect current bucket count. Used to verify
   * the cleanup sweep works as intended.
   */
  _bucketCountForTests(): number {
    return this.buckets.size;
  }
}
