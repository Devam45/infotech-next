/**
 * After an answer has been sent: screen it with the safeguard, record a
 * flagged answer on its trace (Langfuse score "safeguard" = 0), and offer it
 * to the semantic cache only when it passed. A cached answer is replayed to
 * other customers, so a flagged one is never cached — and while the
 * safeguard is configured but unavailable, nothing is (a cache miss only
 * costs a normal agent run). With no safeguard configured, caching works
 * as before.
 */

import type { IAnswerSafeguard } from "@/ports/IAnswerSafeguard";
import type { IScoreSink } from "@/ports/IScoreSink";
import { logger } from "@/lib/logger";

export interface ScreenAnswerInput {
  question: string;
  answer: string;
  /** Null when tracing is off: a flag is then only logged. */
  traceId: string | null;
  /** Offers the answer to the semantic cache; omitted when not cacheable. */
  offerToCache?: () => Promise<unknown>;
}

export async function screenAnswer(
  input: ScreenAnswerInput,
  deps: { safeguard: IAnswerSafeguard | null; scores: IScoreSink },
): Promise<void> {
  if (!input.answer.trim()) return;
  const verdict = deps.safeguard
    ? await deps.safeguard.check({ question: input.question, answer: input.answer })
    : null;

  if (verdict?.violation) {
    logger.warn("answer flagged by safeguard", {
      traceId: input.traceId,
      category: verdict.category,
    });
    if (input.traceId) {
      await deps.scores.record({
        traceId: input.traceId,
        name: "safeguard",
        value: 0,
        comment: `${verdict.category}: ${verdict.rationale}`,
      });
    }
    return;
  }

  const passed = deps.safeguard === null || verdict !== null;
  if (passed && input.offerToCache) await input.offerToCache();
}
