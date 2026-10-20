import { describe, expect, it } from "vitest";
import { parseModelList, parseModelSpec, usableSpecs } from "./model-specs";

describe("parseModelSpec", () => {
  it("reads provider prefixes", () => {
    expect(parseModelSpec("google:gemini-3.5-flash-lite", "groq")).toEqual({
      provider: "google",
      modelId: "gemini-3.5-flash-lite",
    });
    expect(parseModelSpec("groq:openai/gpt-oss-120b", "google")).toEqual({
      provider: "groq",
      modelId: "openai/gpt-oss-120b",
    });
  });

  it("uses the default provider for bare ids (backward compatible)", () => {
    expect(parseModelSpec("gemini-2.5-flash", "google")).toEqual({
      provider: "google",
      modelId: "gemini-2.5-flash",
    });
    // An unknown prefix is part of the model id, e.g. Groq's "qwen/…" or "openai/…".
    expect(parseModelSpec("qwen/qwen3.8-27b", "groq").modelId).toBe("qwen/qwen3.8-27b");
  });

  it("rejects empty specs", () => {
    expect(() => parseModelSpec(" ", "groq")).toThrow();
    expect(() => parseModelSpec("mistral:", "groq")).toThrow();
  });
});

describe("parseModelList / usableSpecs", () => {
  it("parses lists and skips providers without keys and duplicates", () => {
    const specs = parseModelList(
      "google:gemini-3.1-flash-lite, mistral:mistral-small-latest,openai/gpt-oss-120b,groq:openai/gpt-oss-120b",
      "groq",
    );
    expect(specs).toHaveLength(4);
    const usable = usableSpecs(specs, (p) => p !== "mistral");
    expect(usable).toEqual([
      { provider: "google", modelId: "gemini-3.1-flash-lite" },
      { provider: "groq", modelId: "openai/gpt-oss-120b" },
    ]);
  });
});
