"use client";

/**
 * ChatDialog — the AI assistant panel, styled as the shop counter's slip.
 *
 * Anchored bottom-right on desktop, full-screen sheet on mobile. Built on
 * the Radix dialog primitive for focus trapping, Escape-to-close and
 * screen-reader semantics. Only finished answers are announced to screen
 * readers (not every streamed word).
 *
 * Wire format: useChat → POST /api/chat with { id: sessionId, messages,
 * locale }. The server links the session to a conversation row, runs the
 * agent, streams text + tool parts, and saves the transcript at the end.
 */

import "@/lib/zod-jitless";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, m } from "framer-motion";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  AlertCircle,
  ArrowUp,
  ArrowUpRight,
  MessageCircle,
  Mic,
  RotateCcw,
  RotateCw,
  Square,
  X,
} from "lucide-react";

import { useI18n } from "@/i18n/client";
import { LOCALE_META } from "@/i18n/config";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { OpenNowBadge } from "@/components/public/OpenNowBadge";
import { useChatSession } from "@/hooks/use-chat-session";
import { useSpeechInput } from "@/hooks/use-speech-input";
import { whatsappUrl } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { ChatMessage, canRateMessage } from "./ChatMessage";
import { useChatController } from "./ChatProvider";

/** Header buttons sit on the gradient, so they are white in both themes. */
const ICON_BUTTON =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/15 hover:text-white";

