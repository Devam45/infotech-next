/** Writes the owner's first WhatsApp message to a customer who left a request. */

import { generateObject, type LanguageModel } from "ai";
import { z } from "zod";
import type { IReplyWriter, ReplyRequest } from "@/ports/IConversationIntelligence";
import { logger } from "@/lib/logger";

const SYSTEM = `You write the first WhatsApp message a small computer shop's owner sends to a customer who just left a request on the shop's website. The owner reads it, may change it, and sends it.
- Write in the customer's own language and script: Hindi or Marathi typed in English letters is answered the same way.
- Two to four short, warm, plain sentences. Greet the customer by first name and say who writes and from which shop.
- Show that the request was read, in the customer's terms, then name one next step. For a repair: bring it to the shop during opening hours, or ask the one thing still needed to prepare. For a purchase: ask the one question that narrows it down, or invite them to see it.
- State only what is in the shop facts. Nothing about price, warranty, stock, spare parts, delivery, pickup or how long it takes, unless it is written there. If the customer asked about one of these, say that you will check and tell them.
- No placeholders, emoji, links, phone numbers, headings or signature lines.`;

const schema = z.object({ message: z.string() });
const MAX_CHAT_CHARS = 4_000;

export type GenerateReplyFn = (params: {
  model: LanguageModel;
  schema: typeof schema;
  system: string;
  prompt: string;
  temperature: number;
  maxRetries: number;
  telemetry?: { functionId: string };
}) => Promise<{ object: z.infer<typeof schema> }>;

export class LlmReplyWriter implements IReplyWriter {
  constructor(
    private readonly model: LanguageModel,
    private readonly generate: GenerateReplyFn = generateObject as unknown as GenerateReplyFn,
  ) {}

  async write({ shopContext, customer, need, chat, unsupported }: ReplyRequest) {
    const said = chat
      .map((l) => `${l.role === "user" ? "Customer" : "Assistant"}: ${l.content}`)
      .join("\n")
      .slice(-MAX_CHAT_CHARS);
    try {
      const { object } = await this.generate({
        model: this.model,
        schema,
        system: SYSTEM,
        prompt: [
          `Shop facts:\n${shopContext}`,
          `Customer: ${customer}`,
          `Request: ${need}`,
          said && `Their chat with the website's assistant:\n${said}`,
          unsupported &&
            `Your last version stated things nobody confirmed. Leave them out: ${unsupported}`,
        ]
          .filter(Boolean)
          .join("\n\n"),
        temperature: 0.3,
        maxRetries: 0,
        telemetry: { functionId: "owner.reply" },
      });
      return object.message.trim() || null;
    } catch (err) {
      logger.warn("reply writer unavailable", {
        err: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }
}
