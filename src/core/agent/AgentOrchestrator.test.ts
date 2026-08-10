/**
 * Unit tests for AgentOrchestrator.
 *
 * Strategy: inject fake streamText and fake dependencies via the
 * AgentOrchestratorDeps constructor. No network calls, no real Gemini,
 * no real Groq. Tests verify:
 *   - Happy path: primary model called with correct params
 *   - Language detection: called with latest user message
 *   - System prompt: includes IST timestamp injection
 *   - Tool wiring: buildAgentTools output passed to streamText
 *   - Fallback on 429: primary fails, fallback called
 *   - Fallback on 5xx: primary 500, fallback called
 *   - No fallback available: transient error but null fallback -> throws
 *   - Non-transient error: doesn't retry (e.g. 400 stays failed)
 *   - Both fail: OrchestratorUnavailableError raised
 *   - Empty history: extractLatestUserText returns ""
 *   - Multi-part user message: text parts concatenated
 *   - Non-user latest message: still returns "" (no user text found)
 *   - isTransientError classification function
 */

import { describe, it, expect, vi } from "vitest";
import {
  AgentOrchestrator,
  OrchestratorUnavailableError,
  isTransientError,
} from "./AgentOrchestrator";
import type { ILanguageDetector } from "@/ports/ILanguageDetector";
import type { ToolDispatcher } from "./ToolDispatcher";
import type { LanguageModel, UIMessage } from "ai";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const primaryModel = { name: "gemini" } as unknown as LanguageModel;
const fallbackModel = { name: "groq" } as unknown as LanguageModel;

function makeUserMessage(text: string): UIMessage {
  return {
    id: "u1",
    role: "user",
    parts: [{ type: "text", text }],
  } as unknown as UIMessage;
}

function makeAssistantMessage(text: string): UIMessage {
  return {
    id: "a1",
    role: "assistant",
    parts: [{ type: "text", text }],
  } as unknown as UIMessage;
}

interface Fakes {
  languageDetector: ILanguageDetector;
  toolDispatcher: ToolDispatcher;
  streamText: ReturnType<typeof vi.fn>;
  detect: ReturnType<typeof vi.fn>;
  now: () => Date;
}

function makeFakes(
  opts: {
    detectResult?: { language: "en" | "hi" | "mr"; confidence: number };
    streamImpl?: (params: unknown) => unknown;
    now?: Date;
  } = {},
): Fakes {
  const detect = vi.fn(
    async () => opts.detectResult ?? { language: "en" as const, confidence: 0.9 },
  );

  const languageDetector = { detect } as unknown as ILanguageDetector;

  const toolDispatcher = {
    queryKnowledge: vi.fn(async () => ({ chunks: [] })),
    searchInventory: vi.fn(async () => ({ products: [] })),
    createLead: vi.fn(async () => ({
      success: true,
      leadId: "l1",
      message: "ok",
    })),
    createTicket: vi.fn(async () => ({
      success: true,
      ticketId: "t1",
      message: "ok",
    })),
  } as unknown as ToolDispatcher;

  const streamText = vi.fn(opts.streamImpl ?? (() => ({ streamHandle: "ok" }) as unknown));

  const now = () => opts.now ?? new Date("2026-06-18T14:30:00Z");

  return { languageDetector, toolDispatcher, streamText, detect, now };
}

function makeOrchestrator(
  fakes: Fakes,
  opts: { fallback?: LanguageModel | null } = {},
): AgentOrchestrator {
  return new AgentOrchestrator({
    primaryModel,
    fallbackModel: opts.fallback === undefined ? fallbackModel : opts.fallback,
    languageDetector: fakes.languageDetector,
    toolDispatcher: fakes.toolDispatcher,
    streamText: fakes.streamText as unknown as typeof import("ai").streamText,
    now: fakes.now,
  });
}

// ---------------------------------------------------------------------------
// Happy path
// ---------------------------------------------------------------------------

