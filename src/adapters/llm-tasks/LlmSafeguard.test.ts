import { describe, expect, it, vi } from "vitest";
import type { LanguageModel } from "ai";
import { LlmSafeguard, parseVerdict, type SafeguardGenerateFn } from "./LlmSafeguard";

const model = {} as LanguageModel;

describe("parseVerdict", () => {
  it("reads a plain or fenced JSON verdict", () => {
    expect(parseVerdict('{"violation":1,"category":"competitor","rationale":"Amazon."}')).toEqual({
      violation: true,
      category: "competitor",
      rationale: "Amazon.",
    });
    expect(
      parseVerdict('```json\n{"violation":0,"category":"none","rationale":"Fine."}\n```')
        ?.violation,
    ).toBe(false);
  });

  it("rejects replies that are not a verdict", () => {
    expect(parseVerdict("I think this is fine")).toBeNull();
    expect(parseVerdict('{"violation":"maybe","category":"x","rationale":"y"}')).toBeNull();
  });
});

describe("LlmSafeguard", () => {
  it("sends the policy as the system prompt and the answer to classify", async () => {
    const generate = vi.fn<SafeguardGenerateFn>(async () => ({
      text: '{"violation":0,"category":"none","rationale":"Normal help."}',
    }));
    const verdict = await new LlmSafeguard(model, 1000, generate).check({
      question: "laptop under 50k?",
      answer: "We have options from ₹32,000.",
    });
    expect(verdict?.violation).toBe(false);
    const call = generate.mock.calls[0]![0];
    expect(call.system).toContain("Recommends buying from competitors");
    expect(call.prompt).toContain("ASSISTANT ANSWER:\nWe have options from ₹32,000.");
  });

  it("returns null when the model fails or answers nonsense", async () => {
    const failing = new LlmSafeguard(model, 1000, async () => {
      throw new Error("rate limited");
    });
    expect(await failing.check({ question: "q", answer: "a" })).toBeNull();
    const garbled = new LlmSafeguard(model, 1000, async () => ({ text: "no idea" }));
    expect(await garbled.check({ question: "q", answer: "a" })).toBeNull();
  });
});
