/**
 * KPI computation for the admin Insights page and CSV export.
 *
 * Implements docs/05-planning/kpi-definitions.md exactly — this function is
 * the single place where published numbers are calculated, and it is unit
 * tested against those definitions. Pure: no I/O, no clock.
 */

import type { InsightTurn, InsightsRows, TurnOutcome } from "@/ports/IInsightsRepository";

export type {
  InsightConversation,
  InsightFeedback,
  InsightLead,
  InsightPageView,
  InsightQuality,
  InsightSearch,
  InsightTurn,
  TurnOutcome,
} from "@/ports/IInsightsRepository";

export interface InsightsInput extends InsightsRows {
  /** IANA zone for grouping by calendar day (shop_settings.time_zone). */
  timeZone: string;
}

export interface Ratio {
  count: number;
  total: number;
  /** null when total is 0 ("not enough data"). */
  rate: number | null;
}

export interface ModeStats {
  mode: "single" | "multi";
  turns: number;
  successRate: number | null;
  p50TotalMs: number | null;
  avgTokens: number | null;
  csat: number | null;
}

export interface VisitorStats {
  visits: number;
  pageViews: number;
  contacted: Ratio;
  pages: Array<{ path: string; count: number }>;
  /** null = typed address, bookmark, or an app that doesn't say. */
  sources: Array<{ source: string | null; count: number }>;
}

export interface Insights {
  visitors: VisitorStats;
  chatsHandled: number;
  turns: number;
  answerSuccess: Ratio;
  containment: Ratio;
  leadCapture: Ratio;
  ticketCapture: Ratio;
  conversion: Ratio & { openLeads: number };
  medianTimeToContactMs: number | null;
  csat: Ratio;
  feedbackCoverage: Ratio;
  firstTokenP50: number | null;
  firstTokenP95: number | null;
  totalP50: number | null;
  totalP95: number | null;
  failover: Ratio;
  cacheHit: Ratio;
  tokensPerTurnAvg: number | null;
  quality: { n: number; avgOverall: number | null; grounded: Ratio; policyOk: Ratio };
  zeroResultSearches: Ratio;
  unmetQueries: Array<{ query: string; count: number }>;
  daily: Array<{ day: string } & Record<TurnOutcome, number>>;
  models: Array<{ model: string; count: number }>;
  languages: Array<{ language: string; count: number }>;
  modes: ModeStats[];
  dislikedAnswers: Array<{ conversationId: string | null; messageId: string; day: string }>;
}

// ----------------------------------------------------------------------------

export function ratio(count: number, total: number): Ratio {
  return { count, total, rate: total > 0 ? count / total : null };
}

/** Nearest-rank percentile (p in 0–100) of a numeric list; null when empty. */
export function percentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length - 1, Math.max(0, rank - 1))]!;
}

function median(values: number[]): number | null {
  return percentile(values, 50);
}

export function dayIn(iso: string, timeZone: string): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function countBy<T>(items: T[], key: (t: T) => string): Array<{ key: string; count: number }> {
  const map = new Map<string, number>();
  for (const item of items) map.set(key(item), (map.get(key(item)) ?? 0) + 1);
  return [...map.entries()]
    .map(([k, count]) => ({ key: k, count }))
    .sort((a, b) => b.count - a.count);
}

function visitorStats({ pageViews, contactedSessions }: InsightsInput): VisitorStats {
  const sourceBySession = new Map<string, string | null>();
  for (const v of pageViews) {
    sourceBySession.set(v.session_id, sourceBySession.get(v.session_id) ?? v.source);
  }
  const sessions = [...sourceBySession.keys()];
  return {
    visits: sessions.length,
    pageViews: pageViews.length,
    contacted: ratio(sessions.filter((s) => contactedSessions.has(s)).length, sessions.length),
    pages: countBy(pageViews, (v) => v.path)
      .slice(0, 10)
      .map(({ key, count }) => ({ path: key, count })),
    sources: countBy([...sourceBySession.values()], (s) => s ?? "")
      .slice(0, 10)
      .map(({ key, count }) => ({ source: key || null, count })),
  };
}

const FAILED: TurnOutcome[] = ["error", "offline_fallback"];

