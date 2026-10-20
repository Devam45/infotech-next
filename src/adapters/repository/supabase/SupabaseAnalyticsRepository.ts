/**
 * Supabase adapter for the observability tables (migrations 0005/0006).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AnalyticsEventRecord,
  ChatTurnRecord,
  IAnalyticsRepository,
  TurnFeedbackRecord,
} from "@/ports/IAnalyticsRepository";
import { logger } from "@/lib/logger";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

/** Columns added by migration 0006 (optional until it is applied). */
const LATER_COLUMNS = ["agent_mode", "agent_route"] as const;

export class SupabaseAnalyticsRepository implements IAnalyticsRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  async insertTurn(record: ChatTurnRecord): Promise<void> {
    const { error } = await this.db.from("chat_turns").insert(record);
    if (!error) return;
    // Migration 0006 not applied yet: keep recording without its columns.
    if (error.code === "PGRST204" && LATER_COLUMNS.some((c) => error.message.includes(c))) {
      logger.warn("chat_turns is missing 0006 columns; recording without them");
      const core = { ...record };
      for (const c of LATER_COLUMNS) delete core[c];
      const retry = await this.db.from("chat_turns").insert(core);
      if (retry.error) translateSupabaseError(retry.error, "record chat turn");
      return;
    }
    translateSupabaseError(error, "record chat turn");
  }

  async insertEvents(records: AnalyticsEventRecord[]): Promise<void> {
    if (records.length === 0) return;
    const { error } = await this.db.from("analytics_events").insert(records);
    if (error) translateSupabaseError(error, "record analytics events");
  }

  async upsertFeedback(record: TurnFeedbackRecord): Promise<void> {
    const { error } = await this.db
      .from("turn_feedback")
      .upsert(record, { onConflict: "session_id,message_id" });
    if (error) translateSupabaseError(error, "record answer feedback");
  }

  async findTraceId(sessionId: string, messageId: string): Promise<string | null> {
    const { data, error } = await this.db
      .from("chat_turns")
      .select("trace_id")
      .eq("session_id", sessionId)
      .eq("message_id", messageId)
      .not("trace_id", "is", null)
      .limit(1)
      .maybeSingle();
    if (error) translateSupabaseError(error, "find trace id");
    return (data?.trace_id as string | undefined) ?? null;
  }
}
