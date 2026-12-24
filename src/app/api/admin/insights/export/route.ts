/**
 * GET /api/admin/insights/export?days=30 — KPIs and daily counts as CSV
 * (owner-only), for the launch report and offline analysis.
 */

import { NextResponse, type NextRequest } from "next/server";
import { container } from "@/infrastructure/container";
import { ownerGuardResponse } from "@/infrastructure/auth/owner-guard";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { computeInsights, type Ratio } from "@/core/domain/insights";

export const dynamic = "force-dynamic";

const RANGES = [7, 30, 90];

function cell(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function row(...values: unknown[]): string {
  return values.map(cell).join(",");
}

function ratioRow(name: string, r: Ratio): string {
  return row(name, r.rate === null ? "" : r.rate.toFixed(4), r.count, r.total);
}

export async function GET(req: NextRequest): Promise<Response> {
  const unauthorized = await ownerGuardResponse();
  if (unauthorized) return unauthorized;

  const requested = Number(req.nextUrl.searchParams.get("days"));
  const days = RANGES.includes(requested) ? requested : 30;
  const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const settings = await getShopSettings();
  const k = computeInsights({
    ...(await container.insightsRepository.load(from)),
    timeZone: settings.time_zone,
  });

  const lines = [
    row("window_start", from),
    row("window_days", days),
    "",
    row("kpi", "rate", "count", "total"),
    row("visits", "", k.visitors.visits, ""),
    row("page_views", "", k.visitors.pageViews, ""),
    ratioRow("visit_contact", k.visitors.contacted),
    row("chats_handled", "", k.chatsHandled, ""),
    row("turns", "", k.turns, ""),
    ratioRow("answer_success", k.answerSuccess),
    ratioRow("containment", k.containment),
    ratioRow("lead_capture", k.leadCapture),
    ratioRow("ticket_capture", k.ticketCapture),
    ratioRow("conversion", k.conversion),
    row("open_leads", "", k.conversion.openLeads, ""),
    row("median_time_to_contact_ms", "", k.medianTimeToContactMs, ""),
    ratioRow("csat", k.csat),
    ratioRow("feedback_coverage", k.feedbackCoverage),
    row("first_token_p50_ms", "", k.firstTokenP50, ""),
    row("first_token_p95_ms", "", k.firstTokenP95, ""),
    row("total_p50_ms", "", k.totalP50, ""),
    row("total_p95_ms", "", k.totalP95, ""),
    ratioRow("failover", k.failover),
    ratioRow("cache_hit", k.cacheHit),
    row(
      "tokens_per_turn_avg",
      "",
      k.tokensPerTurnAvg === null ? "" : Math.round(k.tokensPerTurnAvg),
      "",
    ),
    row("quality_avg_overall", "", k.quality.avgOverall, k.quality.n),
    ratioRow("quality_grounded", k.quality.grounded),
    ratioRow("quality_policy_ok", k.quality.policyOk),
    ratioRow("zero_result_searches", k.zeroResultSearches),
    "",
    row("day", "answered", "error", "offline_fallback", "aborted"),
    ...k.daily.map((d) => row(d.day, d.answered, d.error, d.offline_fallback, d.aborted)),
    "",
    row("model", "answered_turns"),
    ...k.models.map((m) => row(m.model, m.count)),
    "",
    row("agent_mode", "turns", "success_rate", "p50_total_ms", "avg_tokens", "csat"),
    ...k.modes.map((m) => row(m.mode, m.turns, m.successRate, m.p50TotalMs, m.avgTokens, m.csat)),
  ];

  return new NextResponse(lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="insights-${days}d-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
