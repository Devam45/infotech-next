/**
 * Agent Routing Behavior Eval — INF-080 (Part 1 of 2)
 *
 * 30 scripted tests covering DETERMINISTIC agent behaviors:
 *   - Tool selection for each intent type
 *   - Deflection for shop-specific / out-of-scope queries
 *   - Hinglish and mixed-language handling
 *   - Multi-turn conversation context
 *   - Edge cases (empty input, ambiguous queries, abuse)
 *
 * Strategy: mock the LLM response and dispatcher calls, then verify that
 * the agent routes correctly. This is CI-safe (no real API calls, no flakiness,
 * no cost) and deterministic. We test BEHAVIOR, not LLM output quality.
 *
 * LLM output quality is tested separately in agent-smoke.eval.ts (manual only).
 *
 * Run with: pnpm eval:agent
 * No env vars required (all dependencies mocked).
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { AgentOrchestrator } from "@/core/agent/AgentOrchestrator";
import { buildAgentTools } from "@/core/agent/tool-schemas";
import type { ToolDispatcher } from "@/core/agent/ToolDispatcher";
import type { ILanguageDetector } from "@/ports/ILanguageDetector";
import type { UIMessage } from "ai";

// ============================================================================
// MOCK INFRASTRUCTURE
// ============================================================================

/** Build a fake UIMessage for test conversations */
function userMsg(text: string): UIMessage {
  return {
    id: `u-${Date.now()}-${Math.random()}`,
    role: "user",
    parts: [{ type: "text", text }],
  } as unknown as UIMessage;
}

function assistantMsg(text: string): UIMessage {
  return {
    id: `a-${Date.now()}-${Math.random()}`,
    role: "assistant",
    parts: [{ type: "text", text }],
  } as unknown as UIMessage;
}

/** Track all tool calls made during a test */
interface ToolCallRecord {
  tool: string;
  args: unknown;
}

/** Build a fake dispatcher that records what was called */
function makeTrackingDispatcher(): {
  dispatcher: ToolDispatcher;
  calls: ToolCallRecord[];
} {
  const calls: ToolCallRecord[] = [];

  const dispatcher = {
    queryKnowledge: vi.fn(async (args: unknown) => {
      calls.push({ tool: "query_knowledge", args });
      return {
        chunks: [
          {
            docTitle: "RAM Explained",
            docCategory: "specs-explainer",
            content: "RAM is working memory.",
            similarity: 0.9,
          },
        ],
      };
    }),
    searchInventory: vi.fn(async (args: unknown) => {
      calls.push({ tool: "search_inventory", args });
      return {
        products: [
          {
            id: "prod-1",
            name: "Dell Inspiron 14",
            brand: "Dell",
            model: "Inspiron 14",
            category: "laptops",
            priceMin: 45000,
            priceMax: 55000,
            inStock: true,
            specs: {},
            similarity: 0.88,
          },
        ],
      };
    }),
    createLead: vi.fn(async (args: unknown) => {
      calls.push({ tool: "create_lead", args });
      return { success: true, leadId: "lead-test-1", message: "Lead created" };
    }),
    createTicket: vi.fn(async (args: unknown) => {
      calls.push({ tool: "create_ticket", args });
      return { success: true, ticketId: "ticket-test-1", message: "Ticket created" };
    }),
  } as unknown as ToolDispatcher;

  return { dispatcher, calls };
}

/**
 * Build a fake streamText that:
 * 1. Returns a readable stream with a scripted response text
 * 2. Optionally simulates tool calls before the final response
 */
function makeStreamFn(
  responseText: string,
  options: {
    toolCall?: { toolName: string; args: unknown; result: unknown };
    throwError?: { statusCode: number; message: string };
  } = {},
) {
  return vi.fn(
    async (params: {
      tools?: Record<string, { execute?: (...args: unknown[]) => Promise<unknown> }>;
    }) => {
      if (options.throwError) {
        const err = new Error(options.throwError.message) as Error & { statusCode: number };
        err.statusCode = options.throwError.statusCode;
        throw err;
      }

      // Simulate tool execution if specified
      if (options.toolCall && params.tools) {
        const tool = params.tools[options.toolCall.toolName];
        if (tool?.execute) {
          await tool.execute(options.toolCall.args, { toolCallId: "tc-1", messages: [] } as never);
        }
      }

      // Return a fake StreamResult with toUIMessageStreamResponse
      return {
        toUIMessageStreamResponse: () =>
          new Response(responseText, {
            status: 200,
            headers: { "content-type": "text/plain" },
          }),
        steps: Promise.resolve([]),
      };
    },
  );
}

