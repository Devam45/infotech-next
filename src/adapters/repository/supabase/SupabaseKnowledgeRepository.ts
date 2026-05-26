/**
 * Supabase implementations of the knowledge-base repositories.
 *
 * Two repositories live here because they're a tightly-coupled pair used
 * together during document ingestion:
 *
 * - SupabaseKnowledgeDocRepository: source documents. create() is an
 *   idempotent UPSERT keyed on source_path, so re-ingesting the same file
 *   updates the existing row instead of creating a duplicate or erroring on
 *   the unique constraint.
 *
 * - SupabaseKnowledgeChunkRepository: the embedded, searchable pieces of a
 *   document. createBatch() inserts all chunks for a doc in a single
 *   statement (atomic), and deleteByDocId() clears them before re-ingestion.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { IKnowledgeDocRepository, IKnowledgeChunkRepository } from "@/ports/IRepository";
import type {
  KnowledgeDoc,
  KnowledgeDocInput,
  KnowledgeChunk,
  KnowledgeChunkInput,
} from "@/ports/types";
import { NotFoundError } from "@/lib/errors";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

const DOCS_TABLE = "knowledge_docs";
const CHUNKS_TABLE = "knowledge_chunks";

export class SupabaseKnowledgeDocRepository implements IKnowledgeDocRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  private toDomain(row: unknown): KnowledgeDoc {
    return row as KnowledgeDoc;
  }

  async findById(id: string): Promise<KnowledgeDoc | null> {
    const { data, error } = await this.db.from(DOCS_TABLE).select("*").eq("id", id).maybeSingle();
    if (error) translateSupabaseError(error, "find knowledge doc by id");
    if (!data) return null;
    return this.toDomain(data);
  }

  async findBySourcePath(sourcePath: string): Promise<KnowledgeDoc | null> {
    const { data, error } = await this.db
      .from(DOCS_TABLE)
      .select("*")
      .eq("source_path", sourcePath)
      .maybeSingle();
    if (error) translateSupabaseError(error, "find knowledge doc by source path");
    if (!data) return null;
    return this.toDomain(data);
  }

  async findAll(): Promise<KnowledgeDoc[]> {
    const { data, error } = await this.db
      .from(DOCS_TABLE)
      .select("*")
      .order("source_path", { ascending: true });
    if (error) translateSupabaseError(error, "find all knowledge docs");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async create(data: KnowledgeDocInput): Promise<KnowledgeDoc> {
    // Idempotent upsert: if a doc with this source_path already exists, update
    // it instead of erroring on the unique constraint or creating a duplicate.
    const { data: row, error } = await this.db
      .from(DOCS_TABLE)
      .upsert(data, { onConflict: "source_path" })
      .select("*")
      .single();
    if (error) translateSupabaseError(error, "create knowledge doc");
    return this.toDomain(row);
  }

  async update(id: string, patch: Partial<KnowledgeDocInput>): Promise<KnowledgeDoc> {
    const { data: row, error } = await this.db
      .from(DOCS_TABLE)
      .update(patch)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) translateSupabaseError(error, "update knowledge doc");
    if (!row) throw new NotFoundError("KnowledgeDoc", id);
    return this.toDomain(row);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db.from(DOCS_TABLE).delete().eq("id", id);
    if (error) translateSupabaseError(error, "delete knowledge doc");
  }
}

export class SupabaseKnowledgeChunkRepository implements IKnowledgeChunkRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  private toDomain(row: unknown): KnowledgeChunk {
    return row as KnowledgeChunk;
  }

  async findById(id: string): Promise<KnowledgeChunk | null> {
    const { data, error } = await this.db.from(CHUNKS_TABLE).select("*").eq("id", id).maybeSingle();
    if (error) translateSupabaseError(error, "find knowledge chunk by id");
    if (!data) return null;
    return this.toDomain(data);
  }

  async findByDocId(docId: string): Promise<KnowledgeChunk[]> {
    const { data, error } = await this.db
      .from(CHUNKS_TABLE)
      .select("*")
      .eq("doc_id", docId)
      .order("chunk_index", { ascending: true });
    if (error) translateSupabaseError(error, "find knowledge chunks by doc id");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async createBatch(chunks: KnowledgeChunkInput[]): Promise<KnowledgeChunk[]> {
    if (chunks.length === 0) return [];
    // Single insert with an array — Postgres inserts all rows atomically.
    const { data, error } = await this.db.from(CHUNKS_TABLE).insert(chunks).select("*");
    if (error) translateSupabaseError(error, "create knowledge chunk batch");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async deleteByDocId(docId: string): Promise<number> {
    const { data, error } = await this.db
      .from(CHUNKS_TABLE)
      .delete()
      .eq("doc_id", docId)
      .select("id");
    if (error) translateSupabaseError(error, "delete knowledge chunks by doc id");
    return (data ?? []).length;
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db.from(CHUNKS_TABLE).delete().eq("id", id);
    if (error) translateSupabaseError(error, "delete knowledge chunk");
  }
}
