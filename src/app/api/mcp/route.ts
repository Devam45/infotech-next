/**
 * /api/mcp — the shop's public, read-only MCP server (Streamable HTTP,
 * stateless). Add this URL as a custom connector in an AI app to let it look
 * up stock, shop details and FAQs. See infrastructure/mcp/shop-mcp-server.ts.
 */

import { createMcpHandler } from "@modelcontextprotocol/server";
import { NextResponse, type NextRequest } from "next/server";
import { container } from "@/infrastructure/container";
import { createShopMcpServer } from "@/infrastructure/mcp/shop-mcp-server";
import { publicPrices } from "@/infrastructure/public-prices";
import { SITE_URL } from "@/infrastructure/seo";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { extractClientIp } from "@/lib/http-utils";
import { logger } from "@/lib/logger";
import { SHOP_CLOSURE } from "@/lib/shop-closure";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

const mcp = createMcpHandler(
  () =>
    createShopMcpServer({
      siteUrl: SITE_URL,
      closure: SHOP_CLOSURE,
      getSettings: getShopSettings,
      listProducts: async (filter) =>
        (await container.productRepository.find(filter)).map(publicPrices),
      listCategories: () => container.categoryRepository.findAllActive(),
      listFaqs: () => container.faqRepository.findAllPublished(),
    }),
  {
    maxRequestBodySize: 64 * 1024,
    // Nothing here changes while a client waits, and an open stream would hold
    // a serverless function: no subscriptions.
    maxSubscriptions: 0,
    onerror: (err) => logger.warn("mcp request refused", { err: err.message }),
  },
);

async function serve(req: NextRequest): Promise<Response> {
  const limit = await container.mcpRateLimiter.check(extractClientIp(req));
  if (!limit.allowed) {
    return NextResponse.json(
      { code: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) } },
    );
  }
  return mcp.fetch(req);
}

export { serve as DELETE, serve as GET, serve as POST };
