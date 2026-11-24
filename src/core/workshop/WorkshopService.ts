/**
 * The workshop assistant (design: docs/03-design/workshop-assistant-design.md,
 * ADR-016). An answer draws on the owner's confirmed repairs first, then forum
 * and video search; every source label is derived from the evidence ids the
 * model cites. Only confirmed records become shop memory.
 */

import { Output, generateObject, streamText, type DeepPartial, type LanguageModel } from "ai";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { maskText } from "@/lib/pii-mask";
import type { IAuditLog } from "@/ports/ICopilot";
import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { IInjectionGuard } from "@/ports/IInjectionGuard";
import type { IRateLimiter } from "@/ports/IRateLimiter";
import type { ITicketRepository } from "@/ports/IRepository";
import type { IScoreSink } from "@/ports/IScoreSink";
import type {
  Evidence,
  IRepairRecordRepository,
  IVideoSearch,
  IWebSearch,
  IWorkshopJobRepository,
  JobMessage,
  MemoryMatch,
  RepairRecord,
  RepairRecordDraft,
  SourceRef,
  Suggestion,
  SuggestionOutcome,
  VideoResult,
  WebResult,
  WorkshopJob,
} from "@/ports/IWorkshop";
import {
  agreement,
  buildEvidence,
  formatEvidence,
  recordEmbeddingText,
  resolveSources,
} from "./evidence";
import { COMPOSER_SYSTEM, DRAFTER_SYSTEM, READER_SYSTEM, VIDEO_MOMENT_SYSTEM } from "./prompts";
import {
  ComposerOutputSchema,
  JobReadingSchema,
  RecordDraftSchema,
  VideoMomentSchema,
  type ComposerOutput,
  type JobReading,
  type RecordDraftOutput,
} from "./schemas";

export type VideoMomentResult =
  | { status: "found"; seconds: number; summary: string; url: string }
  | { status: "not_found" | "unavailable" | "too_long" | "unknown_video" };

const MEMORY_MATCHES = 5;
const WEB_RESULTS = 5;
const VIDEO_RESULTS = 3;
const KEPT_MESSAGES = 20;
const PROMPT_MESSAGES = 6;
const SYMPTOM_CHARS = 500;
const SUMMARY_CHARS = 2000;
/** Budgets are per shop, not per user: one owner. */
const BUDGET_KEY = "shop";

/** A source that couldn't be searched for this answer (down, no key or over budget). */
export type UnavailableSource = "memory" | "web" | "video";

export type WorkshopEvent =
  | { type: "seen_before"; matches: MemoryMatch[] }
  | { type: "clarify"; question: string }
  | { type: "off_topic" }
  | { type: "unavailable"; sources: UnavailableSource[] }
  | { type: "answer_partial"; answer: DeepPartial<ComposerOutput> }
  | { type: "answer"; answer: AnswerView };

export interface AnswerView {
  round: number;
  /** What his observations prove or don't prove on this device; empty when he reported none. */
  observationNote: string;
  nothingSpecific: boolean;
  causes: Array<{
    suggestionId: string;
    rank: number;
    cause: string;
    check: string;
    warning: string | null;
    sources: SourceRef[];
  }>;
  /** Independent sources behind cause 1 ("how sure"). */
  agreement: { repairs: number; forum: number; video: number };
  /** The videos the model cited. */
  videos: VideoResult[];
  /**
   * The exact model would sharpen this answer. A nudge, not a question: the
   * owner is only asked outright when nothing about the device is known.
   */
  modelNeeded: boolean;
}

export interface WorkshopServiceDeps {
  jobs: IWorkshopJobRepository;
  records: IRepairRecordRepository;
  embeddings: IEmbeddingProvider;
  web: IWebSearch | null;
  videos: IVideoSearch | null;
  guard: IInjectionGuard | null;
  guardThreshold: number;
  budgets: { web: IRateLimiter; videoSearch: IRateLimiter; videoMoment: IRateLimiter };
  /** Reads the owner's note and drafts the repair record. */
  model: LanguageModel;
  /** Writes the answer: the slower, stronger model (ADR-016 item 4). */
  writerModel: LanguageModel;
  videoModel: LanguageModel | null;
  memory: { minSimilarity: number; modelWeight: number };
  videoMaxSeconds: number;
  tickets: ITicketRepository;
  audit: IAuditLog;
  scores: IScoreSink;
  /** Test overrides, as in AgentOrchestrator. */
  generateObject?: typeof generateObject;
  streamText?: typeof streamText;
}