export function ChatDialog() {
  const { isOpen, closeChat } = useChatController();
  const session = useChatSession();
  const { renewIfIdle } = session;

  // A tab left open may be someone else's turn by now.
  useEffect(() => {
    if (isOpen) renewIfIdle();
  }, [isOpen, renewIfIdle]);

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={(open) => !open && closeChat()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 sm:bg-transparent" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          data-analytics-surface="chat"
          className={cn(
            "fixed z-50 flex flex-col overflow-hidden bg-paper outline-none",
            "inset-0 sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(720px,calc(100vh-3rem))] sm:w-[430px] sm:rounded-[1.75rem] sm:border sm:border-line/70 sm:shadow-lift",
            "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=open]:slide-in-from-bottom-4 data-[state=closed]:slide-out-to-bottom-4",
          )}
        >
          {/* Keyed by session so "new conversation" mounts a fresh chat. */}
          <ChatPanel key={session.sessionId} session={session} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** Plain text of a message (for the screen-reader announcement). */
function messageText(message: UIMessage | undefined): string {
  return (message?.parts ?? [])
    .map((p) => (p.type === "text" ? p.text : ""))
    .join(" ")
    .trim();
}

function ChatPanel({ session }: { session: ReturnType<typeof useChatSession> }) {
  const { t, locale } = useI18n();
  const shop = useShop();
  const { takePendingMessage, pendingVersion, closeChat } = useChatController();
  const owner = shop.owner_name.split(" ")[0] ?? shop.owner_name;

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat", body: () => ({ locale }) }),
    [locale],
  );

  const { messages, sendMessage, status, error, regenerate, stop, setMessages, clearError } =
    useChat({
      id: session.sessionId,
      messages: session.initialMessages,
      transport,
      onFinish: ({ messages: finished }) => session.persist(finished),
    });

  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const isBusy = status === "submitted" || status === "streaming";

  // Server-restored history (new device) — only if nothing was sent yet.
  useEffect(() => {
    if (session.serverMessages && messages.length === 0) setMessages(session.serverMessages);
  }, [session.serverMessages, messages.length, setMessages]);

  const send = useCallback(
    (raw: string) => {
      const value = raw.trim();
      if (!value || isBusy) return;
      clearError();
      void sendMessage({ text: value });
      setText("");
    },
    [isBusy, sendMessage, clearError],
  );

  // Messages queued by openChat("…") from elsewhere on the page.
  useEffect(() => {
    const queued = takePendingMessage();
    if (queued) send(queued);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run per queued message only
  }, [pendingVersion]);

  // Keep the newest content in view while streaming.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  // Focus the box only where there's a pointer and keyboard; on touch
  // screens the keyboard would cover the suggestions.
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const id = setTimeout(() => inputRef.current?.focus(), 150);
    return () => clearTimeout(id);
  }, []);

  const speech = useSpeechInput(LOCALE_META[locale].tag, setText);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(text);
    }
  };

  const last = messages[messages.length - 1] as UIMessage | undefined;
  const showThinking = status === "submitted" || (isBusy && last?.role === "user");
  const finishedAnswer = !isBusy && last?.role === "assistant" ? messageText(last) : "";

  return (
    <>
      {/* Header: the shop and its live hours on the brand gradient. */}
      <div className="bg-gradient-brand relative isolate shrink-0 overflow-hidden text-white">
      <div
        aria-hidden="true"
        className="absolute -right-10 -top-16 -z-10 h-40 w-40 rounded-full bg-white/20 blur-2xl"
      />
      <div className="flex items-center gap-3 px-4 pt-4">
        <span className="flex h-11 shrink-0 items-center rounded-xl bg-white px-1.5 shadow-soft">
          <Image src="/logo-iss.png" alt="" width={44} height={25} className="h-6 w-auto" />
        </span>
        <div className="min-w-0 flex-1">
          <DialogPrimitive.Title className="font-display text-lg font-bold leading-tight">
            {t.chat.title}
          </DialogPrimitive.Title>
          <p className="truncate text-[13px] text-white/80">
            {isBusy ? t.chat.statusBusy : t.chat.statusIdle}
          </p>
        </div>
        {messages.length > 0 && !isBusy && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t.chat.newChatConfirm)) session.reset();
            }}
            className={ICON_BUTTON}
            aria-label={t.chat.newChat}
            title={t.chat.newChat}
          >
            <RotateCcw className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        )}
        <button type="button" onClick={closeChat} className={ICON_BUTTON} aria-label={t.common.close}>
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="px-4 pb-4 pt-2">
        <OpenNowBadge className="h-8 bg-white text-[13px]" />
      </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto bg-sheet/50 px-4 py-5"
        data-testid="chat-messages"
        role="log"
        aria-live="off"
      >
        {messages.length === 0 ? (
          <Welcome owner={owner} onPick={send} />
        ) : (
          <div className="flex flex-col gap-4">
            {messages.map((m, i) => (
              <ChatMessage
                key={m.id}
                message={m as UIMessage}
                onAsk={send}
                showFeedback={canRateMessage(m as UIMessage, isBusy && i === messages.length - 1)}
              />
            ))}
            <AnimatePresence>{showThinking && <ThinkingDots key="thinking" />}</AnimatePresence>
          </div>
        )}
      </div>
      {/* Announce each finished answer once, not every streamed token. */}
      <p className="sr-only" aria-live="polite">
        {isBusy ? t.chat.statusBusy : finishedAnswer}
      </p>

      {/* Error banner */}
      <AnimatePresence>
        {error && (
          <m.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div
              role="alert"
              className="flex items-center gap-2 bg-paper px-4 py-2 text-[15px] text-danger"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{describeError(error, t.chat.errors)}</span>
              <button
                type="button"
                onClick={() => void regenerate()}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 font-semibold text-ink hover:bg-sheet"
              >
                <RotateCw className="h-4 w-4" aria-hidden="true" /> {t.common.retry}
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      {/* Composer */}
      <div className="border-t border-line/70 px-3 pb-3 pt-3">
        <div className="flex items-end gap-1.5 rounded-2xl border border-line bg-paper p-1.5 pl-3 shadow-soft transition-colors focus-within:border-brand">
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={speech.listening ? t.chat.voice.listening : t.chat.placeholder}
            rows={1}
            maxLength={2000}
            aria-label={t.chat.inputLabel}
            className="max-h-32 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-base text-ink outline-none placeholder:text-ink-soft focus-visible:outline-none"
          />
          {speech.supported && !isBusy && (
            <button
              type="button"
              onClick={speech.listening ? speech.stop : speech.start}
              data-track={speech.listening ? undefined : "voice_input_used"}
              aria-label={speech.listening ? t.chat.voice.stop : t.chat.voice.start}
              aria-pressed={speech.listening}
              className={cn(
                "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors",
                speech.listening ? "bg-danger text-paper" : "text-ink-soft hover:bg-sheet hover:text-ink",
              )}
            >
              <Mic className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          {isBusy ? (
            <button
              type="button"
              onClick={() => void stop()}
              aria-label={t.chat.stop}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink text-paper"
            >
              <Square className="h-4 w-4 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => send(text)}
              disabled={!text.trim()}
              aria-label={t.chat.send}
              className="bg-gradient-brand inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-glow transition-opacity disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
            >
              <ArrowUp className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="mt-2 px-1 text-[13px] leading-snug text-ink-soft">
          {interpolate(t.chat.disclaimer, { owner })}{" "}
          {/* Consent notice at the point of collection (DPDP); its version is
              stored with each lead/ticket (core/domain/consent.ts). */}
          {interpolate(t.chat.consentNotice, { owner })}{" "}
          <Link href="/privacy" className="font-medium text-ink underline underline-offset-2">
            {t.chat.privacyLink}
          </Link>
        </p>
        <a
          href={whatsappUrl(shop.phone_mobile, t.wa.general)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-[15px] font-semibold text-ok hover:underline"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {interpolate(t.chat.footerWhatsapp, { owner })}
        </a>
      </div>
    </>
  );
}

function Welcome({ owner, onPick }: { owner: string; onPick: (text: string) => void }) {
  const { t } = useI18n();
  const shop = useShop();
  return (
    <div className="flex min-h-full flex-col justify-end">
      <p className="font-display text-[1.75rem] font-extrabold leading-tight text-ink">
        {interpolate(t.chat.greetingTitle, { shortName: shop.short_name })}
      </p>
      <p className="mt-2 max-w-[34ch] text-[15px] leading-relaxed text-ink-soft">
        {interpolate(t.chat.greetingBody, { owner })}
      </p>
      <ul className="mt-6 flex flex-col gap-1.5">
        {t.chat.suggestions.map((s) => (
          <li key={s}>
            <button
              type="button"
              onClick={() => onPick(s)}
              data-track="suggestion_clicked"
              className="group flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-line/70 bg-paper px-4 text-left text-[15px] text-ink shadow-soft transition-[border-color,color,transform] duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:text-brand"
            >
              {s}
              <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ThinkingDots() {
  return (
    <m.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-md bg-paper px-4 py-3 shadow-soft"
    >
      {[0, 0.15, 0.3].map((delay) => (
        <m.span
          key={delay}
          className="h-1.5 w-1.5 rounded-full bg-brand"
          animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.9, repeat: Infinity, delay }}
        />
      ))}
    </m.div>
  );
}

function describeError(
  err: Error,
  labels: { rateLimited: string; server: string; network: string; generic: string },
): string {
  // Non-2xx responses surface their JSON body as the error message; the
  // API includes a machine-readable `code`.
  let code: string | undefined;
  let message: string | undefined;
  try {
    ({ code, message } = JSON.parse(err.message) as { code?: string; message?: string });
  } catch {
    // Not JSON — a network-level failure.
  }
  // Every model failed mid-reply: the server sends a localized
  // "please WhatsApp us at …" message.
  if (code === "agent_unavailable" && message) return message;
  if (code === "rate_limited") return labels.rateLimited;
  if (code === "server_error") return labels.server;
  if (!code && err.name === "TypeError") return labels.network;
  return labels.generic;
}
