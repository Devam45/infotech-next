/**
 * Port for translating owner-written content into a visitor's language.
 *
 * Implementations:
 *  - LlmTranslator (default) — structured-output LLM call.
 *
 * Contract: returns one string per input, in order, and NEVER throws —
 * on failure it returns the inputs unchanged.
 */

export type TranslationTarget = "hi" | "mr";

export interface ITranslator {
  translate(texts: string[], target: TranslationTarget): Promise<string[]>;
}
