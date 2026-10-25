import { describe, expect, it, vi } from "vitest";
import type { IRateLimiter } from "@/ports/IRateLimiter";
import { RedisRateLimiter } from "./RedisRateLimiter";

function setup(reply: () => Promise<Response>) {
  const fetch = vi.fn<typeof globalThis.fetch>(reply);
  const fallback: IRateLimiter = {
    check: vi.fn(async () => ({ allowed: true, limit: 5, remaining: 4, retryAfterMs: 0 })),
  };
  const limiter = new RedisRateLimiter({
    url: "https://example.upstash.io",
    token: "t",
    name: "chat-burst",
    maxRequests: 5,
    windowMs: 60_000,
    fallback,
    fetch,
    now: () => 1_000_000,
  });
  return { limiter, fetch, fallback };
}

const redis =
  (result: unknown, status = 200) =>
  async () =>
    new Response(JSON.stringify(result), { status });

describe("RedisRateLimiter", () => {
  it("runs one atomic script on a hashed key and reports the remaining budget", async () => {
    const { limiter, fetch } = setup(redis({ result: [1, 2, 0] }));
    expect(await limiter.check("203.0.113.7")).toEqual({
      allowed: true,
      limit: 5,
      remaining: 3,
      retryAfterMs: 0,
    });
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe("https://example.upstash.io");
    const command = JSON.parse(String(init!.body)) as string[];
    expect(command.slice(0, 1)).toEqual(["EVAL"]);
    expect(command[3]).toMatch(/^rl:chat-burst:[0-9a-f]{64}$/);
    expect(String(init!.body)).not.toContain("203.0.113.7");
    expect(command.slice(4, 7)).toEqual(["1000000", "60000", "5"]);
  });

  it("denies with the time until the oldest request leaves the window", async () => {
    const { limiter } = setup(redis({ result: [0, 5, 12_000] }));
    expect(await limiter.check("ip")).toEqual({
      allowed: false,
      limit: 5,
      remaining: 0,
      retryAfterMs: 12_000,
    });
  });

  it("falls back to the in-memory limiter when Redis errors or is unreachable", async () => {
    const failing = setup(redis({ error: "WRONGPASS" }, 401));
    expect((await failing.limiter.check("ip")).allowed).toBe(true);
    expect(failing.fallback.check).toHaveBeenCalledWith("ip");

    const down = setup(async () => {
      throw new TypeError("fetch failed");
    });
    await down.limiter.check("ip");
    expect(down.fallback.check).toHaveBeenCalledOnce();
  });
});
