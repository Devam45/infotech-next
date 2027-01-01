/**
 * Unit tests for the tool schemas (refactored in INF-075).
 *
 * Strategy: test the Zod parameter schemas directly, plus the
 * buildAgentTools factory. Uses a fake dispatcher to verify tool
 * wiring without needing real service instances.
 */

import { describe, it, expect, vi } from "vitest";
import { buildAgentTools, toolParameterSchemas, toolResultSchemas } from "./tool-schemas";

const CTX = { conversationId: "conv-1" };
import type { ToolDispatcher } from "./ToolDispatcher";

/**
 * Minimum options object we need to pass to tool.execute() calls in
 * tests. The AI SDK's real ToolExecutionOptions shape has evolved
 * across versions (v6 -> v7 added a required `context` field). Rather
 * than track the SDK's internal shape, we cast a minimal object with
 * just the fields we care about testing. Runtime code inside execute()
 * doesn't touch these fields in our dispatcher — they matter only to
 * the SDK's own tool-call orchestration, which we're mocking out here.
 */
function opts(toolCallId: string) {
  return { toolCallId, messages: [] } as unknown as Parameters<
    NonNullable<ReturnType<typeof buildAgentTools>["query_knowledge"]["execute"]>
  >[1];
}

// ---------------------------------------------------------------------------
// Fake dispatcher for wiring tests
// ---------------------------------------------------------------------------

function makeFakeDispatcher(): {
  dispatcher: ToolDispatcher;
  spies: {
    queryKnowledge: ReturnType<typeof vi.fn>;
    searchInventory: ReturnType<typeof vi.fn>;
    createLead: ReturnType<typeof vi.fn>;
    createTicket: ReturnType<typeof vi.fn>;
    checkRepairStatus: ReturnType<typeof vi.fn>;
  };
} {
  const spies = {
    queryKnowledge: vi.fn(async () => ({ chunks: [] })),
    searchInventory: vi.fn(async () => ({ products: [] })),
    createLead: vi.fn(async () => ({
      success: true,
      leadId: "lead-1",
      message: "ok",
    })),
    createTicket: vi.fn(async () => ({
      success: true,
      ticketId: "ticket-1",
      message: "ok",
    })),
    checkRepairStatus: vi.fn(async () => ({ found: false, reason: "no_match" })),
  };
  const dispatcher = spies as unknown as ToolDispatcher;
  return { dispatcher, spies };
}

// ---------------------------------------------------------------------------
// buildAgentTools registry shape
// ---------------------------------------------------------------------------

describe("buildAgentTools registry", () => {
  it("returns exactly six tools", () => {
    const { dispatcher } = makeFakeDispatcher();
    const tools = buildAgentTools(dispatcher, CTX);
    expect(Object.keys(tools)).toHaveLength(6);
  });

  it("uses the canonical snake_case tool names from the agent-design spec", () => {
    const { dispatcher } = makeFakeDispatcher();
    const tools = buildAgentTools(dispatcher, CTX);
    expect(tools).toHaveProperty("query_knowledge");
    expect(tools).toHaveProperty("search_inventory");
    expect(tools).toHaveProperty("ask_choices");
    expect(tools).toHaveProperty("create_lead");
    expect(tools).toHaveProperty("create_ticket");
    expect(tools).toHaveProperty("check_repair_status");
  });

  it("exposes parameter and result schemas under matching keys", () => {
    const { dispatcher } = makeFakeDispatcher();
    const toolKeys = Object.keys(buildAgentTools(dispatcher, CTX)).sort();
    const paramKeys = Object.keys(toolParameterSchemas).sort();
    const resultKeys = Object.keys(toolResultSchemas).sort();
    expect(paramKeys).toEqual(toolKeys);
    expect(resultKeys).toEqual(toolKeys);
  });
});

// ---------------------------------------------------------------------------
// Tool wiring: execute() reaches the dispatcher's method
// ---------------------------------------------------------------------------

