import { container } from "@/infrastructure/container";
import { TabSwitcher } from "./TabSwitcher";
import { LeadCard } from "./LeadCard";
import { TicketCard } from "./TicketCard";
import type { LeadStatus, TicketStatus } from "@/ports/types";

interface PageProps {
  searchParams: {
    tab?: string;
    status?: string;
  };
}

export default async function InboxPage({ searchParams }: PageProps) {
  const tab = searchParams.tab === "tickets" ? "tickets" : "leads";

  // Fetch counts for both tabs (so the count badges always show).
  // For 'leads', we want all statuses; same for 'tickets'.
  // The repos have findByStatus; for "show all" we just fetch each and combine,
  // or default to showing only "new" if no status filter.
  const allLeadStatuses: LeadStatus[] = ["new", "contacted", "qualified", "won", "lost"];
  const allTicketStatuses: TicketStatus[] = ["new", "in_progress", "completed", "cancelled"];

  const [leadsByStatus, ticketsByStatus] = await Promise.all([
    Promise.all(allLeadStatuses.map((s) => container.leadRepository.findByStatus(s))),
    Promise.all(allTicketStatuses.map((s) => container.ticketRepository.findByStatus(s))),
  ]);

  const allLeads = leadsByStatus
    .flat()
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const allTickets = ticketsByStatus
    .flat()
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  // Show "open" items (anything not closed) by default — owner cares about the
  // active queue, not historical wins/losses.
  const openLeads = allLeads.filter(
    (l) => l.status === "new" || l.status === "contacted" || l.status === "qualified",
  );
  const openTickets = allTickets.filter((t) => t.status === "new" || t.status === "in_progress");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Inbox</h1>
        <p className="text-sm text-gray-500">
          Leads from chat and repair tickets. Tap a phone number to call or WhatsApp.
        </p>
      </div>

      <TabSwitcher active={tab} leadCount={openLeads.length} ticketCount={openTickets.length} />

      {tab === "leads" ? (
        openLeads.length === 0 ? (
          <div className="rounded-md border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
            No open leads. New customer inquiries from the chatbot will appear here.
          </div>
        ) : (
          <div className="space-y-3">
            {openLeads.map((lead) => (
              <LeadCard key={lead.id} lead={lead} />
            ))}
          </div>
        )
      ) : openTickets.length === 0 ? (
        <div className="rounded-md border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
          No open tickets. New repair requests from the chatbot will appear here.
        </div>
      ) : (
        <div className="space-y-3">
          {openTickets.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket} />
          ))}
        </div>
      )}
    </div>
  );
}
