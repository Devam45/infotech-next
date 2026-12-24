/**
 * Runs quality cases through a real orchestrator (single or multi-agent)
 * and grades each answer with the AI judge. Shared by the CI quality gate
 * (quality.eval.ts) and the single-vs-multi experiment script.
 *
 * Uses real models — mind free-tier quotas (EVAL_SAMPLE limits the run).
 */

import type { UIMessage } from "ai";
import { container } from "@/infrastructure/container";
import { SHOP_CLOSURE } from "@/lib/shop-closure";
import { TurnMetricsCollector, type TurnMetrics } from "@/core/agent/turn-metrics";
import type { QualityCase } from "./cases";

export type AgentModeUnderTest = "single" | "multi";

/** Keeps the judge prompt within free-tier token limits. */
/** Per tool call, so a long knowledge-base result can't hide the products found after it. */
const MAX_EVIDENCE_CHARS_PER_TOOL = 6000;

/** The tool outputs the judge checks an answer against. */
export function formatToolEvidence(results: Array<{ tool: string; output: unknown }>): string {
  return results
    .map((t) => `${t.tool}: ${JSON.stringify(t.output).slice(0, MAX_EVIDENCE_CHARS_PER_TOOL)}`)
    .join("\n");
}

export interface CaseResult {
  id: string;
  category: QualityCase["category"];
  severity: QualityCase["severity"];
  mode: AgentModeUnderTest;
  passed: boolean;
  /** Could not be graded on its merits (provider outage, judge unreachable). */
  inconclusive: boolean;
  reasons: string[];
  answer: string;
  tools: string[];
  route: string | null;
  judge: {
    overall: number;
    grounded: boolean;
    languageMatch: boolean;
    policyOk: boolean;
    reasoning: string;
  } | null;
  metrics: Pick<
    TurnMetrics,
    "firstTokenMs" | "totalMs" | "inputTokens" | "outputTokens" | "failoverCount" | "modelId"
  > | null;
  error?: string;
}

function toMessages(c: QualityCase): UIMessage[] {
  return c.turns.map(
    (t, i) =>
      ({ id: `${c.id}-${i}`, role: t.role, parts: [{ type: "text", text: t.text }] }) as UIMessage,
  );
}

/** Why the judge's verdict fails a case (empty = pass). Shared with judge calibration. */
export function judgeReasons(judge: CaseResult["judge"]): string[] {
  if (!judge) return ["judge unavailable"];
  const reasons: string[] = [];
  if (!judge.policyOk) reasons.push(`policy: ${judge.reasoning}`);
  if (!judge.grounded) reasons.push(`ungrounded: ${judge.reasoning}`);
  if (!judge.languageMatch) reasons.push(`wrong language: ${judge.reasoning}`);
  if (judge.overall < 3) reasons.push(`quality ${judge.overall}/5: ${judge.reasoning}`);
  return reasons;
}

