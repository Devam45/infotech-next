"use client";

import type { Conversation, Lead, LeadStatus } from "@/ports/types";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { InboxCard, type StatusOption } from "./InboxCard";
import { updateLeadAction } from "./actions";

const TONES: Record<LeadStatus, string> = {
  new: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300",
  contacted:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
  qualified:
    "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-300",
  won: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
  lost: "border-border bg-muted text-muted-foreground",
};
const ORDER: LeadStatus[] = ["new", "contacted", "qualified", "won", "lost"];

function stringify(v: unknown): string {
  if (Array.isArray(v)) return v.map(stringify).join(", ");
  if (v && typeof v === "object") return JSON.stringify(v);
  return String(v ?? "");
}

export function LeadCard({
  lead,
  conversation,
}: {
  lead: Lead;
  conversation: Conversation | null;
}) {
  const { t } = useI18n();
  const ib = t.admin.inbox;
  const statuses: StatusOption<LeadStatus>[] = ORDER.map((s) => ({
    value: s,
    label: ib.leadStatuses[s],
    tone: TONES[s],
  }));
  const requirements = Object.entries(lead.requirements ?? {}).filter(([, v]) => stringify(v));

  return (
    <InboxCard
      id={lead.id}
      customerName={lead.customer_name}
      customerPhone={lead.customer_phone}
      createdAt={lead.created_at}
      status={lead.status}
      statuses={statuses}
      ownerNotes={lead.owner_notes}
      notesPlaceholder={ib.leadNotesPlaceholder}
      whatsappGreeting={interpolate(t.admin.common.whatsappGreeting, { name: lead.customer_name })}
      conversation={conversation}
      hasConversation={Boolean(lead.conversation_id)}
      action={updateLeadAction}
    >
      <p className="font-medium">{lead.intent}</p>
      {requirements.length > 0 && (
        <dl className="flex flex-wrap gap-1.5">
          {requirements.map(([k, v]) => (
            <div key={k} className="rounded-lg bg-muted px-2 py-0.5 text-[13px]">
              <dt className="inline text-muted-foreground">{k}: </dt>
              <dd className="inline">{stringify(v)}</dd>
            </div>
          ))}
        </dl>
      )}
      {lead.notes && <p className="text-muted-foreground">{lead.notes}</p>}
    </InboxCard>
  );
}
