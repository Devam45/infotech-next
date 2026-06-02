"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { container } from "@/infrastructure/container";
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
  const raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  const parsed = LeadStatusSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input", message: null };
  }
  try {
    await container.leadRepository.update(parsed.data.id, {
      status: parsed.data.status as LeadStatus,
      owner_notes: parsed.data.notes ?? null,
    });
    revalidatePath("/admin/inbox");
    revalidatePath("/admin", "layout");
    return { error: null, message: "Lead updated." };
  } catch (err) {
    logger.error("[updateLeadAction] failed", { err });
    return { error: err instanceof Error ? err.message : "Update failed", message: null };
  }
}

export async function updateTicketAction(
  _prev: UpdateState,
  formData: FormData,
): Promise<UpdateState> {
  const raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  const parsed = TicketStatusSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input", message: null };
  }
  try {
    await container.ticketRepository.update(parsed.data.id, {
      status: parsed.data.status as TicketStatus,
      owner_notes: parsed.data.notes ?? null,
    });
    revalidatePath("/admin/inbox");
    revalidatePath("/admin", "layout");
    return { error: null, message: "Ticket updated." };
  } catch (err) {
    logger.error("[updateTicketAction] failed", { err });
    return { error: err instanceof Error ? err.message : "Update failed", message: null };
  }
}
