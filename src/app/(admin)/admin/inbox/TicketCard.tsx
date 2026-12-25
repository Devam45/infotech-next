"use client";

import { Star } from "lucide-react";
import type { Conversation, Ticket, TicketStatus } from "@/ports/types";
import { useShop } from "@/components/providers/ShopProvider";
import { whatsappUrl } from "@/lib/shop";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { referenceCode } from "@/lib/reference-code";
import { cn } from "@/lib/utils";
import { InboxCard, type StatusOption } from "./InboxCard";
import { updateTicketAction } from "./actions";

const TONES: Record<TicketStatus, string> = {
  new: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300",
  in_progress:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
  completed:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
  cancelled: "border-border bg-muted text-muted-foreground",
};
const URGENCY: Record<Ticket["urgency"], string> = {
  high: "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300",
  medium:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
  low: "border-border bg-muted text-muted-foreground",
};
const ORDER: TicketStatus[] = ["new", "in_progress", "completed", "cancelled"];

export function TicketCard({
  ticket,
  conversation,
  reviewUrl,
}: {
  ticket: Ticket;
  conversation: Conversation | null;
  /** The shop's "leave a review" link on Google; no review button without it. */
  reviewUrl?: string;
}) {
  const { t } = useI18n();
  const shop = useShop();
  const ib = t.admin.inbox;
  const device = ib.devices[ticket.device_type];
  const statuses: StatusOption<TicketStatus>[] = ORDER.map((s) => ({
    value: s,
    label: ib.ticketStatuses[s],
    tone: TONES[s],
  }));

  return (
    <InboxCard
      id={ticket.id}
      customerName={ticket.customer_name}
      customerPhone={ticket.customer_phone}
      createdAt={ticket.created_at}
      status={ticket.status}
      statuses={statuses}
      ownerNotes={ticket.owner_notes}
      notesPlaceholder={ib.ticketNotesPlaceholder}
      whatsappGreeting={interpolate(ib.ticketWhatsapp, { name: ticket.customer_name, device })}
      conversation={conversation}
      hasConversation={Boolean(ticket.conversation_id)}
      action={updateTicketAction}
      badges={
        <>
          <span className="tabular rounded-full border border-border bg-muted px-2 py-0.5 text-[13px] font-medium text-foreground">
            {referenceCode("T", ticket.id)}
          </span>
          <span
            className={cn(
              "rounded-full border px-2 py-0.5 text-[13px] font-medium",
              URGENCY[ticket.urgency],
            )}
          >
            {interpolate(ib.urgency, { level: ib.urgencyLevels[ticket.urgency] })}
          </span>
          {ticket.is_installation && (
            <span className="rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[13px] font-medium text-violet-700 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-300">
              {ib.installation}
            </span>
          )}
        </>
      }
    >
      <p className="font-medium">
        {device}
        {ticket.brand_model && ` — ${ticket.brand_model}`}
      </p>
      <p className="text-muted-foreground">{ticket.problem_description}</p>
      {ticket.preferred_time && (
        <p className="text-[13px] text-muted-foreground">⏰ {ticket.preferred_time}</p>
      )}
      {reviewUrl && ticket.status === "completed" && (
        <a
          href={whatsappUrl(
            ticket.customer_phone,
            interpolate(ib.reviewWhatsapp, {
              name: ticket.customer_name,
              shop: shop.shop_name,
              device,
              url: reviewUrl,
            }),
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-amber-50 px-3.5 font-semibold text-amber-800 transition-colors hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300"
        >
          <Star className="h-4 w-4" aria-hidden="true" />
          {ib.askReview}
        </a>
      )}
    </InboxCard>
  );
}
