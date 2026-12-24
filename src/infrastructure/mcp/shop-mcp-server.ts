/**
 * The shop as an MCP server: customers' AI apps can look
 * up stock, shop details and FAQs. Read-only, no sign-in, and only what the
 * public site already shows: no customer data, no exact stock counts, and
 * prices follow PRICES_ON_REQUEST through `listProducts`.
 */

import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { Category, FaqEntry, Product, ProductFilter, ShopSettings } from "@/ports/types";
import { computeOpenStatus } from "@/core/domain/opening-hours";
import { describeShopFacts } from "@/infrastructure/shop-facts";
import { formatPriceRange } from "@/i18n/format";
import { mapsSearchUrl, oneLineAddress, whatsappUrl } from "@/lib/shop";
import type { ShopClosure } from "@/lib/shop-closure";
import { logger } from "@/lib/logger";

export interface ShopMcpDeps {
  siteUrl: string;
  closure: ShopClosure | null;
  getSettings: () => Promise<ShopSettings>;
  /** Products with the prices the public may see. */
  listProducts: (filter: ProductFilter) => Promise<Product[]>;
  listCategories: () => Promise<Category[]>;
  listFaqs: () => Promise<FaqEntry[]>;
  now?: () => Date;
}

const MAX_PRODUCTS = 50;
const READ_ONLY = { readOnlyHint: true, openWorldHint: false } as const;

/** The caller's AI gets a plain sentence, never our internal error text. */
async function answer(tool: string, build: () => Promise<string>) {
  try {
    return { content: [{ type: "text" as const, text: await build() }] };
  } catch (err) {
    logger.error("mcp tool failed", { tool, err });
    return {
      isError: true,
      content: [{ type: "text" as const, text: "This is unavailable right now. Try again later." }],
    };
  }
}

export async function createShopMcpServer(deps: ShopMcpDeps): Promise<McpServer> {
  const shop = await deps.getSettings();
  const server = new McpServer(
    { name: "infotech-shop", title: shop.shop_name, version: "1.0.0" },
    {
      instructions: `${shop.shop_name} is a computer shop in ${shop.address_locality}, ${shop.address_region}. Stock and prices change: tell the customer to confirm with the shop before visiting. Nothing can be ordered or booked here; give them the WhatsApp link instead.`,
    },
  );

  server.registerTool(
    "list_products",
    {
      title: "List products",
      description: `Products at ${shop.shop_name}: name, specs, price range, whether in stock, and a link. Leave "search" out to see everything.`,
      inputSchema: z.object({
        search: z.string().max(100).optional().describe("Part of a name, brand or model"),
        in_stock_only: z.boolean().optional(),
      }),
      annotations: READ_ONLY,
    },
    ({ search, in_stock_only }) =>
      answer("list_products", async () => {
        const [products, categories] = await Promise.all([
          // shortcut: newest 50; add paging once the shop lists more than that.
          deps.listProducts({
            is_active: true,
            search,
            in_stock: in_stock_only || undefined,
            limit: MAX_PRODUCTS,
          }),
          deps.listCategories(),
        ]);
        return JSON.stringify({
          products: products.map((p) => ({
            name: p.name,
            brand: p.brand,
            model: p.model,
            category: categories.find((c) => c.id === p.category_id)?.name ?? null,
            condition: p.condition,
            specs: p.specs,
            description: p.description,
            in_stock: p.quantity > 0,
            price: formatPriceRange(p.price_min, p.price_max, "en") ?? "On request: ask the shop",
            url: `${deps.siteUrl}/inventory/${p.id}`,
          })),
          more_not_shown: products.length === MAX_PRODUCTS,
        });
      }),
  );

  server.registerTool(
    "get_shop_info",
    {
      title: "Shop details",
      description:
        "Address, opening hours, whether the shop is open right now, phone, WhatsApp and services.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    () =>
      answer("get_shop_info", async () => {
        const now = deps.now?.() ?? new Date();
        const { open } = computeOpenStatus(shop.weekly_hours, now, shop.time_zone, deps.closure);
        return [
          describeShopFacts(shop, now, deps.closure),
          `Open right now: ${open ? "yes" : "no"}.`,
          `Address: ${oneLineAddress(shop)}.`,
          `Map: ${mapsSearchUrl(shop.shop_name, shop)}`,
          `WhatsApp: ${whatsappUrl(shop.phone_mobile)}`,
          `Website: ${deps.siteUrl}`,
        ].join("\n");
      }),
  );

  server.registerTool(
    "get_faqs",
    {
      title: "Common questions",
      description: "The shop's own answers on repairs, warranty, payment, CCTV and visiting.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    () =>
      answer("get_faqs", async () =>
        JSON.stringify(
          (await deps.listFaqs()).map(({ category, question, answer: text }) => ({
            category,
            question,
            answer: text,
          })),
        ),
      ),
  );

  return server;
}
