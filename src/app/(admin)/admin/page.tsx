import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  Inbox,
  MessageSquare,
  Package,
  PlusCircle,
  Settings,
  ShieldAlert,
  Sparkles,
  Star,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { container } from "@/infrastructure/container";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { getOwner, verifiedFactors } from "@/infrastructure/auth/owner-guard";
import { getI18n } from "@/i18n/server";
import { formatRelative, interpolate } from "@/i18n/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function StatCard({
  title,
  value,
  hint,
  href,
  icon: Icon,
  attention,
  attentionLabel,
}: {
  title: string;
  value: number;
  hint: string;
  href: string;
  icon: LucideIcon;
  attention?: boolean;
  attentionLabel: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group relative overflow-hidden rounded-2xl border bg-card p-5 shadow-soft transition-colors",
        attention ? "border-brand ring-1 ring-brand/40" : "border-line/70",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="flex h-10 w-10 items-center justify-center bg-brand/10 text-brand">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        {attention && (
          <span className="rounded-full bg-brand px-2 py-0.5 text-[13px] font-semibold text-brand-ink">
            {attentionLabel}
          </span>
        )}
      </div>
      <p className="mt-4 font-display text-3xl font-bold tabular-nums">{value}</p>
      <p className="mt-0.5 text-sm font-medium">{title}</p>
      <p className="text-[13px] text-muted-foreground">{hint}</p>
      <ArrowRight
        className="absolute bottom-5 right-5 h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
        aria-hidden="true"
      />
    </Link>
  );
}

export default async function AdminDashboardPage() {
  const { t, locale } = await getI18n();
  const a = t.admin.dashboard;
  const [shop, owner, productCount, leads, tickets, pendingReviews, recentChats] =
    await Promise.all([
      getShopSettings(),
      getOwner(),
      container.productRepository.count({ is_active: true }),
      Promise.all(
        (["new", "contacted", "qualified"] as const).map((s) =>
          container.leadRepository.findByStatus(s),
        ),
      ).then((r) => r.flat()),
      Promise.all(
        (["new", "in_progress"] as const).map((s) => container.ticketRepository.findByStatus(s)),
      ).then((r) => r.flat()),
      container.reviewRepository.findPending(),
      container.conversationRepository.findRecent(200, 0),
    ]);

  const weekAgo = Date.now() - WEEK_MS;
  const chatsThisWeek = recentChats.filter(
    (c) => new Date(c.updated_at).getTime() >= weekAgo,
  ).length;
  const openCount = leads.length + tickets.length;

  const latest = [
    ...leads.map((l) => ({
      id: l.id,
      kind: "lead" as const,
      name: l.customer_name,
      summary: l.intent,
      at: l.created_at,
      isNew: l.status === "new",
    })),
    ...tickets.map((tk) => ({
      id: tk.id,
      kind: "ticket" as const,
      name: tk.customer_name,
      summary: `${t.admin.inbox.devices[tk.device_type]} — ${tk.problem_description}`,
      at: tk.created_at,
      isNew: tk.status === "new",
    })),
  ]
    .sort((x, y) => new Date(y.at).getTime() - new Date(x.at).getTime())
    .slice(0, 6);

  const quick: Array<{ href: string; label: string; icon: LucideIcon; external?: boolean }> = [
    { href: "/admin/products/new", label: a.quick.addProduct, icon: PlusCircle },
    { href: "/admin/inbox", label: a.quick.inbox, icon: Inbox },
    { href: "/admin/settings", label: a.quick.settings, icon: Settings },
    { href: "/", label: a.quick.site, icon: ExternalLink, external: true },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">
          {interpolate(a.greeting, { owner: shop.owner_name.split(" ")[0] ?? "" })}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{a.subtitle}</p>
      </div>

      {owner && verifiedFactors(owner).length === 0 && (
        <Link
          href="/admin/settings#security"
          className="flex items-start gap-3 rounded-2xl border border-danger/40 bg-card p-4 shadow-soft transition-colors hover:border-danger"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
          <span>
            <span className="block font-semibold">{t.admin.security.nudge}</span>
            <span className="block text-sm text-muted-foreground">
              {t.admin.security.nudgeBody}
            </span>
          </span>
          <ArrowRight className="ml-auto mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={a.openInbox}
          value={openCount}
          hint={a.inboxHint}
          href="/admin/inbox"
          icon={Inbox}
          attention={openCount > 0}
          attentionLabel={a.needsAttention}
        />
        <StatCard
          title={a.chats}
          value={chatsThisWeek}
          hint={a.chatsHint}
          href="/admin/transcripts"
          icon={MessageSquare}
          attentionLabel={a.needsAttention}
        />
        <StatCard
          title={a.activeProducts}
          value={productCount}
          hint={a.productsHint}
          href="/admin/products"
          icon={Package}
          attentionLabel={a.needsAttention}
        />
        <StatCard
          title={a.pendingReviews}
          value={pendingReviews.length}
          hint={a.reviewsHint}
          href="/admin/reviews"
          icon={Star}
          attention={pendingReviews.length > 0}
          attentionLabel={a.needsAttention}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-line/70 bg-card p-5 shadow-soft lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">{a.recentTitle}</h2>
          {latest.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">{a.recentEmpty}</p>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {latest.map((item) => (
                <li key={`${item.kind}-${item.id}`}>
                  <Link
                    href={`/admin/inbox?tab=${item.kind === "lead" ? "leads" : "tickets"}#item-${item.id}`}
                    className="flex items-start gap-3 py-3 transition-colors hover:text-brand"
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center",
                        item.kind === "lead" ? "bg-brand/10 text-brand" : "bg-muted text-ink",
                      )}
                    >
                      {item.kind === "lead" ? (
                        <Inbox className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Wrench className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-medium">{item.name}</span>
                        <span className="text-[13px] text-muted-foreground">
                          {item.kind === "lead" ? a.lead : a.ticket}
                        </span>
                        {item.isNew && (
                          <span className="rounded-full bg-brand/10 px-1.5 text-[12px] font-semibold text-brand">
                            {t.admin.common.newItem}
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {item.summary}
                      </span>
                    </span>
                    <span className="shrink-0 text-[13px] text-muted-foreground">
                      {formatRelative(item.at, locale)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-line/70 bg-card p-5 shadow-soft">
            <h2 className="font-display text-lg font-semibold">{a.quickTitle}</h2>
            <ul className="mt-3 grid gap-2">
              {quick.map(({ href, label, icon: Icon, external }) => (
                <li key={href}>
                  <Link
                    href={href}
                    target={external ? "_blank" : undefined}
                    className="flex items-center gap-3 border border-border px-3 py-2.5 text-sm font-medium transition-colors hover:border-brand/40 hover:bg-muted"
                  >
                    <Icon className="h-4 w-4 text-brand" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-card p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Sparkles className="h-5 w-5 text-brand" aria-hidden="true" />
              {a.assistantTitle}
            </h2>
            <p className="mt-1 text-[15px] text-muted-foreground">{a.assistantBody}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
