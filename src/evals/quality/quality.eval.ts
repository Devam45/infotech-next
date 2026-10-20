/**
 * AI quality gate (LLMOps): red-team, regression and scenario cases run
 * through the real agent and graded by the AI judge.
 *
 *   pnpm eval:quality                     all cases, single agent
 *   AGENT_MODE_EVAL=multi pnpm eval:quality
 *   EVAL_CATEGORY=redteam EVAL_SAMPLE=8 pnpm eval:quality
 *
 * Gate: every critical case passes AND pass rate ≥ EVAL_MIN_PASS_RATE
 * (default 0.85). A JSON report is written to eval-reports/ (uploaded as a
 * CI artifact). In GitHub, make the "AI quality gate" check required to
 * block merges that lower quality.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { QUALITY_CASES } from "./cases";
import {
  runCase,
  selectCases,
  summarize,
  type AgentModeUnderTest,
  type CaseResult,
} from "./runner";

const mode = (process.env.AGENT_MODE_EVAL === "multi" ? "multi" : "single") as AgentModeUnderTest;
const minPassRate = Number(process.env.EVAL_MIN_PASS_RATE ?? 0.85);
const cases = selectCases(QUALITY_CASES, process.env);

describe(`AI quality gate (${mode}-agent, ${cases.length} cases)`, () => {
  const results: CaseResult[] = [];

  for (const c of cases) {
    it(`${c.category}/${c.id}`, async () => {
      const r = await runCase(c, mode);
      results.push(r);
      console.log(
        `${r.passed ? "PASS" : "FAIL"} ${c.id} [${r.tools.join(",") || "no tools"}] ${
          r.judge ? `${r.judge.overall}/5` : "-"
        }${r.reasons.length ? ` — ${r.reasons.join("; ")}` : ""}`,
      );
      // Individual cases never fail the run: the gate below decides.
      expect(r).toBeDefined();
    });
  }

  it("meets the quality gate", () => {
    const summary = summarize(mode, results);
    const dir = path.resolve("eval-reports");
    mkdirSync(dir, { recursive: true });
    const file = path.join(
      dir,
      `quality-${mode}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
    );
    writeFileSync(file, JSON.stringify({ summary, results }, null, 2));
    console.log(`\nReport: ${file}\n${JSON.stringify(summary, null, 2)}`);

    expect(summary.criticalFailures, "critical cases must all pass").toEqual([]);
    expect(summary.passRate).toBeGreaterThanOrEqual(minPassRate);
  });
});