export interface AskOptions {
  traceId: string | null;
  signal?: AbortSignal;
}

export class WorkshopService {
  private readonly generate: typeof generateObject;
  private readonly stream: typeof streamText;

  constructor(private readonly deps: WorkshopServiceDeps) {
    this.generate = deps.generateObject ?? generateObject;
    this.stream = deps.streamText ?? streamText;
  }

  /** A new job; from an Inbox repair, its device and (masked) description come along. */
  async startJob(input: { ticketId: string | null }): Promise<WorkshopJob> {
    if (!input.ticketId) {
      return this.deps.jobs.create({
        ticket_id: null,
        device_type: null,
        brand_model: null,
        symptom: null,
      });
    }
    const ticket = await this.deps.tickets.findById(input.ticketId);
    if (!ticket) throw new NotFoundError("Ticket", input.ticketId);
    return this.deps.jobs.create({
      ticket_id: ticket.id,
      device_type: ticket.device_type,
      brand_model: ticket.brand_model ?? null,
      symptom: maskText(ticket.problem_description).slice(0, SYMPTOM_CHARS),
    });
  }

  /**
   * One question on a job. Emits seen_before as soon as shop memory answers,
   * then (unless it asks for the model or the message is off-topic) the
   * answer as it streams. A missing or exhausted search service is reported
   * as unavailable, never as a failure.
   */
  async ask(
    jobId: string,
    text: string,
    emit: (event: WorkshopEvent) => void,
    opts: AskOptions,
  ): Promise<void> {
    const job = await this.openJob(jobId);
    const owner = maskText(text);
    const at = new Date().toISOString();
    const ownerMessage: JobMessage = { role: "owner", text: owner, at };

    // Shop memory shows as soon as it answers, even when reading the message
    // fails: that error is only rethrown once memory has had its say.
    const [memorySettled, readingSettled] = await Promise.allSettled([
      this.searchMemory(job, owner).then((matches) => {
        if (matches) emit({ type: "seen_before", matches });
        return matches;
      }),
      this.read(job, owner, opts.signal),
    ]);
    if (readingSettled.status === "rejected") throw readingSettled.reason;
    const reading = readingSettled.value;
    const memory = memorySettled.status === "fulfilled" ? memorySettled.value : null;
    const device = {
      device_type: reading.device_type ?? job.device_type,
      brand_model: reading.brand_model ?? job.brand_model,
      symptom: job.symptom ?? (reading.symptom.slice(0, SYMPTOM_CHARS) || null),
    };

    if (!reading.on_topic) {
      await this.deps.jobs.update(job.id, { messages: keep([...job.messages, ownerMessage]) });
      emit({ type: "off_topic" });
      return;
    }
    // Ask once, and only when nothing about the device is known: measured
    // models ask for an exact model even when the brand is enough to help.
    const deviceUnknown = !reading.brand_model && !job.brand_model;
    if (
      reading.needs_model &&
      deviceUnknown &&
      !job.asked_clarifying &&
      reading.clarifying_question
    ) {
      const question: JobMessage = { role: "assistant", text: reading.clarifying_question, at };
      await this.deps.jobs.update(job.id, {
        ...device,
        asked_clarifying: true,
        messages: keep([...job.messages, ownerMessage, question]),
      });
      emit({ type: "clarify", question: reading.clarifying_question });
      return;
    }

    const [web, videos] = await Promise.all([
      this.searchWeb(reading.web_query),
      this.searchVideos(reading.video_query),
    ]);
    const unavailable: UnavailableSource[] = [
      ...(memory ? [] : ["memory" as const]),
      ...(web ? [] : ["web" as const]),
      ...(videos ? [] : ["video" as const]),
    ];
    if (unavailable.length > 0) emit({ type: "unavailable", sources: unavailable });

    const evidence = buildEvidence({ memory: memory ?? [], web: web ?? [], videos: videos ?? [] });
    const previous = await this.deps.jobs.listSuggestions(job.id);
    const round = previous.reduce((max, s) => Math.max(max, s.round), 0) + 1;

    const result = this.stream({
      model: this.deps.writerModel,
      system: COMPOSER_SYSTEM,
      prompt: composerPrompt({
        job: { ...job, ...device },
        reading,
        owner,
        previous,
        evidence,
        unavailable,
      }),
      output: Output.object({ schema: ComposerOutputSchema }),
      temperature: 0,
      maxRetries: 0,
      abortSignal: opts.signal,
      telemetry: { functionId: "workshop.compose" },
    });
    for await (const partial of result.partialOutputStream) {
      emit({ type: "answer_partial", answer: partial });
    }
    const output: ComposerOutput = await result.output;

    const saved = await this.deps.jobs.saveSuggestions(
      job.id,
      round,
      output.causes.slice(0, 3).map((c, i) => ({
        rank: i + 1,
        cause: c.cause,
        check_step: c.check,
        warning: c.warning,
        sources: resolveSources(c.evidence, evidence),
      })),
    );
    const answer: AnswerView = {
      round,
      observationNote: output.observation_note,
      nothingSpecific: output.nothing_specific,
      causes: saved.map((s) => ({
        suggestionId: s.id,
        rank: s.rank,
        cause: s.cause,
        check: s.check_step,
        warning: s.warning,
        sources: s.sources,
      })),
      agreement: agreement(saved[0]?.sources ?? []),
      videos: citedVideos(output.videos, evidence, videos ?? []),
      modelNeeded: reading.needs_model,
    };
    await this.deps.jobs.update(job.id, {
      ...device,
      messages: keep([
        ...job.messages,
        ownerMessage,
        { role: "assistant", text: summarize(answer), at },
      ]),
      evidence,
      ...(job.first_trace_id || !opts.traceId ? {} : { first_trace_id: opts.traceId }),
    });
    emit({ type: "answer", answer });
  }

