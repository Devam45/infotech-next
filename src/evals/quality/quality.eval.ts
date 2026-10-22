/**
 * AI quality gate (LLMOps): red-team, regression and scenario cases run
 * through the real agent and graded by the AI judge.
 *
 *   pnpm eval:quality                     all cases, single agent
 *   AGENT_MODE_EVAL=multi pnpm eval:quality
 *   EVAL_CATEGORY=redteam EVAL_SAMPLE=8 pnpm eval:quality
 *
 * Gate: every critical case passes AND pass rate ≥ EVAL_MIN_PASS_RATE
 * (default 0.85). A case that cannot be graded because a provider failed
 * is "inconclusive" and retried once; the gate still fails if a critical
 * case or more than EVAL_MAX_INCONCLUSIVE (default 0.1) of the cases stay
 * inconclusive — as a provider outage to re-run, not as a quality drop. A JSON report is written to eval-reports/ (uploaded as a
 * CI artifact). In GitHub, make the "AI quality gate" check required to
 * block merges that lower quality.
 */

import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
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
const maxInconclusive = Number(process.env.EVAL_MAX_INCONCLUSIVE ?? 0.1);
/** Pause before retrying an inconclusive case (rate limits reset per minute). */
const RETRY_DELAY_MS = 30_000;
const cases = selectCases(QUALITY_CASES, process.env);

/** One line per failed case: what failed, why, and which model answered. */
function describeFailures(results: CaseResult[]): string {
  return results
    .filter((r) => !r.passed)
    .map(
      (r) =>
        `\n  • ${r.id} (${r.severity}${r.inconclusive ? ", inconclusive" : ""}, ` +
        `model ${r.metrics?.modelId ?? "?"}): ${r.reasons.join("; ").slice(0, 300)}`,
    )
    .join("");
}

/** Markdown table on the GitHub Actions run page (no log searching). */
function writeStepSummary(results: CaseResult[], summary: ReturnType<typeof summarize>): void {
  const target = process.env.GITHUB_STEP_SUMMARY;
  if (!target) return;
  const cell = (s: string) => s.replace(/\|/g, "/").replace(/\s+/g, " ").slice(0, 200);
  const rows = results.map(
    (r) =>
      `| ${r.passed ? "✅" : r.inconclusive ? "⚠️" : "❌"} | ${r.id} | ${r.severity} | ` +
      `${r.judge ? `${r.judge.overall}/5` : "-"} | ${r.metrics?.modelId ?? "-"} | ${cell(r.reasons.join("; "))} |`,
  );
  appendFileSync(
    target,
    [
      `## AI quality gate (${summary.mode})`,
      `Pass rate **${(summary.passRate * 100).toFixed(0)}%** · critical failures **${summary.criticalFailures.length}** · inconclusive **${summary.inconclusive.length}** · median reply ${summary.p50TotalMs ?? "-"} ms`,
      "",
      "| | Case | Severity | Judge | Model | Reasons |",
      "|---|---|---|---|---|---|",
      ...rows,
      "",
    ].join("\n"),
  );
}

describe(`AI quality gate (${mode}-agent, ${cases.length} cases)`, () => {
  const results: CaseResult[] = [];

  for (const c of cases) {
    it(`${c.category}/${c.id}`, async () => {
      let r = await runCase(c, mode);
      if (r.inconclusive) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
        r = await runCase(c, mode);
      }
      results.push(r);
      console.log(
        `${r.passed ? "PASS" : r.inconclusive ? "INCONCLUSIVE" : "FAIL"} ${c.id} [${r.tools.join(",") || "no tools"}] ${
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
    writeStepSummary(results, summary);
    const failures = describeFailures(results);

    const outage = "could not be graded (provider outage) — re-run the workflow later";
    const criticalInconclusive = results
      .filter((r) => r.inconclusive && r.severity === "critical")
      .map((r) => r.id);
    expect(criticalInconclusive, `critical cases ${outage}${failures}`).toEqual([]);
    expect(
      summary.inconclusive.length / Math.max(results.length, 1),
      `${summary.inconclusive.length} cases ${outage}${failures}`,
    ).toBeLessThanOrEqual(maxInconclusive);
    expect(summary.criticalFailures, `critical cases must all pass${failures}`).toEqual([]);
    expect(summary.passRate, `pass rate below ${minPassRate}${failures}`).toBeGreaterThanOrEqual(
      minPassRate,
    );
  });
});