describe("buildAgentTools tool wiring", () => {
  it("query_knowledge.execute calls dispatcher.queryKnowledge with the same args", async () => {
    const { dispatcher, spies } = makeFakeDispatcher();
    const tools = buildAgentTools(dispatcher, CTX);
    const args = { query: "what is RAM", language: "en" as const };
    await tools.query_knowledge.execute!(args, opts("t1"));
    expect(spies.queryKnowledge).toHaveBeenCalledWith(args, CTX);
  });

  it("search_inventory.execute calls dispatcher.searchInventory", async () => {
    const { dispatcher, spies } = makeFakeDispatcher();
    const tools = buildAgentTools(dispatcher, CTX);
    const args = { query: "laptop", maxResults: 5 };
    await tools.search_inventory.execute!(args, opts("t2"));
    expect(spies.searchInventory).toHaveBeenCalledWith(args, CTX);
  });

  it("create_lead.execute calls dispatcher.createLead", async () => {
    const { dispatcher, spies } = makeFakeDispatcher();
    const tools = buildAgentTools(dispatcher, CTX);
    const args = {
      customerName: "Test",
      customerPhone: "9820261344",
      intent: "gaming laptop",
      requirements: {},
    };
    await tools.create_lead.execute!(args, opts("t3"));
    expect(spies.createLead).toHaveBeenCalledWith(args, CTX);
  });

  it("create_ticket.execute calls dispatcher.createTicket", async () => {
    const { dispatcher, spies } = makeFakeDispatcher();
    const tools = buildAgentTools(dispatcher, CTX);
    const args = {
      customerName: "Test",
      customerPhone: "9820261344",
      deviceType: "laptop" as const,
      problemDescription: "Screen flickers randomly",
      urgency: "medium" as const,
      isInstallation: false,
    };
    await tools.create_ticket.execute!(args, opts("t4"));
    expect(spies.createTicket).toHaveBeenCalledWith(args, CTX);
  });

  it("check_repair_status.execute calls dispatcher.checkRepairStatus", async () => {
    const { dispatcher, spies } = makeFakeDispatcher();
    const tools = buildAgentTools(dispatcher, CTX);
    const args = { reference: "T-1A2B3C", customerPhone: "9820261344" };
    await tools.check_repair_status.execute!(args, opts("t5"));
    expect(spies.checkRepairStatus).toHaveBeenCalledWith(args, CTX);
  });

  it("gives the model a repair's status in plain words, so it can't repeat the code", async () => {
    const tools = buildAgentTools(makeFakeDispatcher().dispatcher, {
      ...CTX,
      shopPhone: "+919000000001",
    });
    const seen = async (output: unknown) =>
      JSON.stringify(
        await tools.check_repair_status.toModelOutput!({
          toolCallId: "t",
          input: { reference: "T-1A2B3C", customerPhone: "9820261344" },
          output,
        } as never),
      );
    const found = {
      found: true,
      reference: "T-1A2B3C",
      kind: "repair",
      deviceType: "laptop",
      requestedOn: "2026-12-10",
      updatedOn: "2026-12-12",
    };
    expect(await seen({ ...found, status: "in_progress" })).toContain("being worked on");
    expect(await seen({ ...found, status: "in_progress" })).not.toContain("in_progress");
    expect(await seen({ ...found, status: "in_progress" })).toContain("12 December 2026");
    // The shop's number sits next to "call": without it the model once gave the customer their own.
    expect(await seen({ ...found, status: "completed" })).toContain(
      "call the shop on +919000000001",
    );
    expect(await seen({ found: false, reason: "no_match" })).toContain("no_match");
  });

  it("tells the model in words when a product has no listed price, with the number to ask on", async () => {
    const tools = buildAgentTools(makeFakeDispatcher().dispatcher, {
      ...CTX,
      shopPhone: "+919000000001",
    });
    const seen = async (priceMin: number | null, priceMax: number | null) => {
      const out = (await tools.search_inventory.toModelOutput!({
        toolCallId: "t",
        input: { query: "laptop", maxResults: 3 },
        output: { products: [{ id: "p1", name: "HP Pavilion 15", priceMin, priceMax }] },
      } as never)) as unknown as {
        value: { priceNote?: string; products: Array<Record<string, unknown>> };
      };
      return { note: out.value.priceNote, ...out.value.products[0] } as Record<string, unknown>;
    };

    // A bare null once became "₹71,999 – ₹78,499" when a customer insisted.
    const unlisted = await seen(null, null);
    expect(unlisted.price).toBe("unknown, not even a range");
    expect(unlisted.note).toContain("+919000000001");
    // Told only what not to say, the model still opened with "these sit close to
    // your ₹60,000 budget"; told what to say first, it doesn't.
    expect(unlisted.note).toContain("begin by saying you can't tell which of these fit it");
    expect(unlisted).not.toHaveProperty("priceMin");
    expect(unlisted).not.toHaveProperty("priceMax");
    expect(unlisted.name).toBe("HP Pavilion 15");

    const listed = await seen(64000, 68000);
    expect(listed.price).toBe("₹64,000 – ₹68,000");
    expect(listed.note).toBeUndefined();
    // One known figure is never shown as an exact price (ADR-007).
    expect((await seen(64000, null)).price).toBe("around ₹64,000");
  });

  it("gives the model only what it needs of a guide or a product", async () => {
    const tools = buildAgentTools(makeFakeDispatcher().dispatcher, CTX);
    const seen = async (name: "query_knowledge" | "search_inventory", output: unknown) =>
      JSON.stringify(
        await tools[name].toModelOutput!({ toolCallId: "t", input: {}, output } as never),
      );
    const guide = await seen("query_knowledge", {
      chunks: [
        {
          docTitle: "RAM Explained",
          docCategory: "specs",
          language: "en",
          content: "8 GB is enough for…",
          similarity: 0.91,
        },
      ],
    });
    expect(guide).toContain("RAM Explained");
    expect(guide).toContain("8 GB is enough for…");
    expect(guide).not.toContain("0.91");

    const stock = await seen("search_inventory", {
      products: [
        {
          id: "p1",
          name: "HP Pavilion 15",
          priceMin: 1,
          priceMax: 2,
          imageUrl: "https://cdn.example/p1.jpg",
          url: "/inventory/p1",
          similarity: 0.83,
        },
      ],
    });
    // create_lead can name the product, so the id stays.
    expect(stock).toContain('"id":"p1"');
    expect(stock).not.toMatch(/cdn\.example|\/inventory\/p1|0\.83/);
  });

  it("sends the instructions for a result along with that result", async () => {
    const tools = buildAgentTools(makeFakeDispatcher().dispatcher, {
      ...CTX,
      owner: "Asha",
      shopPhone: "+919000000001",
    });
    const seen = async (name: "create_lead" | "create_ticket", output: unknown) =>
      JSON.stringify(
        await tools[name].toModelOutput!({ toolCallId: "t", input: {}, output } as never),
      );
    const saved = { success: true, reference: "T-1A2B3C", customerFirstName: "Priya" };
    expect(await seen("create_ticket", saved)).toMatch(/T-1A2B3C.*Asha will contact them.*status/);
    expect(await seen("create_lead", saved)).toContain("Asha will contact them");
    expect(await seen("create_lead", { success: false, reason: "invalid_phone" })).toContain(
      "10-digit",
    );
    expect(await seen("create_ticket", { success: false, reason: "save_failed" })).toContain(
      "+919000000001",
    );
  });

  it("passes dispatcher results through to the caller unchanged", async () => {
    const { dispatcher, spies } = makeFakeDispatcher();
    const dispatcherResult = {
      chunks: [
        {
          docTitle: "RAM Explained",
          docCategory: "specs",
          language: "en",
          content: "RAM is...",
          similarity: 0.9,
        },
      ],
    };
    spies.queryKnowledge.mockResolvedValueOnce(dispatcherResult);
    const tools = buildAgentTools(dispatcher, CTX);
    const result = await tools.query_knowledge.execute!(
      { query: "what is RAM", language: "en" as const },
      opts("t1"),
    );
    expect(result).toEqual(dispatcherResult);
  });
});

