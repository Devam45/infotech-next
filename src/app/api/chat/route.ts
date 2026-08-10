/**
 * POST /api/chat — the customer-facing chat endpoint (INF-076).
 *
 * Wire-up:
 *   Frontend (useChat hook) -> this route -> AgentOrchestrator ->
 *   streamText -> Gemini (or Groq fallback) -> streamed back.
 *
 * Contract:
 *   Request body: { messages: UIMessage[] }
 *   Response: streaming Response consumable by the AI SDK's useChat hook.
 *
 * Failure modes and their handling:
 *   - Malformed body (Zod fails)  -> 400 JSON error
 *   - Orchestrator throws OrchestratorUnavailableError (both LLMs down)
 *                                 -> streamed "shop is having trouble" message
 *                                    pointing customer to WhatsApp. Looks
 *                                    natural in the chat UI, doesn't break UX.
 *   - Any other unexpected error -> 500 JSON error (surfaces in ops)
 *
 * What's out of scope for this task (deferred):
 *   - Rate limiting per IP / session (INF-077)
 *   - Conversation persistence to the DB (INF-079)
 *   - Auth / user identification (project has no login flow yet)
 *
 * Runtime: Node.js (not Edge). Chosen because Supabase adapters used
 * downstream have full Node compatibility. Edge migration is a
 * separate optimization if latency ever becomes a bottleneck.
 */

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from "ai";
import { container } from "@/infrastructure/container";
import { OrchestratorUnavailableError } from "@/core/agent/AgentOrchestrator";
import { BUSINESS_PHONE_DISPLAY } from "@/lib/seo";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ============================================================================
// REQUEST VALIDATION
// ============================================================================

/**
 * We validate the SHAPE of the incoming body loosely — enough to
 * confirm this is a real chat request from the AI SDK, not enough to
 * re-parse every UIMessage field. The orchestrator + streamText
 * handle deeper validation of individual message parts.
 *
 * `.passthrough()` on the message shape means we accept new fields
 * from newer AI SDK versions without rejection. Zod strictness here
 * would create a fragile version-coupled endpoint.
 */
const RequestBodySchema = z.object({
  messages: z
    .array(
      z
        .object({
          id: z.string(),
          role: z.enum(["user", "assistant", "system"]),
          // parts is required in modern AI SDK versions but we don't
          // enforce shape — the orchestrator's convertToModelMessages
          // handles that.
          parts: z.array(z.unknown()).optional(),
        })
        .passthrough(),
    )
    .max(100), // sanity cap — no legitimate conversation is >100 turns
});

// ============================================================================
// FALLBACK MESSAGE
// ============================================================================

const OFFLINE_MESSAGE = `Sorry, the shop's chat is having some technical trouble right now. Please WhatsApp Rahul directly at ${BUSINESS_PHONE_DISPLAY} — he'll respond as soon as he's available.`;

/**
 * Build a synthetic streaming response containing the offline message.
 * The customer's chat UI receives a normal-looking assistant reply
 * even when both LLM providers are down.
 */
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
  // 1. Parse and validate the body.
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

  // 2. Delegate to the orchestrator.
  //    The orchestrator handles: language detection, system prompt,
  //    tool wiring, streamText, Groq fallback on 429/5xx.
  try {
    const result = await container.agentOrchestrator.process({
      // Cast is safe: we validated shape above and the orchestrator's
      // downstream code (convertToModelMessages) handles field-level
      // validation. Zod's passthrough on messages preserves fields
      // beyond what our schema declares.
      messages: parsed.data.messages as unknown as UIMessage[],
    });

    // The orchestrator returns the streamText result directly. Its
    // .toUIMessageStreamResponse() produces the SDK-compatible
    // streaming Response the frontend expects.
    return result.toUIMessageStreamResponse();
  } catch (err) {
    if (err instanceof OrchestratorUnavailableError) {
      // Both LLM providers failed. Give the customer a friendly
      // deflection to WhatsApp instead of a 500.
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

    // Anything else is an unexpected server-side bug. Surface with
    // a 500 so it's visible in monitoring; don't leak details.
    logger.error("chat route: unexpected error", {
      err: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
}
