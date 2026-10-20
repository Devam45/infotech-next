/**
 * Helpers for admin server actions:
 *  - auditAdmin: write an audit_log entry for a change made in the admin UI
 *    (ADR-012 — every change is attributable, with before/after).
 *  - afterFaqChange: keep the FAQ knowledge base and answer cache in step
 *    with an FAQ edit. Failures are logged, never thrown — the owner's save
 *    already succeeded, and the nightly job re-syncs anything missed.
 */

import { container } from "@/infrastructure/container";
import type { AuditEntryInput } from "@/ports/ICopilot";
import { logger } from "@/lib/logger";

export async function auditAdmin(
  owner: { email?: string | null },
  entry: Omit<AuditEntryInput, "actor" | "source">,
): Promise<void> {
  await container.auditLog.record({ ...entry, actor: owner.email ?? "owner", source: "admin_ui" });
}

export async function afterFaqChange(faqId: string, deleted = false): Promise<void> {
  try {
    if (deleted) {
      await container.faqKnowledgeSync.remove(faqId);
    } else {
      const faq = await container.faqRepository.findById(faqId);
      if (faq) await container.faqKnowledgeSync.upsert(faq);
    }
  } catch (err) {
    logger.warn("FAQ knowledge sync failed; the nightly job will retry", {
      faqId,
      err: err instanceof Error ? err.message : String(err),
    });
  }
  await container.semanticCache.clear();
}

/** Shop facts changed: cached answers may be stale. */
export async function afterSettingsChange(): Promise<void> {
  await container.semanticCache.clear();
}
