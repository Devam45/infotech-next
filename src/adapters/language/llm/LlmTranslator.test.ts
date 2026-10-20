import { describe, expect, it, vi } from "vitest";
import type { LanguageModel } from "ai";
import { LlmTranslator, type GenerateTranslationFn } from "./LlmTranslator";

const model = {} as LanguageModel;

describe("LlmTranslator", () => {
  it("returns translations in input order", async () => {
    const generate = vi.fn(async () => ({ object: { translations: ["नमस्ते", "लैपटॉप"] } }));
    const tr = new LlmTranslator(model, generate as unknown as GenerateTranslationFn);
    await expect(tr.translate(["Hello", "Laptop"], "hi")).resolves.toEqual(["नमस्ते", "लैपटॉप"]);
    const call = generate.mock.calls[0] as unknown as [{ prompt: string }];
    expect(call[0].prompt).toContain("Hindi");
    expect(call[0].prompt).toContain('["Hello","Laptop"]');
  });

  it("returns originals when the model fails", async () => {
    const generate = vi.fn(async () => {
      throw new Error("quota");
    });
    const tr = new LlmTranslator(model, generate as unknown as GenerateTranslationFn);
    await expect(tr.translate(["Hello"], "mr")).resolves.toEqual(["Hello"]);
  });

  it("skips the model for empty input", async () => {
    const generate = vi.fn();
    const tr = new LlmTranslator(model, generate as unknown as GenerateTranslationFn);
    await expect(tr.translate([], "hi")).resolves.toEqual([]);
    expect(generate).not.toHaveBeenCalled();
  });
});
