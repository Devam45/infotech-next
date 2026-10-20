"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Markdown } from "@/components/public/chat/Markdown";
import { useI18n } from "@/i18n/client";
import { LOCALE_META, isLocale } from "@/i18n/config";
import { formatDateTime, interpolate } from "@/i18n/format";
import { isStoredMessage } from "@/core/services/ConversationService";
import type { Conversation } from "@/ports/types";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversation: Conversation | null;
  customerName: string;
}

/** Read-only view of an assistant conversation, including agent actions. */
export function TranscriptDialog({ open, onOpenChange, conversation, customerName }: Props) {
  const { t, locale } = useI18n();
  const tr = t.admin.transcripts;
  const lang = conversation?.language ?? "en";
  const messages = (conversation?.messages ?? []).filter(isStoredMessage);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-2xl gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-border px-6 py-4 text-left">
          <DialogTitle>
            {t.admin.common.transcript} — {customerName}
          </DialogTitle>
          <DialogDescription>
            {conversation
              ? `${interpolate(tr.messages, { count: messages.length })} · ${interpolate(
                  tr.language,
                  {
                    language: isLocale(lang) ? LOCALE_META[lang].nativeName : lang,
                  },
                )}`
              : tr.loading}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[62vh] space-y-4 overflow-y-auto bg-muted/30 px-6 py-5" lang={lang}>
          {!conversation ? (
            <p className="text-center text-sm text-muted-foreground">{tr.loading}</p>
          ) : messages.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground">{tr.noMessages}</p>
          ) : (
            messages.map((m, i) => {
              const isUser = m.role === "user";
              return (
                <div
                  key={i}
                  className={cn("flex flex-col gap-1", isUser ? "items-end" : "items-start")}
                >
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {isUser ? customerName : tr.assistant}
                    {m.timestamp && ` · ${formatDateTime(m.timestamp, locale, { withTime: true })}`}
                  </span>
                  {m.tools && m.tools.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {m.tools.map((tool) => (
                        <span
                          key={tool}
                          className="rounded-full bg-brand-accent/10 px-2 py-0.5 text-[10px] font-semibold text-brand-accent"
                        >
                          {tr.tools[tool] ?? tool}
                        </span>
                      ))}
                    </div>
                  )}
                  {m.content && (
                    <div
                      className={cn(
                        "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
                        isUser
                          ? "whitespace-pre-wrap rounded-br-md bg-brand text-white"
                          : "rounded-bl-md border border-border bg-card",
                      )}
                    >
                      {isUser ? m.content : <Markdown text={m.content} />}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <p className="border-t border-border px-6 py-3 text-xs text-muted-foreground">
          {tr.footer}
        </p>
      </DialogContent>
    </Dialog>
  );
}
