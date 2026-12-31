# ADR-017: A public, read-only MCP server

**Status:** Accepted
**Date:** 2026-12-24

## Context

People ask their own AI apps where to buy or repair a laptop. Those apps can use
a shop's data directly through the Model Context Protocol (MCP) instead of guessing from web pages.

## Decision

`/api/mcp` serves three tools with the official SDK (`@modelcontextprotocol/server`):
`list_products`, `get_shop_info` and `get_faqs`.

- **Only what the public site shows.** No customer data, no exact stock counts, no internal fields.
  Prices follow `PRICES_ON_REQUEST`. No sign-in is needed, because there is nothing to protect.
- **Read-only.** No leads, bookings or repair status: those stay in the site's chat, which asks for
  consent and is covered by the AI quality gate. Callers get the WhatsApp link instead.
- **No model calls.** The caller's AI does the thinking, so it costs the shop no AI quota.
- **Bounded.** 60 requests a minute per IP (`MCP_RATE_LIMIT_PER_MIN`), 64 KB per request, 15 seconds,
  no open streams. Internal errors are logged, never returned.
- **A page shows customers how** (`/connect`, 2026-12-31): the address to copy, the steps in Claude and
  ChatGPT, example questions and the limits. The apps rename their menus; recheck the steps now and
  then and update `STEPS_CHECKED` in the page.

## Consequences

- Several customers of one AI app can share that app's IP address and its limit. Raise the limit if
  the 429s are real customers.
- Lists the newest 50 products; add paging when the shop has more.
