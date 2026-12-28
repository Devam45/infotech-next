/**
 * Small, dependency-free charts for the Insights page (server-rendered SVG).
 *
 * Daily outcomes use the reserved status palette (outcome IS a state) and
 * always ship with a text legend and a table view, so colour never carries
 * meaning alone. Single-series bar lists use one hue and direct labels.
 */

import type { TurnOutcome } from "@/core/domain/insights";

export const OUTCOME_ORDER: TurnOutcome[] = ["answered", "error", "offline_fallback", "aborted"];

/** Blue, not green, for answered: red next to green looks the same to a colour-blind reader. */
export const OUTCOME_COLORS: Record<TurnOutcome, string> = {
  answered: "#4a72b4",
  error: "#b8434a",
  offline_fallback: "#c1852b",
  aborted: "#8a94a3",
};

export function DailyOutcomesChart({
  daily,
  labels,
  title,
}: {
  daily: Array<{ day: string } & Record<TurnOutcome, number>>;
  labels: Record<TurnOutcome, string>;
  title: string;
}) {
  const width = 640;
  const height = 180;
  const pad = { top: 8, right: 8, bottom: 22, left: 28 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const max = Math.max(1, ...daily.map((d) => OUTCOME_ORDER.reduce((s, o) => s + d[o], 0)));
  const slot = plotW / Math.max(daily.length, 1);
  const barW = Math.max(3, Math.min(28, slot * 0.7));
  const y = (v: number) => (v / max) * plotH;
  const labelEvery = Math.ceil(daily.length / 8);

  return (
    <figure className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={title}
      >
        {/* Recessive baseline and max gridline */}
        <line
          x1={pad.left}
          x2={width - pad.right}
          y1={pad.top + plotH}
          y2={pad.top + plotH}
          className="stroke-border"
          strokeWidth={1}
        />
        <line
          x1={pad.left}
          x2={width - pad.right}
          y1={pad.top}
          y2={pad.top}
          className="stroke-border"
          strokeDasharray="2 4"
          strokeWidth={1}
        />
        <text
          x={pad.left - 6}
          y={pad.top + 4}
          textAnchor="end"
          className="fill-muted-foreground text-[13px]"
        >
          {max}
        </text>
        <text
          x={pad.left - 6}
          y={pad.top + plotH}
          textAnchor="end"
          className="fill-muted-foreground text-[13px]"
        >
          0
        </text>
        {daily.map((d, i) => {
          const x = pad.left + i * slot + (slot - barW) / 2;
          let top = pad.top + plotH;
          const total = OUTCOME_ORDER.reduce((s, o) => s + d[o], 0);
          return (
            <g key={d.day}>
              <title>
                {`${d.day}: ${OUTCOME_ORDER.map((o) => `${labels[o]} ${d[o]}`).join(" · ")} (${total})`}
              </title>
              {/* Wider transparent hit target than the mark */}
              <rect
                x={pad.left + i * slot}
                y={pad.top}
                width={slot}
                height={plotH}
                fill="transparent"
              />
              {OUTCOME_ORDER.map((o) => {
                const h = y(d[o]);
                if (h <= 0) return null;
                top -= h;
                return (
                  <rect
                    key={o}
                    x={x}
                    y={top}
                    width={barW}
                    height={h}
                    rx={2}
                    fill={OUTCOME_COLORS[o]}
                    className="stroke-card"
                    strokeWidth={2}
                  />
                );
              })}
              {i % labelEvery === 0 && (
                <text
                  x={x + barW / 2}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[13px]"
                >
                  {d.day.slice(5)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
        {OUTCOME_ORDER.map((o) => (
          <span key={o} className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ background: OUTCOME_COLORS[o] }}
              aria-hidden="true"
            />
            {labels[o]}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

/** Horizontal single-series bars with direct labels (share of total). */
export function BarList({ rows }: { rows: Array<{ label: string; count: number }> }) {
  const total = rows.reduce((s, r) => s + r.count, 0) || 1;
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="text-[13px]" title={`${r.label}: ${r.count}`}>
          <div className="flex justify-between gap-3">
            <span className="truncate font-mono">{r.label}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {r.count} · {Math.round((r.count / total) * 100)}%
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-muted">
            <div
              className="h-2 rounded-full bg-primary"
              style={{ width: `${(r.count / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
