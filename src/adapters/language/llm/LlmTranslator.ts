/**
 * LLM-backed translator for owner-written content (FAQs, etc.).
 *
 * The owner writes content once, in English; visitors who chose Hindi or
 * Marathi see a natural translation. Callers cache results per content
 * version (see infrastructure/translation.ts), so each text is translated
 * at most once per language until it changes.
 *
 * Never throws: on any failure the original texts are returned, so the
 * page always renders.
 */

import { generateObject, type LanguageModel } from "ai";
import { z } from "zod";
import type { ITranslator, TranslationTarget } from "@/ports/ITranslator";
import { logger } from "@/lib/logger";

const LANGUAGE_NAMES: Record<TranslationTarget, string> = {
  hi: "Hindi (Devanagari script)",
  mr: "Marathi (Devanagari script)",
};

const SYSTEM = `You translate website copy for a family-run computer shop in India.
Rules:
- Translate each input string into the requested language, preserving meaning and tone (warm, plain, practical).
- Keep brand names, product model names, prices, phone numbers, URLs and technical terms like RAM, SSD, GPU, UPI, CCTV exactly as written.
- Preserve line breaks and simple Markdown (**bold**, lists).
- Return exactly one translation per input, in the same order.`;

export type GenerateTranslationFn = (params: {
  model: LanguageModel;
  schema: z.ZodType<{ translations: string[] }>;
  system: string;
  prompt: string;
  temperature: number;
  telemetry?: { functionId: string };
}) => Promise<{ object: { translations: string[] } }>;

const defaultGenerate = generateObject as unknown as GenerateTranslationFn;

export class LlmTranslator implements ITranslator {
  constructor(
    private readonly model: LanguageModel,
    private readonly generate: GenerateTranslationFn = defaultGenerate,
  ) {}

  async translate(texts: string[], target: TranslationTarget): Promise<string[]> {
    if (texts.length === 0) return [];
    const schema = z.object({ translations: z.array(z.string()).length(texts.length) });
    try {
      const { object } = await this.generate({
        model: this.model,
        schema,
        system: SYSTEM,
        prompt: `Target language: ${LANGUAGE_NAMES[target]}\n\nInputs (JSON array):\n${JSON.stringify(texts)}`,
        temperature: 0.2,
        telemetry: { functionId: "content.translate" },
      });
      return object.translations;
    } catch (err) {
      logger.warn("translation failed; serving original text", {
        target,
        count: texts.length,
        err: err instanceof Error ? err.message : String(err),
      });
      return texts;
    }
  }
}
