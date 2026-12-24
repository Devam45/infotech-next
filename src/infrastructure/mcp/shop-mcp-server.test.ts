import { createMcpHandler } from "@modelcontextprotocol/server";
import { describe, expect, it, vi } from "vitest";
import type { Category, FaqEntry, Product } from "@/ports/types";
import { makeShopSettings } from "@/test-utils/fixtures";
import { createShopMcpServer, type ShopMcpDeps } from "./shop-mcp-server";

const product: Product = {
  id: "p1",
  category_id: "c1",
  name: "Test Laptop 15",
  brand: "Test",
  model: "T15",
  specs: { RAM: "8 GB" },
  description: null,
  price_min: 40000,
  price_max: 45000,
  quantity: 3,
  condition: "new",
  is_featured: false,
  is_active: true,
  embedding_text: "internal text",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

function deps(over: Partial<ShopMcpDeps> = {}): ShopMcpDeps {
  return {
    siteUrl: "https://shop.test",
    closure: null,
    getSettings: async () => makeShopSettings(),
    listProducts: async () => [product],
    listCategories: async () => [{ id: "c1", name: "Laptops", slug: "laptops" } as Category],
    listFaqs: async () => [
      { id: "f1", category: "repairs", question: "Q?", answer: "A." } as FaqEntry,
    ],
    ...over,
  };
}

/** One JSON-RPC call over real HTTP objects, the way a 2025-era client sends it. */
async function rpc(d: ShopMcpDeps, method: string, params: object = {}) {
  const handler = createMcpHandler(() => createShopMcpServer(d));
  const res = await handler.fetch(
    new Request("https://shop.test/api/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
  );
  const body = await res.text();
  const json = body.startsWith("{") ? body : /^data: (.*)$/m.exec(body)![1]!;
  return JSON.parse(json).result;
}

const call = async (d: ShopMcpDeps, name: string, args: object = {}) => {
  const result = await rpc(d, "tools/call", { name, arguments: args });
  return { isError: result.isError === true, text: result.content[0].text as string };
};

describe("shop MCP server", () => {
  it("offers three read-only tools and nothing else", async () => {
    const { tools } = await rpc(deps(), "tools/list");
    expect(tools.map((t: { name: string }) => t.name)).toEqual([
      "list_products",
      "get_shop_info",
      "get_faqs",
    ]);
    for (const t of tools) expect(t.annotations.readOnlyHint).toBe(true);
  });

  it("lists active products with a link, without stock counts or internal fields", async () => {
    const listProducts = vi.fn(async () => [product]);
    const { text } = await call(deps({ listProducts }), "list_products", {
      search: "laptop",
      in_stock_only: true,
    });
    expect(listProducts).toHaveBeenCalledWith(
      expect.objectContaining({ is_active: true, search: "laptop", in_stock: true }),
    );
    const [p] = JSON.parse(text).products;
    expect(p).toMatchObject({
      name: "Test Laptop 15",
      category: "Laptops",
      in_stock: true,
      price: "₹40,000 – ₹45,000",
      url: "https://shop.test/inventory/p1",
    });
    expect(p).not.toHaveProperty("quantity");
    expect(text).not.toContain("internal text");
  });

  it("says the price is on request when the public may not see one", async () => {
    const hidden = { ...product, price_min: null, price_max: null };
    const { text } = await call(deps({ listProducts: async () => [hidden] }), "list_products");
    expect(JSON.parse(text).products[0].price).toMatch(/on request/i);
  });

  it("knows whether the shop is open, counting closure days as closed", async () => {
    const now = () => new Date("2026-12-22T06:00:00Z"); // Tuesday 11:30 in India
    expect((await call(deps({ now }), "get_shop_info")).text).toContain("Open right now: yes.");
    const closure = { from: "2026-12-22", until: "2026-12-22", reason: "test" };
    expect((await call(deps({ now, closure }), "get_shop_info")).text).toContain(
      "Open right now: no.",
    );
  });

  it("hides internal errors from the caller", async () => {
    const listFaqs = async () => {
      throw new Error("password authentication failed for db-host");
    };
    const result = await call(deps({ listFaqs }), "get_faqs");
    expect(result.isError).toBe(true);
    expect(result.text).not.toContain("db-host");
  });
});
