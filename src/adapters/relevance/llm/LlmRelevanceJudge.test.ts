import { describe, expect, it, vi } from "vitest";
import type { LanguageModel } from "ai";
import { LlmRelevanceJudge, type GenerateRelevanceFn } from "./LlmRelevanceJudge";

const model = {} as LanguageModel;
const candidates = [
  { id: "a", text: "Dell Inspiron 15; category: Laptops" },
  { id: "b", text: "HP Smart Tank 580; category: Printers" },
];

describe("LlmRelevanceJudge", () => {
  it("returns the ids the model judged relevant, dropping unknown ids", async () => {
    const generate = vi.fn(async () => ({ object: { relevantIds: ["b", "zzz"] } }));
    const judge = new LlmRelevanceJudge(model, generate as unknown as GenerateRelevanceFn);
    await expect(judge.selectRelevant("printer for home", candidates)).resolves.toEqual(["b"]);
    const call = generate.mock.calls[0] as unknown as [{ prompt: string }];
    expect(call[0].prompt).toContain("printer for home");
    expect(call[0].prompt).toContain("HP Smart Tank 580");
  });

  it("returns an empty list when nothing fits", async () => {
    const generate = vi.fn(async () => ({ object: { relevantIds: [] } }));
    const judge = new LlmRelevanceJudge(model, generate as unknown as GenerateRelevanceFn);
    await expect(judge.selectRelevant("wifi router", candidates)).resolves.toEqual([]);
  });

  it("returns null when the model fails, so callers keep their ranking", async () => {
    const generate = vi.fn(async () => {
      throw new Error("quota");
    });
    const judge = new LlmRelevanceJudge(model, generate as unknown as GenerateRelevanceFn);
    await expect(judge.selectRelevant("laptop", candidates)).resolves.toBeNull();
  });

  it("reuses a verdict for the same query and candidates until it expires", async () => {
    const generate = vi.fn(async () => ({ object: { relevantIds: ["a"] } }));
    let clock = 0;
    const judge = new LlmRelevanceJudge(
      model,
      generate as unknown as GenerateRelevanceFn,
      6000,
      () => clock,
    );
    await judge.selectRelevant("Laptop ", candidates);
    await expect(judge.selectRelevant("laptop", candidates)).resolves.toEqual(["a"]);
    expect(generate).toHaveBeenCalledTimes(1);

    await judge.selectRelevant("laptop", candidates.slice(0, 1));
    expect(generate).toHaveBeenCalledTimes(2);

    clock = 11 * 60 * 1000;
    await judge.selectRelevant("laptop", candidates);
    expect(generate).toHaveBeenCalledTimes(3);
  });

  it("does not cache failures", async () => {
    const generate = vi
      .fn()
      .mockRejectedValueOnce(new Error("rate limited"))
      .mockResolvedValueOnce({ object: { relevantIds: ["a"] } });
    const judge = new LlmRelevanceJudge(model, generate as unknown as GenerateRelevanceFn);
    await expect(judge.selectRelevant("laptop", candidates)).resolves.toBeNull();
    await expect(judge.selectRelevant("laptop", candidates)).resolves.toEqual(["a"]);
  });

  it("skips the model when there are no candidates", async () => {
    const generate = vi.fn();
    const judge = new LlmRelevanceJudge(model, generate as unknown as GenerateRelevanceFn);
    await expect(judge.selectRelevant("laptop", [])).resolves.toEqual([]);
    expect(generate).not.toHaveBeenCalled();
  });
});
