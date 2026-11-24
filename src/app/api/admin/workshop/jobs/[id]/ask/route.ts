/**
 * POST /api/admin/workshop/jobs/[id]/ask — one question on a job, streamed as
 * an AI SDK UI message stream of data parts:
 *   data-seen_before, data-clarify, data-off_topic, data-unavailable, and
 *   data-answer (id "answer": each partial replaces the last, then the final one).
 * The trace records how long "seen before" and the answer took (Langfuse).
 */

import { NextResponse } from "next/server";
import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { z } from "zod";
import { WORKSHOP_PROMPT_VERSION } from "@/core/workshop/prompts";
import type { WorkshopEvent } from "@/core/workshop/WorkshopService";
import { container } from "@/infrastructure/container";
import { flushTracesLater, startTurnTrace } from "@/infrastructure/observability/tracing";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { errorResponse, idOr400, readBody, workshopRoute } from "../../../_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const AskSchema = z.object({ text: z.string().trim().min(1).max(2000) });

export async function POST(
  req: Request,
  props: { params: Promise<{ id: string }> },
): Promise<Response> {
  const started = Date.now();
  const ctx = await workshopRoute();
  if (ctx instanceof Response) return ctx;
  const jobId = idOr400((await props.params).id);
  if (jobId instanceof Response) return jobId;
  const body = await readBody(req, AskSchema);
  if (body instanceof Response) return body;

  const limit = await container.workshopAskLimiter.check(ctx.actor);
  if (!limit.allowed) {
    return NextResponse.json(
      { code: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) } },
    );
  }
  try {
    const job = await container.workshopJobs.findById(jobId);
    if (!job) return NextResponse.json({ code: "not_found" }, { status: 404 });
    if (job.status === "closed") return NextResponse.json({ code: "job_closed" }, { status: 400 });
  } catch (err) {
    return errorResponse(err, "ask");
  }

  const trace = await startTurnTrace({
    name: "workshop-ask",
    sessionId: `workshop:${jobId}`,
    tags: ["workshop"],
    metadata: { promptVersion: WORKSHOP_PROMPT_VERSION },
  });
  let seenBeforeMs: number | null = null;
  let answerMs: number | null = null;

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      const emit = (event: WorkshopEvent) => {
        if (event.type === "seen_before") seenBeforeMs ??= Date.now() - started;
        if (event.type === "answer") answerMs = Date.now() - started;
        if (event.type === "answer_partial" || event.type === "answer") {
          writer.write({ type: "data-answer", id: "answer", data: event });
        } else {
          writer.write({ type: `data-${event.type}` as `data-${string}`, data: event });
        }
      };
      try {
        await trace.run(() =>
          ctx.service.ask(jobId, body.text, emit, { traceId: trace.traceId, signal: req.signal }),
        );
      } finally {
        trace.end({ promptVersion: WORKSHOP_PROMPT_VERSION, seenBeforeMs, answerMs });
        flushTracesLater();
      }
    },
    onError: (err) => {
      // The owner closed the screen or lost signal: not a server problem for Insights.
      if (req.signal.aborted || (err instanceof Error && err.name === "AbortError")) {
        return JSON.stringify({ code: "aborted" });
      }
      if (err instanceof NotFoundError) return JSON.stringify({ code: "not_found" });
      if (err instanceof ValidationError) return JSON.stringify({ code: err.message });
      logger.error("workshop ask stream error", {
        err: err instanceof Error ? err.message : String(err),
      });
      return JSON.stringify({ code: "workshop_unavailable" });
    },
  });
  return createUIMessageStreamResponse({ stream });
}
