/**
 * Loads the rows behind the Insights page (migrations 0005/0006).
 * Bounded queries — sized for a single shop, not a data warehouse.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { IInsightsRepository, InsightTurn, InsightsRows } from "@/ports/IInsightsRepository";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

const MAX_ROWS = 20_000;
const IN_BATCH = 200;

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export class SupabaseInsightsRepository implements IInsightsRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  async load(fromIso: string): Promise<InsightsRows> {
    const turnsQuery = this.db
      .from("chat_turns")
      .select(
        "created_at, session_id, conversation_id, message_id, outcome, language, model_id, failover_count, first_token_ms, total_ms, input_tokens, output_tokens, cache_hit, agent_mode",
      )
      .gte("created_at", fromIso)
      .order("created_at", { ascending: true })
      .limit(MAX_ROWS);
    const escalationsQuery = this.db
      .from("analytics_events")
      .select("session_id")
      .eq("name", "escalation_clicked")
      .eq("surface", "chat")
      .gte("created_at", fromIso)
      .limit(MAX_ROWS);
    const searchesQuery = this.db
      .from("analytics_events")
      .select("properties")
      .eq("name", "inventory_search")
      .gte("created_at", fromIso)
      .limit(MAX_ROWS);
    const leadsQuery = this.db
      .from("leads")
      .select("id, conversation_id, created_at, status")
      .gte("created_at", fromIso)
      .limit(MAX_ROWS);
    const ticketsQuery = this.db
      .from("tickets")
      .select("conversation_id")
      .gte("created_at", fromIso)
      .not("conversation_id", "is", null)
      .limit(MAX_ROWS);
    const feedbackQuery = this.db
      .from("turn_feedback")
      .select("session_id, message_id, value")
      .gte("created_at", fromIso)
      .limit(MAX_ROWS);
    const qualityQuery = this.db
      .from("turn_quality_scores")
      .select("overall, grounded, policy_ok")
      .gte("created_at", fromIso)
      .limit(MAX_ROWS);

    const [turns, escalations, searches, leads, tickets, feedback, quality] = await Promise.all([
      turnsQuery,
      escalationsQuery,
      searchesQuery,
      leadsQuery,
      ticketsQuery,
      feedbackQuery,
      qualityQuery,
    ]);
    for (const [label, r] of [
      ["turns", turns],
      ["escalations", escalations],
      ["searches", searches],
      ["leads", leads],
      ["tickets", tickets],
      ["feedback", feedback],
    ] as const) {
      if (r.error) translateSupabaseError(r.error, `load insights ${label}`);
    }

    const turnRows = (turns.data ?? []) as InsightTurn[];
    const conversationIds = [
      ...new Set(turnRows.map((t) => t.conversation_id).filter((id): id is string => !!id)),
    ];
    const conversations = (
      await Promise.all(
        chunks(conversationIds, IN_BATCH).map(async (ids) => {
          const { data, error } = await this.db
            .from("conversations")
            .select("id, session_id, language, classified_intent")
            .in("id", ids);
          if (error) translateSupabaseError(error, "load insights conversations");
          return data ?? [];
        }),
      )
    ).flat();

    const leadRows = (leads.data ?? []) as Array<{
      id: string;
      conversation_id: string | null;
      created_at: string;
      status: string;
    }>;
    const contacted = new Map<string, string>();
    for (const ids of chunks(
      leadRows.map((l) => l.id),
      IN_BATCH,
    )) {
      const { data, error } = await this.db
        .from("lead_status_history")
        .select("lead_id, changed_at")
        .in("lead_id", ids)
        .eq("to_status", "contacted")
        .eq("backfilled", false)
        .order("changed_at", { ascending: true });
      if (error) translateSupabaseError(error, "load lead history");
      for (const row of data ?? []) {
        if (!contacted.has(row.lead_id as string))
          contacted.set(row.lead_id as string, row.changed_at as string);
      }
    }

    return {
      turns: turnRows,
      conversations: conversations as InsightsRows["conversations"],
      escalatedSessions: new Set((escalations.data ?? []).map((e) => e.session_id as string)),
      leads: leadRows.map((l) => ({ ...l, first_contacted_at: contacted.get(l.id) ?? null })),
      ticketConversationIds: new Set((tickets.data ?? []).map((t) => t.conversation_id as string)),
      feedback: (feedback.data ?? []) as InsightsRows["feedback"],
      // Quality scores need migration 0006; absent table → no scores yet.
      quality: quality.error ? [] : ((quality.data ?? []) as InsightsRows["quality"]),
      searches: (searches.data ?? [])
        .map((s) => s.properties as { query?: unknown; result_count?: unknown })
        .filter((p) => typeof p.query === "string" && typeof p.result_count === "number")
        .map((p) => ({ query: p.query as string, result_count: p.result_count as number })),
    };
  }
}
