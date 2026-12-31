import { describe, expect, it, vi } from "vitest";
import { APICallError, generateText, simulateReadableStream, streamText } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { ModelAttemptTimeoutError, withModelFallback, type ChatModel } from "./model-fallback";
import { readServedModel } from "@/ports/served-model";

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};
const finishReason = { unified: "stop" as const, raw: "stop" };

type Part =
  Awaited<ReturnType<ChatModel["doStream"]>>["stream"] extends ReadableStream<infer P> ? P : never;

function textStream(text: string): Part[] {
  return [
    { type: "stream-start", warnings: [] },
    { type: "text-start", id: "t" },
    { type: "text-delta", id: "t", delta: text },
    { type: "text-end", id: "t" },
    { type: "finish", usage, finishReason },
  ];
}

function streamingModel(id: string, parts: Part[]) {
  return new MockLanguageModelV4({
    provider: "mock",
    modelId: id,
    doStream: async () => ({ stream: simulateReadableStream({ chunks: parts }) }),
  });
}

function rateLimitError() {
  return new APICallError({
    message: "Resource exhausted",
    url: "https://example.test",
    requestBodyValues: {},
    statusCode: 429,
    isRetryable: true,
  });
}

async function streamToText(model: ChatModel): Promise<string> {
  const result = streamText({ model, prompt: "hi", maxRetries: 0 });
  let text = "";
  for await (const chunk of result.textStream) text += chunk;
  return text;
}

