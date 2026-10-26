import Link from "next/link";
import { container } from "@/infrastructure/container";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { getI18n } from "@/i18n/server";
import { formatDateTime } from "@/i18n/format";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AuditSource } from "@/ports/ICopilot";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 30;
const SOURCES: AuditSource[] = ["admin_ui", "copilot", "agent", "system"];

interface PageProps {
  searchParams: Promise<{ page?: string; source?: string }>;
}

function json(value: unknown): string {
  return value === null || value === undefined ? "—" : JSON.stringify(value, null, 2);
}

export default async function AuditPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { t, locale } = await getI18n();
  const a = t.admin.audit;
  const page = Math.max(1, Number(searchParams.page) || 1);
  const source = SOURCES.find((s) => s === searchParams.source);
  const [rows, settings] = await Promise.all([
    container.auditLog
      .list({ limit: PAGE_SIZE + 1, offset: (page - 1) * PAGE_SIZE, source })
      .catch(() => []),
    getShopSettings(),
  ]);
  const entries = rows.slice(0, PAGE_SIZE);
  const hasMore = rows.length > PAGE_SIZE;
  const href = (p: number, s?: AuditSource) =>
    `/admin/audit?${new URLSearchParams({ ...(p > 1 && { page: String(p) }), ...(s && { source: s }) })}`;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">{a.title}</h1>
        <p className="text-sm text-muted-foreground">{a.subtitle}</p>
      </div>

      <nav className="flex flex-wrap gap-2" aria-label={a.title}>
        {[undefined, ...SOURCES].map((s) => (
          <Link
            key={s ?? "all"}
            href={href(1, s)}
            aria-current={source === s ? "page" : undefined}
            className={cn(
              "border px-3 py-1 text-[13px] font-medium transition-colors",
              source === s
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card hover:bg-muted",
            )}
          >
            {s ? a.filters[s] : a.filters.all}
          </Link>
        ))}
      </nav>

      {entries.length === 0 ? (
        <div className="border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
          {a.empty}
        </div>
      ) : (
        <ul className="space-y-2">
          {entries.map((e) => (
            <li
              key={e.id}
              className="rounded-2xl border border-line/70 bg-card p-3 text-sm shadow-soft"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium">
                  <span className="font-mono text-[13px]">{e.action}</span>
                  {e.entity_id && (
                    <span className="ml-2 text-[13px] text-muted-foreground">
                      {e.entity_type} · {e.entity_id.slice(0, 8)}
                    </span>
                  )}
                  {e.source === "copilot" && (
                    <span className="ml-2 bg-brand/10 px-2 py-0.5 text-[13px] font-semibold text-brand">
                      {a.viaCopilot}
                    </span>
                  )}
                </p>
                <p className="text-[13px] text-muted-foreground">
                  {formatDateTime(e.created_at, locale, {
                    timeZone: settings.time_zone,
                    withTime: true,
                  })}{" "}
                  · {e.actor}
                </p>
              </div>
              {(e.before !== null || e.after !== null) && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-[13px] text-muted-foreground">
                    {a.details}
                  </summary>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <div>
                      <p className="text-[13px] font-semibold text-muted-foreground">{a.before}</p>
                      <pre className="mt-1 max-h-48 overflow-auto bg-muted p-2 text-[13px]">
                        {json(e.before)}
                      </pre>
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold text-muted-foreground">{a.after}</p>
                      <pre className="mt-1 max-h-48 overflow-auto bg-muted p-2 text-[13px]">
                        {json(e.after)}
                      </pre>
                    </div>
                  </div>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="flex justify-between">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={href(page - 1, source)}>{t.common.previous}</Link>
          </Button>
        ) : (
          <span />
        )}
        {hasMore && (
          <Button asChild variant="outline" size="sm">
            <Link href={href(page + 1, source)}>{t.common.next}</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