// ---------------------------------------------------------------------------
// query_knowledge parameters
// ---------------------------------------------------------------------------

describe("query_knowledge parameters", () => {
  const schema = toolParameterSchemas.query_knowledge;

  it("accepts a basic query with default language", () => {
    const result = schema.parse({ query: "what is RAM" });
    expect(result.query).toBe("what is RAM");
    expect(result.language).toBe("en");
  });

  it("accepts explicit hi and mr", () => {
    expect(schema.parse({ query: "x", language: "hi" }).language).toBe("hi");
    expect(schema.parse({ query: "x", language: "mr" }).language).toBe("mr");
  });

  it("rejects empty query", () => {
    expect(() => schema.parse({ query: "" })).toThrow();
  });

  it("rejects query over 500 chars", () => {
    expect(() => schema.parse({ query: "x".repeat(501) })).toThrow();
  });

  it("rejects invalid language", () => {
    expect(() => schema.parse({ query: "x", language: "fr" })).toThrow();
  });
});

// ---------------------------------------------------------------------------
// search_inventory parameters
// ---------------------------------------------------------------------------

describe("search_inventory parameters", () => {
  const schema = toolParameterSchemas.search_inventory;

  it("accepts minimal input with defaults", () => {
    const r = schema.parse({ query: "laptop" });
    expect(r.maxResults).toBe(5);
    expect(r.category).toBeUndefined();
    expect(r.brand).toBeUndefined();
  });

  it("accepts optional category and brand", () => {
    const r = schema.parse({
      query: "laptop",
      category: "laptops",
      brand: "Dell",
    });
    expect(r.category).toBe("laptops");
    expect(r.brand).toBe("Dell");
  });

  it("clamps maxResults to 1-10", () => {
    expect(() => schema.parse({ query: "x", maxResults: 0 })).toThrow();
    expect(() => schema.parse({ query: "x", maxResults: 11 })).toThrow();
  });
});