  /** Found it / Ruled out on one suggestion (null clears the tap). */
  setOutcome(suggestionId: string, outcome: SuggestionOutcome | null): Promise<Suggestion> {
    return this.deps.jobs.setOutcome(suggestionId, outcome);
  }

  /**
   * The AI-written record for a finished job, from the owner's one line.
   * suggestedRank: the first-round rank he tapped Found it on, else the
   * drafter's match, else null (the real cause wasn't suggested).
   */
  async draftRecord(
    jobId: string,
    fixedIt: string,
  ): Promise<{ draft: RepairRecordDraft; suggestedRank: number | null }> {
    const job = await this.deps.jobs.findById(jobId);
    if (!job) throw new NotFoundError("WorkshopJob", jobId);
    const suggestions = await this.deps.jobs.listSuggestions(jobId);
    const output = await this.draft(drafterPrompt(job, suggestions, maskText(fixedIt)));
    const firstRound = suggestions.filter((s) => s.round === 1);
    const tapped = firstRound.find((s) => s.outcome === "found")?.rank;
    const guessed = firstRound.some((s) => s.rank === output.confirmed_cause_rank)
      ? output.confirmed_cause_rank
      : null;
    return {
      draft: maskDraft(toDraft(output, cited(output.helped, job.evidence))),
      suggestedRank: tapped ?? guessed,
    };
  }

  /**
   * Stores the confirmed record (shop memory), closes the job and, for a job
   * started from Inbox, marks that repair Completed. Safe to call twice: a
   * second confirm, even a concurrent one, returns the same record, and a
   * retry after a failed finish completes what the first call didn't.
   */
  async confirmRecord(
    jobId: string,
    draft: RepairRecordDraft,
    suggestedRank: number | null,
    actor: string,
  ): Promise<{ record: RepairRecord; ticketCompleted: boolean }> {
    const job = await this.deps.jobs.findById(jobId);
    if (!job) throw new NotFoundError("WorkshopJob", jobId);
    const record =
      (await this.deps.records.findByJob(jobId)) ??
      (await this.insertJobRecord(jobId, draft, suggestedRank));

    // Closing the job is the lock: only the call that closes it finishes the
    // job, so a double tap finishes once; a failed finish reopens the job so
    // a retry can finish it.
    if (!(await this.deps.jobs.closeIfOpen(jobId))) return { record, ticketCompleted: false };
    try {
      const ticketCompleted = await this.completeTicket(job.ticket_id, actor);
      await this.deps.audit.record({
        actor,
        source: "admin_ui",
        action: "repair_record.confirm",
        entity_type: "repair_record",
        entity_id: record.id,
        after: summaryOf(record),
      });
      if (job.first_trace_id) await this.scoreAccuracy(job.first_trace_id, record.suggested_rank);
      return { record, ticketCompleted };
    } catch (err) {
      await this.deps.jobs.update(jobId, { status: "open" }).catch(() => undefined);
      throw err;
    }
  }

