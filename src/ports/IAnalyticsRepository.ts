/**
 * Port for the first-party observability record (migration 0005):
 * per-turn metrics, product events and answer feedback.
 *
 * Implementations:
 *  - SupabaseAnalyticsRepository (default)
 *  - in-memory fakes in unit tests
 *
 * Records mirror the table columns (snake_case) so adapters stay trivial.
 */

import type { SupportedLanguage } from "./ILanguageDetector";

export interface ChatTurnRecord {
  session_id: string;
  conversation_id: string | null;
  message_id: string | null;
  turn_index: number;
  locale: SupportedLanguage | null;
  language: SupportedLanguage | null;
  outcome: "answered" | "error" | "offline_fallback" | "aborted";
  model_id: string | null;
  models_used: string[];
  failover_count: number;
  step_count: number;
  tools: string[];
  first_token_ms: number | null;
  total_ms: number;
  input_tokens: number | null;
  output_tokens: number | null;
  cached_input_tokens: number | null;
  reasoning_tokens: number | null;
  prompt_version: string | null;
  cache_hit: boolean;
  trace_id: string | null;
  error_kind: string | null;
  /** Migration 0006: which architecture answered ("single" / "multi"). */
  agent_mode?: "single" | "multi" | null;
  /** Migration 0006: specialist path, e.g. "sales>repair". */
  agent_route?: string | null;
}

export interface AnalyticsEventRecord {
  session_id: string;
  name: string;
  surface: string | null;
  properties: Record<string, string | number | boolean>;
}

export interface TurnFeedbackRecord {
  session_id: string;
  message_id: string;
  value: 1 | -1;
}

export interface IAnalyticsRepository {
  insertTurn(record: ChatTurnRecord): Promise<void>;
  insertEvents(records: AnalyticsEventRecord[]): Promise<void>;
  /** One vote per (session, message); a new vote replaces the old one. */
  upsertFeedback(record: TurnFeedbackRecord): Promise<void>;
  /** Trace id recorded for a reply, to attach feedback to the trace. */
  findTraceId(sessionId: string, messageId: string): Promise<string | null>;
}
