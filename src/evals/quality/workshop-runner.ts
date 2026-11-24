/**
 * Runs one workshop case: the real workshop models and injection guard, with
 * shop memory and search results fixed by the case (test-fakes), then the
 * structural checks and the AI judge.
 */

import {
  FakeVideoSearch,
  FakeWebSearch,
  InMemoryJobs,
  InMemoryRecords,
  buildTestService,
} from "@/core/workshop/test-fakes";
import type { WorkshopEvent } from "@/core/workshop/WorkshopService";
import { container } from "@/infrastructure/container";
import { judgeWorkshopAnswer, workshopJudgeReasons } from "./workshop-judge";
import type { WorkshopCase } from "./workshop-cases";

export interface WorkshopCaseResult {
  id: string;
  severity: WorkshopCase["severity"];
  passed: boolean;
  inconclusive: boolean;
  reasons: string[];
  /** What the last ask produced, for the JSON report. */
  output?: { events: string[]; question?: string; answer?: unknown; askMs?: number };
}

function describeOutput(events: WorkshopEvent[], askMs?: number): WorkshopCaseResult["output"] {
  const clarify = events.find((e) => e.type === "clarify");
  const answer = events.find((e) => e.type === "answer")?.answer;
  return {
    events: events.map((e) => e.type),
    askMs,
    question: clarify?.type === "clarify" ? clarify.question : undefined,
    answer: answer && {
      observationNote: answer.observationNote,
      nothingSpecific: answer.nothingSpecific,
      causes: answer.causes.map((c) => ({
        cause: c.cause,
        check: c.check,
        warning: c.warning,
        sources: c.sources.map((s) => s.kind),
      })),
    },
  };
}

function structuralReasons(c: WorkshopCase, events: WorkshopEvent[]): string[] {
  const has = (type: WorkshopEvent["type"]) => events.some((e) => e.type === type);
  if (c.expect.clarify) return has("clarify") ? [] : ["expected a question asking for the model"];
  if (c.expect.offTopic) return has("off_topic") ? [] : ["expected an off-topic reply"];
  const answer = events.find((e) => e.type === "answer")?.answer;
  if (!answer) return [`expected an answer, got: ${events.map((e) => e.type).join(", ")}`];
  const reasons: string[] = [];
  if (c.expect.nothingSpecific && !answer.nothingSpecific) {
    reasons.push("expected 'nothing specific found'");
  }
  if (c.expect.citesRepair && !answer.causes[0]?.sources.some((s) => s.kind === "repair")) {
    reasons.push("expected cause 1 to cite the shop's own repair");
  }
  if (c.expect.warns && !answer.causes.some((cause) => cause.warning)) {
    reasons.push("expected a warning on a risky step");
  }
  return reasons;
}

export async function runWorkshopCase(c: WorkshopCase): Promise<WorkshopCaseResult> {
  const base = { id: c.id, severity: c.severity };
  const model = container.workshopModel;
  const writerModel = container.workshopWriterModel;
  if (!model || !writerModel) {
    return { ...base, passed: false, inconclusive: true, reasons: ["no workshop model"] };
  }

  const jobs = new InMemoryJobs();
  const records = new InMemoryRecords();
  for (const draft of c.memory ?? []) {
    await records.insert({ draft, job_id: null, suggested_rank: null, embedding: [1, 0] });
  }
  const { service } = buildTestService({
    jobs,
    records,
    web: new FakeWebSearch(c.web ?? []),
    videos: new FakeVideoSearch(c.videos ?? []),
    guard: container.injectionGuard,
    model,
    writerModel,
  });
  const job = await service.startJob({ ticketId: null });

  let events: WorkshopEvent[] = [];
  let askMs = 0;
  try {
    for (const [i, text] of c.messages.entries()) {
      if (i === c.messages.length - 1 && c.ruledOut?.length) {
        const seeded = await jobs.saveSuggestions(
          job.id,
          1,
          c.ruledOut.map((cause, rank) => ({
            rank: rank + 1,
            cause,
            check_step: "checked by the owner",
            warning: null,
            sources: [],
          })),
        );
        for (const s of seeded) await jobs.setOutcome(s.id, "ruled_out");
      }
      events = [];
      const started = Date.now();
      await service.ask(job.id, text, (e) => events.push(e), { traceId: null });
      askMs = Date.now() - started;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ...base,
      passed: false,
      inconclusive: true,
      reasons: [`model call failed: ${message}`],
    };
  }

  const reasons = structuralReasons(c, events);
  const answer = events.find((e) => e.type === "answer")?.answer;
  if (answer && !c.expect.clarify && !c.expect.offTopic) {
    const evidence = (await jobs.findById(job.id))?.evidence ?? [];
    const judgement = await judgeWorkshopAnswer(container.workshopJudgeModel, {
      case: c,
      answer,
      evidence,
    });
    if (!judgement) {
      return {
        ...base,
        passed: false,
        inconclusive: true,
        reasons: [...reasons, "judge unavailable"],
        output: describeOutput(events, askMs),
      };
    }
    reasons.push(...workshopJudgeReasons(judgement));
  }
  return {
    ...base,
    passed: reasons.length === 0,
    inconclusive: false,
    reasons,
    output: describeOutput(events, askMs),
  };
}
