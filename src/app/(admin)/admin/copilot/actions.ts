"use server";

/**
 * Owner decisions on copilot proposals (ADR-012). Only these actions ever
 * execute a copilot change; each execution is audited by CopilotService.
 */

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { container } from "@/infrastructure/container";
import { requireOwner } from "@/infrastructure/auth/owner-guard";
import type { DecisionOutcome } from "@/core/copilot/CopilotService";

const IdSchema = z.string().uuid();

function refresh() {
  revalidatePath("/admin/copilot");
  revalidatePath("/admin/products");
  revalidatePath("/admin/inbox");
  revalidatePath("/admin/faq");
  revalidatePath("/admin/audit");
  revalidatePath("/admin", "layout");
}

export async function approveCopilotAction(id: string): Promise<DecisionOutcome> {
  const owner = await requireOwner();
  if (!IdSchema.safeParse(id).success) return { ok: false, reason: "not_found" };
  const outcome = await container.copilotService.approve(id, owner.email ?? "owner");
  refresh();
  return outcome;
}

export async function rejectCopilotAction(id: string): Promise<DecisionOutcome> {
  const owner = await requireOwner();
  if (!IdSchema.safeParse(id).success) return { ok: false, reason: "not_found" };
  const outcome = await container.copilotService.reject(id, owner.email ?? "owner");
  refresh();
  return outcome;
}
