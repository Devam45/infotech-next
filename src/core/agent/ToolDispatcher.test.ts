/**
 * Unit tests for ToolDispatcher.
 *
 * Strategy: inline fakes built with vi.fn() (project convention).
 *
 * Coverage:
 *   - Each tool returns structured data (no canned customer text)
 *   - Knowledge search merges the customer's language with English
 *   - Inventory results carry image URLs and detail links; image lookup
 *     failures don't lose results
 *   - Phones are normalized to E.164 before persistence; bad phones and
 *     repository errors become { success: false, reason }
 *   - Leads/tickets link to the conversation, tag it, and notify the owner
 */

import { describe, it, expect, vi } from "vitest";
import { ToolDispatcher, type ToolDispatcherDeps } from "./ToolDispatcher";
import { referenceCode } from "@/lib/reference-code";
import type { VectorMatch } from "@/ports/IVectorStore";
import type { Lead, Ticket } from "@/ports/types";
import { makeConversation, makeLead, makeTicket } from "@/test-utils/fixtures";

const CONVERSATION_ID = "33333333-3333-4333-8333-333333333333";

function makeDeps(
  opts: {
    searchResults?: (collection: string, filter: Record<string, unknown>) => VectorMatch[];
    leadCreate?: () => Promise<Lead>;
    ticketCreate?: () => Promise<Ticket>;
    ticketSearch?: () => Promise<Ticket[]>;
    imageUrls?: () => Promise<Record<string, string>>;
    conversationUpdate?: () => Promise<unknown>;
  } = {},
) {
  const deps = {
    embeddings: {
      embed: vi.fn(async () => Array(768).fill(0.1)),
      embedBatch: vi.fn(),
      getDimensions: vi.fn(() => 768),
    },
    vectorStore: {
      search: vi.fn(
        async (collection: string, _v: number[], o: { filter?: Record<string, unknown> }) =>
          opts.searchResults?.(collection, o.filter ?? {}) ?? [],
      ),
      upsert: vi.fn(),
      upsertBatch: vi.fn(),
      delete: vi.fn(),
    },
    leads: { create: vi.fn(opts.leadCreate ?? (async () => makeLead())) },
    tickets: {
      create: vi.fn(opts.ticketCreate ?? (async () => makeTicket())),
      search: vi.fn(opts.ticketSearch ?? (async () => [])),
    },
    conversations: {
      update: vi.fn(opts.conversationUpdate ?? (async () => makeConversation())),
    },
    productImages: { primaryImageUrls: vi.fn(opts.imageUrls ?? (async () => ({}))) },
    notifier: { notifyLead: vi.fn(async () => true), notifyTicket: vi.fn(async () => true) },
    audit: { record: vi.fn(async () => undefined), list: vi.fn() },
  };
  const dispatcher = new ToolDispatcher(deps as unknown as ToolDispatcherDeps);
  return { deps, dispatcher };
}

function knowledgeMatch(id: string, score: number, title = "Doc"): VectorMatch {
  return {
    id,
    content: `content ${id}`,
    score,
    metadata: { doc_title: title, doc_category: "buying_guide" },
  };
}

function productMatch(id: string, quantity = 3): VectorMatch {
  return {
    id,
    content: `Laptop ${id}`,
    score: 0.8,
    metadata: {
      brand: "Dell",
      model: "Inspiron 15",
      category_slug: "laptops",
      condition: "new",
      price_min: 45000,
      price_max: 52000,
      quantity,
      specs: { ram: "16GB" },
    },
  };
}

const LEAD_ARGS = {
  customerName: "Priya Sharma",
  customerPhone: "98765 43210",
  intent: "laptop for college",
  requirements: { budget: "50000" },
};

const TICKET_ARGS = {
  customerName: "Rohan Patil",
  customerPhone: "+91-98123-45678",
  deviceType: "printer" as const,
  problemDescription: "Printer shows offline after restart",
  urgency: "medium" as const,
  isInstallation: false,
};

// ===========================================================================
// query_knowledge
// ===========================================================================

