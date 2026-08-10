/**
 * Unit tests for InMemoryRateLimiter.
 *
 * Strategy: inject a controllable clock via the options so timing
 * assertions are deterministic — no fake timers, no vi.useFakeTimers.
 * Just advance the returned value of now() manually.
 */

import { describe, it, expect } from "vitest";
import { InMemoryRateLimiter } from "./InMemoryRateLimiter";

// ---------------------------------------------------------------------------
// Clock helper
// ---------------------------------------------------------------------------

function makeClock(startAt = 1_000_000): {
  now: () => number;
  advance: (ms: number) => void;
  set: (ms: number) => void;
} {
  let current = startAt;
  return {
    now: () => current,
    advance: (ms: number) => {
      current += ms;
    },
    set: (ms: number) => {
      current = ms;
    },
  };
}

// ---------------------------------------------------------------------------
// Config validation
// ---------------------------------------------------------------------------

describe("InMemoryRateLimiter — construction", () => {
  it("rejects non-positive maxRequests", () => {
    expect(() => new InMemoryRateLimiter({ maxRequests: 0, windowMs: 1000 })).toThrow(
      /maxRequests/,
    );
    expect(() => new InMemoryRateLimiter({ maxRequests: -5, windowMs: 1000 })).toThrow(
      /maxRequests/,
    );
  });

  it("rejects non-positive windowMs", () => {
    expect(() => new InMemoryRateLimiter({ maxRequests: 10, windowMs: 0 })).toThrow(/windowMs/);
    expect(() => new InMemoryRateLimiter({ maxRequests: 10, windowMs: -1 })).toThrow(/windowMs/);
  });
});

// ---------------------------------------------------------------------------
// Happy path
// ---------------------------------------------------------------------------

