import { describe, expect, it } from "vitest";
import { generateText, simulateReadableStream, streamText } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { withoutThinkTags } from "./strip-reasoning";

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};
const finishReason = { unified: "stop" as const, raw: "stop" };

function modelSaying(text: string) {
  return new MockLanguageModelV4({
    provider: "mock",
    modelId: "qwen",
    doGenerate: async () => ({
      content: [{ type: "text", text }],
      finishReason,
      usage,
      warnings: [],
    }),
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: "stream-start", warnings: [] },
          { type: "text-start", id: "t" },
          // Split mid-tag, the way a real stream arrives.
          { type: "text-delta", id: "t", delta: text.slice(0, 9) },
          { type: "text-delta", id: "t", delta: text.slice(9) },
          { type: "text-end", id: "t" },
          { type: "finish", usage, finishReason },
        ],
      }),
    }),
  });
}

describe("withoutThinkTags", () => {
  const leaky = "<think>The user wants a laptop.</think>Here are two good options.";

  it("removes inline reasoning from generated text", async () => {
    const { text } = await generateText({
      model: withoutThinkTags(modelSaying(leaky)),
      prompt: "hi",
    });
    expect(text).toBe("Here are two good options.");
  });

  it("removes inline reasoning from a streamed reply", async () => {
    const result = streamText({ model: withoutThinkTags(modelSaying(leaky)), prompt: "hi" });
    let text = "";
    for await (const chunk of result.textStream) text += chunk;
    expect(text).toBe("Here are two good options.");
  });

  it("leaves answers without reasoning untouched, and keeps the model's identity", async () => {
    const model = withoutThinkTags(modelSaying("Plain answer."));
    const { text } = await generateText({ model, prompt: "hi" });
    expect(text).toBe("Plain answer.");
    expect(`${model.provider}:${model.modelId}`).toBe("mock:qwen");
  });
});
