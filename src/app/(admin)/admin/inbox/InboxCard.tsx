"use client";

/**
 * Shared card chrome for inbox leads and tickets: status select, private
 * notes, transcript viewer, and tap-to-call / WhatsApp links.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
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
import { useI18n } from "@/i18n/client";
import { formatDateTime } from "@/i18n/format";
import type { Conversation } from "@/ports/types";
import { cn } from "@/lib/utils";
import { PhoneLinks } from "./PhoneLinks";
import { TranscriptDialog } from "./TranscriptDialog";
import type { UpdateState } from "./actions";

export interface StatusOption<S extends string> {
  value: S;
  label: string;
  tone: string;
}

interface Props<S extends string> {
  id: string;
  customerName: string;
  customerPhone: string;
  createdAt: string;
  status: S;
  statuses: StatusOption<S>[];
  ownerNotes: string | null;
  notesPlaceholder: string;
  whatsappGreeting: string;
  conversation: Conversation | null;
  hasConversation: boolean;
  badges?: ReactNode;
  children: ReactNode;
  action: (state: UpdateState, formData: FormData) => Promise<UpdateState>;
}

const INITIAL_STATE: UpdateState = { error: null, message: null };

export function InboxCard<S extends string>(props: Props<S>) {
  const { t, locale } = useI18n();
  const c = t.admin.common;
  const [expanded, setExpanded] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [notes, setNotes] = useState(props.ownerNotes ?? "");
  const [pending, setPending] = useState(false);
  const [state, formAction] = useFormState<UpdateState, FormData>(props.action, INITIAL_STATE);

  const last = useRef(state);
  useEffect(() => {
    if (state !== last.current) {
      setPending(false);
      last.current = state;
    }
  }, [state]);

  function submit(nextStatus: S | null, nextNotes: string | null) {
    const fd = new FormData();
    fd.set(
      "payload",
      JSON.stringify({
        id: props.id,
        status: nextStatus ?? props.status,
        notes: nextNotes ?? notes,
      }),
    );
    setPending(true);
    formAction(fd);
  }

  const current = props.statuses.find((s) => s.value === props.status);

  return (
    <article className="rounded-2xl border border-line/70 bg-card p-4 shadow-soft transition-colors sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="truncate font-semibold">{props.customerName}</h2>
        <span
          className={cn("rounded-full border px-2 py-0.5 text-[13px] font-medium", current?.tone)}
        >
          {current?.label ?? props.status}
        </span>
        {props.badges}
        <span className="ml-auto text-[13px] text-muted-foreground">
          {formatDateTime(props.createdAt, locale, { withTime: true })}
        </span>
      </div>

      <div className="mt-2 space-y-1 text-sm">{props.children}</div>

      <div className="mt-3">
        <PhoneLinks phone={props.customerPhone} greeting={props.whatsappGreeting} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <Select value={props.status} onValueChange={(v) => submit(v as S, null)} disabled={pending}>
          <SelectTrigger className="w-full max-w-[190px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {props.statuses.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex flex-wrap gap-2">
          {props.hasConversation && (
            <Button variant="outline" size="sm" onClick={() => setTranscriptOpen(true)}>
              <MessageSquare className="mr-1 h-4 w-4" aria-hidden="true" />
              {c.transcript}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
          >
            {expanded ? (
              <ChevronUp className="mr-1 h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="mr-1 h-4 w-4" aria-hidden="true" />
            )}
            {expanded ? c.hideNotes : c.notes}
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 space-y-2">
          <Textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={props.notesPlaceholder}
          />
          <Button size="sm" onClick={() => submit(null, notes)} disabled={pending}>
            {pending && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {pending ? c.saving : c.saveNotes}
          </Button>
        </div>
      )}

      {state.message && (
        <p role="status" className="mt-2 text-[13px] text-emerald-700 dark:text-emerald-400">
          {state.message}
        </p>
      )}
      {state.error && (
        <p role="alert" className="mt-2 text-[13px] text-red-700 dark:text-red-400">
          {state.error}
        </p>
      )}

      <TranscriptDialog
        open={transcriptOpen}
        onOpenChange={setTranscriptOpen}
        conversation={props.conversation}
        customerName={props.customerName}
      />
    </article>
  );
}