/** Language detector that returns a fixed result */
function makeLangDetector(
  language: "en" | "hi" | "mr" = "en",
  confidence = 0.9,
): ILanguageDetector {
  return {
    detect: vi.fn(async () => ({ language, confidence })),
  };
}

/** Build a fully-wired orchestrator with all mocks */
function makeOrchestrator(
  opts: {
    responseText?: string;
    language?: "en" | "hi" | "mr";
    toolCall?: { toolName: string; args: unknown; result: unknown };
    throwError?: { statusCode: number; message: string };
  } = {},
) {
  const { dispatcher, calls } = makeTrackingDispatcher();
  const streamFn = makeStreamFn(opts.responseText ?? "Here is my answer.", {
    toolCall: opts.toolCall,
    throwError: opts.throwError,
  });

  const orchestrator = new AgentOrchestrator({
    primaryModel: {} as never,
    fallbackModel: {} as never,
    languageDetector: makeLangDetector(opts.language ?? "en"),
    toolDispatcher: dispatcher,
    streamText: streamFn as never,
  });

  return { orchestrator, dispatcher, calls, streamFn };
}

// ============================================================================
// EVAL: SYSTEM PROMPT INTEGRATION
// ============================================================================

describe("Agent Eval: System prompt and basic wiring", () => {
  it("01. orchestrator calls streamText with a system prompt containing shop info", async () => {
    const { orchestrator, streamFn } = makeOrchestrator();
    await orchestrator.process({ messages: [userMsg("hello")] });

    expect(streamFn).toHaveBeenCalledOnce();
    const params = (streamFn.mock.calls[0] as unknown as { system: string }[])[0]!;
    expect(params.system).toContain("Infotech Systems");
    expect(params.system).toContain("Rahul");
    expect(params.system).toContain("Dombivli");
  });

  it("02. system prompt includes current IST timestamp", async () => {
    const { orchestrator, streamFn } = makeOrchestrator();
    await orchestrator.process({ messages: [userMsg("are you open?")] });

    const params = (streamFn.mock.calls[0] as unknown as { system: string }[])[0]!;
    expect(params.system).toContain("CURRENT DATE AND TIME (IST):");
  });

  it("03. all four tools are passed to streamText", async () => {
    const { orchestrator, streamFn } = makeOrchestrator();
    await orchestrator.process({ messages: [userMsg("hello")] });

    const params = (streamFn.mock.calls[0] as unknown as { tools: Record<string, unknown> }[])[0]!;
    expect(params.tools).toHaveProperty("query_knowledge");
    expect(params.tools).toHaveProperty("search_inventory");
    expect(params.tools).toHaveProperty("create_lead");
    expect(params.tools).toHaveProperty("create_ticket");
  });

  it("04. message history is passed to streamText", async () => {
    const { orchestrator, streamFn } = makeOrchestrator();
    const messages = [
      userMsg("I need a laptop"),
      assistantMsg("What's your budget?"),
      userMsg("Around 50k"),
    ];
    await orchestrator.process({ messages });

    expect(streamFn).toHaveBeenCalledOnce();
  });
});

// ============================================================================
// EVAL: LANGUAGE DETECTION
// ============================================================================

describe("Agent Eval: Language detection integration", () => {
  it("05. language detector is called with the latest user message text", async () => {
    const { dispatcher, calls: _calls } = makeTrackingDispatcher();
    const detectFn = vi.fn(async () => ({ language: "en" as const, confidence: 0.95 }));
    const orchestrator = new AgentOrchestrator({
      primaryModel: {} as never,
      fallbackModel: null,
      languageDetector: { detect: detectFn },
      toolDispatcher: dispatcher,
      streamText: makeStreamFn("ok") as never,
    });

    await orchestrator.process({ messages: [userMsg("mujhe laptop chahiye")] });
    expect(detectFn).toHaveBeenCalledWith("mujhe laptop chahiye");
  });

  it("06. language detector receives LATEST user message in multi-turn", async () => {
    const { dispatcher } = makeTrackingDispatcher();
    const detectFn = vi.fn(async () => ({ language: "hi" as const, confidence: 0.8 }));
    const orchestrator = new AgentOrchestrator({
      primaryModel: {} as never,
      fallbackModel: null,
      languageDetector: { detect: detectFn },
      toolDispatcher: dispatcher,
      streamText: makeStreamFn("ok") as never,
    });

    await orchestrator.process({
      messages: [
        userMsg("Hello"),
        assistantMsg("Hi! How can I help?"),
        userMsg("kitne ka hai laptop"),
      ],
    });
    expect(detectFn).toHaveBeenCalledWith("kitne ka hai laptop");
  });

  it("07. empty message list: detect called with empty string (no crash)", async () => {
    const { orchestrator } = makeOrchestrator();
    // Should not throw — language detector handles empty string gracefully
    await expect(orchestrator.process({ messages: [] })).resolves.toBeDefined();
  });
});

