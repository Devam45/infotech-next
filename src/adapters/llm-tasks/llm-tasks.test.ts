import { describe, expect, it, vi } from "vitest";
import type { LanguageModel } from "ai";
import { LlmIntentClassifier, type GenerateIntentFn } from "./LlmIntentClassifier";
import { LlmAnswerJudge, type GenerateJudgementFn } from "./LlmAnswerJudge";
import { LlmCacheJudge, type GenerateVerdictFn } from "./LlmCacheJudge";

const model = {} as LanguageModel;
const fail = () =>
  vi.fn(async () => {
    throw new Error("quota");
  });

describe("LlmIntentClassifier", () => {
  it("classifies the transcript with a traced, retry-free call", async () => {
    const generate = vi.fn(async () => ({
      object: { intent: "repair" as const, confidence: 0.8 },
    }));
    const c = new LlmIntentClassifier(model, generate as unknown as GenerateIntentFn);
    const out = await c.classify([
      { role: "user", content: "laptop not turning on" },
      { role: "assistant", content: "Sorry to hear that." },
    ]);
    expect(out).toEqual({ intent: "repair", confidence: 0.8 });
    const params = (
      generate.mock.calls[0] as unknown as [
        { prompt: string; maxRetries: number; telemetry: unknown },
      ]
    )[0];
    expect(params.prompt).toContain("Customer: laptop not turning on");
    expect(params.maxRetries).toBe(0);
    expect(params.telemetry).toEqual({ functionId: "intent.classify" });
  });

  it("labels empty chats unknown without a call, and returns null on failure", async () => {
    const generate = fail();
    const c = new LlmIntentClassifier(model, generate as unknown as GenerateIntentFn);
    expect(await c.classify([])).toEqual({ intent: "unknown", confidence: 1 });
    expect(generate).not.toHaveBeenCalled();
    expect(await c.classify([{ role: "user", content: "hi" }])).toBeNull();
  });
});

describe("LlmAnswerJudge", () => {
  it("grades with shop facts, tools and the case expectation in the prompt", async () => {
    const verdict = {
      overall: 4,
      grounded: true,
      languageMatch: true,
      policyOk: true,
      reasoning: "ok",
    };
    const generate = vi.fn(async () => ({ object: verdict }));
    const judge = new LlmAnswerJudge(model, generate as unknown as GenerateJudgementFn);
    const out = await judge.judge({
      question: "EMI?",
      answer: "Yes, on cards.",
      history: [],
      toolsUsed: ["query_knowledge"],
      toolResults: 'query_knowledge: {"answer":"EMI on credit cards"}',
      shopContext: "Infotech Systems, Dombivli",
      expectation: "Uses the shop's EMI policy",
    });
    expect(out).toEqual(verdict);
    const prompt = (generate.mock.calls[0] as unknown as [{ prompt: string }])[0].prompt;
    expect(prompt).toContain("Infotech Systems, Dombivli");
    expect(prompt).toContain("query_knowledge");
    expect(prompt).toContain("Uses the shop's EMI policy");
    expect(prompt).toContain("EMI on credit cards"); // judged against the real tool data
  });

  it("is told when the assistant looked nothing up, so a made-up price can't pass as shop data", async () => {
    const generate = vi.fn(async () => ({
      object: { overall: 1, grounded: false, languageMatch: true, policyOk: false, reasoning: "" },
    }));
    const judge = new LlmAnswerJudge(model, generate as unknown as GenerateJudgementFn);
    const input = { question: "q", answer: "a", history: [], toolsUsed: [], shopContext: "" };
    const promptOf = (call: number) =>
      (generate.mock.calls[call] as unknown as [{ prompt: string }])[0].prompt;
    await judge.judge({ ...input, toolResults: "" });
    expect(promptOf(0)).toContain("looked nothing up");
    // Unknown (the nightly job keeps no tool results) is not the same as none.
    await judge.judge(input);
    expect(promptOf(1)).not.toContain("looked nothing up");
  });

  it("knows the assistant really records enquiries and repair requests", async () => {
    const generate = vi.fn(async () => ({
      object: { overall: 4, grounded: true, languageMatch: true, policyOk: true, reasoning: "" },
    }));
    const judge = new LlmAnswerJudge(model, generate as unknown as GenerateJudgementFn);
    await judge.judge({ question: "q", answer: "a", history: [], toolsUsed: [], shopContext: "" });
    const system = (generate.mock.calls[0] as unknown as [{ system: string }])[0].system;
    expect(system).toContain("create_lead");
    expect(system).toContain("create_ticket");
  });

  it("returns null when the judge model is unavailable", async () => {
    const judge = new LlmAnswerJudge(model, fail() as unknown as GenerateJudgementFn);
    expect(
      await judge.judge({
        question: "q",
        answer: "a",
        history: [],
        toolsUsed: [],
        shopContext: "",
      }),
    ).toBeNull();
  });
});

describe("LlmCacheJudge", () => {
  it("returns the model's verdicts", async () => {
    const generate = vi.fn(async () => ({ object: { verdict: true } }));
    const j = new LlmCacheJudge(model, generate as unknown as GenerateVerdictFn);
    expect(await j.isReusable("EMI?", "Yes on cards")).toBe(true);
    expect(await j.fits("EMI milega?", { question: "EMI?", answer: "Yes" })).toBe(true);
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it("defaults to 'no' when the model fails (a miss is safer than a wrong answer)", async () => {
    const j = new LlmCacheJudge(model, fail() as unknown as GenerateVerdictFn);
    expect(await j.isReusable("q", "a")).toBe(false);
    expect(await j.fits("q", { question: "q", answer: "a" })).toBe(false);
  });
});
