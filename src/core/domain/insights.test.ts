import { describe, expect, it } from "vitest";
import {
  computeInsights,
  dayIn,
  percentile,
  ratio,
  type InsightTurn,
  type InsightsInput,
} from "./insights";

const turn = (over: Partial<InsightTurn>): InsightTurn => ({
  created_at: "2026-10-01T06:00:00Z",
  session_id: "s1",
  conversation_id: "c1",
  message_id: "m1",
  outcome: "answered",
  language: "en",
  model_id: "google:gemini-3.5-flash-lite",
  failover_count: 0,
  first_token_ms: 1000,
  total_ms: 3000,
  input_tokens: 3000,
  output_tokens: 200,
  cache_hit: false,
  agent_mode: "single",
  ...over,
});

function input(over: Partial<InsightsInput> = {}): InsightsInput {
  return {
    turns: [],
    conversations: [],
    escalatedSessions: new Set(),
    contactedSessions: new Set(),
    pageViews: [],
    leads: [],
    ticketConversationIds: new Set(),
    feedback: [],
    quality: [],
    searches: [],
    timeZone: "Asia/Kolkata",
    ...over,
  };
}

describe("helpers", () => {
  it("ratio handles empty totals as 'not enough data'", () => {
    expect(ratio(0, 0)).toEqual({ count: 0, total: 0, rate: null });
    expect(ratio(3, 4).rate).toBe(0.75);
  });

  it("percentile uses nearest rank", () => {
    expect(percentile([], 50)).toBeNull();
    expect(percentile([5, 1, 3, 2, 4], 50)).toBe(3);
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95)).toBe(10);
  });

  it("groups days in the shop's time zone", () => {
    // 20:00 UTC on 1 Oct is 01:30 on 2 Oct in India.
    expect(dayIn("2026-10-01T20:00:00Z", "Asia/Kolkata")).toBe("2026-10-02");
  });
});

