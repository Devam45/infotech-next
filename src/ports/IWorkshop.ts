/**
 * Workshop assistant ports (design: docs/03-design/workshop-assistant-design.md).
 *
 * A job is one diagnosis; suggestions are the causes shown per answer, with
 * the owner's Found it / Ruled out taps; repair records are confirmed
 * outcomes, the shop memory the assistant searches. Records hold device and
 * problem only, never customer details.
 */

import type { EmbeddingVector } from "./IEmbeddingProvider";
import type { DeviceType, ISODateString, UUID } from "./types";

export type SourceKind = "repair" | "forum" | "video" | "general";

/** Where a suggestion came from, as shown to the owner. */
export interface SourceRef {
  kind: SourceKind;
  title: string;
  url: string | null;
  recordId: UUID | null;
}

/** One search result the model may cite, by id ("R1", "F1", "V1"). */
export interface Evidence {
  id: string;
  kind: Exclude<SourceKind, "general">;
  title: string;
  url: string | null;
  recordId: UUID | null;
  text: string;
  videoId: string | null;
  durationSec: number | null;
}

export interface JobMessage {
  role: "owner" | "assistant";
  text: string;
  at: ISODateString;
}

export interface WorkshopJob {
  id: UUID;
  ticket_id: UUID | null;
  device_type: DeviceType | null;
  brand_model: string | null;
  symptom: string | null;
  status: "open" | "closed";
  messages: JobMessage[];
  evidence: Evidence[];
  asked_clarifying: boolean;
  first_trace_id: string | null;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export type SuggestionOutcome = "found" | "ruled_out";

export interface Suggestion {
  id: UUID;
  job_id: UUID;
  round: number;
  rank: number;
  cause: string;
  check_step: string;
  warning: string | null;
  sources: SourceRef[];
  outcome: SuggestionOutcome | null;
  created_at: ISODateString;
}

export type NewSuggestion = Pick<
  Suggestion,
  "rank" | "cause" | "check_step" | "warning" | "sources"
>;

export interface RepairRecordDraft {
  device_type: DeviceType;
  brand_model: string;
  symptom: string;
  root_cause: string;
  fix: string;
  parts: string[];
  ruled_out: string[];
  helped: SourceRef[];
}

export interface RepairRecord extends RepairRecordDraft {
  id: UUID;
  job_id: UUID | null;
  suggested_rank: number | null;
  confirmed_at: ISODateString;
  updated_at: ISODateString;
}

export interface MemoryMatch {
  record: RepairRecord;
  similarity: number;
  modelMatch: number;
}

export type JobPatch = Partial<
  Pick<
    WorkshopJob,
    | "device_type"
    | "brand_model"
    | "symptom"
    | "status"
    | "messages"
    | "evidence"
    | "asked_clarifying"
    | "first_trace_id"
  >
>;

export interface IWorkshopJobRepository {
  create(
    input: Pick<WorkshopJob, "ticket_id" | "device_type" | "brand_model" | "symptom">,
  ): Promise<WorkshopJob>;
  findById(id: UUID): Promise<WorkshopJob | null>;
  update(id: UUID, patch: JobPatch): Promise<WorkshopJob>;
  /** Closes the job only while it is open; true when this call closed it (Confirm's lock). */
  closeIfOpen(id: UUID): Promise<boolean>;
  listOpen(limit: number): Promise<WorkshopJob[]>;
  saveSuggestions(jobId: UUID, round: number, items: NewSuggestion[]): Promise<Suggestion[]>;
  /** Round ascending, then rank ascending. */
  listSuggestions(jobId: UUID): Promise<Suggestion[]>;
  findSuggestion(id: UUID): Promise<Suggestion | null>;
  setOutcome(id: UUID, outcome: SuggestionOutcome | null): Promise<Suggestion>;
}

export interface IRepairRecordRepository {
  insert(input: {
    draft: RepairRecordDraft;
    job_id: UUID | null;
    suggested_rank: number | null;
    embedding: EmbeddingVector;
  }): Promise<RepairRecord>;
  findById(id: UUID): Promise<RepairRecord | null>;
  findByJob(jobId: UUID): Promise<RepairRecord | null>;
  update(
    id: UUID,
    input: { draft: RepairRecordDraft; embedding: EmbeddingVector },
  ): Promise<RepairRecord>;
  delete(id: UUID): Promise<void>;
  /** Newest confirmed first. */
  list(params: { limit: number; offset: number }): Promise<RepairRecord[]>;
  search(params: {
    embedding: EmbeddingVector;
    text: string;
    limit: number;
    minSimilarity: number;
    modelWeight: number;
  }): Promise<MemoryMatch[]>;
}

export interface WebResult {
  title: string;
  url: string;
  snippet: string;
}

export interface IWebSearch {
  search(query: string, maxResults: number): Promise<WebResult[]>;
}

export interface VideoResult {
  videoId: string;
  title: string;
  channel: string;
  durationSec: number | null;
  url: string;
  thumbnailUrl: string | null;
}

export interface IVideoSearch {
  search(query: string, maxResults: number): Promise<VideoResult[]>;
}
