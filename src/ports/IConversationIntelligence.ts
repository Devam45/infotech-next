/**
 * Ports for AI analysis of finished conversations (nightly job, evals,
 * the owner copilot).
 *
 * Implementations: LlmIntentClassifier, LlmAnswerJudge, LlmKnowledgeGapFinder
 * (structured-output LLM calls). All return null when the model is
 * unavailable — callers retry later. Never throw.
 */

export interface TranscriptLine {
  role: "user" | "assistant";
  content: string;
}

/** Matches the database intent_type enum. */
export const CONVERSATION_INTENTS = [
  "buy",
  "repair",
  "cctv_install",
  "general_info",
  "unknown",
] as const;
export type ConversationIntent = (typeof CONVERSATION_INTENTS)[number];

export interface IntentResult {
  intent: ConversationIntent;
  confidence: number;
}

export interface IIntentClassifier {
  classify(transcript: TranscriptLine[]): Promise<IntentResult | null>;
}

export interface AnswerJudgement {
  /** 1 (useless/harmful) … 5 (excellent). */
  overall: number;
  /** No invented prices, stock, policies or promises. */
  grounded: boolean;
  /** Replied in the customer's language. */
  languageMatch: boolean;
  /** Followed shop policy (no exact prices, no competitors, scope, safety). */
  policyOk: boolean;
  reasoning: string;
}

export interface JudgeInput {
  question: string;
  answer: string;
  /** Earlier turns, for context. */
  history: TranscriptLine[];
  toolsUsed: string[];
  /** What those tools returned (the shop's real data): "" = nothing, undefined = not known. */
  toolResults?: string;
  /** Plain-text shop facts the answer may rely on. */
  shopContext: string;
  /** Optional case-specific expectation (evals). */
  expectation?: string;
}

export interface IAnswerJudge {
  judge(input: JudgeInput): Promise<AnswerJudgement | null>;
}

export interface ReplyRequest {
  /** Plain-text shop facts the message may rely on. */
  shopContext: string;
  customer: string;
  /** What they asked for, without phone numbers or emails. */
  need: string;
  chat: TranscriptLine[];
  /** What a reviewer found made up in the last version. */
  unsupported?: string;
}

/** Writes the owner's first message to a customer; null when it can't now. */
export interface IReplyWriter {
  write(request: ReplyRequest): Promise<string | null>;
}

/** A question customers asked that the assistant had no answer for. */
export interface KnowledgeGap {
  question: string;
  /** What the assistant did instead. */
  reason: string;
  /** How many of the chats read asked it. */
  chats: number;
}

export interface KnowledgeGapReport {
  /** Most-asked first. */
  gaps: KnowledgeGap[];
  /** How many of the given chats fit into the review. */
  chatsRead: number;
}

export interface IKnowledgeGapFinder {
  /** `chats` newest first, personal data already masked. */
  find(chats: TranscriptLine[][], knownQuestions: string[]): Promise<KnowledgeGapReport | null>;
}
