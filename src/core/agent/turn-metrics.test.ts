import { describe, expect, it } from "vitest";
import { APICallError } from "ai";
import { TurnMetricsCollector, describeError, type StepLike } from "./turn-metrics";

function clock(...times: number[]) {
  let i = 0;
  return () => times[Math.min(i++, times.length - 1)]!;
}

const step = (over: Partial<StepLike> = {}): StepLike => ({
  model: { provider: "google", modelId: "gemini-flash-lite" },
  response: { modelId: "gemini-flash-lite" },
  usage: {
    inputTokens: 100,
    outputTokens: 20,
    inputTokenDetails: { cacheReadTokens: 10 },
    outputTokenDetails: { reasoningTokens: 0 },
  },
  toolCalls: [],
  ...over,
});

describe("TurnMetricsCollector", () => {
  it("summarizes an answered multi-step turn", () => {
    // start=1000, first token=1400, finish=2500
    const c = new TurnMetricsCollector(clock(1000, 1400, 2500));
    c.onStepEnd(step({ toolCalls: [{ toolName: "search_inventory" }] }));
    c.onChunk({ chunk: { type: "text-delta" } });
    c.onChunk({ chunk: { type: "text-delta" } });
    c.onStepEnd(step({ toolCalls: [] }));

    expect(c.finish()).toEqual({
      outcome: "answered",
      firstTokenMs: 400,
      totalMs: 1500,
      modelId: "google:gemini-flash-lite",
      modelsUsed: ["google:gemini-flash-lite"],
      failoverCount: 0,
      stepCount: 2,
      tools: ["search_inventory"],
      inputTokens: 200,
      outputTokens: 40,
      cachedInputTokens: 20,
      reasoningTokens: 0,
      errorKind: null,
    });
  });

  it("records the served model and failovers from the fallback tag", () => {
    const c = new TurnMetricsCollector(clock(0, 10));
    c.onStepEnd(
      step({ providerMetadata: { modelFallback: { servedBy: "groq:llama", attempt: 3 } } }),
    );
    c.onStepEnd(
      step({ providerMetadata: { modelFallback: { servedBy: "groq:llama", attempt: 2 } } }),
    );
    const m = c.finish();
    expect(m.modelId).toBe("groq:llama");
    expect(m.modelsUsed).toEqual(["groq:llama"]);
    expect(m.failoverCount).toBe(3);
  });

  it("ignores non-text chunks for first-token time", () => {
    const c = new TurnMetricsCollector(clock(0, 50, 90));
    c.onChunk({ chunk: { type: "tool-call" } });
    c.onChunk({ chunk: { type: "text-delta" } });
    expect(c.finish().firstTokenMs).toBe(50);
  });

  it("marks the turn as error, keeping only the error class", () => {
    const c = new TurnMetricsCollector(clock(0, 5));
    c.onError({
      error: new APICallError({
        message: "Quota exceeded for customer 9876500001",
        url: "https://x.test",
        requestBodyValues: {},
        statusCode: 429,
      }),
    });
    const m = c.finish();
    expect(m.outcome).toBe("error");
    expect(m.errorKind).toBe("AI_APICallError:429");
    expect(m.firstTokenMs).toBeNull();
    expect(m.inputTokens).toBeNull();
  });

  it("marks aborted turns (SDK abort or client disconnect)", () => {
    const a = new TurnMetricsCollector(clock(0, 5));
    a.onAbort();
    expect(a.finish().outcome).toBe("aborted");
    const b = new TurnMetricsCollector(clock(0, 5));
    expect(b.finish({ aborted: true }).outcome).toBe("aborted");
  });

  it("lets the route override the outcome for replies that never reached the agent", () => {
    const c = new TurnMetricsCollector(clock(0, 30));
    const m = c.finish({ outcome: "offline_fallback", error: new Error("settings down") });
    expect(m).toMatchObject({
      outcome: "offline_fallback",
      totalMs: 30,
      errorKind: "Error",
      stepCount: 0,
    });
  });
});

describe("describeError", () => {
  it("handles non-Error values and truncates", () => {
    expect(describeError("x")).toBe("UnknownError");
    const e = new Error("m");
    e.name = "N".repeat(100);
    expect(describeError(e)).toHaveLength(60);
  });
});
