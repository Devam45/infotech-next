"use client";

/**
 * A reply to this customer, written by AI from the request, for the owner to
 * read, change and send from their own WhatsApp. Opened from an alert or the
 * email, it starts by itself.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import type { WhatsappDraft } from "@/core/copilot/copilot-agent";
import { WhatsappDraftCard } from "../copilot/WhatsappDraftCard";
import { draftReplyAction } from "./reply-actions";

export function ReadyReply({
  record,
  id,
  start,
}: {
  record: "lead" | "ticket";
  id: string;
  start: boolean;
}) {
  const { t } = useI18n();
  const r = t.admin.inbox.reply;
  const [busy, setBusy] = useState(start);
  const [draft, setDraft] = useState<WhatsappDraft | null>(null);

  const write = useCallback(async () => {
    setBusy(true);
    setDraft(await draftReplyAction({ record, id }).catch(() => ({ ready: false }) as const));
    setBusy(false);
  }, [record, id]);

  const started = useRef(false);
  useEffect(() => {
    if (!start || started.current) return;
    started.current = true;
    void write();
  }, [start, write]);

  if (draft?.ready) return <WhatsappDraftCard draft={draft} />;
  return (
    <div>
      <Button variant="outline" className="h-11" disabled={busy} onClick={() => void write()}>
        {busy ? (
          <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <PenLine className="mr-1 h-4 w-4" aria-hidden="true" />
        )}
        {busy ? r.writing : r.write}
      </Button>
      {draft && !busy && (
        <p role="alert" className="mt-2 text-[13px] text-danger">
          {r.failed}
        </p>
      )}
    </div>
  );
}
