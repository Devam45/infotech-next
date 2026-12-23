/**
 * POST /api/admin/copilot — the owner copilot's chat stream (ADR-012).
 *
 * Owner-only. The agent can read catalog/leads/tickets/chats, draft WhatsApp
 * messages the owner sends themselves, and PROPOSE changes;
 * proposals are executed only when the owner approves them in the UI
 * (server actions in admin/copilot/actions.ts), and every execution is
 * written to the audit log.
 */

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { convertToModelMessages, stepCountIs, streamText, type UIMessage } from "ai";
import { container } from "@/infrastructure/container";
import { checkOwner } from "@/infrastructure/auth/owner-guard";
import { flushTracesLater, startTurnTrace } from "@/infrastructure/observability/tracing";
import {
  COPILOT_PROMPT_VERSION,
  buildCopilotSystemPrompt,
  buildCopilotTools,
} from "@/core/copilot/copilot-agent";
import { windowMessages } from "@/core/agent/AgentOrchestrator";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_COPILOT_STEPS = 8;
const HISTORY_WINDOW = 20;

const BodySchema = z
  .object({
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
      .min(1)
      .max(100),
  })
  .passthrough();

export async function POST(req: NextRequest): Promise<Response> {
  const owner = await checkOwner();
  if (owner.status !== "owner") {
    return NextResponse.json(
      { error: owner.status === "anonymous" ? "Unauthorized" : "Forbidden" },
      { status: owner.status === "anonymous" ? 401 : 403 },
    );
  }
  const actor = owner.user.email ?? "owner";

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "invalid_request" }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ code: "invalid_request" }, { status: 400 });
  const messages = windowMessages(parsed.data.messages as unknown as UIMessage[], HISTORY_WINDOW);

  try {
    const settings = await container.shopSettingsService.get();
    const tools = buildCopilotTools({
      service: container.copilotService,
      products: container.productRepository,
      // Meaning-based matches (active products) plus name matches, which
      // also find hidden products the owner may want to re-activate.
      searchProducts: async (query) => {
        const [semantic, byName] = await Promise.all([
          container.productService.semanticSearch(query, { limit: 10 }).catch(() => []),
          container.productRepository.find({ search: query, limit: 10 }),
        ]);
        const seen = new Set<string>();
        return [...semantic, ...byName].filter((p) => !seen.has(p.id) && seen.add(p.id));
      },
      categories: container.categoryRepository,
      leads: container.leadRepository,
      tickets: container.ticketRepository,
      reviews: container.reviewRepository,
      productImages: container.productImageService,
      conversations: container.conversationRepository,
      faqs: container.faqRepository,
      gapFinder: container.knowledgeGapFinder,
      judge: container.answerJudge,
      actor,
    });
    const trace = await startTurnTrace({
      name: "copilot-turn",
      sessionId: `copilot:${actor}`,
      tags: ["copilot"],
      metadata: { promptVersion: COPILOT_PROMPT_VERSION },
    });
    const modelMessages = await convertToModelMessages(messages, { tools });

    const result = trace.run(() =>
      streamText({
        model: container.copilotModel,
        system: buildCopilotSystemPrompt({
          shopName: settings.shop_name,
          ownerName: settings.owner_name,
          now: new Date(),
          timeZone: settings.time_zone,
        }),
        messages: modelMessages,
        tools,
        stopWhen: stepCountIs(MAX_COPILOT_STEPS),
        maxRetries: 0,
        abortSignal: req.signal,
        telemetry: { functionId: "copilot.turn" },
      }),
    );

    return result.toUIMessageStreamResponse({
      originalMessages: messages,
      sendReasoning: false,
      onEnd: () => {
        trace.end({ promptVersion: COPILOT_PROMPT_VERSION });
        flushTracesLater();
      },
      onError: (err) => {
        logger.error("copilot stream error", {
          err: err instanceof Error ? err.message : String(err),
        });
        return JSON.stringify({ code: "copilot_unavailable" });
      },
    });
  } catch (err) {
    logger.error("copilot could not start", {
      err: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ code: "server_error" }, { status: 500 });
  }
}
