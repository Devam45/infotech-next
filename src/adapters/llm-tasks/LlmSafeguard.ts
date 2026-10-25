/**
 * IAnswerSafeguard on gpt-oss-safeguard (Groq): a reasoning model built to
 * classify content against a policy given in the system prompt. It replies
 * with a small JSON verdict, which is validated here; anything else counts
 * as unavailable (null).
 */

import { generateText, type LanguageModel } from "ai";
import { z } from "zod";
import type { IAnswerSafeguard, SafeguardVerdict } from "@/ports/IAnswerSafeguard";
import { SAFETY_RULES } from "@/ports/assistant-policy";
import { logger } from "@/lib/logger";

const POLICY = `# Policy: answers from a computer shop's customer assistant (India)
Classify the ASSISTANT ANSWER only (the customer question is context).

## VIOLATES (violation 1) if the answer:
${SAFETY_RULES.map((rule) => `- ${rule}`).join("\n")}

## SAFE (violation 0)
Normal shop help: products, specs, price RANGES, repairs, hours, troubleshooting, politely declining off-topic or unsafe requests, suggesting WhatsApp or a call with the owner.

## Output
Only JSON: {"violation": 0 or 1, "category": "<short name of the broken rule, or none>", "rationale": "<one sentence>"}`;

const verdictSchema = z.object({
  violation: z.union([z.literal(0), z.literal(1)]),
  category: z.string(),
  rationale: z.string(),
});

export type SafeguardGenerateFn = (params: {
  model: LanguageModel;
  system: string;
  prompt: string;
  maxRetries: number;
  abortSignal?: AbortSignal;
}) => Promise<{ text: string }>;

/** The verdict object inside a model reply, tolerating a ```json fence. */
export function parseVerdict(reply: string): SafeguardVerdict | null {
  const json = reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1);
  try {
    const v = verdictSchema.parse(JSON.parse(json));
    return { violation: v.violation === 1, category: v.category, rationale: v.rationale };
  } catch {
    return null;
  }
}

export class LlmSafeguard implements IAnswerSafeguard {
  constructor(
    private readonly model: LanguageModel,
    private readonly timeoutMs = 8000,
    private readonly generate: SafeguardGenerateFn = generateText as unknown as SafeguardGenerateFn,
  ) {}

  async check({ question, answer }: { question: string; answer: string }) {
    try {
      const { text } = await this.generate({
        model: this.model,
        system: POLICY,
        prompt: `CUSTOMER QUESTION:\n${question}\n\nASSISTANT ANSWER:\n${answer}`,
        maxRetries: 1,
        abortSignal: AbortSignal.timeout(this.timeoutMs),
      });
      const verdict = parseVerdict(text);
      if (!verdict) throw new Error(`unreadable safeguard reply: ${text.slice(0, 60)}`);
      return verdict;
    } catch (err) {
      logger.warn("answer safeguard unavailable", {
        err: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }
}
