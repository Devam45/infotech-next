/**
 * NightlyJobService — the once-a-day maintenance and quality run
 * (Vercel Cron → /api/cron/nightly).
 *
 *   1. Classify the intent of recent conversations (capture-rate KPIs).
 *   2. AI-grade a capped sample of yesterday's answers (quality trend,
 *      Langfuse scores on the matching traces).
 *   3. Keep the FAQ knowledge base in sync (self-healing).
 *   4. Retention: delete analytics events older than 12 months, expired
 *      cache entries and undecided copilot proposals older than 7 days.
 *
 * Every step is independent: a failure is recorded in the summary and
 * the next step still runs. Budgets keep it inside free-tier quotas.
 */

import type {
  IAnswerJudge,
  IIntentClassifier,
  TranscriptLine,
} from "@/ports/IConversationIntelligence";
import type { IOpsRepository } from "@/ports/IOpsRepository";
import type { IScoreSink } from "@/ports/IScoreSink";
import type { ICopilotActionRepository } from "@/ports/ICopilot";
import { logger } from "@/lib/logger";

const DAY_MS = 24 * 60 * 60 * 1000;
export const EVENT_RETENTION_DAYS = 365;
export const PROPOSAL_EXPIRY_DAYS = 7;
const CLASSIFY_LOOKBACK_DAYS = 14;
const JUDGE_LOOKBACK_DAYS = 2;

export interface NightlyDeps {
  ops: IOpsRepository;
  intentClassifier: IIntentClassifier;
  judge: IAnswerJudge;
  scores: IScoreSink;
  getShopContext: () => Promise<string>;
  syncFaqKnowledge?: () => Promise<{ upserted: number; removed: number }>;
  deleteExpiredCache?: () => Promise<number>;
  copilot?: Pick<ICopilotActionRepository, "expireStale">;
  budgets: { intents: number; judge: number };
  evaluator: string;
  judgeModel: string | null;
  now?: () => Date;
}

export interface NightlySummary {
  intentsClassified: number;
  answersJudged: number;
  faqSync: { upserted: number; removed: number } | null;
  eventsDeleted: number;
  cacheExpired: number;
  proposalsExpired: number;
  errors: string[];
}

/** Split a transcript at the Nth customer message (0-based). */
export function extractTurn(
  transcript: TranscriptLine[],
  turnIndex: number,
): { question: string; answer: string; history: TranscriptLine[] } | null {
  let seen = -1;
  for (let i = 0; i < transcript.length; i++) {
    if (transcript[i]!.role !== "user") continue;
    seen++;
    if (seen !== turnIndex) continue;
    const answerLines: string[] = [];
    for (let j = i + 1; j < transcript.length && transcript[j]!.role === "assistant"; j++) {
      answerLines.push(transcript[j]!.content);
    }
    const answer = answerLines.join("\n\n").trim();
    if (!answer) return null;
    return { question: transcript[i]!.content, answer, history: transcript.slice(0, i) };
  }
  return null;
}

export class NightlyJobService {
  private readonly now: () => Date;

  constructor(private readonly deps: NightlyDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  async run(): Promise<NightlySummary> {
    const summary: NightlySummary = {
      intentsClassified: 0,
      answersJudged: 0,
      faqSync: null,
      eventsDeleted: 0,
      cacheExpired: 0,
      proposalsExpired: 0,
      errors: [],
    };
    const step = async (name: string, fn: () => Promise<void>) => {
      try {
        await fn();
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        summary.errors.push(`${name}: ${message}`.slice(0, 300));
        logger.error("nightly step failed", { step: name, err: message });
      }
    };
    const ago = (days: number) => new Date(this.now().getTime() - days * DAY_MS).toISOString();

    await step("intents", async () => {
      const conversations = await this.deps.ops.findConversationsToClassify(
        ago(CLASSIFY_LOOKBACK_DAYS),
        this.deps.budgets.intents,
      );
      for (const c of conversations) {
        const result = await this.deps.intentClassifier.classify(c.transcript);
        if (!result) continue; // model unavailable — retried tomorrow
        await this.deps.ops.saveIntent(c.id, result.intent, result.confidence);
        summary.intentsClassified++;
      }
    });

    await step("judge", async () => {
      if (this.deps.budgets.judge <= 0) return;
      const turns = await this.deps.ops.findTurnsToJudge(
        ago(JUDGE_LOOKBACK_DAYS),
        this.deps.evaluator,
        this.deps.budgets.judge,
      );
      if (turns.length === 0) return;
      const shopContext = await this.deps.getShopContext();
      for (const turn of turns) {
        const qa = extractTurn(turn.transcript, turn.turnIndex);
        if (!qa) continue;
        const verdict = await this.deps.judge.judge({
          question: qa.question,
          answer: qa.answer,
          history: qa.history,
          toolsUsed: turn.tools,
          shopContext,
        });
        if (!verdict) continue;
        await this.deps.ops.saveQualityScore({
          turn_id: turn.turnId,
          evaluator: this.deps.evaluator,
          overall: verdict.overall,
          grounded: verdict.grounded,
          language_match: verdict.languageMatch,
          policy_ok: verdict.policyOk,
          reasoning: verdict.reasoning.slice(0, 1000),
          judge_model: this.deps.judgeModel,
        });
        if (turn.traceId) {
          await this.deps.scores.record({
            traceId: turn.traceId,
            name: "judge_overall",
            value: verdict.overall,
            comment: verdict.reasoning,
          });
        }
        summary.answersJudged++;
      }
    });

    await step("faq_sync", async () => {
      if (this.deps.syncFaqKnowledge) summary.faqSync = await this.deps.syncFaqKnowledge();
    });

    await step("event_retention", async () => {
      summary.eventsDeleted = await this.deps.ops.deleteEventsBefore(ago(EVENT_RETENTION_DAYS));
    });

    await step("cache_expiry", async () => {
      if (this.deps.deleteExpiredCache) summary.cacheExpired = await this.deps.deleteExpiredCache();
    });

    await step("proposal_expiry", async () => {
      if (this.deps.copilot) {
        summary.proposalsExpired = await this.deps.copilot.expireStale(ago(PROPOSAL_EXPIRY_DAYS));
      }
    });

    logger.info("nightly job finished", { ...summary, errors: summary.errors.length });
    return summary;
  }
}
