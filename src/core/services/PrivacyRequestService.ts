/**
 * Customer data requests under India's DPDP Act 2023 (privacy policy,
 * "Your rights"): find, export or delete everything held for a phone
 * number. Exports and deletions are recorded in the audit log — with only
 * the last four digits, so the log itself never keeps the number.
 */

import type { IAuditLog } from "@/ports/ICopilot";
import type {
  IPrivacyRepository,
  PersonalDataDeletion,
  PersonalDataExport,
} from "@/ports/IPrivacyRepository";
import { normalizeIndianPhone } from "@/lib/phone-utils";

export interface PersonalDataSummary {
  leads: number;
  tickets: number;
  conversations: number;
  ratings: number;
}

export type PrivacyResult<T> = { ok: true; value: T } | { ok: false; reason: "invalid_phone" };

/** "+919876543210" → "••••3210" (audit-safe reference). */
export function maskedPhone(phone: string): string {
  return `••••${phone.slice(-4)}`;
}

function summarize(data: PersonalDataExport): PersonalDataSummary {
  return {
    leads: data.leads.length,
    tickets: data.tickets.length,
    conversations: data.conversations.length,
    ratings: data.answer_ratings.length,
  };
}

export class PrivacyRequestService {
  constructor(
    private readonly repo: IPrivacyRepository,
    private readonly audit: IAuditLog,
  ) {}

  /** What we hold for this number (counts only — nothing is exported or logged). */
  async find(phoneInput: string): Promise<PrivacyResult<PersonalDataSummary>> {
    const phone = normalizeIndianPhone(phoneInput);
    if (!phone) return { ok: false, reason: "invalid_phone" };
    return { ok: true, value: summarize(await this.repo.exportByPhone(phone)) };
  }

  async export(phoneInput: string, actor: string): Promise<PrivacyResult<PersonalDataExport>> {
    const phone = normalizeIndianPhone(phoneInput);
    if (!phone) return { ok: false, reason: "invalid_phone" };
    const data = await this.repo.exportByPhone(phone);
    await this.audit.record({
      actor,
      source: "admin_ui",
      action: "privacy.export",
      entity_type: "personal_data",
      entity_id: maskedPhone(phone),
      after: summarize(data),
    });
    return { ok: true, value: data };
  }

  async erase(phoneInput: string, actor: string): Promise<PrivacyResult<PersonalDataDeletion>> {
    const phone = normalizeIndianPhone(phoneInput);
    if (!phone) return { ok: false, reason: "invalid_phone" };
    const deleted = await this.repo.deleteByPhone(phone);
    await this.audit.record({
      actor,
      source: "admin_ui",
      action: "privacy.delete",
      entity_type: "personal_data",
      entity_id: maskedPhone(phone),
      after: deleted,
    });
    return { ok: true, value: deleted };
  }
}