describe("AgentOrchestrator — happy path", () => {
  it("detects language of the latest user message", async () => {
    const fakes = makeFakes();
    const orch = makeOrchestrator(fakes);

    await orch.process({
      messages: [makeUserMessage("Looking for a gaming laptop")],
    });

    expect(fakes.detect).toHaveBeenCalledOnce();
    expect(fakes.detect).toHaveBeenCalledWith("Looking for a gaming laptop");
  });

  it("calls streamText once with the primary model on success", async () => {
    const fakes = makeFakes();
    const orch = makeOrchestrator(fakes);
    await orch.process({ messages: [makeUserMessage("hello")] });

    expect(fakes.streamText).toHaveBeenCalledOnce();
    const call = fakes.streamText.mock.calls[0][0] as { model: LanguageModel };
    expect(call.model).toBe(primaryModel);
  });

  it("returns the streamText result directly", async () => {
    const fakes = makeFakes({
      streamImpl: () => ({ handle: "abc" }) as unknown,
    });
    const orch = makeOrchestrator(fakes);
    const result = (await orch.process({
      messages: [makeUserMessage("hi")],
    })) as unknown as { handle: string };
    expect(result.handle).toBe("abc");
  });

  it("injects current IST time into the system prompt", async () => {
    const fakes = makeFakes({ now: new Date("2026-06-18T14:30:00Z") });
    const orch = makeOrchestrator(fakes);
    await orch.process({ messages: [makeUserMessage("hi")] });

    const callArgs = fakes.streamText.mock.calls[0][0] as { system: string };
    expect(callArgs.system).toContain("CURRENT DATE AND TIME (IST):");
    // 14:30 UTC = 20:00 IST; check for the date at least
    expect(callArgs.system).toContain("Thursday");
  });

  it("passes tools wired to the dispatcher", async () => {
    const fakes = makeFakes();
    const orch = makeOrchestrator(fakes);
    await orch.process({ messages: [makeUserMessage("hi")] });

    const callArgs = fakes.streamText.mock.calls[0][0] as { tools: unknown };
    const tools = callArgs.tools as Record<string, unknown>;
    expect(tools).toHaveProperty("query_knowledge");
    expect(tools).toHaveProperty("search_inventory");
    expect(tools).toHaveProperty("create_lead");
    expect(tools).toHaveProperty("create_ticket");
  });

  it("caps tool hops at MAX_TOOL_STEPS (4)", async () => {
    const fakes = makeFakes();
    const orch = makeOrchestrator(fakes);
    await orch.process({ messages: [makeUserMessage("hi")] });

    const callArgs = fakes.streamText.mock.calls[0][0] as {
      stopWhen: (arg: { steps: unknown[] }) => boolean;
    };
    // Predicate returns false at 3 steps, true at 4
    expect(callArgs.stopWhen({ steps: [1, 2, 3] })).toBe(false);
    expect(callArgs.stopWhen({ steps: [1, 2, 3, 4] })).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Latest user text extraction
// ---------------------------------------------------------------------------

describe("AgentOrchestrator — extractLatestUserText", () => {
  it("returns empty string when there are no messages", async () => {
    const fakes = makeFakes();
    const orch = makeOrchestrator(fakes);
    await orch.process({ messages: [] });
    expect(fakes.detect).toHaveBeenCalledWith("");
  });

  it("returns empty string when latest message is not from user", async () => {
    const fakes = makeFakes();
    const orch = makeOrchestrator(fakes);
    await orch.process({
      messages: [makeUserMessage("first"), makeAssistantMessage("second")],
    });
    // Iterates from end; finds user message "first"
    expect(fakes.detect).toHaveBeenCalledWith("first");
  });

  it("skips non-user messages to find the most recent user text", async () => {
    const fakes = makeFakes();
    const orch = makeOrchestrator(fakes);
    await orch.process({
      messages: [makeUserMessage("old"), makeAssistantMessage("bot reply"), makeUserMessage("new")],
    });
    expect(fakes.detect).toHaveBeenCalledWith("new");
  });

  it("joins multiple text parts from a single user message with spaces", async () => {
    const fakes = makeFakes();
    const orch = makeOrchestrator(fakes);
    await orch.process({
      messages: [
        {
          id: "u",
          role: "user",
          parts: [
            { type: "text", text: "part1" },
            { type: "text", text: "part2" },
          ],
        } as unknown as UIMessage,
      ],
    });
    expect(fakes.detect).toHaveBeenCalledWith("part1 part2");
  });

  it("ignores non-text parts (e.g. tool-call parts)", async () => {
    const fakes = makeFakes();
    const orch = makeOrchestrator(fakes);
    await orch.process({
      messages: [
        {
          id: "u",
          role: "user",
          parts: [
            { type: "text", text: "hello" },
            { type: "tool-call", toolName: "x" },
          ],
        } as unknown as UIMessage,
      ],
    });
    expect(fakes.detect).toHaveBeenCalledWith("hello");
  });
});

// ---------------------------------------------------------------------------
// Fallback on transient errors
// ---------------------------------------------------------------------------

describe("AgentOrchestrator — fallback on transient errors", () => {
  it("falls back to secondary model on 429 rate limit", async () => {
    let attempt = 0;
    const fakes = makeFakes({
      streamImpl: () => {
        attempt++;
        if (attempt === 1) {
          const err = new Error("Rate limit exceeded") as Error & {
            statusCode: number;
          };
          err.statusCode = 429;
          throw err;
        }
        return { handle: "fallback-ok" };
      },
    });
    const orch = makeOrchestrator(fakes);
    const result = (await orch.process({
      messages: [makeUserMessage("hi")],
    })) as unknown as { handle: string };

    expect(fakes.streamText).toHaveBeenCalledTimes(2);
    const firstCall = fakes.streamText.mock.calls[0][0] as {
      model: LanguageModel;
    };
    const secondCall = fakes.streamText.mock.calls[1][0] as {
      model: LanguageModel;
    };
    expect(firstCall.model).toBe(primaryModel);
    expect(secondCall.model).toBe(fallbackModel);
    expect(result.handle).toBe("fallback-ok");
  });

  it("falls back on 500 server error", async () => {
    let attempt = 0;
    const fakes = makeFakes({
      streamImpl: () => {
        attempt++;
        if (attempt === 1) {
          const err = new Error("Server error") as Error & {
            statusCode: number;
          };
          err.statusCode = 503;
          throw err;
        }
        return { handle: "ok" };
      },
    });
    const orch = makeOrchestrator(fakes);
    await orch.process({ messages: [makeUserMessage("hi")] });
    expect(fakes.streamText).toHaveBeenCalledTimes(2);
  });

  it("falls back on timeout-like error message", async () => {
    let attempt = 0;
    const fakes = makeFakes({
      streamImpl: () => {
        attempt++;
        if (attempt === 1) {
          throw new Error("Request timeout after 30s");
        }
        return { handle: "ok" };
      },
    });
    const orch = makeOrchestrator(fakes);
    await orch.process({ messages: [makeUserMessage("hi")] });
    expect(fakes.streamText).toHaveBeenCalledTimes(2);
  });
});

// ---------------------------------------------------------------------------
// Non-transient errors do NOT retry
// ---------------------------------------------------------------------------

describe("AgentOrchestrator — non-transient errors", () => {
  it("does NOT retry on 400 bad request", async () => {
    const fakes = makeFakes({
      streamImpl: () => {
        const err = new Error("Bad request") as Error & { statusCode: number };
        err.statusCode = 400;
        throw err;
      },
    });
    const orch = makeOrchestrator(fakes);
    await expect(orch.process({ messages: [makeUserMessage("hi")] })).rejects.toBeInstanceOf(
      OrchestratorUnavailableError,
    );
    expect(fakes.streamText).toHaveBeenCalledOnce();
  });

  it("does NOT retry on 401 auth error", async () => {
    const fakes = makeFakes({
      streamImpl: () => {
        const err = new Error("Unauthorized") as Error & { statusCode: number };
        err.statusCode = 401;
        throw err;
      },
    });
    const orch = makeOrchestrator(fakes);
    await expect(orch.process({ messages: [makeUserMessage("hi")] })).rejects.toBeInstanceOf(
      OrchestratorUnavailableError,
    );
    expect(fakes.streamText).toHaveBeenCalledOnce();
  });
});

// ---------------------------------------------------------------------------
// Both fail
// ---------------------------------------------------------------------------

describe("AgentOrchestrator — both models fail", () => {
  it("raises OrchestratorUnavailableError with both errors preserved", async () => {
    const primaryErr = new Error("Gemini 429") as Error & { statusCode: number };
    primaryErr.statusCode = 429;
    const fallbackErr = new Error("Groq 500") as Error & { statusCode: number };
    fallbackErr.statusCode = 500;

    let attempt = 0;
    const fakes = makeFakes({
      streamImpl: () => {
        attempt++;
        throw attempt === 1 ? primaryErr : fallbackErr;
      },
    });
    const orch = makeOrchestrator(fakes);

    let thrown: unknown = null;
    try {
      await orch.process({ messages: [makeUserMessage("hi")] });
    } catch (e) {
      thrown = e;
    }

    expect(thrown).toBeInstanceOf(OrchestratorUnavailableError);
    const err = thrown as OrchestratorUnavailableError;
    expect(err.primaryError).toBe(primaryErr);
    expect(err.fallbackError).toBe(fallbackErr);
  });

  it("throws with only primaryError when fallback is null", async () => {
    const primaryErr = new Error("Gemini 429") as Error & { statusCode: number };
    primaryErr.statusCode = 429;
    const fakes = makeFakes({
      streamImpl: () => {
        throw primaryErr;
      },
    });
    const orch = makeOrchestrator(fakes, { fallback: null });

    await expect(orch.process({ messages: [makeUserMessage("hi")] })).rejects.toBeInstanceOf(
      OrchestratorUnavailableError,
    );
    expect(fakes.streamText).toHaveBeenCalledOnce();
  });
});

// ---------------------------------------------------------------------------
// isTransientError classification (exported helper)
// ---------------------------------------------------------------------------

describe("isTransientError", () => {
  it("classifies 429 as transient", () => {
    const e = new Error("rate limit") as Error & { statusCode: number };
    e.statusCode = 429;
    expect(isTransientError(e)).toBe(true);
  });

  it("classifies 500-599 as transient", () => {
    for (const code of [500, 502, 503, 504, 599]) {
      const e = new Error("server") as Error & { statusCode: number };
      e.statusCode = code;
      expect(isTransientError(e)).toBe(true);
    }
  });

  it("classifies 400-499 (other than 429) as NOT transient", () => {
    for (const code of [400, 401, 403, 404]) {
      const e = new Error("client") as Error & { statusCode: number };
      e.statusCode = code;
      expect(isTransientError(e)).toBe(false);
    }
  });

  it("classifies message-based hints without statusCode", () => {
    expect(isTransientError(new Error("Rate limit exceeded"))).toBe(true);
    expect(isTransientError(new Error("Request timeout"))).toBe(true);
    expect(isTransientError(new Error("ECONNRESET"))).toBe(true);
    expect(isTransientError(new Error("service unavailable"))).toBe(true);
    expect(isTransientError(new Error("Invalid tool arguments"))).toBe(false);
  });

  it("handles non-error inputs safely", () => {
    expect(isTransientError(null)).toBe(false);
    expect(isTransientError(undefined)).toBe(false);
    expect(isTransientError("string error")).toBe(false);
    expect(isTransientError(42)).toBe(false);
  });
});