describe("ToolDispatcher.queryKnowledge", () => {
  it("searches only English for English queries", async () => {
    const { deps, dispatcher } = makeDeps({
      searchResults: () => [knowledgeMatch("a", 0.9, "SSD vs HDD")],
    });

    const result = await dispatcher.queryKnowledge({ query: "ssd vs hdd", language: "en" });

    expect(deps.vectorStore.search).toHaveBeenCalledTimes(1);
    expect(deps.vectorStore.search).toHaveBeenCalledWith(
      "knowledge_chunks",
      expect.any(Array),
      expect.objectContaining({ filter: { language: "en" } }),
    );
    expect(result.chunks[0]).toMatchObject({ docTitle: "SSD vs HDD", language: "en" });
  });

  it("drops the knowledge base's marked price passages while prices are on request", async () => {
    const priced = {
      ...knowledgeMatch("a", 0.9),
      content: "Entry level. <!-- price -->₹35,000 to ₹45,000. <!-- /price -->8 GB RAM.",
    };
    const { dispatcher } = makeDeps({ searchResults: () => [priced] });

    const normal = await dispatcher.queryKnowledge({ query: "q", language: "en" });
    const onRequest = await dispatcher.queryKnowledge(
      { query: "q", language: "en" },
      { conversationId: null, pricesOnRequest: true },
    );

    expect(normal.chunks[0]!.content).toBe("Entry level. ₹35,000 to ₹45,000. 8 GB RAM.");
    expect(onRequest.chunks[0]!.content).toBe("Entry level. 8 GB RAM.");
  });

  it("merges the customer's language with English, best matches first", async () => {
    const { dispatcher } = makeDeps({
      searchResults: (_c, filter) =>
        filter.language === "hi"
          ? [knowledgeMatch("hi-1", 0.7)]
          : [knowledgeMatch("en-1", 0.9), knowledgeMatch("en-2", 0.6)],
    });

    const result = await dispatcher.queryKnowledge({ query: "laptop slow", language: "hi" });

    expect(result.chunks.map((c) => [c.content, c.language])).toEqual([
      ["content en-1", "en"],
      ["content hi-1", "hi"],
      ["content en-2", "en"],
    ]);
  });

  it("caps merged results at three, so a looked-up answer fits the main model's minute", async () => {
    const many = (prefix: string) =>
      Array.from({ length: 5 }, (_, i) => knowledgeMatch(`${prefix}${i}`, 0.9 - i * 0.01));
    const { dispatcher } = makeDeps({ searchResults: (_c, f) => many(String(f.language)) });
    const result = await dispatcher.queryKnowledge({ query: "x", language: "mr" });
    expect(result.chunks).toHaveLength(3);
  });
});

describe("ToolDispatcher — size of a lookup", () => {
  const sized = (id: string, score: number, letters: number): VectorMatch => ({
    ...knowledgeMatch(id, score),
    content: id.repeat(letters),
  });
  const found = async (...matches: VectorMatch[]) => {
    const { dispatcher } = makeDeps({ searchResults: () => matches });
    const { chunks } = await dispatcher.queryKnowledge({ query: "q", language: "en" });
    return chunks.map((c) => c.content[0]);
  };

  it("keeps the best passage whatever its size, and others only while they fit", async () => {
    expect(await found(sized("a", 0.9, 9_000), sized("b", 0.8, 300))).toEqual(["a"]);
    expect(await found(sized("a", 0.9, 2_000), sized("b", 0.8, 2_100), sized("c", 0.7, 2_000))) //
      .toEqual(["a", "b"]);
    // A long one that doesn't fit makes no room problem for a short FAQ answer after it.
    expect(await found(sized("a", 0.9, 2_000), sized("b", 0.8, 4_000), sized("c", 0.7, 300))) //
      .toEqual(["a", "c"]);
  });

  it("counts Devanagari as what it costs the model: more per letter", async () => {
    expect(await found(sized("अ", 0.9, 1_000), sized("ब", 0.8, 1_000))).toEqual(["अ"]);
  });
});