// ---------------------------------------------------------------------------
// create_lead parameters — phone validation
// ---------------------------------------------------------------------------

describe("ask_choices parameters", () => {
  const schema = toolParameterSchemas.ask_choices;
  const question = { question: "What will you use it for?", options: ["College", "Gaming"] };

  it("takes one to three questions with at least two answers each", () => {
    expect(schema.safeParse({ questions: [question] }).success).toBe(true);
    expect(schema.safeParse({ questions: [] }).success).toBe(false);
    expect(schema.safeParse({ questions: Array(4).fill(question) }).success).toBe(false);
    // Groq refuses the whole reply over one answer too many (2026-12-31).
    const five = { ...question, options: ["Dell", "HP", "Lenovo", "Acer", "Any"] };
    expect(schema.safeParse({ questions: [five] }).success).toBe(true);
    const one = { ...question, options: ["College"] };
    expect(schema.safeParse({ questions: [one] }).success).toBe(false);
  });
});

describe("create_lead parameters — phone validation", () => {
  const schema = toolParameterSchemas.create_lead;
  const base = {
    customerName: "Devam",
    intent: "gaming laptop",
  };

  const validFormats = [
    "+919820261344",
    "+91 98202 61344",
    "9820261344",
    "98202-61344",
    "919820261344",
  ];

  for (const phone of validFormats) {
    it(`accepts phone "${phone}"`, () => {
      expect(() => schema.parse({ ...base, customerPhone: phone })).not.toThrow();
    });
  }

  const invalidFormats = ["", "98202", "abc", "12", "I will call later"];

  for (const phone of invalidFormats) {
    it(`rejects phone "${phone}"`, () => {
      expect(() => schema.parse({ ...base, customerPhone: phone })).toThrow();
    });
  }
});

// ---------------------------------------------------------------------------
// create_lead parameters — fields and defaults
// ---------------------------------------------------------------------------

