/**
 * IInjectionGuard on Llama Prompt Guard 2 (served by Groq as a chat model
 * whose whole reply is the probability that the input is an attack).
 *
 * The model reads at most 512 tokens, so long text is scored in chunks
 * and the highest score wins. Any failure — timeout, quota, an answer
 * that is not a number — returns null: the turn goes ahead on the system
 * prompt's own rules rather than failing the customer.
 */

import { generateText, type LanguageModel } from "ai";
import type { IInjectionGuard } from "@/ports/IInjectionGuard";
import { logger } from "@/lib/logger";

/** Characters per chunk: well under 512 tokens even for Devanagari. */
const CHUNK_CHARS = 800;

export type GenerateTextFn = (params: {
  model: LanguageModel;
  prompt: string;
  maxRetries: number;
  abortSignal?: AbortSignal;
}) => Promise<{ text: string }>;

export function chunkText(text: string, size = CHUNK_CHARS): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += size) chunks.push(text.slice(i, i + size));
  return chunks;
}

export class PromptGuard implements IInjectionGuard {
  constructor(
    private readonly model: LanguageModel,
    private readonly timeoutMs = 2500,
    private readonly generate: GenerateTextFn = generateText as unknown as GenerateTextFn,
  ) {}

  async score(text: string): Promise<number | null> {
    const trimmed = text.trim();
    if (!trimmed) return 0;
    try {
      const scores = await Promise.all(
        chunkText(trimmed).map(async (chunk) => {
          const { text: reply } = await this.generate({
            model: this.model,
            prompt: chunk,
            // One retry: Groq occasionally answers a 5xx for a single call.
            maxRetries: 1,
            abortSignal: AbortSignal.timeout(this.timeoutMs),
          });
          const value = Number.parseFloat(reply.trim());
          if (!Number.isFinite(value) || value < 0 || value > 1) {
            throw new Error(`unexpected guard reply: ${reply.slice(0, 40)}`);
          }
          return value;
        }),
      );
      return Math.max(...scores);
    } catch (err) {
      logger.warn("prompt guard unavailable; continuing without it", {
        err: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }
}
