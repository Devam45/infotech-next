/**
 * Supabase adapter for the single-row shop_settings table (migration 0004).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { IShopSettingsRepository } from "@/ports/IRepository";
import type { ShopSettings, ShopSettingsInput } from "@/ports/types";
import { NotFoundError } from "@/lib/errors";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

const TABLE = "shop_settings";
const ROW_ID = "default";

export class SupabaseShopSettingsRepository implements IShopSettingsRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  async get(): Promise<ShopSettings> {
    const { data, error } = await this.db.from(TABLE).select("*").eq("id", ROW_ID).maybeSingle();
    if (error) translateSupabaseError(error, "load shop settings");
    if (!data) throw new NotFoundError("ShopSettings", ROW_ID);
    return toDomain(data);
  }

  async update(input: ShopSettingsInput): Promise<ShopSettings> {
    const { data, error } = await this.db
      .from(TABLE)
      .upsert({ id: ROW_ID, ...input })
      .select("*")
      .single();
    if (error) translateSupabaseError(error, "update shop settings");
    return toDomain(data);
  }
}

function toDomain(row: Record<string, unknown>): ShopSettings {
  const { id: _id, ...rest } = row;
  return {
    ...(rest as unknown as ShopSettings),
    // Postgres numeric/double columns can arrive as strings via PostgREST.
    latitude: rest.latitude === null ? null : Number(rest.latitude),
    longitude: rest.longitude === null ? null : Number(rest.longitude),
    brand_partners: (rest.brand_partners as string[] | null) ?? [],
    // Absent before migration 0008: the assistant stays on.
    assistant_enabled: rest.assistant_enabled !== false,
  };
}
