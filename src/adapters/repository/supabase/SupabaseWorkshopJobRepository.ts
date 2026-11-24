/**
 * Supabase adapter for IWorkshopJobRepository (tables workshop_jobs and
 * workshop_suggestions, migration 0011).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { NotFoundError } from "@/lib/errors";
import type {
  IWorkshopJobRepository,
  JobPatch,
  NewSuggestion,
  Suggestion,
  SuggestionOutcome,
  WorkshopJob,
} from "@/ports/IWorkshop";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

const JOBS = "workshop_jobs";
const SUGGESTIONS = "workshop_suggestions";

export class SupabaseWorkshopJobRepository implements IWorkshopJobRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  async create(
    input: Pick<WorkshopJob, "ticket_id" | "device_type" | "brand_model" | "symptom">,
  ): Promise<WorkshopJob> {
    const { data, error } = await this.db.from(JOBS).insert(input).select("*").single();
    if (error) translateSupabaseError(error, "create workshop job");
    return data as WorkshopJob;
  }

  async findById(id: string): Promise<WorkshopJob | null> {
    const { data, error } = await this.db.from(JOBS).select("*").eq("id", id).maybeSingle();
    if (error) translateSupabaseError(error, "find workshop job");
    return (data as WorkshopJob | null) ?? null;
  }

  async update(id: string, patch: JobPatch): Promise<WorkshopJob> {
    const { data, error } = await this.db
      .from(JOBS)
      .update(patch)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) translateSupabaseError(error, "update workshop job");
    if (!data) throw new NotFoundError("WorkshopJob", id);
    return data as WorkshopJob;
  }

  async closeIfOpen(id: string): Promise<boolean> {
    const { data, error } = await this.db
      .from(JOBS)
      .update({ status: "closed" })
      .eq("id", id)
      .eq("status", "open")
      .select("id");
    if (error) translateSupabaseError(error, "close workshop job");
    return (data ?? []).length > 0;
  }

  async listOpen(limit: number): Promise<WorkshopJob[]> {
    const { data, error } = await this.db
      .from(JOBS)
      .select("*")
      .eq("status", "open")
      .order("updated_at", { ascending: false })
      .limit(limit);
    if (error) translateSupabaseError(error, "list open workshop jobs");
    return (data ?? []) as WorkshopJob[];
  }

  async saveSuggestions(
    jobId: string,
    round: number,
    items: NewSuggestion[],
  ): Promise<Suggestion[]> {
    const rows = items.map((item) => ({
      job_id: jobId,
      round,
      rank: item.rank,
      cause: item.cause,
      check_step: item.check_step,
      warning: item.warning,
      sources: item.sources,
    }));
    const { data, error } = await this.db.from(SUGGESTIONS).insert(rows).select("*");
    if (error) translateSupabaseError(error, "save workshop suggestions");
    return ((data ?? []) as Suggestion[]).sort((a, b) => a.rank - b.rank);
  }

  async listSuggestions(jobId: string): Promise<Suggestion[]> {
    const { data, error } = await this.db
      .from(SUGGESTIONS)
      .select("*")
      .eq("job_id", jobId)
      .order("round", { ascending: true })
      .order("rank", { ascending: true });
    if (error) translateSupabaseError(error, "list workshop suggestions");
    return (data ?? []) as Suggestion[];
  }

  async findSuggestion(id: string): Promise<Suggestion | null> {
    const { data, error } = await this.db.from(SUGGESTIONS).select("*").eq("id", id).maybeSingle();
    if (error) translateSupabaseError(error, "find workshop suggestion");
    return (data as Suggestion | null) ?? null;
  }

  async setOutcome(id: string, outcome: SuggestionOutcome | null): Promise<Suggestion> {
    const { data, error } = await this.db
      .from(SUGGESTIONS)
      .update({ outcome })
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) translateSupabaseError(error, "set suggestion outcome");
    if (!data) throw new NotFoundError("Suggestion", id);
    return data as Suggestion;
  }
}