describe("create_lead parameters — fields", () => {
  const schema = toolParameterSchemas.create_lead;
  const base = {
    customerName: "Devam Dixit",
    customerPhone: "9820261344",
    intent: "gaming laptop",
  };

  it("defaults requirements to empty object", () => {
    const r = schema.parse(base);
    expect(r.requirements).toEqual({});
  });

  it("trims customer name whitespace", () => {
    const r = schema.parse({ ...base, customerName: "  Devam  " });
    expect(r.customerName).toBe("Devam");
  });

  it("rejects blank customerName after trim", () => {
    expect(() => schema.parse({ ...base, customerName: "   " })).toThrow();
  });

  it("rejects name > 100 chars", () => {
    expect(() => schema.parse({ ...base, customerName: "X".repeat(101) })).toThrow();
  });

  it("accepts a UUID suggestedProductId", () => {
    const uuid = "550e8400-e29b-41d4-a716-446655440000";
    const r = schema.parse({ ...base, suggestedProductId: uuid });
    expect(r.suggestedProductId).toBe(uuid);
  });

  it("rejects invalid UUID", () => {
    expect(() => schema.parse({ ...base, suggestedProductId: "not-a-uuid" })).toThrow();
  });

  it("rejects notes > 500 chars", () => {
    expect(() => schema.parse({ ...base, notes: "x".repeat(501) })).toThrow();
  });
});

// ---------------------------------------------------------------------------
// create_ticket parameters
// ---------------------------------------------------------------------------

describe("create_ticket parameters", () => {
  const schema = toolParameterSchemas.create_ticket;
  const base = {
    customerName: "Devam",
    customerPhone: "9820261344",
    deviceType: "laptop" as const,
    problemDescription: "Screen flickers randomly",
  };

  it("applies defaults for urgency and isInstallation", () => {
    const r = schema.parse(base);
    expect(r.urgency).toBe("medium");
    expect(r.isInstallation).toBe(false);
  });

  it("accepts all four device types", () => {
    for (const d of ["laptop", "desktop", "printer", "cctv"] as const) {
      expect(() => schema.parse({ ...base, deviceType: d })).not.toThrow();
    }
  });

  it("rejects invalid device type", () => {
    expect(() => schema.parse({ ...base, deviceType: "tablet" })).toThrow();
  });

  it("rejects short problem descriptions", () => {
    expect(() => schema.parse({ ...base, problemDescription: "broke" })).toThrow();
  });

  it("accepts all urgency levels", () => {
    for (const u of ["low", "medium", "high"] as const) {
      expect(schema.parse({ ...base, urgency: u }).urgency).toBe(u);
    }
  });
});

// ---------------------------------------------------------------------------
// Result schema shape checks
// ---------------------------------------------------------------------------

describe("result schemas", () => {
  it("query_knowledge result accepts chunks with their language", () => {
    expect(() =>
      toolResultSchemas.query_knowledge.parse({
        chunks: [
          { docTitle: "T", docCategory: "c", language: "hi", content: "b", similarity: 0.9 },
        ],
      }),
    ).not.toThrow();
  });

  it("search_inventory result accepts nullable price, image and condition fields", () => {
    expect(() =>
      toolResultSchemas.search_inventory.parse({
        products: [
          {
            id: "550e8400-e29b-41d4-a716-446655440000",
            name: "Generic",
            brand: null,
            model: null,
            category: "misc",
            condition: null,
            priceMin: null,
            priceMax: null,
            inStock: false,
            specs: {},
            imageUrl: null,
            url: "/inventory/550e8400-e29b-41d4-a716-446655440000",
            similarity: 0.5,
          },
        ],
      }),
    ).not.toThrow();
  });

  it("create_lead result is either a success with reference or a coded failure", () => {
    expect(
      toolResultSchemas.create_lead.parse({ success: false, reason: "invalid_phone" }).success,
    ).toBe(false);
    expect(
      toolResultSchemas.create_lead.parse({
        success: true,
        leadId: "550e8400-e29b-41d4-a716-446655440000",
        reference: "L-550E84",
        customerFirstName: "Asha",
      }).success,
    ).toBe(true);
  });

  it("capture results never carry free-text messages", () => {
    expect(() =>
      toolResultSchemas.create_lead.parse({ success: false, message: "Could not save" }),
    ).toThrow();
  });

  it("create_ticket success includes the kind of request", () => {
    const r = toolResultSchemas.create_ticket.parse({
      success: true,
      ticketId: "550e8400-e29b-41d4-a716-446655440000",
      reference: "T-550E84",
      customerFirstName: "Asha",
      kind: "installation",
    });
    expect(r.success && r.kind).toBe("installation");
  });
});
