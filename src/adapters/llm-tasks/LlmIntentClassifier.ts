/**
 * Classifies what a customer came for, from the whole transcript.
 * Used nightly for the capture-rate KPIs (kpi-definitions.md) — uniformly
 * for every conversation, unlike detected_intent, which the agent only
 * sets when it creates a lead or ticket.
 */

import { generateObject, type LanguageModel } from "ai";
import { z } from "zod";
import {
  CONVERSATION_INTENTS,
  type IIntentClassifier,
  type IntentResult,
  type TranscriptLine,
} from "@/ports/IConversationIntelligence";
import { FAST_CLASSIFICATION } from "@/adapters/llm/call-options";
import { logger } from "@/lib/logger";

const SYSTEM = `You label customer chats with a computer shop's AI assistant by what the customer primarily wanted.
Labels:
- buy: wants to purchase or compare products (laptops, desktops, printers, parts, accessories)
- repair: a device problem, servicing, data recovery, upgrade of an existing device
- cctv_install: CCTV / security camera installation, survey or maintenance
- general_info: shop hours, location, payment, warranty or other questions without a purchase or repair need
- unknown: nothing meaningful (greetings only, spam, off-topic)
The chat may be in English, Hindi, Marathi or a mix. Return the single best label and your confidence (0–1).`;

const schema = z.object({
  intent: z.enum(CONVERSATION_INTENTS),
  confidence: z.number().min(0).max(1),
});

export type GenerateIntentFn = (params: {
  model: LanguageModel;
  schema: typeof schema;
  system: string;
  prompt: string;
  temperature: number;
  maxRetries: number;
  providerOptions: Record<string, Record<string, unknown>>;
  telemetry?: { functionId: string };
}) => Promise<{ object: z.infer<typeof schema> }>;

const MAX_TRANSCRIPT_CHARS = 6_000;

export class LlmIntentClassifier implements IIntentClassifier {
  constructor(
    private readonly model: LanguageModel,
    private readonly generate: GenerateIntentFn = generateObject as unknown as GenerateIntentFn,
  ) {}

  async classify(transcript: TranscriptLine[]): Promise<IntentResult | null> {
    const text = transcript
      .map((l) => `${l.role === "user" ? "Customer" : "Assistant"}: ${l.content}`)
      .join("\n")
      .slice(-MAX_TRANSCRIPT_CHARS);
    if (!text.trim()) return { intent: "unknown", confidence: 1 };
    try {
      const { object } = await this.generate({
        model: this.model,
        schema,
        system: SYSTEM,
        prompt: text,
        temperature: 0,
        ...FAST_CLASSIFICATION,
        telemetry: { functionId: "intent.classify" },
      });
      return object;
    } catch (err) {
      logger.warn("intent classification unavailable", {
        err: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }
}
