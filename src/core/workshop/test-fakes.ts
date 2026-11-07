/**
 * In-memory ports and scripted models for WorkshopService tests and the
 * workshop quality gate (src/evals/quality). Not used by the app.
 */

import type { DeepPartial, generateObject, LanguageModel, streamText } from "ai";
import { ConflictError, NotFoundError } from "@/lib/errors";
import type { AuditEntryInput, IAuditLog } from "@/ports/ICopilot";
import type { EmbeddingVector, IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { IRateLimiter } from "@/ports/IRateLimiter";
import type { ITicketRepository } from "@/ports/IRepository";
import type { IScoreSink, TraceScore } from "@/ports/IScoreSink";
import type { Ticket } from "@/ports/types";
import type {
  IRepairRecordRepository,
  IVideoSearch,
  IWebSearch,
  IWorkshopJobRepository,
  JobPatch,
  MemoryMatch,
  NewSuggestion,
  RepairRecord,
  RepairRecordDraft,
  Suggestion,
  SuggestionOutcome,
  VideoResult,
  WebResult,
  WorkshopJob,
} from "@/ports/IWorkshop";
import type { ComposerOutput, JobReading, RecordDraftOutput, VideoMoment } from "./schemas";
import { WorkshopService, type WorkshopServiceDeps } from "./WorkshopService";

let seq = 0;
const nextId = (prefix: string) => `${prefix}-${++seq}`;
const now = () => new Date().toISOString();

export class InMemoryJobs implements IWorkshopJobRepository {
  readonly jobs = new Map<string, WorkshopJob>();
  readonly suggestions: Suggestion[] = [];

  async create(
    input: Pick<WorkshopJob, "ticket_id" | "device_type" | "brand_model" | "symptom">,
  ): Promise<WorkshopJob> {
    const job: WorkshopJob = {
      id: nextId("job"),
      status: "open",
      messages: [],
      evidence: [],
      asked_clarifying: false,
      first_trace_id: null,
      created_at: now(),
      updated_at: now(),
      ...input,
    };
    this.jobs.set(job.id, job);
    return job;
  }
  async findById(id: string) {
    return this.jobs.get(id) ?? null;
  }
  async update(id: string, patch: JobPatch) {
    const job = this.jobs.get(id);
    if (!job) throw new NotFoundError("WorkshopJob", id);
    const next = { ...job, ...patch, updated_at: now() };
    this.jobs.set(id, next);
    return next;
  }
  async closeIfOpen(id: string) {
    const job = this.jobs.get(id);
    if (!job || job.status !== "open") return false;
    this.jobs.set(id, { ...job, status: "closed", updated_at: now() });
    return true;
  }
  async listOpen(limit: number) {
    return [...this.jobs.values()].filter((j) => j.status === "open").slice(0, limit);
  }
  async saveSuggestions(jobId: string, round: number, items: NewSuggestion[]) {
    const saved = items.map((item) => ({
      id: nextId("s"),
      job_id: jobId,
      round,
      outcome: null,
      created_at: now(),
      ...item,
    }));
    this.suggestions.push(...saved);
    return [...saved].sort((a, b) => a.rank - b.rank);
  }
  async listSuggestions(jobId: string) {
    return this.suggestions
      .filter((s) => s.job_id === jobId)
      .sort((a, b) => a.round - b.round || a.rank - b.rank);
  }
  async findSuggestion(id: string) {
    return this.suggestions.find((s) => s.id === id) ?? null;
  }
  async setOutcome(id: string, outcome: SuggestionOutcome | null) {
    const s = this.suggestions.find((x) => x.id === id);
    if (!s) throw new NotFoundError("Suggestion", id);
    s.outcome = outcome;
    return { ...s };
  }
}

type StoredRecord = RepairRecord & { embedding: EmbeddingVector };
const strip = ({ embedding: _embedding, ...record }: StoredRecord): RepairRecord => record;

export class InMemoryRecords implements IRepairRecordRepository {
  readonly records: StoredRecord[] = [];
  /** What search reports for every stored record. */
  similarity = 0.9;

  async insert(input: {
    draft: RepairRecordDraft;
    job_id: string | null;
    suggested_rank: number | null;
    embedding: EmbeddingVector;
  }) {
    if (input.job_id && this.records.some((r) => r.job_id === input.job_id)) {
      throw new ConflictError("insert repair record failed: duplicate job_id");
    }
    const record: StoredRecord = {
      ...input.draft,
      id: nextId("rec"),
      job_id: input.job_id,
      suggested_rank: input.suggested_rank,
      embedding: input.embedding,
      confirmed_at: now(),
      updated_at: now(),
    };
    this.records.push(record);
    return strip(record);
  }
  async findById(id: string) {
    const r = this.records.find((x) => x.id === id);
    return r ? strip(r) : null;
  }
  async findByJob(jobId: string) {
    const r = this.records.find((x) => x.job_id === jobId);
    return r ? strip(r) : null;
  }
  async update(id: string, input: { draft: RepairRecordDraft; embedding: EmbeddingVector }) {
    const i = this.records.findIndex((x) => x.id === id);
    if (i < 0) throw new NotFoundError("RepairRecord", id);
    this.records[i] = { ...this.records[i]!, ...input.draft, embedding: input.embedding };
    return strip(this.records[i]!);
  }
  async delete(id: string) {
    const i = this.records.findIndex((x) => x.id === id);
    if (i >= 0) this.records.splice(i, 1);
  }
  async list(params: { limit: number; offset: number }) {
    return this.records.slice(params.offset, params.offset + params.limit).map(strip);
  }
  async search(params: { limit: number; minSimilarity: number }): Promise<MemoryMatch[]> {
    if (this.similarity < params.minSimilarity) return [];
    return this.records.slice(0, params.limit).map((r) => ({
      record: strip(r),
      similarity: this.similarity,
      modelMatch: 0.5,
    }));
  }
}

export class FakeWebSearch implements IWebSearch {
  readonly calls: string[] = [];
  constructor(
    public results: WebResult[] = [],
    public error: Error | null = null,
  ) {}
  async search(query: string) {
    this.calls.push(query);
    if (this.error) throw this.error;
    return this.results;
  }
}

export class FakeVideoSearch implements IVideoSearch {
  readonly calls: string[] = [];
  constructor(
    public results: VideoResult[] = [],
    public error: Error | null = null,
  ) {}
  async search(query: string) {
    this.calls.push(query);
    if (this.error) throw this.error;
    return this.results;
  }
}

export const allowAll: IRateLimiter = {
  check: async () => ({ allowed: true, limit: 1000, remaining: 999, retryAfterMs: 0 }),
};
export const denyAll: IRateLimiter = {
  check: async () => ({ allowed: false, limit: 0, remaining: 0, retryAfterMs: 60_000 }),
};

export class FakeEmbeddings implements IEmbeddingProvider {
  readonly texts: string[] = [];
  async embed(text: string) {
    this.texts.push(text);
    return [1, 0];
  }
  async embedBatch(texts: string[]) {
    return Promise.all(texts.map((t) => this.embed(t)));
  }
  getDimensions() {
    return 2;
  }
}

export class RecordingAudit implements IAuditLog {
  readonly entries: AuditEntryInput[] = [];
  async record(entry: AuditEntryInput) {
    this.entries.push(entry);
  }
  async list() {
    return [];
  }
}

export class RecordingScores implements IScoreSink {
  readonly scores: TraceScore[] = [];
  async record(score: TraceScore) {
    this.scores.push(score);
  }
}

/** Only the two ticket methods the workshop uses. */
export class InMemoryTickets {
  readonly tickets = new Map<string, Ticket>();
  async findById(id: string) {
    return this.tickets.get(id) ?? null;
  }
  async update(id: string, patch: Partial<Ticket>) {
    const t = this.tickets.get(id);
    if (!t) throw new NotFoundError("Ticket", id);
    const next = { ...t, ...patch };
    this.tickets.set(id, next);
    return next;
  }
  asRepository(): ITicketRepository {
    return this as unknown as ITicketRepository;
  }
}

type GenerateParams = {
  model?: unknown;
  system?: string;
  prompt?: string;
  messages?: unknown;
  telemetry?: { functionId?: string };
};

/**
 * generateObject double. Calls are routed by telemetry functionId
 * ("workshop.read", "workshop.draft", "workshop.video"); each queue answers in
 * order and keeps repeating its last item.
 */
export function scriptedGenerateObject(script: {
  reader?: JobReading[];
  drafter?: RecordDraftOutput[];
  video?: VideoMoment[];
}) {
  const calls: GenerateParams[] = [];
  const queues: Record<string, unknown[]> = {
    "workshop.read": [...(script.reader ?? [])],
    "workshop.draft": [...(script.drafter ?? [])],
    "workshop.video": [...(script.video ?? [])],
  };
  const fn = (async (params: GenerateParams) => {
    calls.push(params);
    const key = params.telemetry?.functionId ?? "";
    const queue = queues[key] ?? [];
    const next = queue.length > 1 ? queue.shift() : queue[0];
    if (next === undefined) throw new Error(`no scripted output for ${key}`);
    return { object: next };
  }) as unknown as typeof generateObject;
  return { fn, calls };
}

/** streamText double for the composer: one partial, then the full output. */
export function scriptedStreamText(outputs: ComposerOutput[]) {
  const calls: GenerateParams[] = [];
  const queue = [...outputs];
  const fn = ((params: GenerateParams) => {
    calls.push(params);
    const out = queue.length > 1 ? queue.shift()! : queue[0];
    if (!out) throw new Error("no scripted composer output");
    async function* partials(): AsyncGenerator<DeepPartial<ComposerOutput>> {
      yield { nothing_specific: out!.nothing_specific, causes: out!.causes.slice(0, 1) };
    }
    return { partialOutputStream: partials(), output: Promise.resolve(out) };
  }) as unknown as typeof streamText;
  return { fn, calls };
}

export const sampleReading = (overrides: Partial<JobReading> = {}): JobReading => ({
  on_topic: true,
  device_type: "laptop",
  brand_model: "HP 15s-fq5111TU",
  symptom: "Dead, no charging light",
  already_tried: ["another charger", "battery out"],
  observations: [],
  needs_model: false,
  clarifying_question: null,
  web_query: "HP 15s-fq5111TU no power no charging light",
  video_query: "HP 15s no power fix",
  ...overrides,
});

export const sampleAnswer = (overrides: Partial<ComposerOutput> = {}): ComposerOutput => ({
  observation_note: "",
  nothing_specific: false,
  causes: [
    {
      cause: "DC-in cable",
      check: "Charger in, meter 19 V at the board end of the cable",
      evidence: ["R1"],
      warning: null,
    },
    {
      cause: "Power button board",
      check: "Bridge the power pads on the main board",
      evidence: [],
      warning: null,
    },
  ],
  videos: [],
  ...overrides,
});

/** A WorkshopService on in-memory ports; pass overrides for what a test varies. */
export function buildTestService(overrides: Partial<WorkshopServiceDeps> = {}) {
  const tickets = new InMemoryTickets();
  const deps: WorkshopServiceDeps = {
    jobs: new InMemoryJobs(),
    records: new InMemoryRecords(),
    embeddings: new FakeEmbeddings(),
    web: new FakeWebSearch(),
    videos: new FakeVideoSearch(),
    guard: null,
    guardThreshold: 0.9,
    budgets: { web: allowAll, videoSearch: allowAll, videoMoment: allowAll },
    model: {} as LanguageModel,
    writerModel: {} as LanguageModel,
    videoModel: null,
    memory: { minSimilarity: 0.6, modelWeight: 0.5 },
    videoMaxSeconds: 1800,
    tickets: tickets.asRepository(),
    audit: new RecordingAudit(),
    scores: new RecordingScores(),
    ...overrides,
  };
  return { service: new WorkshopService(deps), deps, tickets };
}