describe("withModelFallback", () => {
  it("returns the primary model untouched when no fallbacks are configured", () => {
    const primary = streamingModel("primary", textStream("x"));
    expect(withModelFallback(primary, [])).toBe(primary);
  });

  it("uses the primary when it succeeds", async () => {
    const primary = streamingModel("primary", textStream("from primary"));
    const backup = streamingModel("backup", textStream("from backup"));
    const onFallback = vi.fn();

    const text = await streamToText(withModelFallback(primary, [backup], { onFallback }));

    expect(text).toBe("from primary");
    expect(onFallback).not.toHaveBeenCalled();
    expect(backup.doStreamCalls).toHaveLength(0);
  });

  it("fails over when the primary throws a 429 before streaming", async () => {
    const primary = new MockLanguageModelV4({
      provider: "google",
      modelId: "gemini",
      doStream: async () => {
        throw rateLimitError();
      },
    });
    const backup = streamingModel("backup", textStream("from backup"));
    const onFallback = vi.fn();

    const text = await streamToText(withModelFallback(primary, [backup], { onFallback }));

    expect(text).toBe("from backup");
    expect(onFallback).toHaveBeenCalledWith(
      expect.objectContaining({ from: "google:gemini", to: "mock:backup", retryable: true }),
    );
  });

  it("fails over when the stream opens with an error part (async quota error)", async () => {
    const primary = streamingModel("primary", [
      { type: "stream-start", warnings: [] },
      { type: "error", error: rateLimitError() },
    ]);
    const backup = streamingModel("backup", textStream("recovered"));

    expect(await streamToText(withModelFallback(primary, [backup]))).toBe("recovered");
  });

  it("fails over when a model thinks first and then fails (rejected tool call)", async () => {
    const primary = streamingModel("primary", [
      { type: "stream-start", warnings: [] },
      { type: "reasoning-start", id: "r" },
      { type: "reasoning-delta", id: "r", delta: "I should ask…" },
      { type: "error", error: new Error("tool call validation failed") },
    ]);
    const backup = streamingModel("backup", textStream("recovered"));

    expect(await streamToText(withModelFallback(primary, [backup]))).toBe("recovered");
  });

  it("does not fail over once content has started flowing", async () => {
    const primary = streamingModel("primary", [
      { type: "stream-start", warnings: [] },
      { type: "text-start", id: "t" },
      { type: "text-delta", id: "t", delta: "partial" },
      { type: "error", error: new Error("dropped mid-answer") },
    ]);
    const backup = streamingModel("backup", textStream("should not appear"));

    const result = streamText({
      model: withModelFallback(primary, [backup]),
      prompt: "hi",
      maxRetries: 0,
    });
    let text = "";
    for await (const chunk of result.textStream) text += chunk;

    expect(text).toBe("partial");
    expect(backup.doStreamCalls).toHaveLength(0);
  });

  it("surfaces the last error when every model fails", async () => {
    const failing = (id: string) =>
      new MockLanguageModelV4({
        provider: "mock",
        modelId: id,
        doGenerate: async () => {
          throw rateLimitError();
        },
      });

    await expect(
      generateText({
        model: withModelFallback(failing("a"), [failing("b")]),
        prompt: "hi",
        maxRetries: 0,
      }),
    ).rejects.toThrow("Resource exhausted");
  });

  it("falls back for non-streaming generate calls too", async () => {
    const primary = new MockLanguageModelV4({
      doGenerate: async () => {
        throw new TypeError("fetch failed");
      },
    });
    const backup = new MockLanguageModelV4({
      doGenerate: {
        content: [{ type: "text", text: "generated by backup" }],
        finishReason,
        usage,
        warnings: [],
      },
    });

    const { text } = await generateText({
      model: withModelFallback(primary, [backup]),
      prompt: "hi",
      maxRetries: 0,
    });
    expect(text).toBe("generated by backup");
  });

  it("does not fail over when the caller aborted", async () => {
    const controller = new AbortController();
    const primary = new MockLanguageModelV4({
      doStream: async () => {
        controller.abort();
        throw Object.assign(new Error("aborted"), { name: "AbortError" });
      },
    });
    const backup = streamingModel("backup", textStream("nope"));

    const result = streamText({
      model: withModelFallback(primary, [backup]),
      prompt: "hi",
      maxRetries: 0,
      abortSignal: controller.signal,
    });
    await Promise.resolve(result.consumeStream()).catch(() => undefined);
    expect(backup.doStreamCalls).toHaveLength(0);
  });

  describe("served-model tag", () => {
    it("tags streamed steps with the model that answered and its attempt", async () => {
      const primary = new MockLanguageModelV4({
        provider: "mock",
        modelId: "primary",
        doStream: async () => {
          throw rateLimitError();
        },
      });
      const backup = streamingModel("backup", textStream("from backup"));

      const result = streamText({
        model: withModelFallback(primary, [backup]),
        prompt: "hi",
        maxRetries: 0,
      });
      await result.consumeStream();
      const steps = await result.steps;
      expect(readServedModel(steps[0]?.providerMetadata)).toEqual({
        servedBy: "mock:backup",
        attempt: 2,
      });
    });

    it("tags the primary as attempt 1 and keeps existing provider metadata", async () => {
      const parts = textStream("ok").map((p) =>
        p.type === "finish" ? { ...p, providerMetadata: { google: { safety: "ok" } } } : p,
      );
      const primary = streamingModel("primary", parts);
      const backup = streamingModel("backup", textStream("unused"));

      const result = streamText({
        model: withModelFallback(primary, [backup]),
        prompt: "hi",
        maxRetries: 0,
      });
      await result.consumeStream();
      const [step] = await result.steps;
      expect(readServedModel(step?.providerMetadata)).toEqual({
        servedBy: "mock:primary",
        attempt: 1,
      });
      expect(step?.providerMetadata?.google).toEqual({ safety: "ok" });
    });

    it("tags generate calls", async () => {
      const primary = new MockLanguageModelV4({
        provider: "mock",
        modelId: "primary",
        doGenerate: async () => {
          throw rateLimitError();
        },
      });
      const backup = new MockLanguageModelV4({
        provider: "mock",
        modelId: "backup",
        doGenerate: async () => ({
          content: [{ type: "text", text: "ok" }],
          finishReason,
          usage,
          warnings: [],
        }),
      });

      const result = await generateText({
        model: withModelFallback(primary, [backup]),
        prompt: "hi",
        maxRetries: 0,
      });
      expect(readServedModel(result.providerMetadata)).toEqual({
        servedBy: "mock:backup",
        attempt: 2,
      });
    });
  });

  describe("attempt timeout", () => {
    const slow = (id: string, delayMs: number, text: string) =>
      new MockLanguageModelV4({
        provider: "mock",
        modelId: id,
        doStream: async () => ({
          stream: simulateReadableStream({ initialDelayInMs: delayMs, chunks: textStream(text) }),
        }),
      });

    it("abandons a model that is too slow to start and uses the next one", async () => {
      const onFallback = vi.fn();
      const model = withModelFallback(
        slow("primary", 500, "late"),
        [streamingModel("backup", textStream("fast"))],
        {
          onFallback,
          attemptTimeoutMs: 50,
        },
      );
      expect(await streamToText(model)).toBe("fast");
      expect(onFallback.mock.calls[0]![0].error).toBeInstanceOf(ModelAttemptTimeoutError);
    });

    it("never times out the last model in the chain", async () => {
      const model = withModelFallback(
        slow("primary", 200, "p"),
        [slow("backup", 150, "slow backup")],
        { attemptTimeoutMs: 20 },
      );
      expect(await streamToText(model)).toBe("slow backup");
    });

    it("skips a model that just timed out on the next call", async () => {
      const primary = slow("primary", 500, "late");
      const model = withModelFallback(primary, [streamingModel("backup", textStream("fast"))], {
        attemptTimeoutMs: 50,
      });
      await streamToText(model);
      expect(await streamToText(model)).toBe("fast");
      expect(primary.doStreamCalls).toHaveLength(1);
    });

    it("keeps a model that starts within the budget", async () => {
      const model = withModelFallback(
        slow("primary", 10, "on time"),
        [streamingModel("backup", textStream("b"))],
        {
          attemptTimeoutMs: 500,
        },
      );
      expect(await streamToText(model)).toBe("on time");
    });
  });

  describe("circuit breaker", () => {
    const apiError = (statusCode: number, headers?: Record<string, string>) =>
      new APICallError({
        message: `status ${statusCode}`,
        url: "https://example.test",
        requestBodyValues: {},
        statusCode,
        responseHeaders: headers,
        isRetryable: statusCode === 429 || statusCode >= 500,
      });
    const failingWith = (id: string, error: () => Error) =>
      new MockLanguageModelV4({
        provider: "mock",
        modelId: id,
        doStream: async () => {
          throw error();
        },
        doGenerate: async () => {
          throw error();
        },
      });

    it("skips a rate-limited model until its Retry-After has passed", async () => {
      let clock = 0;
      const primary = failingWith("primary", () => apiError(429, { "Retry-After": "120" }));
      const model = withModelFallback(primary, [streamingModel("backup", textStream("b"))], {
        now: () => clock,
      });

      await streamToText(model);
      clock = 119_000;
      expect(await streamToText(model)).toBe("b");
      expect(primary.doStreamCalls).toHaveLength(1);

      clock = 121_000;
      await streamToText(model);
      expect(primary.doStreamCalls).toHaveLength(2);
    });

    it("uses the default cooldown for overload errors without Retry-After", async () => {
      let clock = 0;
      const primary = failingWith("primary", () => apiError(503));
      const model = withModelFallback(primary, [streamingModel("backup", textStream("b"))], {
        cooldownMs: 1_000,
        now: () => clock,
      });
      await streamToText(model);
      clock = 500;
      await streamToText(model);
      expect(primary.doStreamCalls).toHaveLength(1);
      clock = 1_500;
      await streamToText(model);
      expect(primary.doStreamCalls).toHaveLength(2);
    });

    it("does not skip a model after a bad request", async () => {
      const primary = failingWith("primary", () => apiError(400));
      const model = withModelFallback(primary, [streamingModel("backup", textStream("b"))]);
      await streamToText(model);
      await streamToText(model);
      expect(primary.doStreamCalls).toHaveLength(2);
    });

    it("waits out a short rate limit and retries the same model when enabled", async () => {
      let calls = 0;
      const primary = new MockLanguageModelV4({
        provider: "mock",
        modelId: "primary",
        doStream: async () => {
          calls++;
          if (calls === 1) throw apiError(429, { "retry-after": "2" });
          return { stream: simulateReadableStream({ chunks: textStream("from primary") }) };
        },
      });
      const backup = streamingModel("backup", textStream("from backup"));
      const sleep = vi.fn(async () => undefined);
      const model = withModelFallback(primary, [backup], { rateLimitWaitMs: 30_000, sleep });

      expect(await streamToText(model)).toBe("from primary");
      expect(sleep).toHaveBeenCalledWith(2_000);
      expect(backup.doStreamCalls).toHaveLength(0);
    });

    it("still fails over when the rate limit outlasts the wait budget", async () => {
      const primary = failingWith("primary", () => apiError(429, { "retry-after": "159" }));
      const sleep = vi.fn(async () => undefined);
      const model = withModelFallback(primary, [streamingModel("backup", textStream("b"))], {
        rateLimitWaitMs: 30_000,
        sleep,
      });
      expect(await streamToText(model)).toBe("b");
      expect(sleep).not.toHaveBeenCalled();
    });

    it("never skips the last model, even when every model is rate-limited", async () => {
      const first = failingWith("a", () => apiError(429, { "retry-after": "600" }));
      const last = failingWith("b", () => apiError(429, { "retry-after": "600" }));
      const model = withModelFallback(first, [last]);
      const run = () => generateText({ model, prompt: "hi", maxRetries: 0 });

      await expect(run()).rejects.toThrow("status 429");
      await expect(run()).rejects.toThrow("status 429");
      expect(first.doGenerateCalls).toHaveLength(1);
      expect(last.doGenerateCalls).toHaveLength(2);
    });
  });
});
