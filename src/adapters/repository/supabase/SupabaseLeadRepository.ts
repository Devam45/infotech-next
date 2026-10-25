/**
 * Supabase implementation of ILeadRepository.
 *
 * Talks to the `leads` table via the service-role Supabase client.
 * Maps rows to the domain Lead type and translates Supabase errors.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { ILeadRepository } from "@/ports/IRepository";
import type { Lead, LeadInput, LeadStatus } from "@/ports/types";
import { NotFoundError } from "@/lib/errors";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";
import { customerSearchFilter } from "./customer-search";

const TABLE = "leads";

export class SupabaseLeadRepository implements ILeadRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  private toDomain(row: unknown): Lead {
    return row as Lead;
  }

  async findById(id: string): Promise<Lead | null> {
    const { data, error } = await this.db.from(TABLE).select("*").eq("id", id).maybeSingle();
    if (error) translateSupabaseError(error, "find lead by id");
    if (!data) return null;
    return this.toDomain(data);
  }

  async findByStatus(status: LeadStatus): Promise<Lead[]> {
    const { data, error } = await this.db
      .from(TABLE)
      .select("*")
      .eq("status", status)
      .order("created_at", { ascending: false });
    if (error) translateSupabaseError(error, "find leads by status");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async search(filter: { statuses: LeadStatus[]; query?: string; limit: number }): Promise<Lead[]> {
    let q = this.db
      .from(TABLE)
      .select("*")
      .in("status", filter.statuses)
      .order("created_at", { ascending: false })
      .limit(filter.limit);
    const match = customerSearchFilter(filter.query ?? "");
    if (match) q = q.or(match);
    const { data, error } = await q;
    if (error) translateSupabaseError(error, "search leads");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async findRecentByPhone(phone: string): Promise<Lead | null> {
    const { data, error } = await this.db
      .from(TABLE)
      .select("*")
      .eq("customer_phone", phone)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) translateSupabaseError(error, "find recent lead by phone");
    if (!data) return null;
    return this.toDomain(data);
  }

  async create(data: LeadInput): Promise<Lead> {
    const { data: row, error } = await this.db.from(TABLE).insert(data).select("*").single();
    if (error) translateSupabaseError(error, "create lead");
    return this.toDomain(row);
  }

  async update(id: string, patch: Partial<LeadInput>): Promise<Lead> {
    const { data: row, error } = await this.db
      .from(TABLE)
      .update(patch)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) translateSupabaseError(error, "update lead");
    if (!row) throw new NotFoundError("Lead", id);
    return this.toDomain(row);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db.from(TABLE).delete().eq("id", id);
    if (error) translateSupabaseError(error, "delete lead");
  }
}
