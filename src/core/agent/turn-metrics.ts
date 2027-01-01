/**
 * Per-turn metrics — what happened while answering one customer message.
 *
 * The chat route creates a collector when the request arrives, the
 * orchestrator wires it into streamText's callbacks, and the route calls
 * finish() when the reply stream ends. The result is written to
 * `chat_turns` (definitions: docs/05-planning/kpi-definitions.md).
 *
 * Provider-neutral: reads only AI SDK step results and the served-model
 * tag set by the model-fallback middleware (ports/served-model).
 */

import { readServedModel } from "@/ports/served-model";

export type TurnOutcome = "answered" | "error" | "offline_fallback" | "aborted";

export interface TurnMetrics {
  outcome: TurnOutcome;
  /** Request start → first text token; null when no text was streamed. */
  firstTokenMs: number | null;
  /** Request start → end of the reply. */
  totalMs: number;
  /** "provider:model" that produced the final step. */
  modelId: string | null;
  /** Distinct models that produced steps, in order of first use. */
  modelsUsed: string[];
  /** Failovers across all steps (attempt − 1, summed). */
  failoverCount: number;
  stepCount: number;
  /** Distinct tools the agent called, in order of first use. */
  tools: string[];
  inputTokens: number | null;
  outputTokens: number | null;
  cachedInputTokens: number | null;
  reasoningTokens: number | null;
  /** Error class (never the message, which could echo customer text). */
  errorKind: string | null;
}

/** The subset of an AI SDK StepResult the collector reads. */
export interface StepLike {
  model?: { provider: string; modelId: string };
  response?: { modelId?: string };
  providerMetadata?: unknown;
  toolCalls?: ReadonlyArray<{ toolName: string }>;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
    inputTokenDetails?: { cacheReadTokens?: number };
    outputTokenDetails?: { reasoningTokens?: number };
  };
}

const MAX_ERROR_KIND = 60;

export class TurnMetricsCollector {
  private readonly startedAt: number;
  private firstTokenAt: number | null = null;
  private readonly steps: StepLike[] = [];
  private errorKind: string | null = null;
  private aborted = false;
  private readonly lookedUp: string[] = [];

  constructor(private readonly clock: () => number = Date.now) {
    this.startedAt = clock();
  }

  /** streamText `onChunk`. */
  readonly onChunk = ({ chunk }: { chunk: { type: string } }): void => {
    if (this.firstTokenAt === null && chunk.type === "text-delta") {
      this.firstTokenAt = this.clock();
    }
  };

  /** streamText `onStepEnd`. */
  readonly onStepEnd = (step: StepLike): void => {
    this.steps.push(step);
  };

  /** A tool that ran before the model started (the guides looked up ahead). */
  lookUp(toolName: string): void {
    this.lookedUp.push(toolName);
  }

  /** streamText `onError`. The first error is the one worth recording. */
  readonly onError = ({ error }: { error: unknown }): void => {
    this.errorKind ??= describeError(error);
  };

  /** streamText `onAbort`. */
  readonly onAbort = (): void => {
    this.aborted = true;
  };

  /**
   * Summarize the turn. `outcome` overrides the derived one (the route
   * uses it for replies that never reached the agent, e.g. the offline
   * fallback); `aborted` reports a client disconnect seen by the route.
   */
  finish(options: { outcome?: TurnOutcome; aborted?: boolean; error?: unknown } = {}): TurnMetrics {
    if (options.error !== undefined) this.onError({ error: options.error });
    const now = this.clock();

    const served = this.steps.map(servedModel);
    const modelsUsed = [...new Set(served.map((s) => s.model))];
    const tools = [
      ...new Set([
        ...this.lookedUp,
        ...this.steps.flatMap((s) => (s.toolCalls ?? []).map((c) => c.toolName)),
      ]),
    ];

    return {
      outcome: options.outcome ?? this.deriveOutcome(options.aborted ?? false),
      firstTokenMs: this.firstTokenAt === null ? null : this.firstTokenAt - this.startedAt,
      totalMs: Math.max(0, now - this.startedAt),
      modelId: served.at(-1)?.model ?? null,
      modelsUsed,
      failoverCount: served.reduce((sum, s) => sum + (s.attempt - 1), 0),
      stepCount: this.steps.length,
      tools,
      inputTokens: sumTokens(this.steps, (u) => u.inputTokens),
      outputTokens: sumTokens(this.steps, (u) => u.outputTokens),
      cachedInputTokens: sumTokens(this.steps, (u) => u.inputTokenDetails?.cacheReadTokens),
      reasoningTokens: sumTokens(this.steps, (u) => u.outputTokenDetails?.reasoningTokens),
      errorKind: this.errorKind,
    };
  }

  private deriveOutcome(clientAborted: boolean): TurnOutcome {
    if (this.aborted || clientAborted) return "aborted";
    if (this.errorKind !== null) return "error";
    return "answered";
  }
}

function servedModel(step: StepLike): { model: string; attempt: number } {
  const tag = readServedModel(step.providerMetadata);
  if (tag) return { model: tag.servedBy, attempt: Math.max(1, tag.attempt) };
  const provider = step.model?.provider ?? "unknown";
  const id = step.response?.modelId || step.model?.modelId || "unknown";
  return { model: `${provider}:${id}`, attempt: 1 };
}

function sumTokens(
  steps: StepLike[],
  pick: (usage: NonNullable<StepLike["usage"]>) => number | undefined,
): number | null {
  let total = 0;
  let seen = false;
  for (const step of steps) {
    const value = step.usage ? pick(step.usage) : undefined;
    if (typeof value === "number" && Number.isFinite(value)) {
      total += value;
      seen = true;
    }
  }
  return seen ? total : null;
}

/** "AI_APICallError:429" — class and status only. */
export function describeError(error: unknown): string {
  if (!(error instanceof Error)) return "UnknownError";
  const status = (error as { statusCode?: unknown }).statusCode;
  const kind = typeof status === "number" ? `${error.name}:${status}` : error.name;
  return kind.slice(0, MAX_ERROR_KIND);
}