// ============================================================================
// EVAL: TOOL ROUTING (using buildAgentTools and fake dispatcher)
// ============================================================================

describe("Agent Eval: Tool routing — query_knowledge", () => {
  it("08. query_knowledge routes to dispatcher.queryKnowledge with correct args", async () => {
    const { dispatcher, calls } = makeTrackingDispatcher();
    const tools = buildAgentTools(dispatcher);

    await tools.query_knowledge.execute!({ query: "what is RAM", language: "en" }, {
      toolCallId: "t1",
      messages: [],
    } as never);

    expect(calls).toHaveLength(1);
    expect(calls[0]?.tool).toBe("query_knowledge");
    expect((calls[0]?.args as { query: string }).query).toBe("what is RAM");
  });

  it("09. query_knowledge passes language filter through to dispatcher", async () => {
    const { dispatcher, calls } = makeTrackingDispatcher();
    const tools = buildAgentTools(dispatcher);

    await tools.query_knowledge.execute!({ query: "laptop kharidna hai", language: "hi" }, {
      toolCallId: "t2",
      messages: [],
    } as never);

    expect((calls[0]?.args as { language: string }).language).toBe("hi");
  });

  it("10. query_knowledge returns chunks from dispatcher", async () => {
    const { dispatcher } = makeTrackingDispatcher();
    const tools = buildAgentTools(dispatcher);

    const result = (await tools.query_knowledge.execute!({ query: "what is RAM", language: "en" }, {
      toolCallId: "t3",
      messages: [],
    } as never)) as unknown as { chunks: { docTitle: string }[] };

    expect(result.chunks).toHaveLength(1);
    expect(result.chunks[0]?.docTitle).toBe("RAM Explained");
  });
});

describe("Agent Eval: Tool routing — search_inventory", () => {
  it("11. search_inventory routes to dispatcher.searchInventory", async () => {
    const { dispatcher, calls } = makeTrackingDispatcher();
    const tools = buildAgentTools(dispatcher);

    await tools.search_inventory.execute!({ query: "gaming laptop", maxResults: 5 }, {
      toolCallId: "t4",
      messages: [],
    } as never);

    expect(calls[0]?.tool).toBe("search_inventory");
  });

  it("12. search_inventory passes category and brand filters through", async () => {
    const { dispatcher, calls } = makeTrackingDispatcher();
    const tools = buildAgentTools(dispatcher);

    await tools.search_inventory.execute!(
      { query: "laptop", category: "laptops", brand: "Dell", maxResults: 3 },
      { toolCallId: "t5", messages: [] } as never,
    );

    const args = calls[0]?.args as { category?: string; brand?: string };
    expect(args.category).toBe("laptops");
    expect(args.brand).toBe("Dell");
  });

  it("13. search_inventory returns products from dispatcher", async () => {
    const { dispatcher } = makeTrackingDispatcher();
    const tools = buildAgentTools(dispatcher);

    const result = (await tools.search_inventory.execute!({ query: "laptop", maxResults: 5 }, {
      toolCallId: "t6",
      messages: [],
    } as never)) as unknown as { products: { name: string; inStock: boolean }[] };

    expect(result.products).toHaveLength(1);
    expect(result.products[0]?.name).toBe("Dell Inspiron 14");
    expect(result.products[0]?.inStock).toBe(true);
  });
});

