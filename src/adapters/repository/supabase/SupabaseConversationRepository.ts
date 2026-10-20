/**
 * Supabase implementation of IConversationRepository.
 *
 * The interesting method is appendMessages, which must be ATOMIC: appending
 * to the jsonb messages array happens entirely inside a Postgres function
 * (append_conversation_messages) using the `||` concat operator. This avoids
 * the read-modify-write race that a client-side push+update would suffer.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { IConversationRepository } from "@/ports/IRepository";
import type { Conversation, ConversationInput } from "@/ports/types";
import { NotFoundError } from "@/lib/errors";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

const TABLE = "conversations";

export class SupabaseConversationRepository implements IConversationRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  private toDomain(row: unknown): Conversation {
    return row as Conversation;
  }

  async findById(id: string): Promise<Conversation | null> {
    const { data, error } = await this.db.from(TABLE).select("*").eq("id", id).maybeSingle();
    if (error) translateSupabaseError(error, "find conversation by id");
    if (!data) return null;
    return this.toDomain(data);
  }

  async findBySessionId(sessionId: string): Promise<Conversation | null> {
    const { data, error } = await this.db
      .from(TABLE)
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) translateSupabaseError(error, "find conversation by session id");
    if (!data) return null;
    return this.toDomain(data);
  }

  async create(data: ConversationInput): Promise<Conversation> {
    const { data: row, error } = await this.db.from(TABLE).insert(data).select("*").single();
    if (error) translateSupabaseError(error, "create conversation");
    return this.toDomain(row);
  }

  async appendMessages(id: string, messages: unknown[]): Promise<Conversation> {
    // Atomic append via the Postgres RPC. The DB concatenates onto the
    // existing array in a single statement — no lost-update race.
    const { data, error } = await this.db.rpc("append_conversation_messages", {
      p_id: id,
      p_messages: messages,
    });
    if (error) translateSupabaseError(error, "append conversation messages");

    // setof returns an array: [] when no row matched, [row] when it did.
    const row = Array.isArray(data) ? data[0] : data;
    if (!row || (row as { id: string | null }).id === null) {
      throw new NotFoundError("Conversation", id);
    }
    return this.toDomain(row);
  }

  async update(id: string, patch: Partial<ConversationInput>): Promise<Conversation> {
    const { data, error } = await this.db
      .from(TABLE)
      .update(patch)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) translateSupabaseError(error, "update conversation");
    if (!data) throw new NotFoundError("Conversation", id);
    return this.toDomain(data);
  }

  async findRecent(limit: number, offset: number): Promise<Conversation[]> {
    const { data, error } = await this.db
      .from(TABLE)
      .select("*")
      .gt("message_count", 0)
      .order("updated_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) translateSupabaseError(error, "list recent conversations");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db.from(TABLE).delete().eq("id", id);
    if (error) translateSupabaseError(error, "delete conversation");
  }
}
