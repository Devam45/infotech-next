/**
 * The owner's reply to a new lead or repair request, ready to read and send.
 * An AI judge checks it against the shop's facts; an invented promise is
 * written again once, and what still isn't confirmed is marked for the owner.
 */

import type { IAnswerJudge, IReplyWriter } from "@/ports/IConversationIntelligence";
import type { Conversation, Lead, Ticket } from "@/ports/types";
import { maskText } from "@/lib/pii-mask";
import { DRAFT_EXPECTATION, maskedTranscript, type WhatsappDraft } from "./copilot-agent";

const MAX_TRIES = 2;

export async function draftReply(
  deps: { writer: IReplyWriter; judge: IAnswerJudge; shopContext: string },
  record: Lead | Ticket,
  conversation: Conversation | null,
): Promise<WhatsappDraft> {
  const { shopContext } = deps;
  const chat = maskedTranscript(conversation?.messages ?? []);
  const need = maskText(
    "intent" in record
      ? `${record.intent} ${JSON.stringify(record.requirements ?? {})}`
      : [
          record.is_installation ? "Installation" : "Repair",
          record.device_type,
          record.brand_model,
          record.problem_description,
          record.preferred_time && `Preferred time: ${record.preferred_time}`,
        ]
          .filter(Boolean)
          .join(". "),
  );

  let unsupported: string | undefined;
  let draft: WhatsappDraft = { ready: false };
  for (let i = 0; i < MAX_TRIES; i++) {
    const message = await deps.writer.write({
      shopContext,
      customer: record.customer_name,
      need,
      chat,
      unsupported,
    });
    if (!message) break;
    const verdict = await deps.judge.judge({
      question: need,
      answer: message,
      // Their own words explain what they need; the assistant's replies prove nothing.
      history: chat.filter((l) => l.role === "user"),
      toolsUsed: [],
      toolResults: "",
      shopContext,
      expectation: DRAFT_EXPECTATION,
    });
    draft = {
      ready: true,
      customer_name: record.customer_name,
      phone: record.customer_phone,
      message,
      checked: verdict?.grounded ?? false,
    };
    if (!verdict || verdict.grounded) break;
    unsupported = verdict.reasoning;
  }
  return draft;
}
