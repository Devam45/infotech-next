"use client";

/** A message the copilot drafted. The owner edits it here and sends it from their own WhatsApp. */

import { useId, useState } from "react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { Textarea } from "@/components/ui/textarea";
import type { WhatsappDraft } from "@/core/copilot/copilot-agent";
import { PhoneLinks } from "../inbox/PhoneLinks";

export function WhatsappDraftCard({ draft }: { draft: WhatsappDraft }) {
  const { t } = useI18n();
  const c = t.admin.copilot.draft;
  const id = useId();
  const [message, setMessage] = useState(draft.ready ? draft.message : "");
  if (!draft.ready) return null;

  return (
    <div className="w-full border bg-card p-4">
      <label htmlFor={id} className="text-sm font-semibold">
        {interpolate(c.title, { name: draft.customer_name })}
      </label>
      <Textarea
        id={id}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={5}
        className="mt-2 text-sm"
      />
      {!draft.checked && (
        <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          {c.unchecked}
        </p>
      )}
      <p className="my-3 text-[13px] text-muted-foreground">{c.note}</p>
      <PhoneLinks phone={draft.phone} greeting={message} />
    </div>
  );
}
