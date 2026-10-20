import { describe, expect, it, vi } from "vitest";
import { AnalyticsService, userTurnIndex } from "./AnalyticsService";
import type { IAnalyticsRepository } from "@/ports/IAnalyticsRepository";
import type { TurnMetrics } from "@/core/agent/turn-metrics";

function fakeRepo(fail = false): IAnalyticsRepository & {
  [K in keyof IAnalyticsRepository]: ReturnType<typeof vi.fn>;
} {
  const impl = async () => {
    if (fail) throw new Error("db down");
  };
  return {
    insertTurn: vi.fn(impl),
    insertEvents: vi.fn(impl),
    upsertFeedback: vi.fn(impl),
    findTraceId: vi.fn(async () => "trace-abc"),
  };
}

const metrics: TurnMetrics = {
  outcome: "answered",
  firstTokenMs: 812.6,
  totalMs: 2400.2,
  modelId: "google:gemini-flash-lite",
  modelsUsed: ["google:gemini-flash-lite"],
  failoverCount: 0,
  stepCount: 2,
  tools: ["search_inventory"],
  inputTokens: 3000,
  outputTokens: 150,
  cachedInputTokens: null,
  reasoningTokens: null,
  errorKind: null,
};

describe("AnalyticsService.recordTurn", () => {
  it("maps metrics to a chat_turns record with whole milliseconds", async () => {
    const repo = fakeRepo();
    await new AnalyticsService(repo).recordTurn({
      sessionId: "session-123",
      conversationId: "conv-1",
      messageId: "msg-1",
      turnIndex: 2,
      locale: "hi",
      language: "hi",
      promptVersion: "v2.1.0",
      metrics,
    });
    expect(repo.insertTurn).toHaveBeenCalledWith(
      expect.objectContaining({
        session_id: "session-123",
        conversation_id: "conv-1",
        message_id: "msg-1",
        turn_index: 2,
        outcome: "answered",
        first_token_ms: 813,
        total_ms: 2400,
        tools: ["search_inventory"],
        cache_hit: false,
        trace_id: null,
      }),
    );
  });

  it("never throws when storage fails", async () => {
    const service = new AnalyticsService(fakeRepo(true));
    await expect(
      service.recordTurn({
        sessionId: "session-123",
        conversationId: null,
        messageId: null,
        turnIndex: 0,
        locale: null,
        language: null,
        promptVersion: null,
        metrics: { ...metrics, firstTokenMs: null },
      }),
    ).resolves.toBeUndefined();
  });
});

describe("AnalyticsService.handlePayload", () => {
  it("stores a valid event batch", async () => {
    const repo = fakeRepo();
    const result = await new AnalyticsService(repo).handlePayload({
      kind: "events",
      sessionId: "session-123",
      events: [
        { name: "chat_opened", surface: "fab" },
        {
          name: "inventory_search",
          surface: "inventory",
          properties: { result_count: 0, query: "cctv" },
        },
      ],
    });
    expect(result).toBe("accepted");
    expect(repo.insertEvents).toHaveBeenCalledWith([
      { session_id: "session-123", name: "chat_opened", surface: "fab", properties: {} },
      {
        session_id: "session-123",
        name: "inventory_search",
        surface: "inventory",
        properties: { result_count: 0, query: "cctv" },
      },
    ]);
  });

  it("stores feedback as an upsert", async () => {
    const repo = fakeRepo();
    const result = await new AnalyticsService(repo).handlePayload({
      kind: "feedback",
      sessionId: "session-123",
      messageId: "msg_abc-1",
      value: -1,
    });
    expect(result).toBe("accepted");
    expect(repo.upsertFeedback).toHaveBeenCalledWith({
      session_id: "session-123",
      message_id: "msg_abc-1",
      value: -1,
    });
  });

  it("mirrors feedback as a score on the reply's trace", async () => {
    const repo = fakeRepo();
    const scores = { record: vi.fn(async () => undefined) };
    await new AnalyticsService(repo, scores).handlePayload({
      kind: "feedback",
      sessionId: "session-123",
      messageId: "msg-1",
      value: 1,
    });
    expect(repo.findTraceId).toHaveBeenCalledWith("session-123", "msg-1");
    expect(scores.record).toHaveBeenCalledWith({
      traceId: "trace-abc",
      name: "user_feedback",
      value: 1,
    });
  });

  it.each([
    [
      "unknown event",
      { kind: "events", sessionId: "session-123", events: [{ name: "page_view" }] },
    ],
    [
      "unknown surface",
      { kind: "events", sessionId: "session-123", events: [{ name: "chat_opened", surface: "x" }] },
    ],
    ["bad session id", { kind: "events", sessionId: "short", events: [{ name: "chat_opened" }] }],
    [
      "too many events",
      { kind: "events", sessionId: "session-123", events: Array(21).fill({ name: "chat_opened" }) },
    ],
    ["empty batch", { kind: "events", sessionId: "session-123", events: [] }],
    [
      "nested property",
      {
        kind: "events",
        sessionId: "session-123",
        events: [{ name: "chat_opened", properties: { a: { b: 1 } } }],
      },
    ],
    [
      "long property",
      {
        kind: "events",
        sessionId: "session-123",
        events: [{ name: "chat_opened", properties: { q: "x".repeat(201) } }],
      },
    ],
    ["bad vote", { kind: "feedback", sessionId: "session-123", messageId: "m1", value: 2 }],
    [
      "bad message id",
      { kind: "feedback", sessionId: "session-123", messageId: "<script>", value: 1 },
    ],
    ["not an object", "hello"],
  ])("rejects %s", async (_label, payload) => {
    const repo = fakeRepo();
    expect(await new AnalyticsService(repo).handlePayload(payload)).toBe("invalid");
    expect(repo.insertEvents).not.toHaveBeenCalled();
    expect(repo.upsertFeedback).not.toHaveBeenCalled();
  });

  it("reports storage failures without throwing", async () => {
    const result = await new AnalyticsService(fakeRepo(true)).handlePayload({
      kind: "events",
      sessionId: "session-123",
      events: [{ name: "chat_opened" }],
    });
    expect(result).toBe("failed");
  });
});

describe("userTurnIndex", () => {
  it("counts customer messages, 0-based", () => {
    expect(userTurnIndex([{ role: "user" }])).toBe(0);
    expect(userTurnIndex([{ role: "user" }, { role: "assistant" }, { role: "user" }])).toBe(1);
    expect(userTurnIndex([])).toBe(0);
  });
});
