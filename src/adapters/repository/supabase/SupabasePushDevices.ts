/** Supabase adapter for IPushDevices (table push_devices, migration 0012). */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { IPushDevices } from "@/ports/IOwnerAlert";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

const TABLE = "push_devices";
/** More devices than one shop has; a ring never fans out without end. */
const MAX_DEVICES = 20;

export class SupabasePushDevices implements IPushDevices {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  async list(): Promise<string[]> {
    const { data, error } = await this.db
      .from(TABLE)
      .select("address")
      .order("created_at", { ascending: false })
      .limit(MAX_DEVICES);
    if (error) translateSupabaseError(error, "list push devices");
    return (data ?? []).map((row) => row.address as string);
  }

  async add(address: string): Promise<void> {
    const { error } = await this.db.from(TABLE).upsert({ address });
    if (error) translateSupabaseError(error, "add push device");
  }

  async remove(address: string): Promise<void> {
    const { error } = await this.db.from(TABLE).delete().eq("address", address);
    if (error) translateSupabaseError(error, "remove push device");
  }
}
