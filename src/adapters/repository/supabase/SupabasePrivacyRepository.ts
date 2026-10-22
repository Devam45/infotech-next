/**
 * Supabase adapter for customer data requests (IPrivacyRepository) —
 * thin calls to the export/delete functions of migration 0007.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  IPrivacyRepository,
  PersonalDataDeletion,
  PersonalDataExport,
} from "@/ports/IPrivacyRepository";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

export class SupabasePrivacyRepository implements IPrivacyRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  async exportByPhone(phone: string): Promise<PersonalDataExport> {
    const { data, error } = await this.db.rpc("export_personal_data", { p_phone: phone });
    if (error) translateSupabaseError(error, "export personal data");
    return data as PersonalDataExport;
  }

  async deleteByPhone(phone: string): Promise<PersonalDataDeletion> {
    const { data, error } = await this.db.rpc("delete_personal_data", { p_phone: phone });
    if (error) translateSupabaseError(error, "delete personal data");
    return data as PersonalDataDeletion;
  }
}
