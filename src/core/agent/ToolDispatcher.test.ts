/**
 * Unit tests for ToolDispatcher.
 *
 * Strategy: inline fakes built with vi.fn() and Partial<IPort> casts
 * (matching the convention from ProductService.test.ts and
 * KnowledgeIngestionService.test.ts).
 *
 * Coverage focuses on:
 *   - Each tool's happy path produces the expected output shape
 *   - Phone normalization (E.164) happens before persistence
 *   - Invalid phones return structured failure, NOT throw
 *   - Repository errors are caught and translated to friendly messages
 *   - Filter translation works (camelCase tool args -> snake_case vector filter keys)
 *   - Field defaults are applied correctly (lead.status="new", null fields, etc.)
 */

import { describe, it, expect, vi } from "vitest";
import { ToolDispatcher } from "./ToolDispatcher";
import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { IVectorStore, VectorMatch } from "@/ports/IVectorStore";
import type { ILeadRepository, ITicketRepository } from "@/ports/IRepository";
import type { Lead, Ticket } from "@/ports/types";

// ---------------------------------------------------------------------------
// Test fixtures
// ---------------------------------------------------------------------------

function makeLead(over?: Partial<Lead>): Lead {
  return {
    id: "lead-uuid-1",
    conversation_id: null,
    suggested_product_id: null,
    customer_name: "Devam Dixit",
    customer_phone: "+919820261344",
    intent: "gaming laptop",
    requirements: {},
    notes: null,
    owner_notes: null,
    status: "new",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...over,
  };
}

function makeTicket(over?: Partial<Ticket>): Ticket {
  return {
    id: "ticket-uuid-1",
    conversation_id: null,
    customer_name: "Devam Dixit",
    customer_phone: "+919820261344",
    device_type: "laptop",
    brand_model: null,
    problem_description: "Screen flickers randomly",
    urgency: "medium",
    estimated_price_min: null,
    estimated_price_max: null,
    preferred_time: null,
    is_installation: false,
    status: "new",
    owner_notes: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...over,
  };
}