describe("computeInsights (kpi-definitions.md)", () => {
  const conversations = [
    { id: "c1", session_id: "s1", language: "en", classified_intent: "buy" },
    { id: "c2", session_id: "s2", language: "hi", classified_intent: "buy" },
    { id: "c3", session_id: "s3", language: "hi", classified_intent: "repair" },
    { id: "c4", session_id: "s4", language: "en", classified_intent: null }, // no turns in window
  ];
  const turns = [
    turn({ conversation_id: "c1", session_id: "s1", message_id: "m1" }),
    turn({
      conversation_id: "c1",
      session_id: "s1",
      message_id: "m2",
      first_token_ms: 3000,
      total_ms: 9000,
    }),
    turn({
      conversation_id: "c2",
      session_id: "s2",
      message_id: "m3",
      failover_count: 2,
      model_id: "groq:openai/gpt-oss-120b",
    }),
    turn({
      conversation_id: "c3",
      session_id: "s3",
      message_id: "m4",
      outcome: "error",
      first_token_ms: null,
      input_tokens: null,
      output_tokens: null,
    }),
    turn({ conversation_id: "c3", session_id: "s3", message_id: "m5", outcome: "aborted" }),
    turn({
      conversation_id: "c2",
      session_id: "s2",
      message_id: "m6",
      cache_hit: true,
      input_tokens: null,
      output_tokens: null,
      model_id: "cache:semantic",
      agent_mode: null,
    }),
  ];

  const result = computeInsights(
    input({
      turns,
      conversations,
      escalatedSessions: new Set(["s2"]),
      ticketConversationIds: new Set(["c3"]),
      leads: [
        {
          id: "l1",
          conversation_id: "c1",
          created_at: "2026-10-01T06:00:00Z",
          status: "won",
          first_contacted_at: "2026-10-01T08:00:00Z",
        },
        {
          id: "l2",
          conversation_id: null,
          created_at: "2026-10-01T06:00:00Z",
          status: "lost",
          first_contacted_at: "2026-10-01T10:00:00Z",
        },
        {
          id: "l3",
          conversation_id: null,
          created_at: "2026-10-01T06:00:00Z",
          status: "new",
          first_contacted_at: null,
        },
      ],
      feedback: [
        { session_id: "s1", message_id: "m1", value: 1 },
        { session_id: "s2", message_id: "m3", value: -1 },
        { session_id: "s9", message_id: "zz", value: 1 }, // not an answered turn in the window
      ],
      quality: [
        { overall: 5, grounded: true, policy_ok: true },
        { overall: 3, grounded: false, policy_ok: true },
      ],
      searches: [
        { query: "CCTV camera", result_count: 0 },
        { query: "cctv camera ", result_count: 0 },
        { query: "gaming laptop", result_count: 2 },
      ],
    }),
  );

  it("counts chats handled as conversations with a turn in the window", () => {
    expect(result.chatsHandled).toBe(3);
    expect(result.turns).toBe(6);
  });

  it("answer success excludes aborted turns from the denominator", () => {
    expect(result.answerSuccess).toEqual({ count: 4, total: 5, rate: 0.8 });
  });

  it("containment: answered, no failure, no escalation from chat", () => {
    // c1 contained; c2 escalated to WhatsApp from chat; c3 had a failed turn.
    expect(result.containment).toEqual({ count: 1, total: 3, rate: 1 / 3 });
  });

  it("lead capture uses the classified intent, not the agent-set one", () => {
    expect(result.leadCapture).toEqual({ count: 1, total: 2, rate: 0.5 });
  });

  it("ticket capture uses repair/CCTV intents", () => {
    expect(result.ticketCapture).toEqual({ count: 1, total: 1, rate: 1 });
  });

  it("conversion counts only closed leads and reports open ones", () => {
    expect(result.conversion).toEqual({ count: 1, total: 2, rate: 0.5, openLeads: 1 });
    expect(result.medianTimeToContactMs).toBe(2 * 3600_000);
  });

  it("CSAT and coverage only use votes on answered turns in the window", () => {
    expect(result.csat).toEqual({ count: 1, total: 2, rate: 0.5 });
    expect(result.feedbackCoverage).toEqual({ count: 2, total: 4, rate: 0.5 });
  });

  it("latency percentiles use answered turns only", () => {
    expect(result.firstTokenP50).toBe(1000);
    expect(result.firstTokenP95).toBe(3000);
    expect(result.totalP95).toBe(9000);
  });

  it("failover, cache hits, tokens, model mix", () => {
    expect(result.failover).toEqual({ count: 1, total: 6, rate: 1 / 6 });
    expect(result.cacheHit).toEqual({ count: 1, total: 4, rate: 0.25 });
    expect(result.tokensPerTurnAvg).toBe(3200);
    expect(result.models[0]).toEqual({ model: "google:gemini-3.5-flash-lite", count: 2 });
  });

  it("quality, unmet demand and disliked answers", () => {
    expect(result.quality).toEqual({
      n: 2,
      avgOverall: 4,
      grounded: { count: 1, total: 2, rate: 0.5 },
      policyOk: { count: 2, total: 2, rate: 1 },
    });
    expect(result.zeroResultSearches).toEqual({ count: 2, total: 3, rate: 2 / 3 });
    expect(result.unmetQueries).toEqual([{ query: "cctv camera", count: 2 }]);
    expect(result.dislikedAnswers).toEqual([
      { conversationId: "c2", messageId: "m3", day: "2026-10-01" },
    ]);
  });

  it("splits single vs multi-agent, excluding cache hits", () => {
    expect(result.modes.map((m) => [m.mode, m.turns])).toEqual([["single", 5]]);
    expect(result.modes[0]!.successRate).toBe(0.75);
  });

  it("daily counts by outcome", () => {
    expect(result.daily).toEqual([
      { day: "2026-10-01", answered: 4, error: 1, offline_fallback: 0, aborted: 1 },
    ]);
  });

  it("returns 'not enough data' rates on an empty window", () => {
    const empty = computeInsights(input());
    expect(empty.chatsHandled).toBe(0);
    expect(empty.answerSuccess.rate).toBeNull();
    expect(empty.firstTokenP50).toBeNull();
    expect(empty.modes).toEqual([]);
  });
});

describe("visitors", () => {
  const { visitors } = computeInsights(
    input({
      pageViews: [
        { session_id: "s1", path: "/", source: "google.com" },
        { session_id: "s1", path: "/faq", source: null },
        { session_id: "s2", path: "/", source: "google.com" },
        { session_id: "s3", path: "/", source: null },
      ],
      // s9 tapped WhatsApp but its page views are outside the window.
      contactedSessions: new Set(["s1", "s9"]),
    }),
  );

  it("counts one visit per session, however many pages it opened", () => {
    expect(visitors.visits).toBe(3);
    expect(visitors.pageViews).toBe(4);
  });

  it("contact rate: visits that tapped WhatsApp or call", () => {
    expect(visitors.contacted).toEqual({ count: 1, total: 3, rate: 1 / 3 });
  });

  it("ranks pages by views and sources by visits", () => {
    expect(visitors.pages).toEqual([
      { path: "/", count: 3 },
      { path: "/faq", count: 1 },
    ]);
    expect(visitors.sources).toEqual([
      { source: "google.com", count: 2 },
      { source: null, count: 1 },
    ]);
  });
});
