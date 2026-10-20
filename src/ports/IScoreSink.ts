/**
 * Port for attaching quality signals to a trace in the observability
 * backend (customer 👍/👎, nightly AI grades).
 *
 * Implementations:
 *  - LangfuseScoreSink (when LANGFUSE_* keys are set)
 *  - NoopScoreSink (otherwise, and in tests)
 *
 * Contract: best effort, never throws.
 */

export interface TraceScore {
  traceId: string;
  /** e.g. "user_feedback", "judge_overall". */
  name: string;
  value: number;
  comment?: string;
}

export interface IScoreSink {
  record(score: TraceScore): Promise<void>;
}

export const noopScoreSink: IScoreSink = { record: async () => undefined };
