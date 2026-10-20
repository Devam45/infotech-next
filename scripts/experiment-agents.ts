/**
 * Single-agent vs multi-agent experiment (ADR-013).
 *
 *   pnpm experiment:agents                       all quality cases, both modes
 *   EVAL_CATEGORY=scenario pnpm experiment:agents
 *   EVAL_SAMPLE=10 pnpm experiment:agents        smaller run (free-tier quota)
 *
 * Runs the same cases through both architectures, grades every answer with
 * the AI judge, and writes a markdown report + raw JSON to
 * docs/05-planning/experiments/. Cases run sequentially and the modes are
 * interleaved per case, so provider load and time-of-day affect both arms
 * equally.
 *
 * The live arm of the experiment is AGENT_MODE=ab in production: the
 * Insights page compares both modes on real customer KPIs.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { QUALITY_CASES } from "@/evals/quality/cases";
import {
  runCase,
  selectCases,
  summarize,
  type AgentModeUnderTest,
  type CaseResult,
  type RunSummary,
} from "@/evals/quality/runner";

const MODES: AgentModeUnderTest[] = ["single", "multi"];

function fmt(n: number | null, digits = 0, suffix = ""): string {
  return n === null ? "—" : `${n.toFixed(digits)}${suffix}`;
}

function report(date: string, summaries: RunSummary[], results: CaseResult[]): string {
  const byCase = new Map<string, Partial<Record<AgentModeUnderTest, CaseResult>>>();
  for (const r of results) byCase.set(r.id, { ...byCase.get(r.id), [r.mode]: r });

  const lines = [
    `# Single vs multi-agent — ${date}`,
    "",
    "Same cases, same models, same shop data; modes interleaved per case. Graded by the AI judge",
    "(`src/adapters/llm-tasks/LlmAnswerJudge.ts`) against each case's expectation plus tool checks.",
    "",
    "## Summary",
    "",
    "| Mode | Cases | Pass rate | Critical failures | Avg judge score | Median total time | Avg tokens / turn |",
    "|---|---|---|---|---|---|---|",
    ...summaries.map(
      (s) =>
        `| ${s.mode} | ${s.total} | ${fmt(s.passRate * 100, 0, "%")} | ${s.criticalFailures.length} | ${fmt(
          s.avgOverall,
          2,
        )} | ${fmt(s.p50TotalMs === null ? null : s.p50TotalMs / 1000, 1, " s")} | ${fmt(s.avgTokens)} |`,
    ),
    "",
    "## Per case",
    "",
    "| Case | Category | Single | Multi (route) |",
    "|---|---|---|---|",
    ...[...byCase.entries()].map(([id, r]) => {
      const cell = (x?: CaseResult) =>
        !x
          ? "—"
          : `${x.passed ? "✅" : "❌"} ${x.judge ? `${x.judge.overall}/5` : ""}${x.route ? ` (${x.route})` : ""}`;
      return `| ${id} | ${r.single?.category ?? r.multi?.category ?? ""} | ${cell(r.single)} | ${cell(r.multi)} |`;
    }),
    "",
    "## Failures",
    "",
    ...results
      .filter((r) => !r.passed)
      .map(
        (r) =>
          `- **${r.mode} / ${r.id}**: ${r.reasons.join("; ")}${r.error ? ` (error: ${r.error})` : ""}`,
      ),
    "",
    "## Caveats",
    "",
    "- Small sample; LLM outputs are non-deterministic — rerun before drawing conclusions.",
    "- Free-tier providers may fail over between models mid-run; `metrics.modelId` in the JSON shows which model answered.",
    "- The judge is itself an LLM; spot-check its reasoning in the JSON before publishing numbers.",
    "",
  ];
  return lines.join("\n");
}

async function main() {
  const cases = selectCases(QUALITY_CASES, process.env);
  console.log(
    `Running ${cases.length} cases × ${MODES.length} modes (≈ ${cases.length * MODES.length * 4} model calls).`,
  );

  const results: CaseResult[] = [];
  for (const c of cases) {
    for (const mode of MODES) {
      const r = await runCase(c, mode);
      results.push(r);
      console.log(
        `${mode.padEnd(6)} ${r.passed ? "PASS" : "FAIL"} ${c.id}${r.route ? ` (${r.route})` : ""}`,
      );
    }
  }

  const summaries = MODES.map((m) =>
    summarize(
      m,
      results.filter((r) => r.mode === m),
    ),
  );
  const date = new Date().toISOString().slice(0, 10);
  const dir = path.resolve("docs/05-planning/experiments");
  mkdirSync(dir, { recursive: true });
  const base = path.join(dir, `single-vs-multi-${date}`);
  writeFileSync(`${base}.md`, report(date, summaries, results));
  writeFileSync(`${base}.json`, JSON.stringify({ summaries, results }, null, 2));
  console.log(`\nWrote ${base}.md and .json`);
  console.table(
    summaries.map(({ criticalFailures, ...s }) => ({
      ...s,
      criticalFailures: criticalFailures.length,
    })),
  );
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
