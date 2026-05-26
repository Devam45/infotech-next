/**
 * Gemini implementation of ILlmProvider (gemini-2.5-flash).
 *
 * Translates between our vendor-neutral port shape (OpenAI-style messages +
 * JSON-schema tool definitions) and Gemini's API shape (contents/parts +
 * functionDeclarations), via the @google/genai SDK.
 *
 * Function-calling round-trip:
 *  - We pass tool definitions as functionDeclarations.
 *  - Gemini may respond with functionCalls instead of text.
 *  - The orchestrator runs the tools, appends results as `tool` messages,
 *    and calls complete() again until Gemini returns text.
 *
 * Only this adapter (and the Groq one) may import the vendor SDK — the
 * hexagonal boundary keeps core/ vendor-agnostic.
 */

import { GoogleGenAI } from "@google/genai";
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

const DEFAULT_MODEL = "gemini-2.5-flash";
const DEFAULT_TEMPERATURE = 0.7;
const DEFAULT_MAX_OUTPUT_TOKENS = 1024;

/** Minimal shapes we read from the Gemini SDK response (kept local to the adapter). */
interface GeminiPart {
  text?: string;
  functionCall?: { name?: string; args?: Record<string, unknown> };
  functionResponse?: { name: string; response: Record<string, unknown> };
}
interface GeminiContent {
  role: "user" | "model";
  parts: GeminiPart[];
}

export class GeminiLlmAdapter implements ILlmProvider {
  private readonly client: GoogleGenAI;
  private readonly model: string;

  constructor(apiKey: string, model: string = DEFAULT_MODEL) {
    this.client = new GoogleGenAI({ apiKey });
    this.model = model;
  }

  getModelName(): string {
    return this.model;
  }

  /** Translate our ChatMessage[] into Gemini `contents`. */
  private toGeminiContents(messages: ChatMessage[]): GeminiContent[] {
    return messages.map((m): GeminiContent => {
      if (m.role === "user") {
        return { role: "user", parts: [{ text: m.content }] };
      }
      if (m.role === "assistant") {
        if (m.content === null) {
          // Assistant turn that requested tools — replay as functionCall parts.
          return {
            role: "model",
            parts: m.toolCalls.map((tc) => ({
              functionCall: { name: tc.name, args: tc.args },
            })),
          };
        }
        return { role: "model", parts: [{ text: m.content }] };
      }
      // tool result -> sent back as a functionResponse part (role "user")
      return {
        role: "user",
        parts: [
          {
            functionResponse: {
              name: m.toolName,
              response: { result: m.content },
            },
          },
        ],
      };
    });
  }

  /** Map Gemini's finishReason string to our FinishReason union. */
  private toFinishReason(reason: string | undefined, hasToolCalls: boolean): FinishReason {
    if (hasToolCalls) return "tool_calls";
    switch (reason) {
      case "STOP":
        return "stop";
      case "MAX_TOKENS":
        return "length";
      case "SAFETY":
      case "PROHIBITED_CONTENT":
        return "content_filter";
      case undefined:
        return "stop";
      default:
        return "other";
    }
  }

  async complete(request: CompletionRequest): Promise<CompletionResponse> {
    const contents = this.toGeminiContents(request.messages);

    const config: Record<string, unknown> = {
      systemInstruction: request.systemPrompt,
      temperature: request.temperature ?? DEFAULT_TEMPERATURE,
      maxOutputTokens: request.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS,
    };

    if (request.tools && request.tools.length > 0) {
      config.tools = [
        {
          functionDeclarations: request.tools.map((t) => ({
            name: t.name,
            description: t.description,
            parametersJsonSchema: t.parameters,
          })),
        },
      ];
    }

    let response;
    try {
      response = await this.client.models.generateContent({
        model: this.model,
        contents,
        config,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      // Treat rate limits / quota as retryable; everything else as a service error.
      const retryable = /rate|quota|429|503|unavailable|timeout/i.test(message);
      throw new ExternalServiceError("gemini", `completion failed: ${message}`, {
        retryable,
        cause: err,
      });
    }

    // Extract tool calls (if any)
    const rawCalls = response.functionCalls ?? [];
    const toolCalls: ToolCall[] = rawCalls.map((c, i) => ({
      id: (c as { id?: string }).id ?? `call_${i}`,
      name: c.name ?? "",
      args: (c.args as Record<string, unknown>) ?? {},
    }));

    // Extract text (null when the model is requesting tool calls)
    const text = toolCalls.length > 0 ? null : (response.text ?? null);

    // Usage stats
    const meta = response.usageMetadata;
    const usage: TokenUsage = {
      inputTokens: meta?.promptTokenCount ?? 0,
      outputTokens: meta?.candidatesTokenCount ?? 0,
      totalTokens: meta?.totalTokenCount ?? 0,
    };

    const rawFinish = response.candidates?.[0]?.finishReason as string | undefined;
    const finishReason = this.toFinishReason(rawFinish, toolCalls.length > 0);

    return { text, toolCalls, usage, finishReason };
  }
}