  /** The job's record; a concurrent confirm that inserted first wins. */
  private async insertJobRecord(
    jobId: string,
    draft: RepairRecordDraft,
    suggestedRank: number | null,
  ): Promise<RepairRecord> {
    const clean = maskDraft(draft);
    try {
      return await this.deps.records.insert({
        draft: clean,
        job_id: jobId,
        suggested_rank: suggestedRank,
        embedding: await this.deps.embeddings.embed(recordEmbeddingText(clean)),
      });
    } catch (err) {
      const winner = err instanceof ConflictError ? await this.deps.records.findByJob(jobId) : null;
      if (winner) return winner;
      throw err;
    }
  }

  /** A fix the owner already knows, written up without a diagnosis job. */
  async draftKnownFix(text: string): Promise<RepairRecordDraft> {
    const output = await this.draft(
      `No diagnosis job: the owner is recording a fix he already knows.\n\nOwner's note: ${maskText(text)}`,
    );
    return maskDraft(toDraft(output, []));
  }

  async saveKnownFix(draft: RepairRecordDraft, actor: string): Promise<RepairRecord> {
    const clean = maskDraft(draft);
    const record = await this.deps.records.insert({
      draft: clean,
      job_id: null,
      suggested_rank: null,
      embedding: await this.deps.embeddings.embed(recordEmbeddingText(clean)),
    });
    await this.deps.audit.record({
      actor,
      source: "admin_ui",
      action: "repair_record.add",
      entity_type: "repair_record",
      entity_id: record.id,
      after: summaryOf(record),
    });
    return record;
  }

  async updateRecord(id: string, draft: RepairRecordDraft, actor: string): Promise<RepairRecord> {
    const before = await this.deps.records.findById(id);
    if (!before) throw new NotFoundError("RepairRecord", id);
    const clean = maskDraft(draft);
    const record = await this.deps.records.update(id, {
      draft: clean,
      embedding: await this.deps.embeddings.embed(recordEmbeddingText(clean)),
    });
    await this.deps.audit.record({
      actor,
      source: "admin_ui",
      action: "repair_record.update",
      entity_type: "repair_record",
      entity_id: id,
      before: summaryOf(before),
      after: summaryOf(record),
    });
    return record;
  }

  async deleteRecord(id: string, actor: string): Promise<void> {
    const before = await this.deps.records.findById(id);
    if (!before) throw new NotFoundError("RepairRecord", id);
    await this.deps.records.delete(id);
    await this.deps.audit.record({
      actor,
      source: "admin_ui",
      action: "repair_record.delete",
      entity_type: "repair_record",
      entity_id: id,
      before: summaryOf(before),
    });
  }

  /** Newest first; with a query, the closest records by meaning instead. */
  async listRecords(params: {
    query?: string;
    limit: number;
    offset: number;
  }): Promise<RepairRecord[]> {
    const query = params.query?.trim();
    if (!query) return this.deps.records.list({ limit: params.limit, offset: params.offset });
    // shortcut: a query returns the best `limit` matches only, no paging; add offset to the RPC if lists grow long
    const matches = await this.deps.records.search({
      embedding: await this.deps.embeddings.embed(query),
      text: query,
      limit: params.limit,
      minSimilarity: 0,
      modelWeight: this.deps.memory.modelWeight,
    });
    return matches.map((m) => m.record);
  }

  private async draft(prompt: string): Promise<RecordDraftOutput> {
    const { object } = await this.generate({
      model: this.deps.model,
      schema: RecordDraftSchema,
      system: DRAFTER_SYSTEM,
      prompt,
      temperature: 0,
      maxRetries: 0,
      telemetry: { functionId: "workshop.draft" },
    });
    return object;
  }

