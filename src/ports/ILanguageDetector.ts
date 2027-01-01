/**
 * Port for detecting the language of a customer message.
 *
 * The agent uses this to route to the right knowledge-base language
 * variant (when multilingual KBs exist), shape its response in the
 * customer's language, and log analytics about who's writing in what.
 *
 * Implementations:
 *  - LlmLanguageDetector (default) — uses Gemini via the Vercel AI SDK
 *    for genuine multilingual understanding, including romanized
 *    Hindi (Hinglish) and Marathi spelling variations.
 *  - (test) inline fakes built with vi.fn() per the project convention.
 *
 * Async by design — language detection requires an I/O call. The
 * orchestrator awaits this before building tool calls so retrieval can
 * filter the KB by language when appropriate.
 *
 * Out of scope for v1:
 *  - Returning multiple language candidates (we always pick the
 *    dominant one)
 *  - Per-token language tagging for code-mixed messages
 *  - Languages other than English, Hindi, and Marathi
 */

import type { DeviceType } from "./types";

/**
 * Languages the agent supports. Matches the KB language enum
 * defined in src/ports/types.ts (KnowledgeDoc.language).
 */
export type SupportedLanguage = "en" | "hi" | "mr";

/**
 * Outcome of a language-detection call.
 *
 * confidence is in [0, 1]:
 *  - 0.9+: very confident (single clear language)
 *  - 0.6-0.9: confident, possibly some mixing
 *  - 0.3-0.6: heavily mixed or ambiguous
 *  - 0.0-0.3: empty / unparseable / detector unavailable
 *
 * Callers that need a single language signal should usually fall back
 * to "en" when confidence is below 0.5 (the safe default since the
 * agent's prompt and v1 KB are English).
 */
export interface DetectedLanguage {
  language: SupportedLanguage;
  confidence: number;
  /** Hindi or Marathi typed in English (Latin) letters, e.g. Hinglish. */
  romanized?: boolean;
  /**
   * The repair the message is about, null when it isn't about one. Read in the
   * same call as the language: a call of its own would cost each message a
   * second and one of the day's free requests.
   */
  repair?: RepairRef | null;
  /**
   * What the customer needs, read in the same call: the shop's own stock or
   * prices, news of a repair they booked, help choosing a product, or anything
   * else. Unset when unavailable.
   */
  need?: "stock" | "booking" | "choosing" | "other";
}

/** One repair on the repairs page: the machine and its place in that machine's list. */
export interface RepairRef {
  device: DeviceType;
  job: number;
}

export interface ILanguageDetector {
  /**
   * Detect the dominant language of the given text.
   *
   * Must NEVER throw. On any failure (LLM down, empty input,
   * unparseable response) return { language: "en", confidence: 0 }
   * so the orchestrator can safely fall back to English.
   *
   * @param text - Raw customer message in any language and format
   * @returns Detected language and confidence; never throws
   */
  detect(text: string): Promise<DetectedLanguage>;
}
