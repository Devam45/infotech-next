"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { container } from "@/infrastructure/container";
import { requireOwner } from "@/infrastructure/auth/owner-guard";
import { auditAdmin } from "@/infrastructure/admin-audit";
import { getI18n } from "@/i18n/server";
import { logger } from "@/lib/logger";
import type { LeadStatus, TicketStatus } from "@/ports/types";

export interface UpdateState {
  error: string | null;
  message: string | null;
}

const LeadStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["new", "contacted", "qualified", "lost", "won"]),
  notes: z.string().max(2000).optional(),
});

const TicketStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["new", "in_progress", "completed", "cancelled"]),
  notes: z.string().max(2000).optional(),
});

export async function updateLeadAction(
  _prev: UpdateState,
  formData: FormData,
): Promise<UpdateState> {
  const owner = await requireOwner();
  const raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  const parsed = LeadStatusSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: (await getI18n()).t.admin.actions.invalid, message: null };
  }
  try {
    const before = await container.leadRepository.findById(parsed.data.id);
    const patch = {
      status: parsed.data.status as LeadStatus,
      owner_notes: parsed.data.notes ?? null,
    };
    await container.leadRepository.update(parsed.data.id, patch);
    await auditAdmin(owner, {
      action: "lead.update",
      entity_type: "lead",
      entity_id: parsed.data.id,
      before: before && { status: before.status, owner_notes: before.owner_notes },
      after: patch,
    });
    revalidatePath("/admin/inbox");
    revalidatePath("/admin", "layout");
    return { error: null, message: (await getI18n()).t.admin.actions.leadUpdated };
  } catch (err) {
    logger.error("[updateLeadAction] failed", { err });
    return { error: (await getI18n()).t.admin.common.updateFailed, message: null };
  }
}

export async function updateTicketAction(
  _prev: UpdateState,
  formData: FormData,
): Promise<UpdateState> {
  const owner = await requireOwner();
  const raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  const parsed = TicketStatusSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: (await getI18n()).t.admin.actions.invalid, message: null };
  }
  try {
    const before = await container.ticketRepository.findById(parsed.data.id);
    const patch = {
      status: parsed.data.status as TicketStatus,
      owner_notes: parsed.data.notes ?? null,
    };
    await container.ticketRepository.update(parsed.data.id, patch);
    await auditAdmin(owner, {
      action: "ticket.update",
      entity_type: "ticket",
      entity_id: parsed.data.id,
      before: before && { status: before.status, owner_notes: before.owner_notes },
      after: patch,
    });
    revalidatePath("/admin/inbox");
    revalidatePath("/admin", "layout");
    return { error: null, message: (await getI18n()).t.admin.actions.ticketUpdated };
  } catch (err) {
    logger.error("[updateTicketAction] failed", { err });
    return { error: (await getI18n()).t.admin.common.updateFailed, message: null };
  }
}
