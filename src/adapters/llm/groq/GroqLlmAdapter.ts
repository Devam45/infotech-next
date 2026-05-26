/**
 * Groq implementation of ILlmProvider (Llama 3.3 70B, OpenAI-compatible API).
 *
 * Demonstrates the payoff of the port abstraction: a completely different
 * vendor than Gemini, behind the exact same ILlmProvider interface. The
 * container swaps between them via env.LLM_PROVIDER with zero changes to
 * the orchestrator.
 *
 * Groq's API is OpenAI-compatible, so the mapping is closer to 1:1 than
 * Gemini's. Notable differences from our port we reconcile here:
 *  - tool-call arguments arrive as a JSON STRING (we JSON.parse them)
 *  - tool results go back as { role: "tool", tool_call_id, content }
 *  - assistant turns that requested tools must include their tool_calls,
 *    so a following tool message has a matching call to reference
 */

import Groq from "groq-sdk";
import type {
  ILlmProvider,
  CompletionRequest,
  CompletionResponse,
  ChatMessage,
  ToolCall,
  FinishReason,
  TokenUsage,
} from "@/ports/ILlmProvider";
import { ExternalServiceError } from "@/lib/errors";

const DEFAULT_MODEL = "llama-3.3-70b-versatile";
const DEFAULT_TEMPERATURE = 0.7;
const DEFAULT_MAX_TOKENS = 1024;

/** OpenAI-style message shapes we send to Groq. */
type GroqMessage =
  | { role: "system"; content: string }
  | { role: "user"; content: string }
  | { role: "assistant"; content: string }
  | {
      role: "assistant";
      content: null;
      tool_calls: Array<{
        id: string;
        type: "function";
        function: { name: string; arguments: string };
      }>;
    }
  | { role: "tool"; tool_call_id: string; content: string };

export class GroqLlmAdapter implements ILlmProvider {
  private readonly client: Groq;
  private readonly model: string;

  constructor(apiKey: string, model: string = DEFAULT_MODEL) {
    this.client = new Groq({ apiKey });
    this.model = model;
  }

  getModelName(): string {
    return this.model;
  }

  /** Translate our ChatMessage[] + systemPrompt into Groq's message array. */
  private toGroqMessages(systemPrompt: string, messages: ChatMessage[]): GroqMessage[] {
    const out: GroqMessage[] = [{ role: "system", content: systemPrompt }];
    for (const m of messages) {
      if (m.role === "user") {
        out.push({ role: "user", content: m.content });
      } else if (m.role === "assistant") {
        if (m.content === null) {
          // Assistant turn that requested tools — replay its tool_calls so the
          // following tool message has a matching call to reference.
          out.push({
            role: "assistant",
            content: null,
            tool_calls: m.toolCalls.map((tc) => ({
              id: tc.id,
              type: "function",
              function: { name: tc.name, arguments: JSON.stringify(tc.args) },
            })),
          });
        } else {
          out.push({ role: "assistant", content: m.content });
        }
      } else {
        // tool result
        out.push({ role: "tool", tool_call_id: m.toolCallId, content: m.content });
      }
    }
    return out;
  }

  private toFinishReason(reason: string | null | undefined, hasToolCalls: boolean): FinishReason {
    if (hasToolCalls) return "tool_calls";
    switch (reason) {
      case "stop":
        return "stop";
      case "length":
        return "length";
      case "content_filter":
        return "content_filter";
      case "tool_calls":
        return "tool_calls";
      default:
        return "stop";
    }
  }

  async complete(request: CompletionRequest): Promise<CompletionResponse> {
    const messages = this.toGroqMessages(request.systemPrompt, request.messages);

    const params: Record<string, unknown> = {
      model: this.model,
      messages,
      temperature: request.temperature ?? DEFAULT_TEMPERATURE,
      max_tokens: request.maxOutputTokens ?? DEFAULT_MAX_TOKENS,
    };

    if (request.tools && request.tools.length > 0) {
      params.tools = request.tools.map((t) => ({
        type: "function",
        function: {
          name: t.name,
          description: t.description,
          parameters: t.parameters,
        },
      }));
      params.tool_choice = "auto";
    }

    let completion;
    try {
      completion = await this.client.chat.completions.create(
        params as unknown as Parameters<typeof this.client.chat.completions.create>[0],
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const retryable = /rate|quota|429|503|unavailable|timeout/i.test(message);
      throw new ExternalServiceError("groq", `completion failed: ${message}`, {
        retryable,
        cause: err,
      });
    }

    const choice = (completion as unknown as { choices: Array<Record<string, unknown>> })
      .choices[0];
    const msg = (choice?.message ?? {}) as {
      content?: string | null;
      tool_calls?: Array<{ id: string; function: { name: string; arguments: string } }>;
    };

    // Map tool calls — Groq returns arguments as a JSON string.
    const toolCalls: ToolCall[] = (msg.tool_calls ?? []).map((c) => {
      let args: Record<string, unknown> = {};
      try {
        args = c.function.arguments ? JSON.parse(c.function.arguments) : {};
      } catch {
        args = {};
      }
      return { id: c.id, name: c.function.name, args };
    });

    const text = toolCalls.length > 0 ? null : (msg.content ?? null);

    const rawUsage = (
      completion as unknown as {
        usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
      }
    ).usage;
    const usage: TokenUsage = {
      inputTokens: rawUsage?.prompt_tokens ?? 0,
      outputTokens: rawUsage?.completion_tokens ?? 0,
      totalTokens: rawUsage?.total_tokens ?? 0,
    };

    const finishReason = this.toFinishReason(
      choice?.finish_reason as string | undefined,
      toolCalls.length > 0,
    );

    return { text, toolCalls, usage, finishReason };
  }
}
