"use client";

import { useState, useEffect, useRef } from "react";
import { useFormState } from "react-dom";
import { ChevronDown, ChevronUp, Loader2, MessageSquare } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { PhoneLinks } from "./PhoneLinks";
import { TranscriptDialog } from "./TranscriptDialog";
import { updateLeadAction, type UpdateState } from "./actions";
import type { Conversation, Lead, LeadStatus } from "@/ports/types";

interface Props {
  lead: Lead;
  /** Pre-fetched conversation, or null if none. */
  conversation: Conversation | null;
}

const STATUSES: { value: LeadStatus; label: string; tone: string }[] = [
  { value: "new", label: "New", tone: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "contacted", label: "Contacted", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  {
    value: "qualified",
    label: "Qualified",
    tone: "bg-violet-50 text-violet-700 border-violet-200",
  },
  { value: "won", label: "Won", tone: "bg-green-50 text-green-700 border-green-200" },
  { value: "lost", label: "Lost", tone: "bg-gray-100 text-gray-600 border-gray-200" },
];

function statusTone(s: LeadStatus): string {
  return STATUSES.find((x) => x.value === s)?.tone ?? "bg-gray-100";
}

const INITIAL_STATE: UpdateState = { error: null, message: null };

export function LeadCard({ lead, conversation }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [notes, setNotes] = useState(lead.owner_notes ?? "");
  const [pending, setPending] = useState(false);
  const [state, formAction] = useFormState<UpdateState, FormData>(updateLeadAction, INITIAL_STATE);

  const lastResponseRef = useRef(state);
  useEffect(() => {
    if (state !== lastResponseRef.current) {
      setPending(false);
      lastResponseRef.current = state;
    }
  }, [state]);

  function submitChange(nextStatus: LeadStatus | null, nextNotes: string | null) {
    const fd = new FormData();
    fd.set(
      "payload",
      JSON.stringify({
        id: lead.id,
        status: nextStatus ?? lead.status,
        notes: nextNotes ?? notes,
      }),
    );
    setPending(true);
    formAction(fd);
  }

  const formattedDate = new Date(lead.created_at).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="rounded-md border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-medium text-gray-900">{lead.customer_name}</h3>
            <span
              className={`rounded-full border px-2 py-0.5 text-xs font-medium ${statusTone(lead.status)}`}
            >
              {STATUSES.find((s) => s.value === lead.status)?.label ?? lead.status}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-700">{lead.intent}</p>
          <p className="mt-1 text-xs text-gray-500">{formattedDate}</p>
        </div>
      </div>

      <div className="mt-3">
        <PhoneLinks phone={lead.customer_phone} customerName={lead.customer_name} />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <Select
          value={lead.status}
          onValueChange={(v) => submitChange(v as LeadStatus, null)}
          disabled={pending}
        >
          <SelectTrigger className="w-full max-w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex flex-wrap gap-2">
          {lead.conversation_id && (
            <Button variant="outline" size="sm" onClick={() => setTranscriptOpen(true)}>
              <MessageSquare className="mr-1 h-4 w-4" />
              Transcript
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setExpanded((v) => !v)}>
            {expanded ? (
              <>
                <ChevronUp className="mr-1 h-4 w-4" /> Hide notes
              </>
            ) : (
              <>
                <ChevronDown className="mr-1 h-4 w-4" /> Notes
              </>
            )}
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 space-y-2 border-t pt-3">
          <Textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Owner notes — not visible to customer"
          />
          <Button size="sm" onClick={() => submitChange(null, notes)} disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> Saving…
              </>
            ) : (
              "Save notes"
            )}
          </Button>
        </div>
      )}

      {state.message && <p className="mt-2 text-xs text-green-700">{state.message}</p>}
      {state.error && <p className="mt-2 text-xs text-red-700">{state.error}</p>}

      <TranscriptDialog
        open={transcriptOpen}
        onOpenChange={setTranscriptOpen}
        conversation={conversation}
        customerName={lead.customer_name}
      />
    </div>
  );
}
