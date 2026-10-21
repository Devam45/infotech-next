"use server";

/**
 * Customer data requests (DPDP Act 2023). The phone travels in the action
 * body, never in a URL. Exports and deletions are audited by the service.
 */

import { revalidatePath } from "next/cache";
import { container } from "@/infrastructure/container";
import { requireOwner } from "@/infrastructure/auth/owner-guard";
import { logger } from "@/lib/logger";
import type { PersonalDataSummary } from "@/core/services/PrivacyRequestService";
import type { PersonalDataDeletion } from "@/ports/IPrivacyRepository";

type Failure = { ok: false; error: "invalid_phone" | "failed" };

export async function findPersonalDataAction(
  phone: string,
): Promise<{ ok: true; summary: PersonalDataSummary } | Failure> {
  await requireOwner();
  try {
    const result = await container.privacyRequests.find(phone);
    return result.ok ? { ok: true, summary: result.value } : { ok: false, error: result.reason };
  } catch (err) {
    logger.error("[findPersonalDataAction] failed", { err });
    return { ok: false, error: "failed" };
  }
}

export async function exportPersonalDataAction(
  phone: string,
): Promise<{ ok: true; json: string } | Failure> {
  const owner = await requireOwner();
  try {
    const result = await container.privacyRequests.export(phone, owner.email ?? "owner");
    return result.ok
      ? { ok: true, json: JSON.stringify(result.value, null, 2) }
      : { ok: false, error: result.reason };
  } catch (err) {
    logger.error("[exportPersonalDataAction] failed", { err });
    return { ok: false, error: "failed" };
  }
}

export async function deletePersonalDataAction(
  phone: string,
): Promise<{ ok: true; deleted: PersonalDataDeletion } | Failure> {
  const owner = await requireOwner();
  try {
    const result = await container.privacyRequests.erase(phone, owner.email ?? "owner");
    if (!result.ok) return { ok: false, error: result.reason };
    revalidatePath("/admin", "layout");
    return { ok: true, deleted: result.value };
  } catch (err) {
    logger.error("[deletePersonalDataAction] failed", { err });
    return { ok: false, error: "failed" };
  }
}