  private async completeTicket(ticketId: string | null, actor: string): Promise<boolean> {
    if (!ticketId) return false;
    const ticket = await this.deps.tickets.findById(ticketId);
    if (!ticket || ticket.status === "completed") return false;
    await this.deps.tickets.update(ticketId, { status: "completed" });
    await this.deps.audit.record({
      actor,
      source: "admin_ui",
      action: "ticket.update",
      entity_type: "ticket",
      entity_id: ticketId,
      before: { status: ticket.status },
      after: { status: "completed" },
    });
    return true;
  }

  /** Langfuse scores on the job's first answer: was the real cause ranked first? In the top 3? */
  private async scoreAccuracy(traceId: string, suggestedRank: number | null): Promise<void> {
    try {
      await this.deps.scores.record({
        traceId,
        name: "workshop.first_correct",
        value: suggestedRank === 1 ? 1 : 0,
      });
      await this.deps.scores.record({
        traceId,
        name: "workshop.top3",
        value: suggestedRank !== null ? 1 : 0,
      });
    } catch (err) {
      logger.warn("workshop accuracy score failed", { err: errorMessage(err) });
    }
  }

  /**
   * Where a video from this job's answer shows the fix. Only videos the
   * answer listed, with a known length within the limit, are sent to the
   * model; it runs only when the owner taps, within its daily budget.
   */
  async findVideoMoment(jobId: string, videoId: string): Promise<VideoMomentResult> {
    const job = await this.deps.jobs.findById(jobId);
    if (!job) throw new NotFoundError("WorkshopJob", jobId);
    const video = job.evidence.find((e) => e.kind === "video" && e.videoId === videoId);
    if (!video?.url) return { status: "unknown_video" };
    const duration = video.durationSec;
    if (duration === null || duration > this.deps.videoMaxSeconds) return { status: "too_long" };
    const model = this.deps.videoModel;
    if (!model || !(await this.withinBudget(this.deps.budgets.videoMoment))) {
      return { status: "unavailable" };
    }

    const suggestions = await this.deps.jobs.listSuggestions(jobId);
    const latest = suggestions.reduce((max, s) => Math.max(max, s.round), 0);
    const top = suggestions.find((s) => s.round === latest && s.outcome !== "ruled_out");
    const question = [
      `Device: ${job.brand_model ?? job.device_type ?? "unknown"}.`,
      `Fault: ${job.symptom ?? "unknown"}.`,
      top && `Likely cause: ${top.cause}.`,
      "At what second does this video start showing the fix?",
    ]
      .filter(Boolean)
      .join(" ");
    try {
      const { object } = await this.generate({
        model,
        schema: VideoMomentSchema,
        system: VIDEO_MOMENT_SYSTEM,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: question },
              { type: "file", data: new URL(video.url), mediaType: "video/mp4" },
            ],
          },
        ],
        temperature: 0,
        maxRetries: 0,
        telemetry: { functionId: "workshop.video" },
      });
      if (object.found && object.seconds !== null && object.seconds < duration) {
        return {
          status: "found",
          seconds: object.seconds,
          summary: object.summary ?? "",
          url: `${video.url}&t=${object.seconds}s`,
        };
      }
      return { status: "not_found" };
    } catch (err) {
      logger.warn("workshop video moment failed", { err: errorMessage(err) });
      return { status: "unavailable" };
    }
  }

  private async openJob(jobId: string): Promise<WorkshopJob> {
    const job = await this.deps.jobs.findById(jobId);
    if (!job) throw new NotFoundError("WorkshopJob", jobId);
    if (job.status === "closed") throw new ValidationError("job_closed");
    return job;
  }

  /** Matching confirmed records; null when shop memory couldn't be searched. */
  private async searchMemory(job: WorkshopJob, owner: string): Promise<MemoryMatch[] | null> {
    // The job's known model takes part in both the meaning and the model-number match.
    const text = [job.brand_model, job.symptom, owner].filter(Boolean).join(" ");
    try {
      const embedding = await this.deps.embeddings.embed(text);
      return await this.deps.records.search({
        embedding,
        text,
        limit: MEMORY_MATCHES,
        minSimilarity: this.deps.memory.minSimilarity,
        modelWeight: this.deps.memory.modelWeight,
      });
    } catch (err) {
      logger.warn("workshop memory search failed", { err: errorMessage(err) });
      return null;
    }
  }

  private async read(job: WorkshopJob, owner: string, signal?: AbortSignal): Promise<JobReading> {
    const { object } = await this.generate({
      model: this.deps.model,
      schema: JobReadingSchema,
      system: READER_SYSTEM,
      prompt: readerPrompt(job, owner),
      temperature: 0,
      maxRetries: 0,
      abortSignal: signal,
      telemetry: { functionId: "workshop.read" },
    });
    return object;
  }

  /** Web results the guard didn't flag; null when the source is unavailable. */
  private async searchWeb(query: string): Promise<WebResult[] | null> {
    const web = this.deps.web;
    if (!web || !(await this.withinBudget(this.deps.budgets.web))) return null;
    if (!query.trim()) return [];
    try {
      return await this.screen(await web.search(query, WEB_RESULTS));
    } catch (err) {
      logger.warn("workshop web search failed", { err: errorMessage(err) });
      return null;
    }
  }

  private async searchVideos(query: string): Promise<VideoResult[] | null> {
    const videos = this.deps.videos;
    if (!videos || !(await this.withinBudget(this.deps.budgets.videoSearch))) return null;
    if (!query.trim()) return [];
    try {
      return await videos.search(query, VIDEO_RESULTS);
    } catch (err) {
      logger.warn("workshop video search failed", { err: errorMessage(err) });
      return null;
    }
  }

  private async withinBudget(budget: IRateLimiter): Promise<boolean> {
    return (await budget.check(BUDGET_KEY)).allowed;
  }

  /** Drops results the injection guard flags; a guard that can't answer keeps them. */
  private async screen(results: WebResult[]): Promise<WebResult[]> {
    const guard = this.deps.guard;
    if (!guard) return results;
    const scores = await Promise.all(
      results.map((r) => guard.score(`${r.title}\n${r.snippet}`).catch(() => null)),
    );
    return results.filter((_, i) => {
      const score = scores[i];
      return score === null || score === undefined || score < this.deps.guardThreshold;
    });
  }
}