describe("ToolDispatcher.guidesFor (looked up before the model starts)", () => {
  it("finds passages in the reply language and English for the message as typed", async () => {
    const { deps, dispatcher } = makeDeps({
      searchResults: (_c, f) => [
        knowledgeMatch(String(f.language), f.language === "hi" ? 0.7 : 0.8),
      ],
    });
    const guides = await dispatcher.guidesFor("laptop slow hai", Promise.resolve("hi"));
    expect(deps.embeddings.embed).toHaveBeenCalledWith("laptop slow hai");
    expect(guides?.chunks.map((c) => c.content)).toEqual(["content en", "content hi"]);
  });

  it("brings nothing for small talk: weak matches are left out", async () => {
    const { dispatcher } = makeDeps({ searchResults: () => [knowledgeMatch("a", 0.55)] });
    expect(await dispatcher.guidesFor("thanks!", Promise.resolve("en"))).toBeNull();
  });

  // The turn waits for the language anyway; counted here, a slow classifier
  // cost the customer the guide too.
  it("doesn't count the wait for the language against the lookup", async () => {
    const { dispatcher } = makeDeps({ searchResults: () => [knowledgeMatch("a", 0.8)] });
    vi.useFakeTimers();
    const language = new Promise<"en">((resolve) => setTimeout(resolve, 5_000, "en"));
    const found = dispatcher.guidesFor("ssd vs hdd", language);
    await vi.advanceTimersByTimeAsync(5_000);
    vi.useRealTimers();
    expect((await found)?.chunks).toHaveLength(1);
  });

  it("never holds up or breaks the answer", async () => {
    const { deps, dispatcher } = makeDeps();
    deps.embeddings.embed.mockRejectedValueOnce(new Error("quota"));
    expect(await dispatcher.guidesFor("ssd vs hdd", Promise.resolve("en"))).toBeNull();

    vi.useFakeTimers();
    deps.embeddings.embed.mockReturnValueOnce(new Promise(() => {}));
    const slow = dispatcher.guidesFor("ssd vs hdd", Promise.resolve("en"));
    await vi.advanceTimersByTimeAsync(2_000);
    vi.useRealTimers();
    expect(await slow).toBeNull();
  });
});

// ===========================================================================
// search_inventory
// ===========================================================================

describe("ToolDispatcher.searchInventory", () => {
  it("returns product cards with image URLs, detail links and stock state", async () => {
    const { deps, dispatcher } = makeDeps({
      searchResults: () => [productMatch("p1"), productMatch("p2", 0)],
      imageUrls: async () => ({ p1: "https://cdn.example/p1.jpg" }),
    });

    const result = await dispatcher.searchInventory({
      query: "laptop for college",
      category: "laptops",
      brand: "Dell",
      maxResults: 3,
    });

    expect(deps.vectorStore.search).toHaveBeenCalledWith(
      "products",
      expect.any(Array),
      expect.objectContaining({ limit: 3, filter: { category_slug: "laptops", brand: "Dell" } }),
    );
    expect(deps.productImages.primaryImageUrls).toHaveBeenCalledWith(["p1", "p2"]);
    expect(result.products[0]).toMatchObject({
      id: "p1",
      name: "Laptop p1",
      imageUrl: "https://cdn.example/p1.jpg",
      url: "/inventory/p1",
      priceMin: 45000,
      priceMax: 52000,
      condition: "new",
      inStock: true,
    });
    expect(result.products[1]).toMatchObject({ imageUrl: null, inStock: false });
  });

  it("leaves prices out while the shop's prices are on request", async () => {
    const { dispatcher } = makeDeps({ searchResults: () => [productMatch("p1")] });
    const result = await dispatcher.searchInventory(
      { query: "gaming laptop", maxResults: 3 },
      { conversationId: null, pricesOnRequest: true },
    );
    expect(result.products[0]).toMatchObject({ id: "p1", priceMin: null, priceMax: null });
  });

  it("omits filter keys that were not provided", async () => {
    const { deps, dispatcher } = makeDeps();
    await dispatcher.searchInventory({ query: "printer", maxResults: 5 });
    expect(deps.vectorStore.search).toHaveBeenCalledWith(
      "products",
      expect.any(Array),
      expect.objectContaining({ filter: {} }),
    );
  });

  it("still returns products when the image lookup fails", async () => {
    const { dispatcher } = makeDeps({
      searchResults: () => [productMatch("p1")],
      imageUrls: async () => {
        throw new Error("storage down");
      },
    });
    const result = await dispatcher.searchInventory({ query: "x", maxResults: 5 });
    expect(result.products).toHaveLength(1);
    expect(result.products[0]!.imageUrl).toBeNull();
  });
});

// ===========================================================================
// create_lead
// ===========================================================================

