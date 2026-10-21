import { describe, expect, it, vi } from "vitest";
import { NightlyJobService, extractTurn, type NightlyDeps } from "./NightlyJobService";
import type { TranscriptLine } from "@/ports/IConversationIntelligence";

const transcript: TranscriptLine[] = [
  { role: "user", content: "Hi" },
  { role: "assistant", content: "Hello! How can I help?" },
  { role: "user", content: "Do you have gaming laptops?" },
  { role: "assistant", content: "Yes — the Acer Nitro V 15." },
  { role: "assistant", content: "Want details?" },
  { role: "user", content: "Thanks" },
];

describe("extractTurn", () => {
  it("returns the Nth customer message, its answer and the earlier history", () => {
    expect(extractTurn(transcript, 1)).toEqual({
      question: "Do you have gaming laptops?",
      answer: "Yes — the Acer Nitro V 15.\n\nWant details?",
      history: transcript.slice(0, 2),
    });
  });

  it("returns null when the turn has no answer or does not exist", () => {
    expect(extractTurn(transcript, 2)).toBeNull();
    expect(extractTurn(transcript, 9)).toBeNull();
  });
});

function deps(over: Partial<NightlyDeps> = {}): NightlyDeps & { [k: string]: unknown } {
  return {
    ops: {
      findConversationsToClassify: vi.fn(async () => [
        { id: "c1", transcript },
        { id: "c2", transcript },
      ]),
      saveIntent: vi.fn(async () => undefined),
      findTurnsToJudge: vi.fn(async () => [
        {
          turnId: "t1",
          traceId: "trace-1",
          turnIndex: 1,
          tools: ["search_inventory"],
          transcript,
          createdAt: "2026-10-19T08:00:00.000Z",
        },
        {
          turnId: "t2",
          traceId: null,
          turnIndex: 2,
          tools: [],
          transcript,
          createdAt: "2026-10-19T09:00:00.000Z",
        },
      ]),
      saveQualityScore: vi.fn(async () => undefined),
    },
    intentClassifier: {
      classify: vi
        .fn()
        .mockResolvedValueOnce({ intent: "buy", confidence: 0.9 })
        .mockResolvedValueOnce(null),
    },
    judge: {
      judge: vi.fn(async () => ({
        overall: 4,
        grounded: true,
        languageMatch: true,
        policyOk: true,
        reasoning: "Grounded in stock results.",
      })),
    },
    scores: { record: vi.fn(async () => undefined) },
    getShopContext: vi.fn(async () => "Infotech Systems, Dombivli East"),
    syncFaqKnowledge: vi.fn(async () => ({ upserted: 19, removed: 0 })),
    deleteExpiredCache: vi.fn(async () => 2),
    copilot: { expireStale: vi.fn(async () => 1) },
    budgets: { intents: 40, judge: 15 },
    evaluator: "judge-v1",
    judgeModel: "groq:openai/gpt-oss-120b",
    now: () => new Date("2026-09-25T21:30:00Z"),
    ...over,
  };
}

describe("NightlyJobService", () => {
  it("runs every step and reports what it did", async () => {
    const d = deps();
    const summary = await new NightlyJobService(d).run();
    expect(summary).toEqual({
      intentsClassified: 1, // second classification was unavailable → retried next night
      answersJudged: 1, // turn 2 has no answer in the transcript
      faqSync: { upserted: 19, removed: 0 },
      cacheExpired: 2,
      proposalsExpired: 1,
      errors: [],
    });
    expect(d.ops.saveIntent).toHaveBeenCalledWith("c1", "buy", 0.9);
    expect(d.ops.saveQualityScore).toHaveBeenCalledWith(
      expect.objectContaining({
        turn_id: "t1",
        evaluator: "judge-v1",
        overall: 4,
        policy_ok: true,
      }),
    );
    expect(d.scores.record).toHaveBeenCalledWith(
      expect.objectContaining({ traceId: "trace-1", name: "judge_overall", value: 4 }),
    );
    // The judge sees the shop as of the answer's time, not the job's.
    expect(d.getShopContext).toHaveBeenCalledWith(new Date("2026-10-19T08:00:00.000Z"));
    expect(d.copilot!.expireStale).toHaveBeenCalledWith("2026-09-18T21:30:00.000Z");
  });

  it("keeps going when a step fails and records the error", async () => {
    const d = deps();
    vi.mocked(d.ops.findConversationsToClassify).mockRejectedValueOnce(new Error("db timeout"));
    const summary = await new NightlyJobService(d).run();
    expect(summary.errors).toEqual(["intents: db timeout"]);
    expect(summary.answersJudged).toBe(1);
    expect(summary.cacheExpired).toBe(2);
  });

  it("skips judging when the budget is zero", async () => {
    const d = deps({ budgets: { intents: 40, judge: 0 } });
    await new NightlyJobService(d).run();
    expect(d.ops.findTurnsToJudge).not.toHaveBeenCalled();
  });
});
