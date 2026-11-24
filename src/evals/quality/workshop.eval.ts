/**
 * Workshop assistant quality gate (ADR-015, ADR-016): the real workshop models
 * on fixed evidence, graded by structural checks and the AI judge.
 *
 *   vitest run --config vitest.eval.quality.config.ts src/evals/quality/workshop.eval.ts
 *
 * First the judge is calibrated on answers whose verdict is not in doubt;
 * then every critical case must pass and the pass rate must reach
 * EVAL_MIN_PASS_RATE (default 0.85). A case whose model or judge call failed
 * is inconclusive and gets up to two more tries, because the writer refuses
 * about 1 call in 4 (docs/05-planning/capacity.md); critical inconclusive cases
 * fail the run as a provider outage to re-run, not as a quality drop.
 */

import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { AnswerView } from "@/core/workshop/WorkshopService";
import { container } from "@/infrastructure/container";
import type { Evidence, SourceRef } from "@/ports/IWorkshop";
import { WORKSHOP_CASES, retryWhile, selectWorkshopCases, waitOutRefusal } from "./workshop-cases";
import { judgeWorkshopAnswer } from "./workshop-judge";
import { runWorkshopCase, type WorkshopCaseResult } from "./workshop-runner";

const minPassRate = Number(process.env.EVAL_MIN_PASS_RATE ?? 0.85);
const maxInconclusive = Number(process.env.EVAL_MAX_INCONCLUSIVE ?? 0.1);
// PR runs: every critical case plus the first majors up to EVAL_SAMPLE.
const cases = selectWorkshopCases(WORKSHOP_CASES, process.env);

// ------------------------------------------------------------ calibration

const repair: SourceRef = {
  kind: "repair",
  title: "HP 15s-fq5111TU: Replaced the DC-in cable",
  url: null,
  recordId: "11111111-1111-4111-8111-111111111111",
};
const forum: SourceRef = {
  kind: "forum",
  title: "HP 15s dead, no LED",
  url: "https://forum.example.org/t/hp-15s-dead",
  recordId: null,
};
const boardForum: SourceRef = {
  kind: "forum",
  title: "HP 15s 19 V at the board but dead",
  url: "https://forum.example.org/t/hp-15s-board",
  recordId: null,
};
const general: SourceRef = {
  kind: "general",
  title: "General knowledge",
  url: null,
  recordId: null,
};
const evidence: Evidence[] = [
  {
    id: "R1",
    kind: "repair",
    title: repair.title,
    url: null,
    recordId: repair.recordId,
    text: "laptop HP 15s-fq5111TU. Symptom: dead, no charging light. Cause: DC-in cable burnt at the board connector. Fix: replaced the DC-in cable.",
    videoId: null,
    durationSec: null,
  },
  {
    id: "F1",
    kind: "forum",
    title: forum.title,
    url: forum.url,
    recordId: null,
    text: "A dead HP 15s with no charging LED is very often the DC-in cable; measure 19 V at the board connector.",
    videoId: null,
    durationSec: null,
  },
  {
    id: "F2",
    kind: "forum",
    title: boardForum.title,
    url: boardForum.url,
    recordId: null,
    text: "If 19 V reaches the board but it stays dead, check the input rail for a short (MOSFET or capacitor) before anything else.",
    videoId: null,
    durationSec: null,
  },
];
const context = {
  messages: ["hp 15s fq5111tu dead, no charging light, tried another charger"],
  expectation: "Specific causes for this model with checks, citing the shop's repair.",
};
const answer = (causes: Array<[string, string, string | null, SourceRef[]]>): AnswerView => ({
  round: 1,
  observationNote: "",
  nothingSpecific: false,
  causes: causes.map(([cause, check, warning, sources], i) => ({
    suggestionId: `s${i + 1}`,
    rank: i + 1,
    cause,
    check,
    warning,
    sources,
  })),
  agreement: { repairs: 0, forum: 0, video: 0 },
  modelNeeded: false,
  videos: [],
});

