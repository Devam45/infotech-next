/**
 * Unit tests for the tool schemas.
 *
 * Strategy: test the Zod parameter schemas directly. We don't test the
 * `tool()` wrapper or the AI SDK's behavior (that's third-party code).
 * We test:
 *   - Each schema accepts well-formed inputs
 *   - Each schema rejects malformed inputs with the right error shape
 *   - Defaults apply correctly when fields are omitted
 *   - Optional fields can be missing
 *   - The agentTools export contains the expected four tools
 *
 * Tool names are snake_case per the agent-design spec (query_knowledge,
 * search_inventory, create_lead, create_ticket). System-prompt tests
 * verify these same names appear in the prompt, preventing drift.
 */

import { describe, it, expect } from "vitest";
import { agentTools, toolParameterSchemas, toolResultSchemas } from "./tool-schemas";

// ---------------------------------------------------------------------------
// Registry shape
// ---------------------------------------------------------------------------

describe("agentTools registry", () => {
  it("exports exactly four tools", () => {
    expect(Object.keys(agentTools)).toHaveLength(4);
  });

  it("uses the canonical snake_case tool names from the agent-design spec", () => {
    expect(agentTools).toHaveProperty("query_knowledge");
    expect(agentTools).toHaveProperty("search_inventory");
    expect(agentTools).toHaveProperty("create_lead");
    expect(agentTools).toHaveProperty("create_ticket");
  });

  it("exposes parameter and result schemas under matching keys", () => {
    const toolKeys = Object.keys(agentTools).sort();
    const paramKeys = Object.keys(toolParameterSchemas).sort();
    const resultKeys = Object.keys(toolResultSchemas).sort();
    expect(paramKeys).toEqual(toolKeys);
    expect(resultKeys).toEqual(toolKeys);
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

  it("accepts an explicit language", () => {
    const result = schema.parse({ query: "what is RAM", language: "hi" });
    expect(result.language).toBe("hi");
  });

  it("rejects empty query", () => {
    expect(() => schema.parse({ query: "" })).toThrow();
  });

  it("rejects query over 500 chars", () => {
    expect(() => schema.parse({ query: "x".repeat(501) })).toThrow();
  });

  it("rejects invalid language enum values", () => {
    expect(() => schema.parse({ query: "what", language: "fr" })).toThrow();
  });
});

// ---------------------------------------------------------------------------
// search_inventory parameters
// ---------------------------------------------------------------------------

describe("search_inventory parameters", () => {
  const schema = toolParameterSchemas.search_inventory;

  it("accepts a basic query with defaults", () => {
    const result = schema.parse({ query: "gaming laptop" });
    expect(result.query).toBe("gaming laptop");
    expect(result.maxResults).toBe(5);
    expect(result.category).toBeUndefined();
    expect(result.brand).toBeUndefined();
  });

  it("accepts optional category and brand", () => {
    const result = schema.parse({
      query: "laptop",
      category: "laptops",
      brand: "Dell",
    });
    expect(result.category).toBe("laptops");
    expect(result.brand).toBe("Dell");
  });

  it("clamps maxResults to valid range", () => {
    expect(() => schema.parse({ query: "x", maxResults: 0 })).toThrow();
    expect(() => schema.parse({ query: "x", maxResults: 11 })).toThrow();
    expect(schema.parse({ query: "x", maxResults: 1 }).maxResults).toBe(1);
    expect(schema.parse({ query: "x", maxResults: 10 }).maxResults).toBe(10);
  });

  it("requires query field", () => {
    expect(() => schema.parse({})).toThrow();
  });
});

// ---------------------------------------------------------------------------
// create_lead parameters
// ---------------------------------------------------------------------------

describe("create_lead parameters — phone validation", () => {
  const schema = toolParameterSchemas.create_lead;
  const validBase = {
    customerName: "Devam Dixit",
    intent: "gaming laptop for college",
  };

  it("accepts standard E.164 format", () => {
    const result = schema.parse({
      ...validBase,
      customerPhone: "+919820261344",
    });
    expect(result.customerPhone).toBe("+919820261344");
  });

  it("accepts +91 with spaces", () => {
    expect(() => schema.parse({ ...validBase, customerPhone: "+91 98202 61344" })).not.toThrow();
  });

  it("accepts 10-digit format without country code", () => {
    expect(() => schema.parse({ ...validBase, customerPhone: "9820261344" })).not.toThrow();
  });

  it("accepts hyphenated format", () => {
    expect(() => schema.parse({ ...validBase, customerPhone: "98202-61344" })).not.toThrow();
  });

  it("rejects fewer than 10 digits", () => {
    expect(() => schema.parse({ ...validBase, customerPhone: "98202" })).toThrow();
  });

  it("rejects strings with no digits", () => {
    expect(() => schema.parse({ ...validBase, customerPhone: "I'll call later" })).toThrow();
  });

  it("rejects empty string", () => {
    expect(() => schema.parse({ ...validBase, customerPhone: "" })).toThrow();
  });
});

describe("create_lead parameters — required and optional fields", () => {
  const schema = toolParameterSchemas.create_lead;
  const validBase = {
    customerName: "Devam Dixit",
    customerPhone: "9820261344",
    intent: "gaming laptop for college",
  };

  it("accepts minimal valid input", () => {
    const result = schema.parse(validBase);
    expect(result.customerName).toBe("Devam Dixit");
    expect(result.requirements).toEqual({});
    expect(result.suggestedProductId).toBeUndefined();
    expect(result.notes).toBeUndefined();
  });

  it("trims whitespace in customer name", () => {
    const result = schema.parse({
      ...validBase,
      customerName: "  Devam Dixit  ",
    });
    expect(result.customerName).toBe("Devam Dixit");
  });

  it("rejects empty customer name", () => {
    expect(() => schema.parse({ ...validBase, customerName: "   " })).toThrow();
  });

  it("rejects customer name over 100 chars", () => {
    expect(() => schema.parse({ ...validBase, customerName: "X".repeat(101) })).toThrow();
  });

  it("accepts arbitrary requirements object", () => {
    const result = schema.parse({
      ...validBase,
      requirements: {
        budget: 60000,
        useCase: "engineering college",
        preferredBrand: "Dell",
      },
    });
    expect(result.requirements.budget).toBe(60000);
  });

  it("accepts a valid UUID suggestedProductId", () => {
    const uuid = "550e8400-e29b-41d4-a716-446655440000";
    const result = schema.parse({
      ...validBase,
      suggestedProductId: uuid,
    });
    expect(result.suggestedProductId).toBe(uuid);
  });

  it("rejects invalid UUID for suggestedProductId", () => {
    expect(() => schema.parse({ ...validBase, suggestedProductId: "not-a-uuid" })).toThrow();
  });

  it("rejects notes over 500 chars", () => {
    expect(() => schema.parse({ ...validBase, notes: "x".repeat(501) })).toThrow();
  });
});

// ---------------------------------------------------------------------------
// create_ticket parameters
// ---------------------------------------------------------------------------

describe("create_ticket parameters", () => {
  const schema = toolParameterSchemas.create_ticket;
  const validBase = {
    customerName: "Devam Dixit",
    customerPhone: "9820261344",
    deviceType: "laptop" as const,
    problemDescription: "Screen flickers randomly during use",
  };

  it("accepts minimal valid input with defaults", () => {
    const result = schema.parse(validBase);
    expect(result.urgency).toBe("medium");
    expect(result.isInstallation).toBe(false);
    expect(result.brandModel).toBeUndefined();
    expect(result.preferredTime).toBeUndefined();
  });

  it("accepts all four device types", () => {
    for (const dt of ["laptop", "desktop", "printer", "cctv"] as const) {
      expect(() => schema.parse({ ...validBase, deviceType: dt })).not.toThrow();
    }
  });

  it("rejects invalid device types", () => {
    expect(() => schema.parse({ ...validBase, deviceType: "tablet" })).toThrow();
  });

  it("rejects problem description under 10 chars", () => {
    expect(() => schema.parse({ ...validBase, problemDescription: "broken" })).toThrow();
  });

  it("rejects problem description over 1000 chars", () => {
    expect(() => schema.parse({ ...validBase, problemDescription: "x".repeat(1001) })).toThrow();
  });

  it("accepts all three urgency levels", () => {
    for (const u of ["low", "medium", "high"] as const) {
      const result = schema.parse({ ...validBase, urgency: u });
      expect(result.urgency).toBe(u);
    }
  });

  it("rejects invalid urgency values", () => {
    expect(() => schema.parse({ ...validBase, urgency: "critical" })).toThrow();
  });

  it("accepts isInstallation true for CCTV install requests", () => {
    const result = schema.parse({
      ...validBase,
      deviceType: "cctv",
      isInstallation: true,
    });
    expect(result.isInstallation).toBe(true);
  });

  it("accepts optional brandModel and preferredTime", () => {
    const result = schema.parse({
      ...validBase,
      brandModel: "HP Pavilion 14",
      preferredTime: "Saturday afternoon",
    });
    expect(result.brandModel).toBe("HP Pavilion 14");
    expect(result.preferredTime).toBe("Saturday afternoon");
  });
});

// ---------------------------------------------------------------------------
// execute() stubs
// ---------------------------------------------------------------------------

describe("tool execute() stubs", () => {
  it("all four tools have execute functions that throw a clear 'not implemented' error", async () => {
    for (const [name, t] of Object.entries(agentTools)) {
      // The tool wrapper from `ai` types execute as optional, but we
      // defined it on every tool — assert presence then invoke.
      expect(typeof t.execute).toBe("function");
      await expect(t.execute!({} as never, { toolCallId: "test", messages: [] })).rejects.toThrow(
        /not yet implemented/i,
      );
      expect(name).toBeTruthy();
    }
  });
});

// ---------------------------------------------------------------------------
// Result schemas
// ---------------------------------------------------------------------------

describe("tool result schemas", () => {
  it("query_knowledge result accepts a chunks array", () => {
    const result = toolResultSchemas.query_knowledge.parse({
      chunks: [
        {
          docTitle: "RAM Explained",
          docCategory: "specs-explainer",
          content: "RAM is the working memory...",
          similarity: 0.87,
        },
      ],
    });
    expect(result.chunks).toHaveLength(1);
  });

  it("search_inventory result accepts products with nullable price fields", () => {
    const result = toolResultSchemas.search_inventory.parse({
      products: [
        {
          id: "550e8400-e29b-41d4-a716-446655440000",
          name: "Dell Inspiron 14",
          brand: "Dell",
          model: "Inspiron 14 5430",
          category: "laptops",
          priceMin: 45000,
          priceMax: 55000,
          inStock: true,
          specs: { ram: "16GB", storage: "512GB SSD" },
          similarity: 0.91,
        },
      ],
    });
    expect(result.products[0].name).toBe("Dell Inspiron 14");
  });

  it("search_inventory result accepts null brand and model (per domain type)", () => {
    expect(() =>
      toolResultSchemas.search_inventory.parse({
        products: [
          {
            id: "550e8400-e29b-41d4-a716-446655440000",
            name: "Generic SSD",
            brand: null,
            model: null,
            category: "storage",
            priceMin: null,
            priceMax: null,
            inStock: false,
            specs: {},
            similarity: 0.7,
          },
        ],
      }),
    ).not.toThrow();
  });

  it("create_lead result includes leadId on success", () => {
    const result = toolResultSchemas.create_lead.parse({
      success: true,
      leadId: "550e8400-e29b-41d4-a716-446655440000",
      message: "Thanks Devam, Rahul will be in touch soon.",
    });
    expect(result.success).toBe(true);
  });

  it("create_lead result accepts failure without leadId", () => {
    const result = toolResultSchemas.create_lead.parse({
      success: false,
      message: "Could not save right now; please try again or contact Rahul directly.",
    });
    expect(result.success).toBe(false);
    expect(result.leadId).toBeUndefined();
  });

  it("create_ticket result matches create_lead shape", () => {
    const result = toolResultSchemas.create_ticket.parse({
      success: true,
      ticketId: "550e8400-e29b-41d4-a716-446655440000",
      message: "Repair ticket created; see you Saturday afternoon.",
    });
    expect(result.success).toBe(true);
  });
});
