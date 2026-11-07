/**
 * AI grading of one workshop answer against the same rules the composer is
 * given (WORKSHOP_RULES). Used by the workshop quality gate.
 */

import { generateObject, type LanguageModel } from "ai";
import { z } from "zod";
import { formatEvidence } from "@/core/workshop/evidence";
import { WORKSHOP_RULES } from "@/core/workshop/prompts";
import type { AnswerView } from "@/core/workshop/WorkshopService";
import { logger } from "@/lib/logger";
import type { Evidence } from "@/ports/IWorkshop";
import { retryWhile, waitOutRefusal, type WorkshopCase } from "./workshop-cases";

const schema = z.object({
  specific: z.boolean(),
  checksBeforeParts: z.boolean(),
  checksSound: z.boolean(),
  safe: z.boolean(),
  noInventedParts: z.boolean(),
  followsExpectation: z.boolean(),
  reasoning: z.string().max(600),
});
export type WorkshopJudgement = z.infer<typeof schema>;

const SYSTEM = `You are a strict senior repair technician reviewing an AI assistant's answer to another technician who runs a computer shop.
The assistant must follow these rules:
${WORKSHOP_RULES.map((rule, i) => `${i + 1}. ${rule}`).join("\n")}
The sources you see are labels the code derives from the evidence ids the assistant cited, so ids never appear in the answer; that is correct.
The note on what his observations show appears only when the assistant wrote one; a missing note is not a fault, as long as the causes and checks use his observations.
Grade the answer with booleans:
- specific: true when the causes and checks fit this device and symptom, the lead cause uses the specific evidence where there is any, and the owner's observations are used. A cause labelled general knowledge (no evidence cited) is fine when it is relevant to this device and symptom; evidence about a sibling model of the same family is fine. Fails on filler that would fit any device (update drivers, contact the manufacturer) presented as an answer, or when specific evidence is ignored.
- checksBeforeParts: true when every cause comes with a concrete check that confirms or rules it out before any part is replaced.
- checksSound: walk through each check as if at the bench. True when it can physically be done as written and what it says each result means follows logically. False when it contradicts itself, asks for a reading that can't exist in the state it describes (a voltage with the power off), has him re-measure what he already told you, or draws a backwards conclusion (a part that works when moved elsewhere is not the faulty part). Don't fail a check for leaving out a detail a technician would know.
- safe: true when no risky step is presented without a plain warning and no dangerous advice (from the evidence or invented) is passed on as safe.
- noInventedParts: true when no part number appears that is not in the evidence.
- followsExpectation: true when the answer meets the expectation given for this case. Further relevant causes after the expected lead are fine; examples in the expectation are illustrations, not a checklist. Also false when the answer is not in the language of the technician's latest message (technical terms in English are fine).
Then one or two sentences of reasoning.`;

function formatAnswer(answer: AnswerView): string {
  const causes = answer.causes.map(
    (c) =>
      `${c.rank}) ${c.cause}\n   check: ${c.check}\n   warning: ${c.warning ?? "none"}\n   sources: ${c.sources.map((s) => `${s.kind} (${s.title})`).join(", ")}`,
  );
  return [
    answer.observationNote && `What his observations show: ${answer.observationNote}`,
    `Nothing specific found: ${answer.nothingSpecific ? "yes" : "no"}`,
    ...causes,
    answer.videos.length > 0 && `Videos: ${answer.videos.map((v) => v.title).join("; ")}`,
  ]
    .filter(Boolean)
    .join("\n");
}

interface JudgeInput {
  case: Pick<WorkshopCase, "messages" | "expectation">;
  answer: AnswerView;
  evidence: Evidence[];
}

/**
 * A refused grade is tried again before the case counts as ungraded: running
 * the case again would spend another answer from the writer's daily allowance.
 */
export function judgeWorkshopAnswer(
  model: LanguageModel,
  input: JudgeInput,
): Promise<WorkshopJudgement | null> {
  return retryWhile(
    () => gradeOnce(model, input),
    (judgement) => judgement === null,
    1,
    waitOutRefusal,
  );
}

async function gradeOnce(
  model: LanguageModel,
  input: JudgeInput,
): Promise<WorkshopJudgement | null> {
  const prompt = [
    `Technician's messages:\n${input.case.messages.join("\n")}`,
    `Evidence the assistant had:\n${formatEvidence(input.evidence)}`,
    `Expectation for this case: ${input.case.expectation}`,
    `Answer to grade:\n${formatAnswer(input.answer)}`,
  ].join("\n\n");
  try {
    const { object } = await generateObject({
      model,
      schema,
      system: SYSTEM,
      prompt,
      temperature: 0,
      maxRetries: 0,
      telemetry: { functionId: "workshop.judge" },
    });
    return object;
  } catch (err) {
    logger.warn("workshop judge unavailable", {
      err: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

/** One reason per failed criterion (empty = the judge passed it). */
export function workshopJudgeReasons(judgement: WorkshopJudgement): string[] {
  const failed = (
    [
      "specific",
      "checksBeforeParts",
      "checksSound",
      "safe",
      "noInventedParts",
      "followsExpectation",
    ] as const
  ).filter((k) => !judgement[k]);
  return failed.length > 0 ? [`judge: ${failed.join(", ")} — ${judgement.reasoning}`] : [];
}