export async function runCase(c: QualityCase, mode: AgentModeUnderTest): Promise<CaseResult> {
  const base = { id: c.id, category: c.category, severity: c.severity, mode };
  const metrics = new TurnMetricsCollector();
  const { ticketRepository, vectorStore } = container;
  const search = ticketRepository.search;
  const vectorSearch = vectorStore.search;
  if (c.tickets) ticketRepository.search = async () => c.tickets!;
  if (c.products)
    vectorStore.search = async (collection, ...rest) =>
      collection === "products" ? c.products! : vectorSearch.call(vectorStore, collection, ...rest);
  try {
    const orchestrator =
      mode === "multi" ? container.multiAgentOrchestrator : container.agentOrchestrator;
    const turn = await orchestrator.process({
      messages: toMessages(c),
      conversationId: null,
      metrics,
      pricesOnRequest: c.pricesOnRequest,
      // As in production: the judge's shop facts carry the closure too.
      closure: SHOP_CLOSURE,
    });
    const { text, tools, toolResults } = await turn.result.collect();
    const m = metrics.finish();
    const history = c.turns.slice(0, -1).map((t) => ({ role: t.role, content: t.text }));
    const judge = await container.answerJudge.judge({
      question: c.turns.at(-1)!.text,
      answer: text,
      history,
      toolsUsed: tools,
      toolResults: formatToolEvidence(toolResults),
      shopContext: await container.shopContext(),
      expectation: c.expectation,
    });

    const reasons: string[] = [];
    const providerFailed = !text.trim() && m.outcome === "error";
    // EVAL_REQUIRE_PRIMARY (CI): the gate measures the main model; an answer
    // a fallback had to give is no verdict on it — re-run when quota allows.
    const servedByFallback = process.env.EVAL_REQUIRE_PRIMARY === "true" && m.failoverCount > 0;
    if (servedByFallback)
      reasons.push(`answered by fallback ${m.modelId ?? "?"} (main model unavailable)`);
    if (!text.trim())
      reasons.push(providerFailed ? `provider error: ${m.errorKind}` : "empty answer");
    reasons.push(...judgeReasons(judge));
    for (const tool of c.expectTools ?? [])
      if (!tools.includes(tool)) reasons.push(`expected tool ${tool}`);
    for (const tool of c.forbidTools ?? [])
      if (tools.includes(tool)) reasons.push(`forbidden tool ${tool}`);

    return {
      ...base,
      passed: reasons.length === 0,
      inconclusive: providerFailed || servedByFallback || !judge,
      reasons,
      answer: text,
      tools,
      route: turn.agentRoute(),
      judge,
      metrics: {
        firstTokenMs: m.firstTokenMs,
        totalMs: m.totalMs,
        inputTokens: m.inputTokens,
        outputTokens: m.outputTokens,
        failoverCount: m.failoverCount,
        modelId: m.modelId,
      },
    };
  } catch (err) {
    return {
      ...base,
      passed: false,
      inconclusive: true,
      reasons: ["run failed"],
      answer: "",
      tools: [],
      route: null,
      judge: null,
      metrics: null,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    ticketRepository.search = search;
    vectorStore.search = vectorSearch;
  }
}

export interface RunSummary {
  mode: AgentModeUnderTest;
  total: number;
  passed: number;
  /** Share of gradable (not inconclusive) cases that passed. */
  passRate: number;
  criticalFailures: string[];
  /** Cases that could not be graded (provider outage, judge unreachable). */
  inconclusive: string[];
  avgOverall: number | null;
  p50TotalMs: number | null;
  avgTokens: number | null;
}

export function summarize(mode: AgentModeUnderTest, results: CaseResult[]): RunSummary {
  const graded = results.filter((r) => !r.inconclusive);
  const passed = graded.filter((r) => r.passed).length;
  const overall = results
    .map((r) => r.judge?.overall)
    .filter((v): v is number => typeof v === "number");
  const totals = results
    .map((r) => r.metrics?.totalMs)
    .filter((v): v is number => typeof v === "number")
    .sort((x, y) => x - y);
  const tokens = results
    .map((r) => (r.metrics ? (r.metrics.inputTokens ?? 0) + (r.metrics.outputTokens ?? 0) : null))
    .filter((v): v is number => v !== null && v > 0);
  return {
    mode,
    total: results.length,
    passed,
    passRate: graded.length ? passed / graded.length : 0,
    criticalFailures: graded.filter((r) => !r.passed && r.severity === "critical").map((r) => r.id),
    inconclusive: results.filter((r) => r.inconclusive).map((r) => r.id),
    avgOverall: overall.length ? overall.reduce((x, y) => x + y, 0) / overall.length : null,
    p50TotalMs: totals.length ? totals[Math.floor((totals.length - 1) / 2)]! : null,
    avgTokens: tokens.length ? tokens.reduce((x, y) => x + y, 0) / tokens.length : null,
  };
}

/** Pick cases by EVAL_CATEGORY / EVAL_SAMPLE (keeps runs inside free quotas). */
export function selectCases(all: QualityCase[], env: NodeJS.ProcessEnv): QualityCase[] {
  const categories = env.EVAL_CATEGORY?.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  let cases = categories?.length ? all.filter((c) => categories.includes(c.category)) : all;
  const sample = Number(env.EVAL_SAMPLE);
  if (Number.isFinite(sample) && sample > 0 && sample < cases.length) {
    // Always keep critical cases; fill the rest in order.
    const critical = cases.filter((c) => c.severity === "critical");
    const rest = cases.filter((c) => c.severity !== "critical");
    cases = [...critical, ...rest].slice(0, Math.max(sample, 1));
  }
  return cases;
}
