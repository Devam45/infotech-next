import Link from "next/link";
import { Search } from "lucide-react";
import { container } from "@/infrastructure/container";
import { env } from "@/infrastructure/env";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Conversation, LeadStatus, Ticket, TicketStatus } from "@/ports/types";
import { TabSwitcher, inboxHref, type InboxView } from "./TabSwitcher";
import { AlertSwitch } from "./AlertSwitch";
import { LeadCard } from "./LeadCard";
import { TicketCard } from "./TicketCard";
import { UndoProvider } from "./UndoBar";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ tab?: string; view?: string; q?: string; reply?: string }>;
}

const LEAD_STATUSES: Record<InboxView, LeadStatus[]> = {
  open: ["new", "contacted", "qualified"],
  closed: ["won", "lost"],
};
const TICKET_STATUSES: Record<InboxView, TicketStatus[]> = {
  open: ["new", "in_progress"],
  closed: ["completed", "cancelled"],
};
// Open work is shown whole; closed items are history, newest first.
const LIMIT: Record<InboxView, number> = { open: 200, closed: 50 };
const URGENCY_RANK: Record<Ticket["urgency"], number> = { high: 0, medium: 1, low: 2 };

export default async function InboxPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { t } = await getI18n();
  const ib = t.admin.inbox;
  const tab = searchParams.tab === "tickets" ? "tickets" : "leads";
  const view: InboxView = searchParams.view === "closed" ? "closed" : "open";
  const query = (searchParams.q ?? "").trim().slice(0, 80);

  const [leads, tickets] = await Promise.all([
    container.leadRepository.search({ statuses: LEAD_STATUSES[view], query, limit: LIMIT[view] }),
    container.ticketRepository
      .search({ statuses: TICKET_STATUSES[view], query, limit: LIMIT[view] })
      // Open repairs: most urgent first (stable sort keeps newest first within a level).
      .then((list) =>
        view === "open"
          ? [...list].sort((a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency])
          : list,
      ),
  ]);

  // Prefetch the conversations behind the visible cards so transcripts open instantly.
  const visible = tab === "leads" ? leads : tickets;
  const ids = Array.from(
    new Set(visible.map((x) => x.conversation_id).filter((id): id is string => Boolean(id))),
  );
  const conversations = await Promise.all(
    ids.map((id) => container.conversationRepository.findById(id)),
  );
  const byId = new Map<string, Conversation>();
  for (const c of conversations) if (c) byId.set(c.id, c);
  const convo = (id: string | null) => (id ? (byId.get(id) ?? null) : null);

  const emptyText = query
    ? interpolate(ib.noMatches, { query })
    : {
        leads: { open: ib.noLeads, closed: ib.noClosedLeads },
        tickets: { open: ib.noTickets, closed: ib.noClosedTickets },
      }[tab][view];

  return (
    <UndoProvider>
      <div className="space-y-5">
        <div>
          <h1 className="font-display text-2xl font-bold">{ib.title}</h1>
          <p className="text-sm text-muted-foreground">{ib.subtitle}</p>
        </div>
        {container.ownerAlert && <AlertSwitch publicKey={container.ownerAlert.publicKey} />}
        <TabSwitcher
          active={tab}
          view={view}
          query={query}
          leadCount={leads.length}
          ticketCount={tickets.length}
        />
        {/* A plain GET form: works before JavaScript loads and keeps the URL shareable. */}
        <form action="/admin/inbox" role="search" className="flex max-w-xl gap-2">
          <input type="hidden" name="tab" value={tab} />
          {view === "closed" && <input type="hidden" name="view" value="closed" />}
          <Input
            type="search"
            name="q"
            defaultValue={query}
            aria-label={ib.searchLabel}
            placeholder={ib.searchPlaceholder}
            autoComplete="off"
          />
          <Button type="submit" variant="outline" className="h-11 shrink-0">
            <Search className="mr-1 h-4 w-4" aria-hidden="true" />
            {ib.search}
          </Button>
          {query && (
            <Button asChild variant="ghost" className="h-11 shrink-0">
              <Link href={inboxHref({ tab, view })}>{ib.clearSearch}</Link>
            </Button>
          )}
        </form>
        {visible.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
            {emptyText}
          </div>
        ) : tab === "leads" ? (
          <div className="space-y-3">
            {leads.map((lead) => (
              <LeadCard
                key={lead.id}
                lead={lead}
                replyNow={lead.id === searchParams.reply}
                conversation={convo(lead.conversation_id)}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{ib.ticketStatusHint}</p>
            {tickets.map((ticket) => (
              <TicketCard
                key={ticket.id}
                ticket={ticket}
                replyNow={ticket.id === searchParams.reply}
                conversation={convo(ticket.conversation_id)}
                reviewUrl={env.GOOGLE_REVIEW_URL}
              />
            ))}
          </div>
        )}
      </div>
    </UndoProvider>
  );
}
