"use client";

/**
 * Shared card chrome for inbox leads and tickets: status select (with
 * page-level Undo), private notes, transcript viewer, and tap-to-call /
 * WhatsApp links.
 */

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  useActionState,
  startTransition,
} from "react";
import { ChevronDown, ChevronUp, Loader2, MessageSquare, NotebookPen } from "lucide-react";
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
import { formatDateTime, interpolate } from "@/i18n/format";
import type { Conversation } from "@/ports/types";
import { cn } from "@/lib/utils";
import { PhoneLinks } from "./PhoneLinks";
import { ReadyReply } from "./ReadyReply";
import { TranscriptDialog } from "./TranscriptDialog";
import { useAnnounceChange } from "./UndoBar";
import type { UpdateState } from "./actions";

export interface StatusOption<S extends string> {
  value: S;
  label: string;
  tone: string;
}

interface Props<S extends string> {
  id: string;
  record: "lead" | "ticket";
  /** Opened from an alert: write the reply right away. */
  replyNow: boolean;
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
  const [state, formAction] = useActionState<UpdateState, FormData>(props.action, INITIAL_STATE);
  const announce = useAnnounceChange();

  const last = useRef(state);
  useEffect(() => {
    if (state !== last.current) {
      setPending(false);
      last.current = state;
    }
  }, [state]);

  const payload = (status: S, ownerNotes: string) => {
    const fd = new FormData();
    fd.set("payload", JSON.stringify({ id: props.id, status, notes: ownerNotes }));
    return fd;
  };

  function submit(nextStatus: S | null, nextNotes: string | null) {
    setPending(true);
    startTransition(() => formAction(payload(nextStatus ?? props.status, nextNotes ?? notes)));
  }

  function changeStatus(next: S) {
    const previous = props.status;
    const savedNotes = notes;
    submit(next, null);
    announce({
      text: interpolate(t.admin.inbox.statusChanged, {
        name: props.customerName,
        status: props.statuses.find((s) => s.value === next)?.label ?? next,
      }),
      undo: () => props.action(INITIAL_STATE, payload(previous, savedNotes)),
    });
  }

  const current = props.statuses.find((s) => s.value === props.status);

  return (
    // id: the dashboard links straight to this card (#item-<id>), which gets a ring.
    <article
      id={`item-${props.id}`}
      className="scroll-mt-24 rounded-2xl border border-line/70 bg-card p-4 shadow-soft transition-colors target:ring-2 target:ring-brand sm:p-5"
    >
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

      {!expanded && notes.trim() && (
        <p className="mt-2 flex gap-1.5 rounded-lg bg-muted px-2.5 py-1.5 text-[13px]">
          <NotebookPen
            className="mt-0.5 h-3.5 w-3.5 shrink-0"
            aria-label={t.admin.inbox.notesPreview}
          />
          <span className="line-clamp-2 whitespace-pre-line">{notes}</span>
        </p>
      )}

      <div className="mt-3 space-y-3">
        <PhoneLinks phone={props.customerPhone} greeting={props.whatsappGreeting} />
        <ReadyReply record={props.record} id={props.id} start={props.replyNow} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <Select value={props.status} onValueChange={(v) => changeStatus(v as S)} disabled={pending}>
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
        <p role="status" className="mt-2 text-[13px] text-ok">
          {state.message}
        </p>
      )}
      {state.error && (
        <p role="alert" className="mt-2 text-[13px] text-danger">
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
