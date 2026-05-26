/**
 * Integration tests for GeminiLlmAdapter.
 * Calls the REAL Gemini API — requires GEMINI_API_KEY in .env.local.
 *
 * Kept small to respect free-tier quota. Proves:
 *  - plain text completion
 *  - function calling: the model requests a tool, we feed the result back,
 *    and it produces a final text answer (the tool-call round-trip)
 */

import { describe, it, expect } from "vitest";
import { GeminiLlmAdapter } from "./GeminiLlmAdapter";
import type { ToolDefinition } from "@/ports/ILlmProvider";

const apiKey = process.env.GEMINI_API_KEY!;
const llm = new GeminiLlmAdapter(apiKey);

describe("GeminiLlmAdapter (integration)", () => {
  it("getModelName() returns the configured model", () => {
    expect(llm.getModelName()).toBe("gemini-2.5-flash");
  });

  it("returns plain text for a simple prompt", async () => {
    const res = await llm.complete({
      systemPrompt: "You are a terse assistant. Answer in one short sentence.",
      messages: [{ role: "user", content: "What is the capital of France?" }],
      temperature: 0,
    });
    expect(res.text).toBeTruthy();
    expect(res.text?.toLowerCase()).toContain("paris");
    expect(res.toolCalls.length).toBe(0);
    expect(res.usage.totalTokens).toBeGreaterThan(0);
    expect(res.finishReason).toBe("stop");
  }, 20000);

  it("requests a tool call, then answers from the tool result (round-trip)", async () => {
    const weatherTool: ToolDefinition = {
      name: "get_weather",
      description: "Get the current weather for a city.",
      parameters: {
        type: "object",
        properties: {
          city: { type: "string", description: "City name" },
        },
        required: ["city"],
      },
    };

    // Turn 1: ask something that needs the tool
    const first = await llm.complete({
      systemPrompt:
        "You are a weather assistant. Use the get_weather tool when asked about weather.",
      messages: [{ role: "user", content: "What's the weather in Mumbai right now?" }],
      tools: [weatherTool],
      temperature: 0,
    });

    // The model should request the tool, not answer directly
    expect(first.toolCalls.length).toBeGreaterThan(0);
    const call = first.toolCalls[0];
    expect(call.name).toBe("get_weather");
    expect(call.args.city).toBeTruthy();
    expect(first.finishReason).toBe("tool_calls");

    // Turn 2: feed the tool result back; model should now answer in text
    const second = await llm.complete({
      systemPrompt:
        "You are a weather assistant. Use the get_weather tool when asked about weather.",
      messages: [
        { role: "user", content: "What's the weather in Mumbai right now?" },
        {
          role: "tool",
          toolCallId: call.id,
          toolName: "get_weather",
          content: JSON.stringify({ city: "Mumbai", temp_c: 31, condition: "humid" }),
        },
      ],
      tools: [weatherTool],
      temperature: 0,
    });

    expect(second.text).toBeTruthy();
    expect(second.text?.toLowerCase()).toMatch(/mumbai|31|humid/);
    expect(second.toolCalls.length).toBe(0);
  }, 30000);
});