describe("InMemoryRateLimiter — under limit", () => {
  it("allows requests below the max", async () => {
    const clock = makeClock();
    const limiter = new InMemoryRateLimiter({
      maxRequests: 3,
      windowMs: 60_000,
      now: clock.now,
    });

    const r1 = await limiter.check("ip-1");
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);

    const r2 = await limiter.check("ip-1");
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = await limiter.check("ip-1");
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);
  });

  it("isolates identifiers — each gets its own budget", async () => {
    const clock = makeClock();
    const limiter = new InMemoryRateLimiter({
      maxRequests: 2,
      windowMs: 60_000,
      now: clock.now,
    });

    // ip-1 uses all its budget
    await limiter.check("ip-1");
    await limiter.check("ip-1");

    // ip-2 should still be allowed
    const r = await limiter.check("ip-2");
    expect(r.allowed).toBe(true);
    expect(r.remaining).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// Denial and retry-after
// ---------------------------------------------------------------------------

describe("InMemoryRateLimiter — over limit", () => {
  it("denies the (max+1)th request", async () => {
    const clock = makeClock();
    const limiter = new InMemoryRateLimiter({
      maxRequests: 3,
      windowMs: 60_000,
      now: clock.now,
    });

    // Consume the budget
    await limiter.check("ip-1");
    await limiter.check("ip-1");
    await limiter.check("ip-1");

    const denied = await limiter.check("ip-1");
    expect(denied.allowed).toBe(false);
    expect(denied.remaining).toBe(0);
    expect(denied.retryAfterMs).toBeGreaterThan(0);
  });

  it("returns retryAfterMs equal to time until oldest request ages out", async () => {
    const clock = makeClock(0);
    const limiter = new InMemoryRateLimiter({
      maxRequests: 2,
      windowMs: 10_000, // 10 seconds
      now: clock.now,
    });

    // First request at t=0
    await limiter.check("ip");

    // Second request at t=3000
    clock.advance(3000);
    await limiter.check("ip");

    // Third request at t=5000 — should be denied
    clock.advance(2000);
    const denied = await limiter.check("ip");

    // Oldest is at t=0, window is 10s, current time is 5000.
    // Oldest ages out at t=10000, so retryAfterMs = 5000.
    expect(denied.allowed).toBe(false);
    expect(denied.retryAfterMs).toBe(5000);
  });

  it("does NOT record denied requests (they don't consume budget)", async () => {
    const clock = makeClock();
    const limiter = new InMemoryRateLimiter({
      maxRequests: 2,
      windowMs: 60_000,
      now: clock.now,
    });

    await limiter.check("ip");
    await limiter.check("ip");
    // These are denied; timestamps NOT added
    await limiter.check("ip");
    await limiter.check("ip");
    await limiter.check("ip");

    // Advance past the window; the two original requests age out.
    clock.advance(60_001);
    const r = await limiter.check("ip");
    // If denied requests had been recorded, we'd still be over budget.
    expect(r.allowed).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Sliding window behavior
// ---------------------------------------------------------------------------

describe("InMemoryRateLimiter — sliding window", () => {
  it("allows again once the oldest request ages out", async () => {
    const clock = makeClock(0);
    const limiter = new InMemoryRateLimiter({
      maxRequests: 2,
      windowMs: 10_000,
      now: clock.now,
    });

    // t=0: request 1
    await limiter.check("ip");
    // t=5000: request 2
    clock.advance(5000);
    await limiter.check("ip");
    // t=8000: request 3 (denied — 2 in window)
    clock.advance(3000);
    expect((await limiter.check("ip")).allowed).toBe(false);
    // t=10001: request 1 ages out; one slot free
    clock.advance(2001);
    expect((await limiter.check("ip")).allowed).toBe(true);
  });

  it("has NO fixed-window boundary burst problem", async () => {
    // In a fixed-window limiter, a user could send max at :59 and max
    // at :00 = 2*max in 1 second. Sliding window prevents this.
    const clock = makeClock(0);
    const limiter = new InMemoryRateLimiter({
      maxRequests: 3,
      windowMs: 60_000, // 1 minute window
      now: clock.now,
    });

    // t=59_000: consume the full budget
    clock.advance(59_000);
    for (let i = 0; i < 3; i++) await limiter.check("ip");

    // t=60_000: one second later, still within the window — must deny
    clock.advance(1000);
    const r = await limiter.check("ip");
    expect(r.allowed).toBe(false);
  });

  it("allows a fresh N=max requests once fully out of the window", async () => {
    const clock = makeClock(0);
    const limiter = new InMemoryRateLimiter({
      maxRequests: 3,
      windowMs: 1000,
      now: clock.now,
    });

    for (let i = 0; i < 3; i++) await limiter.check("ip");
    expect((await limiter.check("ip")).allowed).toBe(false);

    // Advance well past the window
    clock.advance(1500);
    // Should be able to send max requests again
    for (let i = 0; i < 3; i++) {
      const r = await limiter.check("ip");
      expect(r.allowed).toBe(true);
    }
    expect((await limiter.check("ip")).allowed).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Result shape
// ---------------------------------------------------------------------------

describe("InMemoryRateLimiter — result shape", () => {
  it("reports limit consistently across checks", async () => {
    const clock = makeClock();
    const limiter = new InMemoryRateLimiter({
      maxRequests: 5,
      windowMs: 60_000,
      now: clock.now,
    });

    for (let i = 0; i < 3; i++) {
      const r = await limiter.check("ip");
      expect(r.limit).toBe(5);
    }
  });

  it("returns retryAfterMs === 0 when allowed", async () => {
    const clock = makeClock();
    const limiter = new InMemoryRateLimiter({
      maxRequests: 5,
      windowMs: 60_000,
      now: clock.now,
    });

    const r = await limiter.check("ip");
    expect(r.retryAfterMs).toBe(0);
  });

  it("returns retryAfterMs of at least 1 when denied (never 0)", async () => {
    const clock = makeClock();
    const limiter = new InMemoryRateLimiter({
      maxRequests: 1,
      windowMs: 60_000,
      now: clock.now,
    });

    await limiter.check("ip");
    // Even if the oldest request is on the very edge, retryAfterMs is
    // clamped to >= 1 so callers don't set a zero Retry-After header.
    const r = await limiter.check("ip");
    expect(r.retryAfterMs).toBeGreaterThanOrEqual(1);
  });
});

// ---------------------------------------------------------------------------
// Cleanup / memory hygiene
// ---------------------------------------------------------------------------

describe("InMemoryRateLimiter — cleanup", () => {
  it("sweeps stale buckets to keep memory bounded", async () => {
    const clock = makeClock(0);
    const limiter = new InMemoryRateLimiter({
      maxRequests: 3,
      windowMs: 1000,
      now: clock.now,
    });

    // Populate many identifiers
    for (let i = 0; i < 100; i++) {
      await limiter.check(`ip-${i}`);
    }
    expect(limiter._bucketCountForTests()).toBe(100);

    // Advance past the window + past the sweep interval
    clock.advance(70_000);

    // Any subsequent check triggers the sweep
    await limiter.check("new-ip");
    // The 100 original buckets should be dropped; only "new-ip" remains
    expect(limiter._bucketCountForTests()).toBe(1);
  });

  it("does NOT sweep on every check (only after SWEEP_INTERVAL_MS)", async () => {
    const clock = makeClock(0);
    const limiter = new InMemoryRateLimiter({
      maxRequests: 3,
      windowMs: 1000,
      now: clock.now,
    });

    // Create a bucket that would be sweepable
    await limiter.check("stale-ip");
    // Advance past window but NOT past sweep interval (60s)
    clock.advance(2_000);

    await limiter.check("new-ip");
    // Sweep did not run yet — both buckets present
    // (stale-ip's timestamps are empty but bucket wasn't collected)
    // Actually check() clears expired entries in the same-identifier
    // bucket only, so stale-ip's timestamps are still there.
    expect(limiter._bucketCountForTests()).toBe(2);
  });
});
