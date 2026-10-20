/**
 * AI checks for the semantic cache: is an answer reusable for anyone at
 * any time, and does a cached answer fully answer a new question?
 * Both default to "no" when the model is unavailable (a cache miss only
 * costs a normal agent run; a wrong cached answer would cost trust).
 */

import { generateObject, type LanguageModel } from "ai";
import { z } from "zod";
import type { ICacheJudge } from "@/ports/ISemanticCache";
import { FAST_CLASSIFICATION } from "@/adapters/llm/call-options";
import { logger } from "@/lib/logger";

const REUSABLE_SYSTEM = `You decide whether a computer shop assistant's answer can be reused verbatim for ANY customer who asks the same question at ANY time.
Answer false if the answer depends on: the current time/day or whether the shop is open now, stock or availability, a specific product's current price, the customer's personal details or situation, an earlier part of a conversation, or a booking/lead/ticket.
Answer true only for stable, general information (policies, services, how-to guidance, payment options, warranty rules).`;

const FITS_SYSTEM = `You decide whether a previously given answer fully and correctly answers a NEW customer question for a computer shop.
Answer true only if the answer addresses exactly what the new question asks (same meaning, possibly different wording or language), with nothing missing or wrong for the new question. Otherwise false.`;

const schema = z.object({ verdict: z.boolean() });

export type GenerateVerdictFn = (params: {
  model: LanguageModel;
  schema: typeof schema;
  system: string;
  prompt: string;
  temperature: number;
  maxRetries: number;
  providerOptions: Record<string, Record<string, unknown>>;
  telemetry?: { functionId: string };
}) => Promise<{ object: z.infer<typeof schema> }>;

export class LlmCacheJudge implements ICacheJudge {
  constructor(
    private readonly model: LanguageModel,
    private readonly generate: GenerateVerdictFn = generateObject as unknown as GenerateVerdictFn,
  ) {}

  private async verdict(system: string, prompt: string, functionId: string): Promise<boolean> {
    try {
      const { object } = await this.generate({
        model: this.model,
        schema,
        system,
        prompt,
        temperature: 0,
        ...FAST_CLASSIFICATION,
        telemetry: { functionId },
      });
      return object.verdict;
    } catch (err) {
      logger.warn("cache judge unavailable; treating as no", {
        functionId,
        err: err instanceof Error ? err.message : String(err),
      });
      return false;
    }
  }

  isReusable(question: string, answer: string): Promise<boolean> {
    return this.verdict(
      REUSABLE_SYSTEM,
      `Question: ${JSON.stringify(question)}\nAnswer: ${JSON.stringify(answer)}`,
      "cache.reusable",
    );
  }

  fits(question: string, cached: { question: string; answer: string }): Promise<boolean> {
    return this.verdict(
      FITS_SYSTEM,
      `New question: ${JSON.stringify(question)}\nEarlier question: ${JSON.stringify(cached.question)}\nEarlier answer: ${JSON.stringify(cached.answer)}`,
      "cache.fits",
    );
  }
}
