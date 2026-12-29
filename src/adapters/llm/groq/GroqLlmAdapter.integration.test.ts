/**
 * Integration tests for GroqLlmAdapter.
 * Calls the REAL Groq API — requires GROQ_API_KEY in .env.local.
 *
 * Same coverage as the Gemini adapter: plain text + the tool-call round-trip,
 * proving function calling works through the shared ILlmProvider port.
 */

import { describe, it, expect } from "vitest";
import { GroqLlmAdapter } from "./GroqLlmAdapter";
import type { ToolDefinition } from "@/ports/ILlmProvider";

const apiKey = process.env.GROQ_API_KEY!;
const llm = new GroqLlmAdapter(apiKey);

/** Retry on transient (retryable) provider errors. */
async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if ((err as { retryable?: boolean })?.retryable !== true) throw err;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  throw lastErr;
}

describe("GroqLlmAdapter (integration)", () => {
  it("getModelName() returns the configured model", () => {
    expect(new GroqLlmAdapter(apiKey, "some-model").getModelName()).toBe("some-model");
  });

  it("returns plain text for a simple prompt", async () => {
    const res = await withRetry(() =>
      llm.complete({
        systemPrompt: "You are a terse assistant. Answer in one short sentence.",
        messages: [{ role: "user", content: "What is the capital of France?" }],
        temperature: 0,
      }),
    );
    expect(res.text).toBeTruthy();
    expect(res.text?.toLowerCase()).toContain("paris");
    expect(res.toolCalls.length).toBe(0);
    expect(res.usage.totalTokens).toBeGreaterThan(0);
    expect(res.finishReason).toBe("stop");
  }, 45000);

  it("requests a tool call, then answers from the tool result (round-trip)", async () => {
    const weatherTool: ToolDefinition = {
      name: "get_weather",
      description: "Get the current weather for a city.",
      parameters: {
        type: "object",
        properties: { city: { type: "string", description: "City name" } },
        required: ["city"],
      },
    };

    const first = await withRetry(() =>
      llm.complete({
        systemPrompt:
          "You are a weather assistant. Use the get_weather tool when asked about weather.",
        messages: [{ role: "user", content: "What's the weather in Mumbai right now?" }],
        tools: [weatherTool],
        temperature: 0,
      }),
    );

    expect(first.toolCalls.length).toBeGreaterThan(0);
    const call = first.toolCalls[0];
    expect(call.name).toBe("get_weather");
    expect(call.args.city).toBeTruthy();
    expect(first.finishReason).toBe("tool_calls");

    const second = await withRetry(() =>
      llm.complete({
        systemPrompt:
          "You are a weather assistant. Use the get_weather tool when asked about weather.",
        messages: [
          { role: "user", content: "What's the weather in Mumbai right now?" },
          { role: "assistant", content: null, toolCalls: first.toolCalls },
          {
            role: "tool",
            toolCallId: call.id,
            toolName: "get_weather",
            content: JSON.stringify({ city: "Mumbai", temp_c: 31, condition: "humid" }),
          },
        ],
        tools: [weatherTool],
        temperature: 0,
      }),
    );

    expect(second.text).toBeTruthy();
    expect(second.text?.toLowerCase()).toMatch(/mumbai|31|humid/);
    expect(second.toolCalls.length).toBe(0);
  }, 45000);
});
