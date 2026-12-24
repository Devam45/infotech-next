import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  check: vi.fn(async () => ({ allowed: true, limit: 60, remaining: 59, retryAfterMs: 0 })),
  handlePayload: vi.fn(async () => "accepted" as "accepted" | "invalid" | "failed"),
}));

vi.mock("@/infrastructure/container", () => ({
  container: {
    eventsRateLimiter: { check: mocks.check },
    analytics: { handlePayload: mocks.handlePayload },
  },
}));

import { POST } from "./route";

const call = (body: string, headers: Record<string, string> = {}) =>
  POST(
    new Request("http://localhost/api/events", {
      method: "POST",
      headers: { "x-forwarded-for": "5.6.7.8", ...headers },
      body,
    }) as unknown as Parameters<typeof POST>[0],
  );

const payload = JSON.stringify({
  kind: "events",
  sessionId: "session-123",
  events: [{ name: "chat_opened" }],
});

beforeEach(() => vi.clearAllMocks());

describe("POST /api/events", () => {
  it("stores a payload and answers 204 (sendBeacon sends text/plain too)", async () => {
    const res = await call(payload, { "content-type": "text/plain;charset=UTF-8" });
    expect(res.status).toBe(204);
    expect(mocks.handlePayload).toHaveBeenCalledWith(JSON.parse(payload));
    expect(mocks.check).toHaveBeenCalledWith("5.6.7.8");
  });

  it("rate-limits per IP before reading the body", async () => {
    mocks.check.mockResolvedValueOnce({
      allowed: false,
      limit: 60,
      remaining: 0,
      retryAfterMs: 2500,
    });
    const res = await call(payload);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("3");
    expect(mocks.handlePayload).not.toHaveBeenCalled();
  });

  it("rejects oversized bodies", async () => {
    const res = await call("x".repeat(9000));
    expect(res.status).toBe(413);
    expect(mocks.handlePayload).not.toHaveBeenCalled();
  });

  it("rejects invalid JSON and invalid payloads", async () => {
    expect((await call("{nope")).status).toBe(400);
    mocks.handlePayload.mockResolvedValueOnce("invalid");
    expect((await call(payload)).status).toBe(400);
  });

  it("reports storage outages as 503", async () => {
    mocks.handlePayload.mockResolvedValueOnce("failed");
    expect((await call(payload)).status).toBe(503);
  });

  it.each(["localhost:3100", "192.168.0.100:3000", "infotech-next-abc.vercel.app"])(
    "does not count visits to a test copy (%s)",
    async (host) => {
      const res = await call(payload, { host });
      expect(res.status).toBe(204);
      expect(mocks.handlePayload).not.toHaveBeenCalled();
    },
  );

  it("counts visits to the live site", async () => {
    await call(payload, { host: "infotechsys.in" });
    expect(mocks.handlePayload).toHaveBeenCalled();
  });
});
