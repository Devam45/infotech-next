import Link from "next/link";
import { Download } from "lucide-react";
import { container } from "@/infrastructure/container";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { computeInsights, type Insights, type Ratio } from "@/core/domain/insights";
import { cn } from "@/lib/utils";
import { logger } from "@/lib/logger";
import { BarList, DailyOutcomesChart, OUTCOME_ORDER } from "./charts";

export const dynamic = "force-dynamic";

const RANGES = [7, 30, 90] as const;

interface PageProps {
  searchParams: Promise<{ days?: string }>;
}

function pct(r: Ratio): string {
  return r.rate === null ? "—" : `${Math.round(r.rate * 100)}%`;
}

function seconds(ms: number | null, template: string): string {
  return ms === null ? "—" : interpolate(template, { value: (ms / 1000).toFixed(1) });
}

function Kpi({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-2xl border border-line/70 bg-card p-4 shadow-soft">
      <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold tabular-nums">{value}</p>
      {detail && <p className="mt-0.5 text-[13px] text-muted-foreground">{detail}</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line/70 bg-card p-4 shadow-soft">
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default async function InsightsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { t } = await getI18n();
  const i = t.admin.insights;
  const days = RANGES.find((d) => d === Number(searchParams.days)) ?? 30;
  const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const settings = await getShopSettings();

  let data: Insights | null = null;
  try {
    const rows = await container.insightsRepository.load(from);
    data = computeInsights({ ...rows, timeZone: settings.time_zone });
  } catch (err) {
    logger.warn("insights unavailable", { err: err instanceof Error ? err.message : String(err) });
  }

  // Product pages are listed by name, not by id.
  const productNames = new Map(
    (data?.visitors.pages.length
      ? await container.productRepository.find({}).catch(() => [])
      : []
    ).map((p) => [p.id, p.name]),
  );
  const pageLabel = (path: string) =>
    productNames.get(/\/inventory\/([^/]+)$/.exec(path)?.[1] ?? "") ?? path;

  // Kept separately: when Insights fails to load, this is what explains why.
  const problems = await container.errorLog.summarize(from).catch(() => null);

  const of = (r: Ratio) => interpolate(i.ofTotal, { count: r.count, total: r.total });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">{i.title}</h1>
          <p className="text-sm text-muted-foreground">{i.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-muted-foreground">{i.period}</span>
          {RANGES.map((d) => (
            <Link
              key={d}
              href={`/admin/insights?days=${d}`}
              aria-current={d === days ? "page" : undefined}
              className={cn(
                "rounded-full border px-3 py-1 text-[13px] font-medium",
                d === days
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:bg-muted",
              )}
            >
              {interpolate(i.days, { days: d })}
            </Link>
          ))}
          <a
            href={`/api/admin/insights/export?days=${days}`}
            className="inline-flex items-center gap-1.5 rounded-2xl rounded-full border border-line/70 bg-card px-3 py-1 text-[13px] font-medium shadow-soft hover:bg-muted"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {i.exportCsv}
          </a>
        </div>
      </div>

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi
              label={i.kpis.visits}
              value={String(data.visitors.visits)}
              detail={interpolate(i.kpis.pageViews, { count: data.visitors.pageViews })}
            />
            <Kpi
              label={i.kpis.visitContact}
              value={pct(data.visitors.contacted)}
              detail={of(data.visitors.contacted)}
            />
          </div>
          {data.visitors.visits > 0 && (
            <div className="grid gap-3 lg:grid-cols-2">
              <Section title={i.sections.pages}>
                <BarList
                  rows={data.visitors.pages.map((p) => ({
                    label: pageLabel(p.path),
                    count: p.count,
                  }))}
                />
              </Section>
              <Section title={i.sections.sources}>
                <BarList
                  rows={data.visitors.sources.map((s) => ({
                    label: s.source ?? i.directSource,
                    count: s.count,
                  }))}
                />
              </Section>
            </div>
          )}
        </>
      )}

      {!data ? (
        <div className="rounded-md border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
          {i.unavailable}
        </div>
      ) : data.turns === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
          {i.empty}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi
              label={i.kpis.chats}
              value={String(data.chatsHandled)}
              detail={`${data.turns} · ${i.kpis.turns}`}
            />
            <Kpi
              label={i.kpis.answerRate}
              value={pct(data.answerSuccess)}
              detail={of(data.answerSuccess)}
            />
            <Kpi
              label={i.kpis.containment}
              value={pct(data.containment)}
              detail={of(data.containment)}
            />
            <Kpi
              label={i.kpis.csat}
              value={pct(data.csat)}
              detail={interpolate(i.kpis.coverage, {
                rated: data.feedbackCoverage.count,
                total: data.feedbackCoverage.total,
              })}
            />
            <Kpi
              label={i.kpis.leadCapture}
              value={pct(data.leadCapture)}
              detail={of(data.leadCapture)}
            />
            <Kpi
              label={i.kpis.conversion}
              value={pct(data.conversion)}
              detail={of(data.conversion)}
            />
            <Kpi
              label={i.kpis.firstToken}
              value={seconds(data.firstTokenP50, i.seconds)}
              detail={interpolate(i.kpis.firstTokenP95, {
                value: seconds(data.firstTokenP95, i.seconds),
              })}
            />
            <Kpi label={i.kpis.failover} value={pct(data.failover)} detail={of(data.failover)} />
            <Kpi label={i.kpis.cacheHit} value={pct(data.cacheHit)} detail={of(data.cacheHit)} />
            <Kpi
              label={i.kpis.tokens}
              value={
                data.tokensPerTurnAvg === null
                  ? "—"
                  : Math.round(data.tokensPerTurnAvg).toLocaleString("en-IN")
              }
            />
            <Kpi
              label={i.kpis.quality}
              value={
                data.quality.avgOverall === null ? "—" : `${data.quality.avgOverall.toFixed(1)} / 5`
              }
              detail={
                data.quality.n > 0
                  ? interpolate(i.kpis.qualityDetail, {
                      grounded: pct(data.quality.grounded),
                      policy: pct(data.quality.policyOk),
                    })
                  : i.noData
              }
            />
            <Kpi
              label={i.kpis.zeroResults}
              value={pct(data.zeroResultSearches)}
              detail={of(data.zeroResultSearches)}
            />
          </div>

          <Section title={i.sections.daily}>
            <DailyOutcomesChart daily={data.daily} labels={i.outcomes} title={i.sections.daily} />
            <details className="mt-3">
              <summary className="cursor-pointer text-[13px] text-muted-foreground">
                {i.tableView}
              </summary>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-[13px] tabular-nums">
                  <thead className="text-muted-foreground">
                    <tr>
                      <th className="py-1 pr-3 font-medium">{i.day}</th>
                      {OUTCOME_ORDER.map((o) => (
                        <th key={o} className="py-1 pr-3 font-medium">
                          {i.outcomes[o]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.daily.map((d) => (
                      <tr key={d.day} className="border-t border-border">
                        <td className="py-1 pr-3">{d.day}</td>
                        {OUTCOME_ORDER.map((o) => (
                          <td key={o} className="py-1 pr-3">
                            {d[o]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </Section>

          <div className="grid gap-3 lg:grid-cols-2">
            <Section title={i.sections.models}>
              <BarList rows={data.models.map((m) => ({ label: m.model, count: m.count }))} />
            </Section>
            <Section title={i.sections.languages}>
              <BarList rows={data.languages.map((l) => ({ label: l.language, count: l.count }))} />
            </Section>
          </div>

          {data.modes.length > 0 && (
            <Section title={i.sections.modes}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px] tabular-nums">
                  <thead className="text-muted-foreground">
                    <tr>
                      <th className="py-1 pr-3 font-medium">{i.modeTable.mode}</th>
                      <th className="py-1 pr-3 font-medium">{i.modeTable.turns}</th>
                      <th className="py-1 pr-3 font-medium">{i.modeTable.success}</th>
                      <th className="py-1 pr-3 font-medium">{i.modeTable.p50}</th>
                      <th className="py-1 pr-3 font-medium">{i.modeTable.tokens}</th>
                      <th className="py-1 font-medium">{i.modeTable.csat}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.modes.map((m) => (
                      <tr key={m.mode} className="border-t border-border">
                        <td className="py-1.5 pr-3 font-medium">{m.mode}</td>
                        <td className="py-1.5 pr-3">{m.turns}</td>
                        <td className="py-1.5 pr-3">
                          {m.successRate === null ? "—" : `${Math.round(m.successRate * 100)}%`}
                        </td>
                        <td className="py-1.5 pr-3">{seconds(m.p50TotalMs, i.seconds)}</td>
                        <td className="py-1.5 pr-3">
                          {m.avgTokens === null ? "—" : Math.round(m.avgTokens)}
                        </td>
                        <td className="py-1.5">
                          {m.csat === null ? "—" : `${Math.round(m.csat * 100)}%`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          <div className="grid gap-3 lg:grid-cols-2">
            <Section title={i.sections.unmet}>
              {data.unmetQueries.length === 0 ? (
                <p className="text-[13px] text-muted-foreground">{i.noData}</p>
              ) : (
                <BarList
                  rows={data.unmetQueries.map((q) => ({ label: q.query, count: q.count }))}
                />
              )}
            </Section>
            <Section title={i.sections.lowRated}>
              {data.dislikedAnswers.length === 0 ? (
                <p className="text-[13px] text-muted-foreground">{i.noData}</p>
              ) : (
                <ul className="space-y-1.5 text-[13px]">
                  {data.dislikedAnswers.map((d) => (
                    <li key={d.messageId} className="flex justify-between gap-3">
                      <span className="text-muted-foreground">{d.day}</span>
                      {d.conversationId && (
                        <Link
                          href={`/admin/transcripts#${d.conversationId}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {i.sections.openTranscript}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>

          <p className="text-[13px] text-muted-foreground">{i.definitions}</p>
        </>
      )}

      <Section title={i.sections.problems}>
        {problems === null ? (
          <p className="text-[13px] text-muted-foreground">{i.problemsUnavailable}</p>
        ) : problems.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">{i.problemsNone}</p>
        ) : (
          <ul className="divide-y divide-line/60 text-[13px]">
            {problems.slice(0, 15).map((p) => (
              <li key={`${p.level}|${p.message}`} className="flex gap-3 py-2">
                <span
                  className={cn(
                    "mt-0.5 h-2 w-2 shrink-0 rounded-full",
                    p.level === "error" ? "bg-danger" : "bg-warm",
                  )}
                  aria-label={p.level === "error" ? i.problemError : i.problemWarning}
                  role="img"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{p.message}</p>
                  {p.lastDetail && (
                    <p className="break-words text-muted-foreground">{p.lastDetail}</p>
                  )}
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="font-semibold">{p.count}×</p>
                  <p className="text-muted-foreground">{p.lastSeen.slice(0, 10)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-[13px] text-muted-foreground">{i.problemsHint}</p>
      </Section>
    </div>
  );
}
