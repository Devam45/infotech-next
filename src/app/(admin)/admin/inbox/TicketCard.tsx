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
  new: "border-haze bg-mist text-aqua",
  in_progress: "border-warm/40 bg-warm/15 text-ink",
  completed: "border-ok/30 bg-ok/10 text-ok",
  cancelled: "border-border bg-muted text-muted-foreground",
};
const URGENCY: Record<Ticket["urgency"], string> = {
  high: "border-danger/30 bg-danger/10 text-danger",
  medium: "border-warm/40 bg-warm/15 text-ink",
  low: "border-border bg-muted text-muted-foreground",
};
const ORDER: TicketStatus[] = ["new", "in_progress", "completed", "cancelled"];

export function TicketCard({
  ticket,
  replyNow = false,
  conversation,
  reviewUrl,
}: {
  ticket: Ticket;
  replyNow?: boolean;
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
      record="ticket"
      replyNow={replyNow}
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
            <span className="rounded-full border border-haze bg-haze px-2 py-0.5 text-[13px] font-medium text-ink">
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
          className="mt-1 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-warm/15 px-3.5 font-semibold text-ink transition-colors hover:bg-warm/25"
        >
          <Star className="h-4 w-4" aria-hidden="true" />
          {ib.askReview}
        </a>
      )}
    </InboxCard>
  );
}