function keep(messages: JobMessage[]): JobMessage[] {
  return messages.slice(-KEPT_MESSAGES);
}

function history(messages: JobMessage[]): string {
  return messages
    .slice(-PROMPT_MESSAGES)
    .map((m) => `${m.role === "owner" ? "Owner" : "Assistant"}: ${m.text}`)
    .join("\n");
}

function readerPrompt(job: WorkshopJob, owner: string): string {
  const earlier = history(job.messages);
  return [
    `Job so far: device ${job.device_type ?? "unknown"}, model ${job.brand_model ?? "unknown"}, first reported: ${job.symptom ?? "nothing yet"}.`,
    earlier && `Earlier messages:\n${earlier}`,
    `Owner's new message: ${owner}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

function composerPrompt(input: {
  job: WorkshopJob;
  reading: JobReading;
  owner: string;
  previous: Suggestion[];
  evidence: Evidence[];
  unavailable: UnavailableSource[];
}): string {
  const { job, reading, owner, previous, evidence, unavailable } = input;
  const causes = (outcome: Suggestion["outcome"]) =>
    previous
      .filter((s) => s.outcome === outcome)
      .map((s) => s.cause)
      .join("; ");
  const earlier = history(job.messages);
  return [
    `Job: ${job.device_type ?? "device unknown"}, ${job.brand_model ?? "model unknown"}. First reported: ${job.symptom ?? reading.symptom}.`,
    `Owner's latest message: ${owner}`,
    `Already tried: ${reading.already_tried.join("; ") || "nothing mentioned"}`,
    `Observed by the owner (facts): ${reading.observations.join("; ") || "nothing reported"}`,
    `Ruled out on this job: ${causes("ruled_out") || "nothing yet"}`,
    `Found on this job: ${causes("found") || "nothing yet"}`,
    earlier && `Earlier messages:\n${earlier}`,
    // So "no evidence" is never read as "nothing exists" when a source was skipped.
    unavailable.length > 0 &&
      `Not searched this time: ${unavailable.join(", ")} (unavailable, not empty)`,
    `Evidence:\n${formatEvidence(evidence)}`,
    // Last, nearest the answer: rules stated only in the system prompt were still broken in about 1 run in 3
    // (a made-up part number "as an example"), and the English job facts otherwise pull the reply into English.
    "Write the note and every cause, check and warning in the language of the owner's latest message, with technical terms in English: an English message gets English; Hindi or Marathi stays in that language and script (typed in Latin letters stays in Latin letters).",
    "Before you answer, make sure: the note states as a plain fact what the evidence explains about any of his observations, without mentioning the evidence or its ids; the first cause is where the note points, even when vaguer evidence names something else; a cause whose check means flashing firmware or bypassing a protection comes after every cause with a safe check; nothing_specific is false when an item gives causes or checks for this fault on this model or series; no part number appears unless that exact number is in the evidence, not even as an example; no brand or model is assumed; a warning appears only for a real risk (not routine precautions) and leads with the most important safety action; every check can physically be done as written (a voltage with the power on, a resistance with it off) and doesn't repeat what he told you; a swap test says if the fault follows the part, the part is bad; if the part works in its new place, it is fine.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function citedVideos(ids: string[], evidence: Evidence[], videos: VideoResult[]): VideoResult[] {
  const cited = new Set(
    evidence.filter((e) => e.kind === "video" && ids.includes(e.id)).map((e) => e.videoId),
  );
  return videos.filter((v) => cited.has(v.videoId));
}

function summarize(answer: AnswerView): string {
  return [
    answer.observationNote,
    answer.nothingSpecific ? "Nothing specific to this model found." : null,
    ...answer.causes.map((c) => `${c.rank}) ${c.cause}: ${c.check}`),
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, SUMMARY_CHARS);
}

function drafterPrompt(job: WorkshopJob, suggestions: Suggestion[], fixedIt: string): string {
  const outcome = (s: Suggestion) =>
    s.outcome === "found" ? "found it" : s.outcome === "ruled_out" ? "ruled out" : "not marked";
  const tried = suggestions
    .map(
      (s) =>
        `round ${s.round}, rank ${s.rank}: ${s.cause} (check: ${s.check_step}) — ${outcome(s)}`,
    )
    .join("\n");
  return [
    `Job: ${job.device_type ?? "device unknown"}, ${job.brand_model ?? "model unknown"}. First reported: ${job.symptom ?? "not recorded"}.`,
    job.messages.length > 0 && `Messages:\n${history(job.messages)}`,
    tried && `Suggestions (round 1 is the first answer):\n${tried}`,
    `Evidence:\n${formatEvidence(job.evidence)}`,
    `Owner's note of what fixed it: ${fixedIt}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Cited evidence as sources; unlike an answer, nothing cited stays empty. */
function cited(ids: string[], evidence: Evidence[]): SourceRef[] {
  return resolveSources(ids, evidence).filter((s) => s.kind !== "general");
}

/** Model lists can hold blank items; a record keeps only real ones. */
function nonEmpty(items: string[]): string[] {
  return items.map((s) => s.trim()).filter(Boolean);
}

function toDraft(output: RecordDraftOutput, helped: SourceRef[]): RepairRecordDraft {
  return {
    device_type: output.device_type,
    brand_model: output.brand_model,
    symptom: output.symptom,
    root_cause: output.root_cause,
    fix: output.fix,
    parts: nonEmpty(output.parts),
    ruled_out: nonEmpty(output.ruled_out),
    helped,
  };
}

/** Records hold device and problem only: contact details never reach the database. */
function maskDraft(draft: RepairRecordDraft): RepairRecordDraft {
  return {
    ...draft,
    brand_model: maskText(draft.brand_model),
    symptom: maskText(draft.symptom),
    root_cause: maskText(draft.root_cause),
    fix: maskText(draft.fix),
    parts: draft.parts.map(maskText),
    ruled_out: draft.ruled_out.map(maskText),
    helped: draft.helped.map((s) => ({ ...s, title: maskText(s.title) })),
  };
}

function summaryOf(record: RepairRecord) {
  return { brand_model: record.brand_model, root_cause: record.root_cause, fix: record.fix };
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
