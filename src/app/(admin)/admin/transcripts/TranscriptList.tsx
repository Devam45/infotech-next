"use client";

import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { LOCALE_META, isLocale } from "@/i18n/config";
import { formatRelative, interpolate } from "@/i18n/format";
import { isStoredMessage } from "@/core/services/ConversationService";
import type { Conversation } from "@/ports/types";
import { TranscriptDialog } from "../inbox/TranscriptDialog";

export function TranscriptList({ conversations }: { conversations: Conversation[] }) {
  const { t, locale } = useI18n();
  const tr = t.admin.transcripts;
  const [openId, setOpenId] = useState<string | null>(null);
  const open = conversations.find((c) => c.id === openId) ?? null;

  return (
    <>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        {conversations.map((c) => {
          const messages = c.messages.filter(isStoredMessage);
          const firstQuestion = messages.find((m) => m.role === "user")?.content ?? "";
          const name = c.customer_name ?? tr.anonymous;
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setOpenId(c.id)}
                className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/60"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand dark:text-brand-light">
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{name}</span>
                    {c.detected_intent && c.detected_intent !== "unknown" && (
                      <span className="rounded-full bg-brand-accent/10 px-2 py-0.5 text-[11px] font-semibold text-brand-accent">
                        {tr.intents[c.detected_intent] ?? c.detected_intent}
                      </span>
                    )}
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                      {isLocale(c.language) ? LOCALE_META[c.language].nativeName : c.language}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                    {firstQuestion}
                  </span>
                </span>
                <span className="shrink-0 text-right text-xs text-muted-foreground">
                  <span className="block">{formatRelative(c.updated_at, locale)}</span>
                  <span className="block">
                    {interpolate(tr.messages, { count: messages.length })}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <TranscriptDialog
        open={open !== null}
        onOpenChange={(v) => !v && setOpenId(null)}
        conversation={open}
        customerName={open?.customer_name ?? tr.anonymous}
      />
    </>
  );
}