export function computeInsights(input: InsightsInput): Insights {
  const { turns } = input;
  const answered = turns.filter((t) => t.outcome === "answered");
  const nonAborted = turns.filter((t) => t.outcome !== "aborted");

  // Conversations with ≥ 1 turn in the window.
  const turnsByConversation = new Map<string, InsightTurn[]>();
  for (const t of turns) {
    if (!t.conversation_id) continue;
    const list = turnsByConversation.get(t.conversation_id) ?? [];
    list.push(t);
    turnsByConversation.set(t.conversation_id, list);
  }
  const handled = input.conversations.filter((c) => turnsByConversation.has(c.id));

  const contained = handled.filter((c) => {
    const ts = turnsByConversation.get(c.id)!;
    return (
      ts.some((t) => t.outcome === "answered") &&
      !ts.some((t) => FAILED.includes(t.outcome)) &&
      !input.escalatedSessions.has(c.session_id)
    );
  });

  const leadConversations = new Set(input.leads.map((l) => l.conversation_id).filter(Boolean));
  const buyers = handled.filter((c) => c.classified_intent === "buy");
  const serviceSeekers = handled.filter(
    (c) => c.classified_intent === "repair" || c.classified_intent === "cctv_install",
  );
  const closed = input.leads.filter((l) => l.status === "won" || l.status === "lost");
  const won = closed.filter((l) => l.status === "won");
  const contactTimes = input.leads
    .filter((l) => l.first_contacted_at)
    .map((l) => new Date(l.first_contacted_at!).getTime() - new Date(l.created_at).getTime())
    .filter((ms) => ms >= 0);

  // Feedback is joined to answered turns by (session, message id).
  const answeredKeys = new Set(
    answered.filter((t) => t.message_id).map((t) => `${t.session_id}|${t.message_id}`),
  );
  const ratedFeedback = input.feedback.filter((f) =>
    answeredKeys.has(`${f.session_id}|${f.message_id}`),
  );
  const up = ratedFeedback.filter((f) => f.value === 1).length;
  const feedbackByKey = new Map(
    ratedFeedback.map((f) => [`${f.session_id}|${f.message_id}`, f.value]),
  );

  const tokens = answered
    .filter((t) => t.input_tokens !== null || t.output_tokens !== null)
    .map((t) => (t.input_tokens ?? 0) + (t.output_tokens ?? 0));

  // Daily outcome counts.
  const dailyMap = new Map<string, Record<TurnOutcome, number>>();
  for (const t of turns) {
    const day = dayIn(t.created_at, input.timeZone);
    const row = dailyMap.get(day) ?? { answered: 0, error: 0, offline_fallback: 0, aborted: 0 };
    row[t.outcome] += 1;
    dailyMap.set(day, row);
  }

  const modes: ModeStats[] = (["single", "multi"] as const)
    .map((mode) => {
      const mt = turns.filter((t) => (t.agent_mode ?? "single") === mode && !t.cache_hit);
      const mNonAborted = mt.filter((t) => t.outcome !== "aborted");
      const mAnswered = mt.filter((t) => t.outcome === "answered");
      const mTokens = mAnswered
        .filter((t) => t.input_tokens !== null || t.output_tokens !== null)
        .map((t) => (t.input_tokens ?? 0) + (t.output_tokens ?? 0));
      const votes = mAnswered
        .map((t) => feedbackByKey.get(`${t.session_id}|${t.message_id}`))
        .filter((v): v is 1 | -1 => v !== undefined);
      return {
        mode,
        turns: mt.length,
        successRate: ratio(mAnswered.length, mNonAborted.length).rate,
        p50TotalMs: median(mAnswered.map((t) => t.total_ms)),
        avgTokens: mTokens.length ? mTokens.reduce((a, b) => a + b, 0) / mTokens.length : null,
        csat: ratio(votes.filter((v) => v === 1).length, votes.length).rate,
      };
    })
    .filter((m) => m.turns > 0);

  const zero = input.searches.filter((s) => s.result_count === 0);
  const turnById = new Map(answered.map((t) => [`${t.session_id}|${t.message_id}`, t]));

  return {
    visitors: visitorStats(input),
    chatsHandled: handled.length,
    turns: turns.length,
    answerSuccess: ratio(answered.length, nonAborted.length),
    containment: ratio(contained.length, handled.length),
    leadCapture: ratio(buyers.filter((c) => leadConversations.has(c.id)).length, buyers.length),
    ticketCapture: ratio(
      serviceSeekers.filter((c) => input.ticketConversationIds.has(c.id)).length,
      serviceSeekers.length,
    ),
    conversion: {
      ...ratio(won.length, closed.length),
      openLeads: input.leads.length - closed.length,
    },
    medianTimeToContactMs: median(contactTimes),
    csat: ratio(up, ratedFeedback.length),
    feedbackCoverage: ratio(ratedFeedback.length, answered.length),
    firstTokenP50: percentile(
      answered.map((t) => t.first_token_ms).filter((v): v is number => v !== null),
      50,
    ),
    firstTokenP95: percentile(
      answered.map((t) => t.first_token_ms).filter((v): v is number => v !== null),
      95,
    ),
    totalP50: percentile(
      answered.map((t) => t.total_ms),
      50,
    ),
    totalP95: percentile(
      answered.map((t) => t.total_ms),
      95,
    ),
    failover: ratio(turns.filter((t) => t.failover_count > 0).length, turns.length),
    cacheHit: ratio(answered.filter((t) => t.cache_hit).length, answered.length),
    tokensPerTurnAvg: tokens.length ? tokens.reduce((a, b) => a + b, 0) / tokens.length : null,
    quality: {
      n: input.quality.length,
      avgOverall: input.quality.length
        ? input.quality.reduce((a, q) => a + q.overall, 0) / input.quality.length
        : null,
      grounded: ratio(input.quality.filter((q) => q.grounded).length, input.quality.length),
      policyOk: ratio(input.quality.filter((q) => q.policy_ok).length, input.quality.length),
    },
    zeroResultSearches: ratio(zero.length, input.searches.length),
    unmetQueries: countBy(zero, (s) => s.query.trim().toLowerCase())
      .slice(0, 10)
      .map(({ key, count }) => ({ query: key, count })),
    daily: [...dailyMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, row]) => ({ day, ...row })),
    models: countBy(answered, (t) => t.model_id ?? "unknown").map(({ key, count }) => ({
      model: key,
      count,
    })),
    languages: countBy(handled, (c) => c.language ?? "unknown").map(({ key, count }) => ({
      language: key,
      count,
    })),
    modes,
    dislikedAnswers: ratedFeedback
      .filter((f) => f.value === -1)
      .map((f) => {
        const t = turnById.get(`${f.session_id}|${f.message_id}`);
        return {
          conversationId: t?.conversation_id ?? null,
          messageId: f.message_id,
          day: t ? dayIn(t.created_at, input.timeZone) : "",
        };
      })
      .slice(0, 20),
  };
}
