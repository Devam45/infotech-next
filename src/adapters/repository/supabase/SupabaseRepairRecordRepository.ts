/**
 * Supabase adapter for IRepairRecordRepository (table repair_records and
 * function search_repair_records, migration 0011). The embedding column is
 * written, never read back.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { NotFoundError } from "@/lib/errors";
import type {
  IRepairRecordRepository,
  MemoryMatch,
  RepairRecord,
  RepairRecordDraft,
} from "@/ports/IWorkshop";
import type { EmbeddingVector } from "@/ports/IEmbeddingProvider";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

const TABLE = "repair_records";
const COLUMNS =
  "id, job_id, device_type, brand_model, symptom, root_cause, fix, parts, ruled_out, helped, suggested_rank, confirmed_at, updated_at";

export class SupabaseRepairRecordRepository implements IRepairRecordRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  async insert(input: {
    draft: RepairRecordDraft;
    job_id: string | null;
    suggested_rank: number | null;
    embedding: EmbeddingVector;
  }): Promise<RepairRecord> {
    const { data, error } = await this.db
      .from(TABLE)
      .insert({
        ...input.draft,
        job_id: input.job_id,
        suggested_rank: input.suggested_rank,
        embedding: input.embedding,
      })
      .select(COLUMNS)
      .single();
    if (error) translateSupabaseError(error, "insert repair record");
    return data as RepairRecord;
  }

  async findById(id: string): Promise<RepairRecord | null> {
    const { data, error } = await this.db.from(TABLE).select(COLUMNS).eq("id", id).maybeSingle();
    if (error) translateSupabaseError(error, "find repair record");
    return (data as RepairRecord | null) ?? null;
  }

  async findByJob(jobId: string): Promise<RepairRecord | null> {
    const { data, error } = await this.db
      .from(TABLE)
      .select(COLUMNS)
      .eq("job_id", jobId)
      .maybeSingle();
    if (error) translateSupabaseError(error, "find repair record by job");
    return (data as RepairRecord | null) ?? null;
  }

  async update(
    id: string,
    input: { draft: RepairRecordDraft; embedding: EmbeddingVector },
  ): Promise<RepairRecord> {
    const { data, error } = await this.db
      .from(TABLE)
      .update({ ...input.draft, embedding: input.embedding })
      .eq("id", id)
      .select(COLUMNS)
      .maybeSingle();
    if (error) translateSupabaseError(error, "update repair record");
    if (!data) throw new NotFoundError("RepairRecord", id);
    return data as RepairRecord;
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db.from(TABLE).delete().eq("id", id);
    if (error) translateSupabaseError(error, "delete repair record");
  }

  async list(params: { limit: number; offset: number }): Promise<RepairRecord[]> {
    const { data, error } = await this.db
      .from(TABLE)
      .select(COLUMNS)
      .order("confirmed_at", { ascending: false })
      .range(params.offset, params.offset + params.limit - 1);
    if (error) translateSupabaseError(error, "list repair records");
    return (data ?? []) as RepairRecord[];
  }

  async search(params: {
    embedding: EmbeddingVector;
    text: string;
    limit: number;
    minSimilarity: number;
    modelWeight: number;
  }): Promise<MemoryMatch[]> {
    const { data, error } = await this.db.rpc("search_repair_records", {
      query_embedding: params.embedding,
      query_text: params.text,
      match_threshold: params.minSimilarity,
      model_weight: params.modelWeight,
      match_count: params.limit,
    });
    if (error) translateSupabaseError(error, "search repair records");
    return ((data ?? []) as Array<RepairRecord & { similarity: number; model_match: number }>).map(
      ({ similarity, model_match, ...record }) => ({
        record,
        similarity,
        modelMatch: model_match,
      }),
    );
  }
}
