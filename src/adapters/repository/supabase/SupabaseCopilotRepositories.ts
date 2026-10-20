/**
 * Supabase adapters for owner-copilot proposals and the audit log
 * (migration 0006).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AuditEntry,
  AuditEntryInput,
  AuditSource,
  CopilotAction,
  CopilotActionInput,
  CopilotActionStatus,
  IAuditLog,
  ICopilotActionRepository,
} from "@/ports/ICopilot";
import { logger } from "@/lib/logger";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

const ACTIONS = "copilot_actions";

export class SupabaseCopilotActionRepository implements ICopilotActionRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  async create(input: CopilotActionInput): Promise<CopilotAction> {
    const { data, error } = await this.db.from(ACTIONS).insert(input).select("*").single();
    if (error) translateSupabaseError(error, "create copilot proposal");
    return data as CopilotAction;
  }

  async findById(id: string): Promise<CopilotAction | null> {
    const { data, error } = await this.db.from(ACTIONS).select("*").eq("id", id).maybeSingle();
    if (error) translateSupabaseError(error, "load copilot proposal");
    return (data as CopilotAction | null) ?? null;
  }

  async listRecent(limit: number, status?: CopilotActionStatus): Promise<CopilotAction[]> {
    let query = this.db
      .from(ACTIONS)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (status) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) translateSupabaseError(error, "list copilot proposals");
    return (data ?? []) as CopilotAction[];
  }

  private async decide(id: string, status: "approved" | "rejected", by: string) {
    const { data, error } = await this.db
      .from(ACTIONS)
      .update({ status, decided_at: new Date().toISOString(), decided_by: by })
      .eq("id", id)
      .eq("status", "proposed") // atomic: only one caller can move it out of "proposed"
      .select("*")
      .maybeSingle();
    if (error) translateSupabaseError(error, `${status} copilot proposal`);
    return (data as CopilotAction | null) ?? null;
  }

  claimForApproval(id: string, decidedBy: string): Promise<CopilotAction | null> {
    return this.decide(id, "approved", decidedBy);
  }

  reject(id: string, decidedBy: string): Promise<CopilotAction | null> {
    return this.decide(id, "rejected", decidedBy);
  }

  async complete(
    id: string,
    outcome: { status: "approved" | "failed"; result?: Record<string, unknown>; error?: string },
  ): Promise<void> {
    const { error } = await this.db
      .from(ACTIONS)
      .update({
        status: outcome.status,
        result: outcome.result ?? null,
        error: outcome.error?.slice(0, 1000) ?? null,
      })
      .eq("id", id);
    if (error) translateSupabaseError(error, "complete copilot proposal");
  }

  async expireStale(beforeIso: string): Promise<number> {
    const { count, error } = await this.db
      .from(ACTIONS)
      .update({ status: "expired" }, { count: "exact" })
      .eq("status", "proposed")
      .lt("created_at", beforeIso);
    if (error) translateSupabaseError(error, "expire copilot proposals");
    return count ?? 0;
  }
}

export class SupabaseAuditLog implements IAuditLog {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  async record(entry: AuditEntryInput): Promise<void> {
    try {
      const { error } = await this.db.from("audit_log").insert({
        actor: entry.actor.slice(0, 200),
        source: entry.source,
        action: entry.action,
        entity_type: entry.entity_type,
        entity_id: entry.entity_id?.slice(0, 100) ?? null,
        before: entry.before ?? null,
        after: entry.after ?? null,
        copilot_action_id: entry.copilot_action_id ?? null,
      });
      if (error) throw new Error(error.message);
    } catch (err) {
      // The change already happened; losing the audit row must not undo it.
      logger.error("could not write audit log entry", {
        action: entry.action,
        err: err instanceof Error ? err.message : String(err),
      });
    }
  }

  async list(params: {
    limit: number;
    offset: number;
    source?: AuditSource;
  }): Promise<AuditEntry[]> {
    let query = this.db
      .from("audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .range(params.offset, params.offset + params.limit - 1);
    if (params.source) query = query.eq("source", params.source);
    const { data, error } = await query;
    if (error) translateSupabaseError(error, "list audit log");
    return (data ?? []) as AuditEntry[];
  }
}
