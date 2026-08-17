"use client";

/**
 * ChatDialog — the AI chat panel (INF-078 + INF-079).
 *
 * Session persistence (INF-079):
 *   - sessionId in localStorage survives page refresh
 *   - Messages rehydrated via setMessages() AFTER useChat mounts
 *     (not via the initialMessages/messages option, which locks at mount time)
 *   - Background Supabase sync after each AI response
 *   - "Start a new conversation" link at the bottom of the message list
 *     for intentional session reset (clearly labelled, not a header icon)
 */

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useChat } from "@ai-sdk/react";
import type { UIMessage } from "ai";
import { AlertCircle, MessageCircle, RotateCw, Send, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useChatSession } from "@/hooks/use-chat-session";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface RenderableMessage {
  id: string;
  role: "user" | "assistant" | "system";
  parts?: ReadonlyArray<{ type: string; text?: string }>;
}

const SUGGESTED_PROMPTS = [
  "Suggest a laptop under ₹60,000",
  "My printer isn't working",
  "Are you open today?",
] as const;

export function ChatDialog({ open, onOpenChange }: Props) {
  const { sessionId, isRehydrated, rehydratedMessages, onMessagesUpdate, resetSession } =
    useChatSession();

  const { messages, sendMessage, status, error, regenerate, setMessages } = useChat({
    // No `messages` option here — we seed after mount via setMessages()
    // once the session hook has finished reading from localStorage.
    // Passing messages at construction locks in the empty array from
    // the initial render before localStorage is read (async useEffect).
    onFinish: () => {
      // onFinish fires after the full AI turn is committed.
      onMessagesUpdate(messages as unknown as UIMessage[]);
    },
  });

  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Guard so we only seed useChat once per session.
  const hasSeeded = useRef(false);

  const phone = process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "";
  const waUrl = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(
    "Hi, I have a question.",
  )}`;

  const isBusy = status === "streaming" || status === "submitted";
  const hasError = status === "error" && error !== undefined;

  // ── Seed useChat with rehydrated messages ─────────────────────────────────
  //
  // When rehydration completes AND we have messages to restore, call
  // setMessages() once. This is the correct pattern for seeding useChat
  // after mount — the messages option at construction is locked to the
  // initial render's value (which is always [] because localStorage is
  // read asynchronously).
  useEffect(() => {
    if (isRehydrated && rehydratedMessages.length > 0 && !hasSeeded.current) {
      hasSeeded.current = true;
      setMessages(rehydratedMessages);
    }
  }, [isRehydrated, rehydratedMessages, setMessages]);

  // Reset the seed guard when the session is reset so a new session
  // can also be seeded if needed.
  const handleReset = useCallback(() => {
    hasSeeded.current = false;
    resetSession(setMessages);
  }, [resetSession, setMessages]);

  const typedMessages = messages as unknown as RenderableMessage[];
  const lastMessage = typedMessages[typedMessages.length - 1];
  const showTypingIndicator = isBusy && (!lastMessage || lastMessage.role === "user");

  // Auto-scroll to bottom when messages arrive or stream.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, showTypingIndicator]);

  // Focus the composer when the dialog opens.
  useEffect(() => {
    if (open) {
      const t = setTimeout(() => textareaRef.current?.focus(), 200);
      return () => clearTimeout(t);
    }
  }, [open]);

  const sendText = useCallback(
    (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed || isBusy) return;
      sendMessage({ role: "user", parts: [{ type: "text", text: trimmed }] });
      setText("");
    },
    [isBusy, sendMessage],
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendText(text);
    }
  };

  // Show a skeleton while we're reading from localStorage (typically <10ms).
  // This prevents the flash of empty state before messages appear.
  const showSkeleton = !isRehydrated;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex flex-col overflow-hidden gap-0 p-0",
          "sm:max-w-[440px] h-[620px] max-h-[85vh]",
          "bg-white dark:bg-slate-900",
          "border-slate-200/70 dark:border-slate-800",
          "shadow-2xl shadow-brand/10",
        )}
      >
        {/* ---------- Header ---------- */}
        <DialogHeader className="border-b border-slate-100 dark:border-slate-800 p-4 space-y-0 text-left">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent/15 to-brand/15 ring-1 ring-brand-accent/30">
              <Image
                src="/logo-iss.png"
                alt="Infotech Systems"
                width={28}
                height={28}
                className="h-6 w-auto object-contain"
              />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="flex items-center gap-1.5 text-sm font-semibold leading-tight">
                <span>AI Assistant</span>
                <Sparkles className="h-3.5 w-3.5 text-brand-accent" />
              </DialogTitle>
              <StatusLine isBusy={isBusy} />
            </div>
          </div>
        </DialogHeader>

        {/* ---------- Messages ---------- */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-4 py-5 bg-gradient-to-b from-white to-slate-50/50 dark:from-slate-900 dark:to-slate-950"
          data-testid="chat-messages"
        >
          {showSkeleton ? (
            <RehydrationSkeleton />
          ) : typedMessages.length === 0 ? (
            <EmptyState onSuggestionClick={sendText} />
          ) : (
            <div className="flex flex-col gap-3">
              <AnimatePresence initial={false}>
                {typedMessages.map((m) => (
                  <MessageBubble key={m.id} message={m} />
                ))}
                {showTypingIndicator && <TypingBubble key="typing" />}
              </AnimatePresence>

              {/* New conversation link — only visible when there are messages
                  and the assistant is idle. Placed at the bottom of the scroll
                  area so it's clearly intentional (not an accidental tap). */}
              {!isBusy && typedMessages.length > 0 && (
                <div className="pt-2 pb-1 flex justify-center">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-[11px] text-muted-foreground hover:text-foreground transition-colors underline underline-offset-2 decoration-dotted"
                  >
                    Start a new conversation
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ---------- Error banner ---------- */}
        <AnimatePresence>
          {hasError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div
                className="flex items-center gap-2 border-t border-destructive/20 bg-destructive/5 px-4 py-2"
                role="alert"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
                <span className="flex-1 text-xs text-destructive">
                  {classifyError(error)}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => regenerate()}
                  className="h-7 px-2 text-xs"
                >
                  <RotateCw className="mr-1 h-3 w-3" /> Retry
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ---------- Composer ---------- */}
        <div className="border-t border-slate-100 dark:border-slate-800 p-3">
          <div className="relative flex items-end">
            <Textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message…"
              disabled={isBusy}
              rows={1}
              className={cn(
                "min-h-[44px] max-h-32 resize-none pr-12 py-3 leading-snug rounded-full",
                "border-slate-200 dark:border-slate-700",
                "focus-visible:ring-brand focus-visible:ring-offset-0",
                "bg-slate-50 dark:bg-slate-800/50",
              )}
              aria-label="Chat message"
            />
            <motion.button
              type="button"
              onClick={() => sendText(text)}
              disabled={!text.trim() || isBusy}
              aria-label="Send message"
              whileTap={{ scale: 0.9 }}
              className={cn(
                "absolute right-2 bottom-2 flex h-8 w-8 items-center justify-center rounded-full transition-all",
                text.trim() && !isBusy
                  ? "bg-brand text-white shadow-md shadow-brand/30 hover:shadow-lg hover:shadow-brand/40 dark:bg-brand-light dark:text-slate-900"
                  : "bg-slate-200 text-slate-400 dark:bg-slate-700 dark:text-slate-500 cursor-not-allowed",
              )}
            >
              <Send className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        </div>

        {/* ---------- WhatsApp fallback footer ---------- */}
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "flex items-center justify-center gap-1.5 border-t border-slate-100 dark:border-slate-800",
            "bg-slate-50/70 dark:bg-slate-800/40 px-4 py-2",
            "text-[11px] text-muted-foreground transition-colors",
            "hover:bg-green-50 hover:text-green-700 dark:hover:bg-green-950/30 dark:hover:text-green-400",
          )}
        >
          <MessageCircle className="h-3 w-3" />
          Or reach us on WhatsApp — Rahul replies within 5 minutes
        </a>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Sub-components
// ============================================================================

function StatusLine({ isBusy }: { isBusy: boolean }) {
  return (
    <div className="flex items-center gap-1.5 mt-0.5">
      <span className="relative flex h-1.5 w-1.5">
        <span
          className={cn(
            "absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping",
            isBusy ? "bg-amber-400" : "bg-emerald-400",
          )}
        />
        <span
          className={cn(
            "relative inline-flex h-1.5 w-1.5 rounded-full",
            isBusy ? "bg-amber-500" : "bg-emerald-500",
          )}
        />
      </span>
      <span className="text-[11px] text-muted-foreground">
        {isBusy ? "Thinking…" : "Online · Ask about laptops, repairs, more"}
      </span>
    </div>
  );
}

function EmptyState({
  onSuggestionClick,
}: {
  onSuggestionClick: (text: string) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex h-full flex-col items-center justify-center px-4 text-center"
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent/20 to-brand/10 ring-1 ring-brand-accent/30">
        <Sparkles className="h-5 w-5 text-brand-accent" />
      </div>
      <p className="mb-1.5 text-sm font-semibold text-foreground">
        Hi! I&apos;m your Infotech assistant.
      </p>
      <p className="mb-5 max-w-[240px] text-xs text-muted-foreground leading-relaxed">
        Ask about laptops, book a repair, or get quick answers about our shop.
      </p>
      <div className="flex w-full flex-col gap-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <motion.button
            key={prompt}
            type="button"
            onClick={() => onSuggestionClick(prompt)}
            whileTap={{ scale: 0.97 }}
            className={cn(
              "group flex w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-xs transition-all",
              "border-slate-200 bg-white hover:border-brand/40 hover:bg-brand/5 hover:shadow-sm",
              "dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-brand-light/40 dark:hover:bg-brand-light/5",
            )}
          >
            <span className="text-foreground">{prompt}</span>
            <Send className="h-3 w-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-70" />
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}

function RehydrationSkeleton() {
  return (
    <div
      className="flex flex-col gap-3 animate-pulse"
      aria-busy="true"
      aria-label="Loading conversation…"
    >
      <div className="flex items-end gap-2">
        <div className="h-7 w-7 shrink-0 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="h-12 w-48 rounded-3xl rounded-bl-md bg-slate-100 dark:bg-slate-800" />
      </div>
      <div className="flex justify-end">
        <div className="h-10 w-36 rounded-3xl rounded-br-md bg-slate-100 dark:bg-slate-800" />
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: RenderableMessage }) {
  if (message.role === "system") return null;
  const isUser = message.role === "user";

  const text = (message.parts ?? [])
    .filter(
      (p): p is { type: "text"; text: string } =>
        p.type === "text" && typeof p.text === "string",
    )
    .map((p) => p.text)
    .join(" ")
    .trim();

  const display = text || "…";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className={cn("flex w-full items-end gap-2", isUser && "justify-end")}
      data-testid={`chat-message-${message.role}`}
    >
      {!isUser && <AssistantAvatar />}
      <div
        className={cn(
          "max-w-[78%] whitespace-pre-wrap break-words rounded-3xl px-4 py-2.5 text-sm leading-relaxed",
          isUser
            ? "rounded-br-md bg-brand text-white dark:bg-brand-light dark:text-slate-900"
            : "rounded-bl-md border border-slate-200 bg-white text-foreground shadow-sm dark:border-slate-700 dark:bg-slate-800",
        )}
      >
        {display}
      </div>
    </motion.div>
  );
}

function TypingBubble() {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className="flex w-full items-end gap-2"
    >
      <AssistantAvatar />
      <div className="flex items-center gap-1 rounded-3xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        {[0, 0.15, 0.3].map((delay) => (
          <motion.span
            key={delay}
            className="inline-block h-1.5 w-1.5 rounded-full bg-brand/60 dark:bg-brand-light/70"
            animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1, repeat: Infinity, delay, ease: "easeInOut" }}
          />
        ))}
      </div>
    </motion.div>
  );
}

function AssistantAvatar() {
  return (
    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent/15 to-brand/15 ring-1 ring-brand-accent/30 mb-0.5">
      <Image
        src="/logo-iss.png"
        alt=""
        width={20}
        height={20}
        className="h-4 w-auto object-contain"
      />
    </div>
  );
}

function classifyError(err: Error): string {
  const msg = err.message.toLowerCase();
  if (msg.includes("429") || msg.includes("too many")) {
    return "You're chatting quickly! Please wait a moment before trying again.";
  }
  if (msg.includes("500") || msg.includes("unexpected")) {
    return "Something went wrong on our end. Try again in a moment.";
  }
  if (msg.includes("network") || msg.includes("fetch")) {
    return "Connection trouble. Check your internet and try again.";
  }
  return "Couldn't send that message. Try again in a moment.";
}