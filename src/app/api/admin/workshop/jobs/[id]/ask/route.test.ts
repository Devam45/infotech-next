import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  checkOwner: vi.fn(),
  limit: vi.fn(),
  container: {} as Record<string, unknown>,
  traceEnd: vi.fn(),
  logError: vi.fn(),
}));

vi.mock("@/infrastructure/auth/owner-guard", () => ({ checkOwner: h.checkOwner }));
vi.mock("@/infrastructure/container", () => ({ container: h.container }));
vi.mock("@/lib/logger", () => ({
  logger: { error: h.logError, warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));
vi.mock("@/infrastructure/observability/tracing", () => ({
  startTurnTrace: async () => ({
    traceId: "trace-1",
    run: (fn: () => unknown) => fn(),
    end: h.traceEnd,
  }),
  flushTracesLater: vi.fn(),
}));

const { POST } = await import("./route");

const JOB = "11111111-1111-4111-8111-111111111111";
const ask = (body: unknown) =>
  POST(
    new Request(`http://localhost/api/admin/workshop/jobs/${JOB}/ask`, {
      method: "POST",
      body: JSON.stringify(body),
    }) as never,
    { params: Promise.resolve({ id: JOB }) },
  );

beforeEach(() => {
  vi.clearAllMocks();
  h.checkOwner.mockResolvedValue({ status: "owner", user: { email: "owner@example.com" } });
  h.limit.mockResolvedValue({ allowed: true, limit: 60, remaining: 59, retryAfterMs: 0 });
  h.container.workshopAskLimiter = { check: h.limit };
  h.container.workshopJobs = { findById: vi.fn(async () => ({ id: JOB, status: "open" })) };
});

describe("POST /api/admin/workshop/jobs/[id]/ask", () => {
  it("rejects an empty ask with 400", async () => {
    h.container.workshopService = { ask: vi.fn() };

    expect((await ask({ text: "   " })).status).toBe(400);
  });

  it("answers 429 when the ask limit is reached", async () => {
    h.container.workshopService = { ask: vi.fn() };
    h.limit.mockResolvedValueOnce({
      allowed: false,
      limit: 60,
      remaining: 0,
      retryAfterMs: 30_000,
    });

    const res = await ask({ text: "hp 15s dead" });

    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("30");
    expect(h.limit).toHaveBeenCalledWith("owner@example.com");
  });

  it("answers 404 for an unknown job before streaming", async () => {
    h.container.workshopService = { ask: vi.fn() };
    h.container.workshopJobs = { findById: vi.fn(async () => null) };

    expect((await ask({ text: "hp 15s dead" })).status).toBe(404);
  });

  it("streams workshop events as data parts", async () => {
    const askFn = vi.fn(async (_id: string, _text: string, emit: (e: unknown) => void) => {
      emit({ type: "seen_before", matches: [] });
      emit({ type: "answer_partial", answer: { causes: [] } });
      emit({ type: "answer", answer: { round: 1, causes: [] } });
    });
    h.container.workshopService = { ask: askFn };

    const res = await ask({ text: "hp 15s dead" });
    const body = await res.text();

    expect(res.status).toBe(200);
    expect(body.indexOf('"type":"data-seen_before"')).toBeGreaterThan(-1);
    expect(body.indexOf('"type":"data-seen_before"')).toBeLessThan(
      body.indexOf('"type":"data-answer"'),
    );
    expect(askFn).toHaveBeenCalledWith(JOB, "hp 15s dead", expect.any(Function), {
      traceId: "trace-1",
      signal: expect.anything(),
    });
    expect(h.traceEnd).toHaveBeenCalledWith(
      expect.objectContaining({ seenBeforeMs: expect.any(Number), answerMs: expect.any(Number) }),
    );
  });
  it("doesn't report a closed connection as a server problem", async () => {
    const abort = Object.assign(new Error("The operation was aborted"), { name: "AbortError" });
    h.container.workshopService = {
      ask: vi.fn(async () => {
        throw abort;
      }),
    };

    await (await ask({ text: "hp 15s dead" })).text();

    expect(h.logError).not.toHaveBeenCalled();
  });

  it("still reports other stream failures", async () => {
    h.container.workshopService = {
      ask: vi.fn(async () => {
        throw new Error("model chain exhausted");
      }),
    };

    await (await ask({ text: "hp 15s dead" })).text();

    expect(h.logError).toHaveBeenCalledTimes(1);
  });
});
