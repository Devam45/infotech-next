/**
 * Unit tests for POST /api/chat.
 *
 * The container is mocked; tests cover rate limiting (burst, per-session,
 * per-IP), validation, conversation linking, transcript persistence on
 * stream end, turn metrics for every outcome, the offline fallback and
 * unexpected errors.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => {
  const allow = { allowed: true, limit: 20, remaining: 19, retryAfterMs: 0 };
  type OnEnd = (e: {
    messages: unknown[];
    isAborted: boolean;
    responseMessage: { id: string };
  }) => Promise<void>;
  const toUIMessageStreamResponse = vi.fn(
    (_opts?: { onEnd?: OnEnd; generateMessageId?: () => string }) =>
      new Response("mocked-stream", { status: 200 }),
  );
  const turnResult = (mode: "single" | "multi", route: string | null) => ({
    result: { toUIMessageStreamResponse },
    language: "hi",
    promptVersion: "v-test",
    agentMode: mode,
    agentRoute: () => route,
  });
  return {
    allow,
    toUIMessageStreamResponse,
    env: { AGENT_MODE: "single" as "single" | "multi" | "ab" },
    process: vi.fn(async (_req?: unknown) => turnResult("single", null)),
    multiProcess: vi.fn(async (_req?: unknown) => turnResult("multi", "sales>repair")),
    detect: vi.fn(async () => ({ language: "hi" as const, confidence: 0.9 })),
    cache: {
      enabled: true,
      lookup: vi.fn(
        async (): Promise<null | { id: string; answer: string; similarity: number }> => null,
      ),
      offer: vi.fn(async () => true),
    },
    waitUntil: vi.fn(),
    recordTurn: vi.fn(async () => undefined),
    burst: vi.fn(async () => allow),
    session: vi.fn(async () => allow),
    ipHourly: vi.fn(async () => allow),
    ensureSession: vi.fn(async () => ({ id: "conv-1" })),
    saveTranscript: vi.fn(async () => undefined),
    settings: vi.fn(async () => ({ phone_mobile: "+919000000001", assistant_enabled: true })),
  };
});

vi.mock("@/infrastructure/env", () => ({ env: mocks.env }));
vi.mock("@vercel/functions", () => ({ waitUntil: mocks.waitUntil }));

vi.mock("@/infrastructure/container", () => ({
  container: {
    agentOrchestrator: { process: mocks.process },
    multiAgentOrchestrator: { process: mocks.multiProcess },
    languageDetector: { detect: mocks.detect },
    semanticCache: mocks.cache,
    // No safeguard configured: answers are cached exactly as before.
    answerSafeguard: null,
    scoreSink: { record: vi.fn(async () => undefined) },
    chatBurstLimiter: { check: mocks.burst },
    chatSessionLimiter: { check: mocks.session },
    chatIpHourlyLimiter: { check: mocks.ipHourly },
    conversationService: {
      ensureSession: mocks.ensureSession,
      saveTranscript: mocks.saveTranscript,
    },
    shopSettingsService: { get: mocks.settings },
    analytics: { recordTurn: mocks.recordTurn },
  },
}));

import { POST } from "./route";
import { OrchestratorUnavailableError } from "@/core/agent/AgentOrchestrator";
import { getDictionary } from "@/i18n/dictionaries";

const hi = getDictionary("hi").chat;

const SESSION = "3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f";

function makeRequest(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "1.2.3.4", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function validBody(overrides: Record<string, unknown> = {}) {
  return {
    id: SESSION,
    locale: "hi",
    messages: [{ id: "m1", role: "user", parts: [{ type: "text", text: "laptop chahiye" }] }],
    ...overrides,
  };
}

const call = (body: unknown, headers?: Record<string, string>) =>
  POST(makeRequest(body, headers) as unknown as Parameters<typeof POST>[0]);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.env.AGENT_MODE = "single";
  mocks.cache.enabled = true;
});

describe("POST /api/chat — rate limiting", () => {
  it("returns 429 with Retry-After and a machine-readable code on burst", async () => {
    mocks.burst.mockResolvedValueOnce({
      allowed: false,
      limit: 20,
      remaining: 0,
      retryAfterMs: 4500,
    });
    const res = await call(validBody());
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("5");
    expect(await res.json()).toMatchObject({ code: "rate_limited", retryAfterSeconds: 5 });
    expect(mocks.process).not.toHaveBeenCalled();
  });

  it("checks the burst limit before parsing the body", async () => {
    mocks.burst.mockResolvedValueOnce({
      allowed: false,
      limit: 20,
      remaining: 0,
      retryAfterMs: 1000,
    });
    const res = await call("{not json");
    expect(res.status).toBe(429);
  });

  it("enforces the per-session hourly quota keyed by the chat id", async () => {
    mocks.session.mockResolvedValueOnce({
      allowed: false,
      limit: 30,
      remaining: 0,
      retryAfterMs: 60_000,
    });
    const res = await call(validBody());
    expect(res.status).toBe(429);
    expect(mocks.session).toHaveBeenCalledWith(SESSION);
  });

  it("enforces the per-IP hourly quota", async () => {
    mocks.ipHourly.mockResolvedValueOnce({
      allowed: false,
      limit: 200,
      remaining: 0,
      retryAfterMs: 60_000,
    });
    const res = await call(validBody());
    expect(res.status).toBe(429);
    expect(mocks.ipHourly).toHaveBeenCalledWith("1.2.3.4");
  });
});

describe("POST /api/chat — validation", () => {
  it("rejects invalid JSON", async () => {
    const res = await call("{oops");
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: "invalid_request" });
  });

  it("requires a session id and at least one message", async () => {
    expect((await call({ messages: validBody().messages })).status).toBe(400);
    expect((await call(validBody({ messages: [] }))).status).toBe(400);
  });

  it("rejects malformed session ids and unknown locales", async () => {
    expect((await call(validBody({ id: "../../etc" }))).status).toBe(400);
    // Guessable ids are refused: a session id is the key to its transcript.
    expect((await call(validBody({ id: "aaaaaaaa-session" }))).status).toBe(400);
    expect((await call(validBody({ locale: "fr" }))).status).toBe(400);
  });

  it("caps history at 100 messages", async () => {
    const many = Array.from({ length: 101 }, (_, i) => ({ id: `m${i}`, role: "user", parts: [] }));
    expect((await call(validBody({ messages: many }))).status).toBe(400);
  });

  it("accepts extra fields sent by the AI SDK", async () => {
    expect((await call(validBody({ trigger: "submit-message", messageId: "x" }))).status).toBe(200);
  });
});

describe("POST /api/chat — happy path", () => {
  it("links the session to a conversation and passes it to the agent", async () => {
    const res = await call(validBody());
    expect(res.status).toBe(200);
    expect(mocks.ensureSession).toHaveBeenCalledWith(SESSION, "hi");
    expect(mocks.process).toHaveBeenCalledWith(
      expect.objectContaining({ conversationId: "conv-1", localeHint: "hi" }),
    );
  });

  it("does not send model reasoning to the client", async () => {
    await call(validBody());
    expect(mocks.toUIMessageStreamResponse).toHaveBeenCalledWith(
      expect.objectContaining({ sendReasoning: false }),
    );
  });

  it("saves the final transcript and records the turn when the stream ends", async () => {
    await call(validBody());
    const opts = mocks.toUIMessageStreamResponse.mock.calls[0]![0]!;
    const messageId = opts.generateMessageId!();
    await opts.onEnd!({
      messages: [{ id: messageId, role: "assistant", parts: [] }],
      isAborted: false,
      responseMessage: { id: messageId },
    });
    expect(mocks.saveTranscript).toHaveBeenCalledWith(
      "conv-1",
      [{ id: messageId, role: "assistant", parts: [] }],
      "hi",
    );
    expect(mocks.recordTurn).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: SESSION,
        conversationId: "conv-1",
        messageId,
        turnIndex: 0,
        locale: "hi",
        language: "hi",
        promptVersion: "v-test",
        metrics: expect.objectContaining({ outcome: "answered" }),
      }),
    );
  });

  it("gives every reply a fresh server-generated id and passes the metrics collector", async () => {
    await call(validBody());
    await call(validBody());
    const [a, b] = mocks.toUIMessageStreamResponse.mock.calls.map((c) =>
      c[0]!.generateMessageId!(),
    );
    expect(a).toMatch(/^[0-9a-f-]{36}$/);
    expect(a).not.toBe(b);
    expect(mocks.process).toHaveBeenCalledWith(
      expect.objectContaining({ metrics: expect.any(Object) }),
    );
  });

  it("records aborted turns", async () => {
    await call(validBody());
    const opts = mocks.toUIMessageStreamResponse.mock.calls[0]![0]!;
    await opts.onEnd!({ messages: [], isAborted: true, responseMessage: { id: "x" } });
    expect(mocks.recordTurn).toHaveBeenCalledWith(
      expect.objectContaining({ metrics: expect.objectContaining({ outcome: "aborted" }) }),
    );
  });

  it("still answers when the conversation row cannot be created", async () => {
    mocks.ensureSession.mockResolvedValueOnce(null as never);
    const res = await call(validBody());
    expect(res.status).toBe(200);
    expect(mocks.process).toHaveBeenCalledWith(expect.objectContaining({ conversationId: null }));
  });
});

describe("POST /api/chat — failures", () => {
  it("streams a localized offline message with the shop's number when the agent is unavailable", async () => {
    mocks.process.mockRejectedValueOnce(new OrchestratorUnavailableError("down", new Error("x")));
    const res = await call(validBody());
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain("+91 90000 00001");
    expect(mocks.recordTurn).toHaveBeenCalledWith(
      expect.objectContaining({
        metrics: expect.objectContaining({ outcome: "offline_fallback", errorKind: "Error" }),
      }),
    );
    // The offline reply carries the same id as the recorded turn, and is
    // marked as a fallback so the UI shows no AI label or 👍/👎.
    const recorded = (mocks.recordTurn.mock.calls[0] as unknown as [{ messageId: string }])[0];
    expect(text).toContain(recorded.messageId);
    expect(text).toContain('"messageMetadata":{"fallback":true}');
    expect(text).toContain(hi.offline.split("{phone}")[0].trim());
  });

  it("answers with the WhatsApp message and no AI calls while the owner has paused the assistant", async () => {
    mocks.settings.mockResolvedValueOnce({
      phone_mobile: "+919000000001",
      assistant_enabled: false,
    });
    const res = await call(validBody());
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain("+91 90000 00001");
    expect(text).toContain(hi.paused.split("{phone}")[0].trim());
    expect(text).not.toContain(hi.offline.split("{phone}")[0].trim());
    expect(text).toContain('"messageMetadata":{"fallback":true}');
    expect(mocks.process).not.toHaveBeenCalled();
    expect(mocks.recordTurn).not.toHaveBeenCalled();
  });

  it("returns 500 with a code for unexpected errors", async () => {
    mocks.process.mockRejectedValueOnce(new Error("boom"));
    const res = await call(validBody());
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ code: "server_error" });
    expect(mocks.recordTurn).toHaveBeenCalledWith(
      expect.objectContaining({ metrics: expect.objectContaining({ outcome: "error" }) }),
    );
  });

  it("does not record rate-limited requests as turns", async () => {
    mocks.session.mockResolvedValueOnce({
      allowed: false,
      limit: 30,
      remaining: 0,
      retryAfterMs: 1,
    });
    await call(validBody());
    expect(mocks.recordTurn).not.toHaveBeenCalled();
  });
});

describe("POST /api/chat — semantic cache", () => {
  it("answers a first message from the cache without running the agent", async () => {
    mocks.cache.lookup.mockResolvedValueOnce({
      id: "c1",
      answer: "Yes, EMI is available.",
      similarity: 0.95,
    });
    const res = await call(validBody());
    const body = await res.text();

    expect(mocks.process).not.toHaveBeenCalled();
    expect(mocks.cache.lookup).toHaveBeenCalledWith("laptop chahiye", "hi");
    expect(body).toContain("Yes, EMI is available.");
    expect(mocks.recordTurn).toHaveBeenCalledWith(
      expect.objectContaining({
        cacheHit: true,
        language: "hi",
        metrics: expect.objectContaining({ outcome: "answered", modelId: "cache:semantic" }),
      }),
    );
    expect(mocks.saveTranscript).toHaveBeenCalled();
  });

  it("on a miss, runs the agent with the already-detected language and offers the answer afterwards", async () => {
    await call(validBody());
    expect(mocks.detect).toHaveBeenCalledTimes(1);
    expect(mocks.process).toHaveBeenCalledWith(
      expect.objectContaining({ detectedLanguage: { language: "hi", confidence: 0.9 } }),
    );
    const opts = mocks.toUIMessageStreamResponse.mock.calls[0]![0]!;
    await opts.onEnd!({
      messages: [],
      isAborted: false,
      responseMessage: {
        id: "r1",
        parts: [{ type: "text", text: "EMI is available on cards." }],
      } as never,
    });
    expect(mocks.cache.offer).toHaveBeenCalledWith(
      expect.objectContaining({
        question: "laptop chahiye",
        answer: "EMI is available on cards.",
        language: "hi",
      }),
    );
    expect(mocks.waitUntil).toHaveBeenCalled();
  });

  it("never uses the cache after the first message of a chat", async () => {
    await call(
      validBody({
        messages: [
          { id: "m1", role: "user", parts: [{ type: "text", text: "hi" }] },
          { id: "a1", role: "assistant", parts: [{ type: "text", text: "hello" }] },
          { id: "m2", role: "user", parts: [{ type: "text", text: "EMI?" }] },
        ],
      }),
    );
    expect(mocks.cache.lookup).not.toHaveBeenCalled();
    expect(mocks.detect).not.toHaveBeenCalled();
  });

  it("skips the cache entirely when disabled", async () => {
    mocks.cache.enabled = false;
    await call(validBody());
    expect(mocks.cache.lookup).not.toHaveBeenCalled();
  });
});

describe("POST /api/chat — agent mode", () => {
  it("uses the multi-agent orchestrator when configured and records its route", async () => {
    mocks.env.AGENT_MODE = "multi";
    await call(validBody());
    expect(mocks.multiProcess).toHaveBeenCalled();
    expect(mocks.process).not.toHaveBeenCalled();
    const opts = mocks.toUIMessageStreamResponse.mock.calls[0]![0]!;
    await opts.onEnd!({ messages: [], isAborted: false, responseMessage: { id: "r1" } });
    expect(mocks.recordTurn).toHaveBeenCalledWith(
      expect.objectContaining({ agentMode: "multi", agentRoute: "sales>repair" }),
    );
  });
});