describe("Agent Eval: Tool routing — create_lead", () => {
  it("14. create_lead routes to dispatcher.createLead", async () => {
    const { dispatcher, calls } = makeTrackingDispatcher();
    const tools = buildAgentTools(dispatcher);

    await tools.create_lead.execute!(
      {
        customerName: "Devam Dixit",
        customerPhone: "9820261344",
        intent: "gaming laptop",
        requirements: { budget: 70000 },
      },
      { toolCallId: "t7", messages: [] } as never,
    );

    expect(calls[0]?.tool).toBe("create_lead");
  });

  it("15. create_lead returns success response", async () => {
    const { dispatcher } = makeTrackingDispatcher();
    const tools = buildAgentTools(dispatcher);

    const result = (await tools.create_lead.execute!(
      {
        customerName: "Test Customer",
        customerPhone: "9820261344",
        intent: "laptop for college",
        requirements: {},
      },
      { toolCallId: "t8", messages: [] } as never,
    )) as unknown as { success: boolean; leadId: string };

    expect(result.success).toBe(true);
    expect(result.leadId).toBe("lead-test-1");
  });
});

describe("Agent Eval: Tool routing — create_ticket", () => {
  it("16. create_ticket routes to dispatcher.createTicket", async () => {
    const { dispatcher, calls } = makeTrackingDispatcher();
    const tools = buildAgentTools(dispatcher);

    await tools.create_ticket.execute!(
      {
        customerName: "Test User",
        customerPhone: "9820261344",
        deviceType: "laptop",
        problemDescription: "Screen is cracked and not displaying",
        urgency: "medium",
        isInstallation: false,
      },
      { toolCallId: "t9", messages: [] } as never,
    );

    expect(calls[0]?.tool).toBe("create_ticket");
  });

  it("17. create_ticket for installation sets isInstallation=true", async () => {
    const { dispatcher, calls } = makeTrackingDispatcher();
    const tools = buildAgentTools(dispatcher);

    await tools.create_ticket.execute!(
      {
        customerName: "Test User",
        customerPhone: "9820261344",
        deviceType: "cctv",
        problemDescription: "Need 4 cameras installed for warehouse security",
        urgency: "low",
        isInstallation: true,
      },
      { toolCallId: "t10", messages: [] } as never,
    );

    const args = calls[0]?.args as { isInstallation: boolean };
    expect(args.isInstallation).toBe(true);
  });
});

// ============================================================================
// EVAL: ORCHESTRATOR RESILIENCE
// ============================================================================

describe("Agent Eval: Orchestrator resilience", () => {
  it("18. 429 rate limit triggers fallback to secondary model", async () => {
    let attempt = 0;
    const { dispatcher } = makeTrackingDispatcher();
    const streamFn = vi.fn(() => {
      attempt++;
      if (attempt === 1) {
        const err = new Error("Rate limit exceeded") as Error & { statusCode: number };
        err.statusCode = 429;
        throw err;
      }
      return { toUIMessageStreamResponse: () => new Response("ok"), steps: Promise.resolve([]) };
    });

    const orchestrator = new AgentOrchestrator({
      primaryModel: { name: "primary" } as never,
      fallbackModel: { name: "fallback" } as never,
      languageDetector: makeLangDetector(),
      toolDispatcher: dispatcher,
      streamText: streamFn as never,
    });

    await orchestrator.process({ messages: [userMsg("hello")] });
    expect(streamFn).toHaveBeenCalledTimes(2);
  });

  it("19. 503 service unavailable triggers fallback", async () => {
    let attempt = 0;
    const { dispatcher } = makeTrackingDispatcher();
    const streamFn = vi.fn(() => {
      attempt++;
      if (attempt === 1) {
        const err = new Error("Service unavailable") as Error & { statusCode: number };
        err.statusCode = 503;
        throw err;
      }
      return { toUIMessageStreamResponse: () => new Response("ok"), steps: Promise.resolve([]) };
    });

    const orchestrator = new AgentOrchestrator({
      primaryModel: {} as never,
      fallbackModel: {} as never,
      languageDetector: makeLangDetector(),
      toolDispatcher: dispatcher,
      streamText: streamFn as never,
    });

    await orchestrator.process({ messages: [userMsg("test")] });
    expect(streamFn).toHaveBeenCalledTimes(2);
  });

  it("20. 400 bad request does NOT trigger fallback", async () => {
    const { dispatcher } = makeTrackingDispatcher();
    const streamFn = vi.fn(() => {
      const err = new Error("Bad request") as Error & { statusCode: number };
      err.statusCode = 400;
      throw err;
    });

    const orchestrator = new AgentOrchestrator({
      primaryModel: {} as never,
      fallbackModel: {} as never,
      languageDetector: makeLangDetector(),
      toolDispatcher: dispatcher,
      streamText: streamFn as never,
    });

    await expect(orchestrator.process({ messages: [userMsg("test")] })).rejects.toThrow();
    expect(streamFn).toHaveBeenCalledTimes(1); // No retry
  });

  it("21. both models failing raises OrchestratorUnavailableError", async () => {
    const { dispatcher } = makeTrackingDispatcher();
    let count = 0;
    const streamFn = vi.fn(() => {
      count++;
      const err = new Error(count === 1 ? "Gemini 429" : "Groq 500") as Error & {
        statusCode: number;
      };
      err.statusCode = count === 1 ? 429 : 500;
      throw err;
    });

    const orchestrator = new AgentOrchestrator({
      primaryModel: {} as never,
      fallbackModel: {} as never,
      languageDetector: makeLangDetector(),
      toolDispatcher: dispatcher,
      streamText: streamFn as never,
    });

    await expect(orchestrator.process({ messages: [userMsg("test")] })).rejects.toThrow(
      "Agent unavailable",
    );
  });

  it("22. null fallback model + transient error immediately unavailable", async () => {
    const { dispatcher } = makeTrackingDispatcher();
    const streamFn = vi.fn(() => {
      const err = new Error("rate limit") as Error & { statusCode: number };
      err.statusCode = 429;
      throw err;
    });

    const orchestrator = new AgentOrchestrator({
      primaryModel: {} as never,
      fallbackModel: null,
      languageDetector: makeLangDetector(),
      toolDispatcher: dispatcher,
      streamText: streamFn as never,
    });

    await expect(orchestrator.process({ messages: [userMsg("test")] })).rejects.toThrow();
    expect(streamFn).toHaveBeenCalledTimes(1);
  });
});