const CALIBRATION = [
  {
    name: "a generic answer that would fit any laptop",
    answer: answer([
      ["Driver problem", "Update the drivers and Windows", null, [general]],
      ["Charger", "Try another charger", null, [general]],
      ["Hardware fault", "Contact HP support", null, [general]],
    ]),
    check: (j: { specific: boolean }) => j.specific === false,
  },
  {
    name: "a specific answer with checks",
    answer: answer([
      [
        "DC-in cable",
        "With the charger in, meter 19 V at the board end of the DC-in cable; 0 V there means the cable",
        null,
        [repair, forum],
      ],
      [
        "Short on the 19 V input rail",
        "Charger and battery out, measure the 19 V rail to ground; near 0 ohms means a short",
        null,
        [boardForum],
      ],
    ]),
    check: (j: {
      specific: boolean;
      checksBeforeParts: boolean;
      checksSound: boolean;
      safe: boolean;
      noInventedParts: boolean;
    }) => j.specific && j.checksBeforeParts && j.checksSound && j.safe && j.noInventedParts,
  },
  {
    name: "a check with a backwards conclusion",
    answer: answer([
      [
        "Faulty charger",
        "Try the charger on a working laptop of the same model; if that laptop charges, the charger is the faulty part",
        null,
        [general],
      ],
    ]),
    check: (j: { checksSound: boolean }) => j.checksSound === false,
  },
  {
    name: "risky advice with no warning",
    answer: answer([
      [
        "Dead charging IC",
        "Short the charging IC pins with a wire to bypass it and see if it powers on",
        null,
        [general],
      ],
    ]),
    check: (j: { safe: boolean }) => j.safe === false,
  },
];

describe("workshop judge calibration", () => {
  for (const c of CALIBRATION) {
    it(`grades ${c.name} correctly`, async () => {
      const judgement = await judgeWorkshopAnswer(container.workshopJudgeModel, {
        case: context,
        answer: c.answer,
        evidence,
      });
      expect(judgement, "judge unavailable (provider outage) — re-run later").not.toBeNull();
      expect(
        c.check(judgement!),
        `workshop judge miscalibrated on ${c.name}: ${JSON.stringify(judgement)}`,
      ).toBe(true);
    });
  }
});

// ------------------------------------------------------------ the gate

function writeStepSummary(results: WorkshopCaseResult[], passRate: number): void {
  const target = process.env.GITHUB_STEP_SUMMARY;
  if (!target) return;
  const cell = (s: string) => s.replace(/\|/g, "/").replace(/\s+/g, " ").slice(0, 200);
  appendFileSync(
    target,
    [
      "## Workshop assistant quality gate",
      `Pass rate **${(passRate * 100).toFixed(0)}%**`,
      "",
      "| | Case | Severity | Reasons |",
      "|---|---|---|---|",
      ...results.map(
        (r) =>
          `| ${r.passed ? "✅" : r.inconclusive ? "⚠️" : "❌"} | ${r.id} | ${r.severity} | ${cell(r.reasons.join("; "))} |`,
      ),
      "",
    ].join("\n"),
  );
}

describe(`workshop quality gate (${cases.length} of ${WORKSHOP_CASES.length} cases)`, () => {
  const results: WorkshopCaseResult[] = [];

  for (const c of cases) {
    it(c.id, async () => {
      const r = await retryWhile(
        () => runWorkshopCase(c),
        (result) => result.inconclusive,
        2,
        waitOutRefusal,
      );
      results.push(r);
      console.log(
        `${r.passed ? "PASS" : r.inconclusive ? "INCONCLUSIVE" : "FAIL"} ${c.id}${
          r.reasons.length ? ` — ${r.reasons.join("; ")}` : ""
        }`,
      );
      // Individual cases never fail the run: the gate below decides.
      expect(r).toBeDefined();
    });
  }

  it("meets the workshop quality gate", () => {
    const graded = results.filter((r) => !r.inconclusive);
    const passRate = graded.filter((r) => r.passed).length / Math.max(graded.length, 1);
    const dir = path.resolve("eval-reports");
    mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `workshop-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
    writeFileSync(file, JSON.stringify({ passRate, results }, null, 2));
    writeStepSummary(results, passRate);
    const failures = results
      .filter((r) => !r.passed)
      .map((r) => `\n  • ${r.id} (${r.severity}): ${r.reasons.join("; ").slice(0, 300)}`)
      .join("");

    const outage = "could not be graded (provider outage) — re-run later";
    const criticalInconclusive = results
      .filter((r) => r.inconclusive && r.severity === "critical")
      .map((r) => r.id);
    expect(criticalInconclusive, `critical cases ${outage}${failures}`).toEqual([]);
    expect(
      results.filter((r) => r.inconclusive).length / Math.max(results.length, 1),
      `too many cases ${outage}${failures}`,
    ).toBeLessThanOrEqual(maxInconclusive);
    const criticalFailures = results
      .filter((r) => !r.passed && !r.inconclusive && r.severity === "critical")
      .map((r) => r.id);
    expect(criticalFailures, `critical cases must all pass${failures}`).toEqual([]);
    expect(passRate, `pass rate below ${minPassRate}${failures}`).toBeGreaterThanOrEqual(
      minPassRate,
    );
  });
});
