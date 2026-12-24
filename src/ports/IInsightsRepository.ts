/**
 * Port for loading the raw rows behind the Insights page for a time window.
 * KPIs are computed from these by core/domain/insights (pure, tested).
 */

export type TurnOutcome = "answered" | "error" | "offline_fallback" | "aborted";

export interface InsightTurn {
  created_at: string;
  session_id: string;
  conversation_id: string | null;
  message_id: string | null;
  outcome: TurnOutcome;
  language: string | null;
  model_id: string | null;
  failover_count: number;
  first_token_ms: number | null;
  total_ms: number;
  input_tokens: number | null;
  output_tokens: number | null;
  cache_hit: boolean;
  agent_mode: "single" | "multi" | null;
}

export interface InsightConversation {
  id: string;
  session_id: string;
  language: string | null;
  classified_intent: string | null;
}

export interface InsightLead {
  id: string;
  conversation_id: string | null;
  created_at: string;
  status: string;
  /** First time the lead moved to "contacted" (from status history), if ever. */
  first_contacted_at: string | null;
}

export interface InsightFeedback {
  session_id: string;
  message_id: string;
  value: 1 | -1;
}

export interface InsightQuality {
  overall: number;
  grounded: boolean;
  policy_ok: boolean;
}

export interface InsightSearch {
  query: string;
  result_count: number;
}

export interface InsightPageView {
  session_id: string;
  path: string;
  /** Host name of the other site the visit came from; only on its first page. */
  source: string | null;
}

export interface InsightsRows {
  turns: InsightTurn[];
  conversations: InsightConversation[];
  /** Sessions with an escalation_clicked event from the chat surface. */
  escalatedSessions: Set<string>;
  /** Sessions that tapped WhatsApp or call anywhere on the site. */
  contactedSessions: Set<string>;
  pageViews: InsightPageView[];
  leads: InsightLead[];
  ticketConversationIds: Set<string>;
  feedback: InsightFeedback[];
  quality: InsightQuality[];
  searches: InsightSearch[];
}

export interface IInsightsRepository {
  load(fromIso: string): Promise<InsightsRows>;
}
