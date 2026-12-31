"use server";

/** What the inbox does beyond updating a record: a ready reply, and this device's alerts. */

import { z } from "zod";
import { container } from "@/infrastructure/container";
import { requireOwner } from "@/infrastructure/auth/owner-guard";
import { draftReply } from "@/core/copilot/reply-draft";
import type { WhatsappDraft } from "@/core/copilot/copilot-agent";
import { logger } from "@/lib/logger";
import { isPushAddress } from "@/lib/push-address";

const RecordSchema = z.object({ record: z.enum(["lead", "ticket"]), id: z.string().uuid() });

export async function draftReplyAction(of: z.infer<typeof RecordSchema>): Promise<WhatsappDraft> {
  await requireOwner();
  const { record, id } = RecordSchema.parse(of);
  try {
    const found = await (record === "lead"
      ? container.leadRepository.findById(id)
      : container.ticketRepository.findById(id));
    if (!found) return { ready: false };
    const [conversation, shopContext] = await Promise.all([
      found.conversation_id
        ? container.conversationRepository.findById(found.conversation_id)
        : null,
      container.shopContext(),
    ]);
    return await draftReply(
      { writer: container.replyWriter, judge: container.answerJudge, shopContext },
      found,
      conversation,
    );
  } catch (err) {
    logger.error("[draftReplyAction] failed", { err });
    return { ready: false };
  }
}

/** Turns alerts on or off for the device with this push address; true once done. */
export async function setAlertsAction(address: string, on: boolean): Promise<boolean> {
  await requireOwner();
  const { ownerAlert, pushDevices } = container;
  if (!ownerAlert || !isPushAddress(address)) return false;
  try {
    await (on ? pushDevices.add(address) : pushDevices.remove(address));
  } catch (err) {
    logger.error("[setAlertsAction] failed", { err });
    return false;
  }
  if (on) await ownerAlert.ring([address]); // the device shows at once that it works
  return true;
}
