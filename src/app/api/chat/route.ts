/**
 * POST /api/chat — the customer-facing chat endpoint.
 *
 * Wire-up (INF-076, updated in INF-077 to add rate limiting):
 *   Frontend (useChat hook) -> this route -> [rate limit] ->
 *   [body validation] -> AgentOrchestrator -> streamText ->
 *   Gemini (or Groq fallback) -> streamed back.
 *
 * Request lifecycle order matters:
 *   1. Rate limit check (INF-077) — cheap, always runs, protects
 *      downstream from spam even when the body is malformed
 *   2. Body validation (Zod)      — cheap
 *   3. Orchestrator call          — expensive; only reached when
 *                                   the client is legitimate
 *
 * Failure modes and their handling:
 *   - Rate-limit exceeded         -> 429 JSON with Retry-After header
 *   - Malformed body (Zod fails)  -> 400 JSON error
 *   - Orchestrator throws OrchestratorUnavailableError (both LLMs down)
 *                                 -> streamed "shop is having trouble" message
 *                                    pointing customer to WhatsApp. Looks
 *                                    natural in the chat UI, doesn't break UX.
 *   - Any other unexpected error  -> 500 JSON error (surfaces in ops)
 *
 * Runtime: Node.js (not Edge). Chosen because Supabase adapters used
 * downstream have full Node compatibility.
 */

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from "ai";
import { container } from "@/infrastructure/container";
import { OrchestratorUnavailableError } from "@/core/agent/AgentOrchestrator";
import { BUSINESS_PHONE_DISPLAY } from "@/lib/seo";
import { logger } from "@/lib/logger";
import { extractClientIp } from "@/lib/http-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ============================================================================
// REQUEST VALIDATION
// ============================================================================

const RequestBodySchema = z
  .object({
    // @ai-sdk/react v4 sends additional fields (id, trigger) alongside
    // messages. Use .passthrough() so unknown top-level fields are ignored
    // rather than causing a validation failure that silently kills the stream.
    messages: z
      .array(
        z
          .object({
            id: z.string(),
            role: z.enum(["user", "assistant", "system"]),
            parts: z.array(z.unknown()).optional(),
          })
          .passthrough(),
      )
      .max(100),
  })
  .passthrough();

// ============================================================================
// FALLBACK MESSAGE
// ============================================================================

const OFFLINE_MESSAGE = `Sorry, the shop's chat is having some technical trouble right now. Please WhatsApp Rahul directly at ${BUSINESS_PHONE_DISPLAY} — he'll respond as soon as he's available.`;

function createOfflineStreamResponse(): Response {
  const stream = createUIMessageStream({
    execute: ({ writer }) => {
      writer.write({
        type: "text-start",
        id: "offline-msg-1",
      });
      writer.write({
        type: "text-delta",
        id: "offline-msg-1",
        delta: OFFLINE_MESSAGE,
      });
      writer.write({
        type: "text-end",
        id: "offline-msg-1",
      });
    },
  });
  return createUIMessageStreamResponse({ stream });
}

// ============================================================================
// ROUTE HANDLER
// ============================================================================

export async function POST(req: NextRequest): Promise<Response> {
  // 1. Rate limit check — happens FIRST, before body parsing.
  //    Protects against malformed-request spam and DDOS attempts.
  const identifier = extractClientIp(req);
  const rateLimitResult = await container.chatRateLimiter.check(identifier);

  if (!rateLimitResult.allowed) {
    const retryAfterSeconds = Math.ceil(rateLimitResult.retryAfterMs / 1000);
    logger.info("chat rate limit hit", {
      identifier,
      retryAfterSeconds,
    });
    return NextResponse.json(
      {
        error: "Too many requests",
        retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds),
          "X-RateLimit-Limit": String(rateLimitResult.limit),
          "X-RateLimit-Remaining": "0",
        },
      },
    );
  }

  // 2. Parse and validate the body.
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON in request body" }, { status: 400 });
  }

  const parsed = RequestBodySchema.safeParse(body);
  if (!parsed.success) {
    logger.warn("chat request rejected: invalid body shape", {
      issues: parsed.error.issues.slice(0, 5),
    });
    return NextResponse.json(
      { error: "Invalid request body", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  // 3. Delegate to the orchestrator.
  try {
    const result = await container.agentOrchestrator.process({
      messages: parsed.data.messages as unknown as UIMessage[],
    });

    // Pass onError so mid-stream errors (e.g. Gemini 429 that arrives
    // asynchronously after the stream has already started) are caught and
    // surfaced to the client as a readable error message rather than a
    // silent stream termination that shows "Couldn't send that message."
    return result.toUIMessageStreamResponse({
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err);
        logger.error("stream error after handoff", { err: msg });
        // Return a user-friendly message — the real error is logged above.
        return "Sorry, something went wrong on our end. Please try again in a moment.";
      },
    });
  } catch (err) {
    if (err instanceof OrchestratorUnavailableError) {
      logger.error("orchestrator unavailable; returning offline message", {
        primaryError:
          err.primaryError instanceof Error ? err.primaryError.message : String(err.primaryError),
        fallbackError:
          err.fallbackError instanceof Error
            ? err.fallbackError.message
            : String(err.fallbackError),
      });
      return createOfflineStreamResponse();
    }

    logger.error("chat route: unexpected error", {
      err: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
}
