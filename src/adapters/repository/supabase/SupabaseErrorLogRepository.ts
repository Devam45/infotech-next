/**
 * Supabase adapter for IErrorLog (table app_errors, migration 0010).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { ErrorLogEntry, ErrorLogSummary, IErrorLog } from "@/ports/IErrorLog";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

const TABLE = "app_errors";
// shortcut: groups the latest 2000 rows in memory; enough for a 30-day window
// at this traffic, move the grouping into SQL if it ever gets busier.
const MAX_ROWS = 2000;

export class SupabaseErrorLogRepository implements IErrorLog {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  async record(entry: ErrorLogEntry): Promise<void> {
    const { error } = await this.db.from(TABLE).insert(entry);
    if (error) translateSupabaseError(error, "record app error");
  }

  async summarize(sinceIso: string): Promise<ErrorLogSummary[]> {
    const { data, error } = await this.db
      .from(TABLE)
      .select("level, message, detail, created_at")
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false })
      .limit(MAX_ROWS);
    if (error) translateSupabaseError(error, "summarize app errors");

    const groups = new Map<string, ErrorLogSummary>();
    for (const row of data ?? []) {
      const key = `${row.level}|${row.message}`;
      const group = groups.get(key);
      if (group) group.count++;
      // Rows arrive newest first, so the first one seen is the latest.
      else
        groups.set(key, {
          level: row.level,
          message: row.message,
          count: 1,
          lastSeen: row.created_at,
          lastDetail: row.detail,
        });
    }
    return [...groups.values()].sort((a, b) => b.count - a.count);
  }
}
