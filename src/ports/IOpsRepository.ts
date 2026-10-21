/**
 * Port for the nightly job's data access (migrations 0005/0006):
 * conversations to classify, answers to grade, retention clean-up.
 */

import type { ConversationIntent, TranscriptLine } from "./IConversationIntelligence";

export interface ConversationToClassify {
  id: string;
  transcript: TranscriptLine[];
}

export interface TurnToJudge {
  turnId: string;
  traceId: string | null;
  turnIndex: number;
  tools: string[];
  transcript: TranscriptLine[];
  /** When the answer was given (open/closed claims depend on it). */
  createdAt: string;
}

export interface QualityScoreRecord {
  turn_id: string;
  evaluator: string;
  overall: number;
  grounded: boolean;
  language_match: boolean;
  policy_ok: boolean;
  reasoning: string | null;
  judge_model: string | null;
}

export interface IOpsRepository {
  /** Conversations with turns since `sinceIso` and no classified intent yet. */
  findConversationsToClassify(sinceIso: string, limit: number): Promise<ConversationToClassify[]>;
  saveIntent(conversationId: string, intent: ConversationIntent, confidence: number): Promise<void>;
  /** Answered turns since `sinceIso` without a score from `evaluator`. */
  findTurnsToJudge(sinceIso: string, evaluator: string, limit: number): Promise<TurnToJudge[]>;
  saveQualityScore(record: QualityScoreRecord): Promise<void>;
}
