/**
 * Supabase adapter for the nightly job (IOpsRepository).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ConversationToClassify,
  IOpsRepository,
  QualityScoreRecord,
  TurnToJudge,
} from "@/ports/IOpsRepository";
import type { ConversationIntent, TranscriptLine } from "@/ports/IConversationIntelligence";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

function toTranscript(messages: unknown): TranscriptLine[] {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter(
      (m): m is { role: "user" | "assistant"; content: string } =>
        !!m &&
        typeof m === "object" &&
        ((m as { role?: unknown }).role === "user" ||
          (m as { role?: unknown }).role === "assistant") &&
        typeof (m as { content?: unknown }).content === "string",
    )
    .map((m) => ({ role: m.role, content: m.content }));
}

export class SupabaseOpsRepository implements IOpsRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  async findConversationsToClassify(
    sinceIso: string,
    limit: number,
  ): Promise<ConversationToClassify[]> {
    if (limit <= 0) return [];
    const { data, error } = await this.db
      .from("conversations")
      .select("id, messages")
      .is("classified_intent", null)
      .gt("message_count", 0)
      .gte("updated_at", sinceIso)
      .order("updated_at", { ascending: false })
      .limit(limit);
    if (error) translateSupabaseError(error, "find conversations to classify");
    return (data ?? []).map((row) => ({
      id: row.id as string,
      transcript: toTranscript(row.messages),
    }));
  }

  async saveIntent(
    conversationId: string,
    intent: ConversationIntent,
    confidence: number,
  ): Promise<void> {
    const { error } = await this.db
      .from("conversations")
      .update({
        classified_intent: intent,
        intent_confidence: Math.min(1, Math.max(0, confidence)),
        intent_classified_at: new Date().toISOString(),
      })
      .eq("id", conversationId);
    if (error) translateSupabaseError(error, "save classified intent");
  }

  async findTurnsToJudge(
    sinceIso: string,
    evaluator: string,
    limit: number,
  ): Promise<TurnToJudge[]> {
    if (limit <= 0) return [];
    // Fetch a larger window, then drop turns that already have a score.
    const { data, error } = await this.db
      .from("chat_turns")
      .select("id, trace_id, turn_index, tools, conversation_id, turn_quality_scores(evaluator)")
      .eq("outcome", "answered")
      .eq("cache_hit", false)
      .not("conversation_id", "is", null)
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false })
      .limit(limit * 4);
    if (error) translateSupabaseError(error, "find turns to judge");

    const pending = (data ?? [])
      .filter(
        (row) =>
          !((row.turn_quality_scores as Array<{ evaluator: string }> | null) ?? []).some(
            (s) => s.evaluator === evaluator,
          ),
      )
      .slice(0, limit);
    if (pending.length === 0) return [];

    const ids = [...new Set(pending.map((r) => r.conversation_id as string))];
    const { data: convs, error: convError } = await this.db
      .from("conversations")
      .select("id, messages")
      .in("id", ids);
    if (convError) translateSupabaseError(convError, "load transcripts to judge");
    const transcripts = new Map(
      (convs ?? []).map((c) => [c.id as string, toTranscript(c.messages)]),
    );

    return pending.map((row) => ({
      turnId: row.id as string,
      traceId: (row.trace_id as string | null) ?? null,
      turnIndex: row.turn_index as number,
      tools: (row.tools as string[] | null) ?? [],
      transcript: transcripts.get(row.conversation_id as string) ?? [],
    }));
  }

  async saveQualityScore(record: QualityScoreRecord): Promise<void> {
    const { error } = await this.db
      .from("turn_quality_scores")
      .upsert(record, { onConflict: "turn_id,evaluator" });
    if (error) translateSupabaseError(error, "save quality score");
  }

  async deleteEventsBefore(beforeIso: string): Promise<number> {
    const { count, error } = await this.db
      .from("analytics_events")
      .delete({ count: "exact" })
      .lt("created_at", beforeIso);
    if (error) translateSupabaseError(error, "delete old analytics events");
    return count ?? 0;
  }
}
