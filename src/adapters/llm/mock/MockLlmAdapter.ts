/**
 * Deterministic, scriptable ILlmProvider for tests.
 *
 * Calls no external API. You queue the exact responses complete() should
 * return, so orchestrator/service logic can be unit-tested without network,
 * quota, or non-determinism — including the tool-call loop:
 *
 *   const llm = new MockLlmAdapter([
 *     { toolCalls: [{ id: "1", name: "search_products", args: { q: "laptop" } }] },
 *     { text: "Here are some laptops..." },
 *   ]);
 *
 * The first complete() returns the tool-call response, the second returns
 * the final text. Calls beyond the script throw (a programming error in the
 * test). It also records every request it received for assertions.
 */

import type {
  ILlmProvider,
  CompletionRequest,
  CompletionResponse,
  ToolCall,
  FinishReason,
  TokenUsage,
} from "@/ports/ILlmProvider";

/**
 * A partial response to script. Anything omitted gets a sensible default:
 * text defaults to null when toolCalls are present (and vice versa),
 * usage defaults to zeros, finishReason is inferred.
 */
export interface ScriptedResponse {
  text?: string | null;
  toolCalls?: ToolCall[];
  usage?: Partial<TokenUsage>;
  finishReason?: FinishReason;
}

const ZERO_USAGE: TokenUsage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };

export class MockLlmAdapter implements ILlmProvider {
  private readonly script: ScriptedResponse[];
  private cursor = 0;

  /** Every request passed to complete(), in order — for test assertions. */
  public readonly calls: CompletionRequest[] = [];

  private readonly modelName: string;

  constructor(script: ScriptedResponse[] = [], modelName = "mock-llm") {
    this.script = script;
    this.modelName = modelName;
  }

  getModelName(): string {
    return this.modelName;
  }

  /** Number of times complete() has been called. */
  get callCount(): number {
    return this.cursor;
  }

  /** Reset the cursor and recorded calls (reuse the same instance across tests). */
  reset(): void {
    this.cursor = 0;
    this.calls.length = 0;
  }

  async complete(request: CompletionRequest): Promise<CompletionResponse> {
    this.calls.push(request);

    if (this.cursor >= this.script.length) {
      throw new Error(
        `MockLlmAdapter: no scripted response for call #${this.cursor + 1} ` +
          `(scripted ${this.script.length}). Add more responses to the script.`,
      );
    }

    const scripted = this.script[this.cursor];
    this.cursor += 1;

    const toolCalls = scripted.toolCalls ?? [];
    const hasTools = toolCalls.length > 0;

    // text defaults to null when there are tool calls, else "" if unset.
    const text = scripted.text !== undefined ? scripted.text : hasTools ? null : "";

    const finishReason: FinishReason = scripted.finishReason ?? (hasTools ? "tool_calls" : "stop");

    const usage: TokenUsage = { ...ZERO_USAGE, ...(scripted.usage ?? {}) };

    return { text, toolCalls, usage, finishReason };
  }
}
