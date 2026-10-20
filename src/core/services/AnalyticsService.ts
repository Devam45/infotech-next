/**
 * AnalyticsService — writes the first-party observability record.
 *
 *  - recordTurn:   one `chat_turns` row per customer message (from the
 *                  chat route, with TurnMetricsCollector's summary)
 *  - handlePayload: browser events and 👍/👎 (from /api/events)
 *
 * Recording must never affect the customer, so recordTurn never throws.
 * handlePayload reports "invalid" / "failed" so the endpoint can answer
 * with the right status, but it also never throws.
 */

import type { IAnalyticsRepository } from "@/ports/IAnalyticsRepository";
import { noopScoreSink, type IScoreSink } from "@/ports/IScoreSink";
import type { SupportedLanguage } from "@/ports/ILanguageDetector";
import type { TurnMetrics } from "@/core/agent/turn-metrics";
import { AnalyticsPayloadSchema } from "@/core/domain/Analytics";
import { logger } from "@/lib/logger";

export interface RecordTurnInput {
  sessionId: string;
  conversationId: string | null;
  messageId: string | null;
  /** 0-based index of this customer message within the conversation. */
  turnIndex: number;
  locale: SupportedLanguage | null;
  language: SupportedLanguage | null;
  promptVersion: string | null;
  metrics: TurnMetrics;
  cacheHit?: boolean;
  traceId?: string | null;
  agentMode?: "single" | "multi" | null;
  agentRoute?: string | null;
}

export type PayloadResult = "accepted" | "invalid" | "failed";

export class AnalyticsService {
  constructor(
    private readonly repo: IAnalyticsRepository,
    /** Where 👍/👎 are mirrored as trace scores (Langfuse), if configured. */
    private readonly scores: IScoreSink = noopScoreSink,
  ) {}

  async recordTurn(input: RecordTurnInput): Promise<void> {
    const m = input.metrics;
    try {
      await this.repo.insertTurn({
        session_id: input.sessionId,
        conversation_id: input.conversationId,
        message_id: input.messageId,
        turn_index: input.turnIndex,
        locale: input.locale,
        language: input.language,
        outcome: m.outcome,
        model_id: m.modelId,
        models_used: m.modelsUsed,
        failover_count: m.failoverCount,
        step_count: m.stepCount,
        tools: m.tools,
        first_token_ms: m.firstTokenMs === null ? null : Math.round(m.firstTokenMs),
        total_ms: Math.round(m.totalMs),
        input_tokens: m.inputTokens,
        output_tokens: m.outputTokens,
        cached_input_tokens: m.cachedInputTokens,
        reasoning_tokens: m.reasoningTokens,
        prompt_version: input.promptVersion,
        cache_hit: input.cacheHit ?? false,
        trace_id: input.traceId ?? null,
        error_kind: m.errorKind,
        agent_mode: input.agentMode ?? null,
        agent_route: input.agentRoute?.slice(0, 40) ?? null,
      });
    } catch (err) {
      logger.error("could not record chat turn", {
        outcome: m.outcome,
        err: err instanceof Error ? err.message : String(err),
      });
    }
  }

  async handlePayload(raw: unknown): Promise<PayloadResult> {
    const parsed = AnalyticsPayloadSchema.safeParse(raw);
    if (!parsed.success) return "invalid";
    const payload = parsed.data;
    try {
      if (payload.kind === "feedback") {
        await this.repo.upsertFeedback({
          session_id: payload.sessionId,
          message_id: payload.messageId,
          value: payload.value,
        });
        const traceId = await this.repo
          .findTraceId(payload.sessionId, payload.messageId)
          .catch(() => null);
        if (traceId) {
          await this.scores.record({ traceId, name: "user_feedback", value: payload.value });
        }
      } else {
        await this.repo.insertEvents(
          payload.events.map((e) => ({
            session_id: payload.sessionId,
            name: e.name,
            surface: e.surface ?? null,
            properties: e.properties,
          })),
        );
      }
      return "accepted";
    } catch (err) {
      logger.error("could not record analytics payload", {
        kind: payload.kind,
        err: err instanceof Error ? err.message : String(err),
      });
      return "failed";
    }
  }
}

/** 0-based index of the latest customer message in a chat history. */
export function userTurnIndex(messages: ReadonlyArray<{ role: string }>): number {
  return Math.max(0, messages.filter((m) => m.role === "user").length - 1);
}