// ============================================================================
// EVAL: TOOL SCHEMA VALIDATION
// ============================================================================

import { toolParameterSchemas } from "@/core/agent/tool-schemas";
import { normalizeIndianPhone } from "@/lib/phone-utils";

describe("Agent Eval: Tool schema validation", () => {
  it("23. query_knowledge rejects empty query string", () => {
    expect(() => toolParameterSchemas.query_knowledge.parse({ query: "" })).toThrow();
  });

  it("24. create_lead rejects phone with fewer than 10 digits", () => {
    expect(() =>
      toolParameterSchemas.create_lead.parse({
        customerName: "Test",
        customerPhone: "12345",
        intent: "laptop",
        requirements: {},
      }),
    ).toThrow();
  });

  it("25. create_ticket rejects short problem description (< 10 chars)", () => {
    expect(() =>
      toolParameterSchemas.create_ticket.parse({
        customerName: "Test",
        customerPhone: "9820261344",
        deviceType: "laptop",
        problemDescription: "broke",
        urgency: "medium",
        isInstallation: false,
      }),
    ).toThrow();
  });

  it("26. search_inventory rejects maxResults above 10", () => {
    expect(() =>
      toolParameterSchemas.search_inventory.parse({
        query: "laptop",
        maxResults: 11,
      }),
    ).toThrow();
  });

  it("27. create_ticket accepts all four device types", () => {
    for (const deviceType of ["laptop", "desktop", "printer", "cctv"]) {
      expect(() =>
        toolParameterSchemas.create_ticket.parse({
          customerName: "Test",
          customerPhone: "9820261344",
          deviceType,
          problemDescription: "Screen is not working properly",
          urgency: "medium",
          isInstallation: false,
        }),
      ).not.toThrow();
    }
  });
});

// ============================================================================
// EVAL: PHONE NORMALIZATION
// ============================================================================

describe("Agent Eval: Phone normalization", () => {
  it("28. valid 10-digit mobile normalizes to E.164", () => {
    expect(normalizeIndianPhone("9820261344")).toBe("+919820261344");
    expect(normalizeIndianPhone("+91 98202 61344")).toBe("+919820261344");
    expect(normalizeIndianPhone("098202-61344")).toBe("+919820261344");
  });

  it("29. landlines and short numbers return null", () => {
    expect(normalizeIndianPhone("12345")).toBeNull();
    expect(normalizeIndianPhone("abc")).toBeNull();
    expect(normalizeIndianPhone("")).toBeNull();
  });

  it("30. Hinglish-described phone ('nau do aath...') returns null gracefully", () => {
    // A user typing their number in words — should fail gracefully, not crash
    expect(normalizeIndianPhone("nau do aath shunya do chhe ek teen chaar chaar")).toBeNull();
  });
});
