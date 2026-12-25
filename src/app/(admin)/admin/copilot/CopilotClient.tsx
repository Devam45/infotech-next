"use client";

/**
 * Owner copilot chat. The owner writes (or dictates, via the phone
 * keyboard) what changed; the agent answers and produces approval cards.
 */

import "@/lib/zod-jitless";
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ArrowUp, Loader2, Square } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { Markdown } from "@/components/public/chat/Markdown";
import { cn } from "@/lib/utils";
import type { ProposalOutcome, ProposalView } from "@/core/copilot/CopilotService";
import type { WhatsappDraft } from "@/core/copilot/copilot-agent";
import { ProposalCard } from "./ProposalCard";
import { WhatsappDraftCard } from "./WhatsappDraftCard";

type Part = UIMessage["parts"][number];
interface ToolPart {
  type: string;
  toolCallId: string;
  state: string;
  output?: unknown;
}

/** Keeps the conversation while the owner visits other admin pages (this tab only). */
const STORAGE_KEY = "iss_copilot_chat";

function isTool(part: Part): part is Part & ToolPart {
  return part.type.startsWith("tool-");
}

export function CopilotClient({ pending }: { pending: ProposalView[] }) {
  const { t } = useI18n();
  const c = t.admin.copilot;
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const transport = useMemo(() => new DefaultChatTransport({ api: "/api/admin/copilot" }), []);
  const { messages, setMessages, sendMessage, status, stop, error } = useChat({ transport });
  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) setMessages(JSON.parse(saved) as UIMessage[]);
    } catch {
      // Storage unavailable or corrupt: start a fresh conversation.
    }
  }, [setMessages]);

  useEffect(() => {
    if (busy || messages.length === 0) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Storage full or blocked: the chat still works, it just won't be restored.
    }
  }, [messages, busy]);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    void sendMessage({ text: trimmed });
    setInput("");
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  return (
    <div className="space-y-5">
      {pending.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold">{c.pending.title}</h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {pending.map((p) => (
              <ProposalCard key={p.actionId} view={p} />
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-line/70 bg-card shadow-soft">
        <div
          className="flex max-h-[60vh] min-h-[16rem] flex-col gap-4 overflow-y-auto p-4"
          aria-live="polite"
        >
          {messages.length === 0 ? (
            <div className="m-auto max-w-md text-center">
              <p className="text-sm text-muted-foreground">{c.note}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {c.examples.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => send(ex)}
                    className="border border-border bg-background px-3 py-1.5 text-[13px] transition-colors hover:border-brand/50 hover:text-brand"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "flex flex-col gap-2",
                  m.role === "user" ? "items-end" : "items-start",
                )}
              >
                {m.parts.map((part, i) => {
                  if (part.type === "text") {
                    if (!part.text.trim()) return null;
                    return m.role === "user" ? (
                      <div
                        key={i}
                        className="max-w-[85%] whitespace-pre-wrap rounded-br-md bg-brand px-4 py-2 text-sm text-brand-ink"
                      >
                        {part.text}
                      </div>
                    ) : (
                      <div
                        key={i}
                        className="max-w-[92%] rounded-bl-md border border-border bg-background px-4 py-2 text-sm"
                      >
                        <Markdown text={part.text} />
                      </div>
                    );
                  }
                  if (!isTool(part)) return null;
                  const name = part.type.slice(5);
                  if (name.startsWith("propose_")) {
                    if (part.state !== "output-available") {
                      return (
                        <p
                          key={part.toolCallId}
                          className="flex items-center gap-2 text-[13px] text-muted-foreground"
                        >
                          <Loader2 className="h-3 w-3 animate-spin" /> {c.working}
                        </p>
                      );
                    }
                    const out = part.output as ProposalOutcome;
                    return out.proposed ? (
                      <ProposalCard key={part.toolCallId} view={out} />
                    ) : (
                      <p key={part.toolCallId} className="text-[13px] text-danger">
                        {interpolate(c.notProposed, { error: out.error })}
                      </p>
                    );
                  }
                  if (name === "draft_whatsapp" && part.state === "output-available") {
                    return (
                      <WhatsappDraftCard
                        key={part.toolCallId}
                        draft={part.output as WhatsappDraft}
                      />
                    );
                  }
                  if (
                    name in c.tools &&
                    part.state !== "output-available" &&
                    part.state !== "output-error"
                  ) {
                    return (
                      <p
                        key={part.toolCallId}
                        className="flex items-center gap-2 text-[13px] text-muted-foreground"
                      >
                        <Loader2 className="h-3 w-3 animate-spin" />{" "}
                        {c.tools[name as keyof typeof c.tools]}
                      </p>
                    );
                  }
                  return null;
                })}
              </div>
            ))
          )}
          {error && <p className="text-[13px] text-danger">{c.error}</p>}
        </div>

        <form onSubmit={onSubmit} className="flex items-end gap-2 border-t border-border p-3">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            maxLength={2000}
            placeholder={c.placeholder}
            aria-label={c.inputLabel}
            className="max-h-32 min-h-[40px] flex-1 resize-none border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {busy ? (
            <button
              type="button"
              onClick={() => void stop()}
              aria-label={c.stop}
              className="flex h-10 w-10 items-center justify-center bg-muted text-foreground"
            >
              <Square className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="submit"
              aria-label={c.send}
              disabled={!input.trim()}
              className="flex h-10 w-10 items-center justify-center bg-primary text-primary-foreground disabled:opacity-40"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
        </form>
      </section>
    </div>
  );
}
