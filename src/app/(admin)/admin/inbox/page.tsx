import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import type { Conversation } from "@/ports/types";
import { TabSwitcher } from "./TabSwitcher";
import { LeadCard } from "./LeadCard";
import { TicketCard } from "./TicketCard";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: { tab?: string };
}

const byNewest = (a: { created_at: string }, b: { created_at: string }) =>
  new Date(b.created_at).getTime() - new Date(a.created_at).getTime();

export default async function InboxPage({ searchParams }: PageProps) {
  const { t } = getI18n();
  const tab = searchParams.tab === "tickets" ? "tickets" : "leads";

  const [leads, tickets] = await Promise.all([
    Promise.all(
      (["new", "contacted", "qualified"] as const).map((s) =>
        container.leadRepository.findByStatus(s),
      ),
    ).then((r) => r.flat().sort(byNewest)),
    Promise.all(
      (["new", "in_progress"] as const).map((s) => container.ticketRepository.findByStatus(s)),
    ).then((r) => r.flat().sort(byNewest)),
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

  const empty = (text: string) => (
    <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">{t.admin.inbox.title}</h1>
        <p className="text-sm text-muted-foreground">{t.admin.inbox.subtitle}</p>
      </div>
      <TabSwitcher active={tab} leadCount={leads.length} ticketCount={tickets.length} />
      {tab === "leads" ? (
        leads.length === 0 ? (
          empty(t.admin.inbox.noLeads)
        ) : (
          <div className="space-y-3">
            {leads.map((lead) => (
              <LeadCard key={lead.id} lead={lead} conversation={convo(lead.conversation_id)} />
            ))}
          </div>
        )
      ) : tickets.length === 0 ? (
        empty(t.admin.inbox.noTickets)
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              conversation={convo(ticket.conversation_id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
