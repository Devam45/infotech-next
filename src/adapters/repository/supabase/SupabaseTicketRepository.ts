/**
 * Supabase implementation of ITicketRepository.
 *
 * Talks to the `tickets` table via the service-role Supabase client.
 * Maps rows to the domain Ticket type and translates Supabase errors.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { ITicketRepository } from "@/ports/IRepository";
import type { Ticket, TicketInput, TicketStatus, DeviceType } from "@/ports/types";
import { NotFoundError } from "@/lib/errors";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";
import { customerSearchFilter } from "./customer-search";

const TABLE = "tickets";

/** Statuses considered "open" (work not yet finished or cancelled). */
const OPEN_STATUSES: TicketStatus[] = ["new", "in_progress"];

export class SupabaseTicketRepository implements ITicketRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  private toDomain(row: unknown): Ticket {
    return row as Ticket;
  }

  async findById(id: string): Promise<Ticket | null> {
    const { data, error } = await this.db.from(TABLE).select("*").eq("id", id).maybeSingle();
    if (error) translateSupabaseError(error, "find ticket by id");
    if (!data) return null;
    return this.toDomain(data);
  }

  async findByStatus(status: TicketStatus): Promise<Ticket[]> {
    const { data, error } = await this.db
      .from(TABLE)
      .select("*")
      .eq("status", status)
      .order("created_at", { ascending: false });
    if (error) translateSupabaseError(error, "find tickets by status");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async search(filter: {
    statuses: TicketStatus[];
    query?: string;
    limit: number;
  }): Promise<Ticket[]> {
    let q = this.db
      .from(TABLE)
      .select("*")
      .in("status", filter.statuses)
      .order("created_at", { ascending: false })
      .limit(filter.limit);
    const match = customerSearchFilter(filter.query ?? "");
    if (match) q = q.or(match);
    const { data, error } = await q;
    if (error) translateSupabaseError(error, "search tickets");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async findOpenByDeviceType(deviceType: DeviceType): Promise<Ticket[]> {
    const { data, error } = await this.db
      .from(TABLE)
      .select("*")
      .eq("device_type", deviceType)
      .in("status", OPEN_STATUSES)
      .order("created_at", { ascending: false });
    if (error) translateSupabaseError(error, "find open tickets by device type");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async create(data: TicketInput): Promise<Ticket> {
    const { data: row, error } = await this.db.from(TABLE).insert(data).select("*").single();
    if (error) translateSupabaseError(error, "create ticket");
    return this.toDomain(row);
  }

  async update(id: string, patch: Partial<TicketInput>): Promise<Ticket> {
    const { data: row, error } = await this.db
      .from(TABLE)
      .update(patch)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) translateSupabaseError(error, "update ticket");
    if (!row) throw new NotFoundError("Ticket", id);
    return this.toDomain(row);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db.from(TABLE).delete().eq("id", id);
    if (error) translateSupabaseError(error, "delete ticket");
  }
}