interface Fakes {
  embeddings: {
    embed: ReturnType<typeof vi.fn>;
    embedBatch: ReturnType<typeof vi.fn>;
    getDimensions: ReturnType<typeof vi.fn>;
  };
  vectorStore: {
    search: ReturnType<typeof vi.fn>;
    upsert: ReturnType<typeof vi.fn>;
    upsertBatch: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  leads: {
    create: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    findByStatus: ReturnType<typeof vi.fn>;
    findRecentByPhone: ReturnType<typeof vi.fn>;
  };
  tickets: {
    create: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    findByStatus: ReturnType<typeof vi.fn>;
    findOpenByDeviceType: ReturnType<typeof vi.fn>;
  };
}

function makeFakes(
  opts: {
    searchResults?: VectorMatch[];
    leadCreate?: () => Promise<Lead>;
    ticketCreate?: () => Promise<Ticket>;
  } = {},
): { fakes: Fakes; dispatcher: ToolDispatcher } {
  const fakes: Fakes = {
    embeddings: {
      embed: vi.fn(async () => Array(768).fill(0.1)),
      embedBatch: vi.fn(async (texts: string[]) => texts.map(() => Array(768).fill(0.1))),
      getDimensions: vi.fn(() => 768),
    },
    vectorStore: {
      search: vi.fn(async () => opts.searchResults ?? []),
      upsert: vi.fn(),
      upsertBatch: vi.fn(),
      delete: vi.fn(),
    },
    leads: {
      create: vi.fn(opts.leadCreate ?? (async () => makeLead())),
      findById: vi.fn(),
      delete: vi.fn(),
      findByStatus: vi.fn(),
      findRecentByPhone: vi.fn(),
    },
    tickets: {
      create: vi.fn(opts.ticketCreate ?? (async () => makeTicket())),
      findById: vi.fn(),
      delete: vi.fn(),
      findByStatus: vi.fn(),
      findOpenByDeviceType: vi.fn(),
    },
  };

  const dispatcher = new ToolDispatcher(
    fakes.embeddings as unknown as IEmbeddingProvider,
    fakes.vectorStore as unknown as IVectorStore,
    fakes.leads as unknown as ILeadRepository,
    fakes.tickets as unknown as ITicketRepository,
  );

  return { fakes, dispatcher };
}

// ===========================================================================
// queryKnowledge
// ===========================================================================

describe("ToolDispatcher.queryKnowledge", () => {
  it("embeds the query and searches the knowledge_chunks collection", async () => {
    const { fakes, dispatcher } = makeFakes({
      searchResults: [
        {
          id: "chunk-1",
          content: "RAM is the working memory of a computer...",
          score: 0.87,
          metadata: {
            doc_id: "doc-1",
            doc_title: "RAM Explained",
            doc_category: "specs-explainer",
          },
        },
      ],
    });

    const result = await dispatcher.queryKnowledge({
      query: "what is RAM",
      language: "en",
    });

    expect(fakes.embeddings.embed).toHaveBeenCalledWith("what is RAM");
    expect(fakes.vectorStore.search).toHaveBeenCalledOnce();
    const [collection, , options] = fakes.vectorStore.search.mock.calls[0];
    expect(collection).toBe("knowledge_chunks");
    expect(options.filter).toEqual({ language: "en" });

    expect(result.chunks).toHaveLength(1);
    expect(result.chunks[0]).toEqual({
      docTitle: "RAM Explained",
      docCategory: "specs-explainer",
      content: "RAM is the working memory of a computer...",
      similarity: 0.87,
    });
  });

  it("returns an empty chunks array when no matches", async () => {
    const { dispatcher } = makeFakes({ searchResults: [] });
    const result = await dispatcher.queryKnowledge({
      query: "obscure question",
      language: "en",
    });
    expect(result.chunks).toEqual([]);
  });

  it("handles missing metadata fields gracefully", async () => {
    const { dispatcher } = makeFakes({
      searchResults: [
        {
          id: "chunk-broken",
          content: "Some content",
          score: 0.6,
          metadata: {},
        },
      ],
    });
    const result = await dispatcher.queryKnowledge({
      query: "test",
      language: "en",
    });
    expect(result.chunks[0].docTitle).toBe("");
    expect(result.chunks[0].docCategory).toBe("");
  });

  it("passes the language filter through to the vector store", async () => {
    const { fakes, dispatcher } = makeFakes({ searchResults: [] });
    await dispatcher.queryKnowledge({ query: "test", language: "hi" });
    const [, , options] = fakes.vectorStore.search.mock.calls[0];
    expect(options.filter.language).toBe("hi");
  });
});

// ===========================================================================
// searchInventory
// ===========================================================================

describe("ToolDispatcher.searchInventory", () => {
  it("embeds the query and searches the products collection", async () => {
    const { fakes, dispatcher } = makeFakes({
      searchResults: [
        {
          id: "prod-1",
          content: "Dell Inspiron 14 5430",
          score: 0.91,
          metadata: {
            brand: "Dell",
            model: "Inspiron 14 5430",
            category_slug: "laptops",
            price_min: 45000,
            price_max: 55000,
            quantity: 3,
            specs: { ram: "16GB", storage: "512GB SSD" },
            description: "Modern student laptop",
          },
        },
      ],
    });

    const result = await dispatcher.searchInventory({
      query: "student laptop",
      maxResults: 5,
    });

    const [collection, , options] = fakes.vectorStore.search.mock.calls[0];
    expect(collection).toBe("products");
    expect(options.limit).toBe(5);

    expect(result.products).toHaveLength(1);
    expect(result.products[0]).toEqual({
      id: "prod-1",
      name: "Dell Inspiron 14 5430",
      brand: "Dell",
      model: "Inspiron 14 5430",
      category: "laptops",
      priceMin: 45000,
      priceMax: 55000,
      inStock: true,
      specs: { ram: "16GB", storage: "512GB SSD" },
      similarity: 0.91,
    });
  });

  it("translates camelCase tool args to snake_case vector filter keys", async () => {
    const { fakes, dispatcher } = makeFakes({ searchResults: [] });
    await dispatcher.searchInventory({
      query: "laptop",
      category: "laptops",
      brand: "Dell",
      maxResults: 5,
    });
    const [, , options] = fakes.vectorStore.search.mock.calls[0];
    expect(options.filter).toEqual({ category_slug: "laptops", brand: "Dell" });
  });

  it("omits filter keys when corresponding args are not provided", async () => {
    const { fakes, dispatcher } = makeFakes({ searchResults: [] });
    await dispatcher.searchInventory({ query: "anything", maxResults: 5 });
    const [, , options] = fakes.vectorStore.search.mock.calls[0];
    expect(options.filter).toEqual({});
  });

  it("flags products with zero quantity as out of stock", async () => {
    const { dispatcher } = makeFakes({
      searchResults: [
        {
          id: "prod-x",
          content: "Some Item",
          score: 0.8,
          metadata: { quantity: 0, category_slug: "x" },
        },
      ],
    });
    const result = await dispatcher.searchInventory({
      query: "x",
      maxResults: 5,
    });
    expect(result.products[0].inStock).toBe(false);
  });

  it("handles null/undefined metadata gracefully", async () => {
    const { dispatcher } = makeFakes({
      searchResults: [
        {
          id: "prod-y",
          content: "Generic Product",
          score: 0.6,
          metadata: {},
        },
      ],
    });
    const result = await dispatcher.searchInventory({
      query: "y",
      maxResults: 5,
    });
    expect(result.products[0].brand).toBeNull();
    expect(result.products[0].model).toBeNull();
    expect(result.products[0].priceMin).toBeNull();
    expect(result.products[0].inStock).toBe(false);
    expect(result.products[0].specs).toEqual({});
  });

  it("uses maxResults for the limit option", async () => {
    const { fakes, dispatcher } = makeFakes({ searchResults: [] });
    await dispatcher.searchInventory({ query: "x", maxResults: 3 });
    const [, , options] = fakes.vectorStore.search.mock.calls[0];
    expect(options.limit).toBe(3);
  });
});

// ===========================================================================
// createLead
// ===========================================================================

describe("ToolDispatcher.createLead — happy path", () => {
  it("normalizes phone to E.164 before persisting", async () => {
    const { fakes, dispatcher } = makeFakes();
    await dispatcher.createLead({
      customerName: "Devam Dixit",
      customerPhone: "+91 98202 61344", // with spaces
      intent: "gaming laptop",
      requirements: {},
    });
    const input = fakes.leads.create.mock.calls[0][0];
    expect(input.customer_phone).toBe("+919820261344");
  });

  it("applies defaults for status and null fields", async () => {
    const { fakes, dispatcher } = makeFakes();
    await dispatcher.createLead({
      customerName: "Devam Dixit",
      customerPhone: "9820261344",
      intent: "gaming laptop",
      requirements: {},
    });
    const input = fakes.leads.create.mock.calls[0][0];
    expect(input.status).toBe("new");
    expect(input.conversation_id).toBeNull();
    expect(input.suggested_product_id).toBeNull();
    expect(input.notes).toBeNull();
    expect(input.owner_notes).toBeNull();
  });

  it("passes through optional suggestedProductId and notes", async () => {
    const uuid = "550e8400-e29b-41d4-a716-446655440000";
    const { fakes, dispatcher } = makeFakes();
    await dispatcher.createLead({
      customerName: "Devam Dixit",
      customerPhone: "9820261344",
      intent: "gaming laptop",
      requirements: { budget: 60000 },
      suggestedProductId: uuid,
      notes: "Mentioned Dell preference",
    });
    const input = fakes.leads.create.mock.calls[0][0];
    expect(input.suggested_product_id).toBe(uuid);
    expect(input.notes).toBe("Mentioned Dell preference");
    expect(input.requirements).toEqual({ budget: 60000 });
  });

  it("returns success with leadId and friendly message", async () => {
    const { dispatcher } = makeFakes({
      leadCreate: async () => makeLead({ id: "lead-xyz" }),
    });
    const result = await dispatcher.createLead({
      customerName: "Devam Dixit",
      customerPhone: "9820261344",
      intent: "x",
      requirements: {},
    });
    expect(result.success).toBe(true);
    expect(result.leadId).toBe("lead-xyz");
    expect(result.message).toContain("Devam"); // First name personalization
    expect(result.message.toLowerCase()).toContain("rahul");
  });
});

describe("ToolDispatcher.createLead — failure paths", () => {
  it("returns failure (does not throw) when phone is unparseable", async () => {
    const { fakes, dispatcher } = makeFakes();
    const result = await dispatcher.createLead({
      customerName: "Devam Dixit",
      customerPhone: "12345",
      intent: "x",
      requirements: {},
    });
    expect(result.success).toBe(false);
    expect(result.leadId).toBeUndefined();
    expect(result.message.toLowerCase()).toContain("phone");
    expect(fakes.leads.create).not.toHaveBeenCalled();
  });

  it("returns failure (does not throw) when the repository errors", async () => {
    const { dispatcher } = makeFakes({
      leadCreate: async () => {
        throw new Error("Supabase unavailable");
      },
    });
    const result = await dispatcher.createLead({
      customerName: "Devam Dixit",
      customerPhone: "9820261344",
      intent: "x",
      requirements: {},
    });
    expect(result.success).toBe(false);
    expect(result.message.toLowerCase()).toContain("rahul");
    expect(result.message).toContain("+91 98202 61344");
  });
});

// ===========================================================================
// createTicket
// ===========================================================================

describe("ToolDispatcher.createTicket — happy path", () => {
  it("normalizes phone and applies all field mappings", async () => {
    const { fakes, dispatcher } = makeFakes();
    await dispatcher.createTicket({
      customerName: "Devam Dixit",
      customerPhone: "+91 98202 61344",
      deviceType: "laptop",
      brandModel: "HP Pavilion 14",
      problemDescription: "Screen flickers randomly during use",
      urgency: "medium",
      preferredTime: "Saturday afternoon",
      isInstallation: false,
    });
    const input = fakes.tickets.create.mock.calls[0][0];
    expect(input.customer_phone).toBe("+919820261344");
    expect(input.device_type).toBe("laptop");
    expect(input.brand_model).toBe("HP Pavilion 14");
    expect(input.problem_description).toBe("Screen flickers randomly during use");
    expect(input.urgency).toBe("medium");
    expect(input.preferred_time).toBe("Saturday afternoon");
    expect(input.is_installation).toBe(false);
  });

  it("applies defaults for nullable fields and status", async () => {
    const { fakes, dispatcher } = makeFakes();
    await dispatcher.createTicket({
      customerName: "Devam Dixit",
      customerPhone: "9820261344",
      deviceType: "printer",
      problemDescription: "Won't print after Windows update",
      urgency: "low",
      isInstallation: false,
    });
    const input = fakes.tickets.create.mock.calls[0][0];
    expect(input.status).toBe("new");
    expect(input.conversation_id).toBeNull();
    expect(input.brand_model).toBeNull();
    expect(input.preferred_time).toBeNull();
    expect(input.estimated_price_min).toBeNull();
    expect(input.estimated_price_max).toBeNull();
    expect(input.owner_notes).toBeNull();
  });

  it("handles CCTV installation requests with isInstallation=true", async () => {
    const { fakes, dispatcher } = makeFakes();
    await dispatcher.createTicket({
      customerName: "Devam Dixit",
      customerPhone: "9820261344",
      deviceType: "cctv",
      problemDescription: "Need 4-camera setup for warehouse",
      urgency: "medium",
      isInstallation: true,
    });
    const input = fakes.tickets.create.mock.calls[0][0];
    expect(input.device_type).toBe("cctv");
    expect(input.is_installation).toBe(true);
  });

  it("returns success message with first name and action verb", async () => {
    const { dispatcher } = makeFakes({
      ticketCreate: async () => makeTicket({ id: "ticket-abc" }),
    });
    const result = await dispatcher.createTicket({
      customerName: "Devam Dixit",
      customerPhone: "9820261344",
      deviceType: "laptop",
      problemDescription: "Screen flickers randomly",
      urgency: "medium",
      isInstallation: false,
    });
    expect(result.success).toBe(true);
    expect(result.ticketId).toBe("ticket-abc");
    expect(result.message).toContain("Devam");
    expect(result.message.toLowerCase()).toContain("repair");
  });

  it("uses 'installation' wording when isInstallation is true", async () => {
    const { dispatcher } = makeFakes();
    const result = await dispatcher.createTicket({
      customerName: "Devam Dixit",
      customerPhone: "9820261344",
      deviceType: "cctv",
      problemDescription: "Need 4-camera setup",
      urgency: "medium",
      isInstallation: true,
    });
    expect(result.message.toLowerCase()).toContain("installation");
    expect(result.message.toLowerCase()).not.toContain("repair noted");
  });
});

describe("ToolDispatcher.createTicket — failure paths", () => {
  it("returns failure when phone is unparseable", async () => {
    const { fakes, dispatcher } = makeFakes();
    const result = await dispatcher.createTicket({
      customerName: "Devam Dixit",
      customerPhone: "abc",
      deviceType: "laptop",
      problemDescription: "Screen flickers randomly",
      urgency: "medium",
      isInstallation: false,
    });
    expect(result.success).toBe(false);
    expect(result.message.toLowerCase()).toContain("phone");
    expect(fakes.tickets.create).not.toHaveBeenCalled();
  });

  it("returns failure when repository errors", async () => {
    const { dispatcher } = makeFakes({
      ticketCreate: async () => {
        throw new Error("DB timeout");
      },
    });
    const result = await dispatcher.createTicket({
      customerName: "Devam Dixit",
      customerPhone: "9820261344",
      deviceType: "laptop",
      problemDescription: "Screen flickers randomly",
      urgency: "medium",
      isInstallation: false,
    });
    expect(result.success).toBe(false);
    expect(result.message).toContain("+91 98202 61344");
  });
});
