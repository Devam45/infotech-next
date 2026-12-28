/**
 * POST /api/events — product analytics and answer feedback from the browser.
 *
 * Accepts `navigator.sendBeacon` payloads (JSON text, any content type):
 *   { kind: "events",   sessionId, events: [{ name, surface?, properties? }] }
 *   { kind: "feedback", sessionId, messageId, value: 1 | -1 }
 *
 * Only the closed set of events in core/domain/Analytics.ts is accepted.
 * No IP address is stored; the IP is used only for rate limiting.
 *
 * Responses: 204 stored · 400 invalid · 413 too large · 429 rate limited
 *            503 storage unavailable
 */

import { NextResponse, type NextRequest } from "next/server";
import { container } from "@/infrastructure/container";
import { extractClientIp } from "@/lib/http-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8 * 1024;
/** This computer, the local network and preview deployments. */
const TEST_COPY = /^(localhost|[\d.]+)(:|$)|\.vercel\.app$/;

export async function POST(req: NextRequest): Promise<Response> {
  // Test copies can share the live database: their visits are not customers.
  if (TEST_COPY.test(req.headers.get("host") ?? "")) return new NextResponse(null, { status: 204 });

  const limit = await container.eventsRateLimiter.check(extractClientIp(req));
  if (!limit.allowed) {
    return NextResponse.json(
      { code: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) } },
    );
  }

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return NextResponse.json({ code: "too_large" }, { status: 413 });

  const text = await req.text();
  if (text.length > MAX_BODY_BYTES)
    return NextResponse.json({ code: "too_large" }, { status: 413 });

  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return NextResponse.json({ code: "invalid_request" }, { status: 400 });
  }

  const result = await container.analytics.handlePayload(payload);
  if (result === "invalid") return NextResponse.json({ code: "invalid_request" }, { status: 400 });
  if (result === "failed") return NextResponse.json({ code: "unavailable" }, { status: 503 });
  return new NextResponse(null, { status: 204 });
}