describe("ToolDispatcher.createLead", () => {
  it("persists a normalized lead linked to the conversation", async () => {
    const { deps, dispatcher } = makeDeps();

    await dispatcher.createLead(LEAD_ARGS, { conversationId: CONVERSATION_ID });

    expect(deps.leads.create).toHaveBeenCalledWith(
      expect.objectContaining({
        conversation_id: CONVERSATION_ID,
        customer_phone: "+919876543210",
        status: "new",
        suggested_product_id: null,
        notes: null,
        owner_notes: null,
      }),
    );
  });

  it("writes an audit entry without personal data", async () => {
    const { deps, dispatcher } = makeDeps();
    const lead = makeLead();
    deps.leads.create.mockResolvedValueOnce(lead);
    await dispatcher.createLead(LEAD_ARGS, { conversationId: CONVERSATION_ID });
    expect(deps.audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ source: "agent", action: "lead.create", entity_id: lead.id }),
    );
    const entry = JSON.stringify(deps.audit.record.mock.calls[0]);
    expect(entry).not.toContain(LEAD_ARGS.customerName);
    expect(entry).not.toContain("9876543210");
  });

  it("returns a structured success with a reference code", async () => {
    const { dispatcher } = makeDeps();
    const result = await dispatcher.createLead(LEAD_ARGS, { conversationId: CONVERSATION_ID });
    expect(result).toEqual({
      success: true,
      leadId: makeLead().id,
      reference: referenceCode("L", makeLead().id),
      customerFirstName: "Priya",
    });
  });

  it("tags the conversation and notifies the owner with it", async () => {
    const conversation = makeConversation({ customer_name: "Priya Sharma" });
    const { deps, dispatcher } = makeDeps({ conversationUpdate: async () => conversation });

    await dispatcher.createLead(LEAD_ARGS, { conversationId: CONVERSATION_ID });

    expect(deps.conversations.update).toHaveBeenCalledWith(CONVERSATION_ID, {
      customer_name: "Priya Sharma",
      customer_phone: "+919876543210",
      detected_intent: "buy",
    });
    expect(deps.notifier.notifyLead).toHaveBeenCalledWith(makeLead(), conversation);
  });

  it("still notifies (without transcript) when there is no conversation", async () => {
    const { deps, dispatcher } = makeDeps();
    await dispatcher.createLead(LEAD_ARGS, { conversationId: null });
    expect(deps.conversations.update).not.toHaveBeenCalled();
    expect(deps.notifier.notifyLead).toHaveBeenCalledWith(makeLead(), null);
  });

  it("keeps the lead when tagging the conversation fails", async () => {
    const { dispatcher } = makeDeps({
      conversationUpdate: async () => {
        throw new Error("db blip");
      },
    });
    const result = await dispatcher.createLead(LEAD_ARGS, { conversationId: CONVERSATION_ID });
    expect(result.success).toBe(true);
  });

  it("rejects unparseable phones without saving", async () => {
    const { deps, dispatcher } = makeDeps();
    const result = await dispatcher.createLead(
      { ...LEAD_ARGS, customerPhone: "12345" },
      { conversationId: null },
    );
    expect(result).toEqual({ success: false, reason: "invalid_phone" });
    expect(deps.leads.create).not.toHaveBeenCalled();
  });

  it("reports save_failed (does not throw) when the repository errors", async () => {
    const { deps, dispatcher } = makeDeps({
      leadCreate: async () => {
        throw new Error("insert failed");
      },
    });
    const result = await dispatcher.createLead(LEAD_ARGS, { conversationId: null });
    expect(result).toEqual({ success: false, reason: "save_failed" });
    expect(deps.notifier.notifyLead).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// create_ticket
// ===========================================================================

describe("ToolDispatcher.createTicket", () => {
  it("persists a normalized ticket with defaults and conversation link", async () => {
    const { deps, dispatcher } = makeDeps();
    await dispatcher.createTicket(TICKET_ARGS, { conversationId: CONVERSATION_ID });
    expect(deps.tickets.create).toHaveBeenCalledWith(
      expect.objectContaining({
        conversation_id: CONVERSATION_ID,
        customer_phone: "+919812345678",
        device_type: "printer",
        brand_model: null,
        preferred_time: null,
        estimated_price_min: null,
        status: "new",
      }),
    );
  });

  it("returns a repair reference and notifies the owner", async () => {
    const { deps, dispatcher } = makeDeps();
    const result = await dispatcher.createTicket(TICKET_ARGS, { conversationId: CONVERSATION_ID });
    expect(result).toMatchObject({
      success: true,
      kind: "repair",
      customerFirstName: "Rohan",
      reference: referenceCode("T", makeTicket().id),
    });
    expect(deps.notifier.notifyTicket).toHaveBeenCalledTimes(1);
    expect(deps.conversations.update).toHaveBeenCalledWith(
      CONVERSATION_ID,
      expect.objectContaining({ detected_intent: "repair" }),
    );
  });

  it("classifies CCTV installations", async () => {
    const { deps, dispatcher } = makeDeps();
    const result = await dispatcher.createTicket(
      { ...TICKET_ARGS, deviceType: "cctv", isInstallation: true },
      { conversationId: CONVERSATION_ID },
    );
    expect(result).toMatchObject({ success: true, kind: "installation" });
    expect(deps.conversations.update).toHaveBeenCalledWith(
      CONVERSATION_ID,
      expect.objectContaining({ detected_intent: "cctv_install" }),
    );
  });

  it("returns structured failures for bad phones and save errors", async () => {
    const bad = makeDeps();
    expect(
      await bad.dispatcher.createTicket(
        { ...TICKET_ARGS, customerPhone: "abc" },
        { conversationId: null },
      ),
    ).toEqual({ success: false, reason: "invalid_phone" });

    const failing = makeDeps({
      ticketCreate: async () => {
        throw new Error("insert failed");
      },
    });
    expect(await failing.dispatcher.createTicket(TICKET_ARGS, { conversationId: null })).toEqual({
      success: false,
      reason: "save_failed",
    });
  });
});

// ===========================================================================
// check_repair_status
// ===========================================================================

describe("ToolDispatcher.checkRepairStatus", () => {
  const CTX = { conversationId: null, timeZone: "Asia/Kolkata" };
  const mine = makeTicket({
    id: "1a2b3c4d-0000-4000-8000-000000000000",
    status: "in_progress",
    owner_notes: "customer owes 500",
    created_at: "2026-12-20T05:30:00Z",
    // 01:30 on the 23rd in India, still the 22nd in UTC.
    updated_at: "2026-12-22T20:00:00Z",
  });
  const ASK = { reference: "T-1A2B3C", customerPhone: "98123 45678" };

  it("returns the status and dates only, with nothing personal in it", async () => {
    const { deps, dispatcher } = makeDeps({ ticketSearch: async () => [mine] });
    expect(await dispatcher.checkRepairStatus(ASK, CTX)).toEqual({
      found: true,
      reference: "T-1A2B3C",
      kind: "repair",
      deviceType: "printer",
      status: "in_progress",
      requestedOn: "2026-12-20",
      updatedOn: "2026-12-23",
    });
    expect(deps.tickets.search).toHaveBeenCalledWith(
      expect.objectContaining({ query: "+919812345678" }),
    );
  });

  it("accepts the code however the customer types it", async () => {
    const { dispatcher } = makeDeps({ ticketSearch: async () => [mine] });
    for (const reference of ["t-1a2b3c", "T 1A2B3C", "1a2b3c", "#T-1A2B3C."]) {
      expect(await dispatcher.checkRepairStatus({ ...ASK, reference }, CTX)).toMatchObject({
        found: true,
      });
    }
  });

  it("gives one answer for a wrong code and a wrong phone, so neither can be probed", async () => {
    const noMatch = { found: false, reason: "no_match" };
    const wrongCode = makeDeps({ ticketSearch: async () => [mine] });
    expect(
      await wrongCode.dispatcher.checkRepairStatus({ ...ASK, reference: "T-FFFFFF" }, CTX),
    ).toEqual(noMatch);
    // The search also matches names, so a hit with another phone must not count.
    const wrongPhone = makeDeps({
      ticketSearch: async () => [{ ...mine, customer_phone: "+919999999999" }],
    });
    expect(await wrongPhone.dispatcher.checkRepairStatus(ASK, CTX)).toEqual(noMatch);
    const codeCutShort = makeDeps({ ticketSearch: async () => [mine] });
    expect(
      await codeCutShort.dispatcher.checkRepairStatus({ ...ASK, reference: "T-" }, CTX),
    ).toEqual(noMatch);
  });

  it("reports a bad phone without a lookup, and a failed lookup as such", async () => {
    const bad = makeDeps();
    expect(await bad.dispatcher.checkRepairStatus({ ...ASK, customerPhone: "12345" }, CTX)).toEqual(
      { found: false, reason: "invalid_phone" },
    );
    expect(bad.deps.tickets.search).not.toHaveBeenCalled();

    const down = makeDeps({
      ticketSearch: async () => {
        throw new Error("db down");
      },
    });
    expect(await down.dispatcher.checkRepairStatus(ASK, CTX)).toEqual({
      found: false,
      reason: "lookup_failed",
    });
  });
});

describe("referenceCode", () => {
  it("produces a short uppercase code from the id", () => {
    expect(referenceCode("L", "1a2b3c4d-0000-4000-8000-000000000000")).toBe("L-1A2B3C");
  });
});
