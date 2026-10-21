"use client";

/**
 * ChatDialog — the AI assistant panel.
 *
 * Anchored bottom-right on desktop, full-screen sheet on mobile. Built on
 * the Radix dialog primitive for focus trapping, Escape-to-close and
 * screen-reader semantics.
 *
 * Wire format: useChat → POST /api/chat with { id: sessionId, messages,
 * locale }. The server links the session to a conversation row, runs the
 * agent, streams text + tool parts, and saves the transcript at the end.
 */

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  AlertCircle,
  ArrowUp,
  MessageCircle,
  Mic,
  RotateCcw,
  RotateCw,
  Sparkles,
  Square,
  X,
} from "lucide-react";

import { useI18n } from "@/i18n/client";
import { LOCALE_META } from "@/i18n/config";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatSession } from "@/hooks/use-chat-session";
import { useSpeechInput } from "@/hooks/use-speech-input";
import { whatsappUrl } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { ChatMessage, canRateMessage } from "./ChatMessage";
import { useChatController } from "./ChatProvider";

export function ChatDialog() {
  const { isOpen, closeChat } = useChatController();
  const session = useChatSession();

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={(open) => !open && closeChat()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/30 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 sm:bg-transparent sm:backdrop-blur-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          data-analytics-surface="chat"
          className={cn(
            "fixed z-50 flex flex-col overflow-hidden bg-white shadow-2xl outline-none dark:bg-slate-900",
            "inset-0 sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[min(680px,calc(100vh-8rem))] sm:w-[420px] sm:rounded-3xl",
            "sm:border sm:border-slate-200/80 sm:shadow-brand/20 dark:sm:border-slate-700/80",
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

  useEffect(() => {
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

  const last = messages[messages.length - 1];
  const showThinking = status === "submitted" || (isBusy && last?.role === "user");

  return (
    <>
      {/* Header */}
      <div className="relative flex items-center gap-3 overflow-hidden border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-brand/10 via-brand-accent/10 to-transparent"
        />
        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
          <Image src="/logo-iss.png" alt="" width={28} height={28} className="h-6 w-auto" />
          <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900" />
        </div>
        <div className="relative min-w-0 flex-1">
          <DialogPrimitive.Title className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
            {t.chat.title}
            <Sparkles className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
          </DialogPrimitive.Title>
          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400" aria-live="polite">
            {isBusy ? t.chat.statusBusy : t.chat.statusIdle}
          </p>
        </div>
        {messages.length > 0 && !isBusy && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t.chat.newChatConfirm)) session.reset();
            }}
            className="relative rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label={t.chat.newChat}
            title={t.chat.newChat}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={closeChat}
          className="relative rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
          aria-label={t.common.close}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto bg-gradient-to-b from-slate-50/60 to-white px-4 py-5 dark:from-slate-950/40 dark:to-slate-900"
        data-testid="chat-messages"
        aria-live="polite"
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
                showFeedback={canRateMessage(
                  m as UIMessage,
                  isBusy && i === messages.length - 1,
                )}
              />
            ))}
            <AnimatePresence>{showThinking && <ThinkingDots key="thinking" />}</AnimatePresence>
          </div>
        )}
      </div>

      {/* Error banner */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div
              role="alert"
              className="flex items-center gap-2 border-t border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{describeError(error, t.chat.errors)}</span>
              <button
                type="button"
                onClick={() => void regenerate()}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium hover:bg-rose-100 dark:hover:bg-rose-900/40"
              >
                <RotateCw className="h-3 w-3" aria-hidden="true" /> {t.common.retry}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Composer */}
      <div className="border-t border-slate-100 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 pl-3 transition-colors focus-within:border-brand/50 focus-within:ring-2 focus-within:ring-brand/15 dark:border-slate-700 dark:bg-slate-800/60">
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={speech.listening ? t.chat.voice.listening : t.chat.placeholder}
            rows={1}
            maxLength={2000}
            aria-label={t.chat.inputLabel}
            className="max-h-32 min-h-[36px] flex-1 resize-none bg-transparent py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          />
          {speech.supported && !isBusy && (
            <button
              type="button"
              onClick={speech.listening ? speech.stop : speech.start}
              data-track={speech.listening ? undefined : "voice_input_used"}
              aria-label={speech.listening ? t.chat.voice.stop : t.chat.voice.start}
              aria-pressed={speech.listening}
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                speech.listening
                  ? "animate-pulse bg-rose-500 text-white"
                  : "text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:hover:bg-slate-700 dark:hover:text-white",
              )}
            >
              <Mic className="h-4 w-4" />
            </button>
          )}
          {isBusy ? (
            <button
              type="button"
              onClick={() => void stop()}
              aria-label={t.chat.stop}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition-transform hover:scale-105 dark:bg-white dark:text-slate-900"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => send(text)}
              disabled={!text.trim()}
              aria-label={t.chat.send}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-light text-white shadow-md shadow-brand/30 transition-all hover:scale-105 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none dark:disabled:from-slate-700 dark:disabled:to-slate-700"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[10px] text-slate-400 dark:text-slate-500">
          <span>{interpolate(t.chat.disclaimer, { owner })}</span>
          <a
            href={whatsappUrl(shop.phone_mobile, t.wa.general)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 font-medium text-emerald-600 hover:underline dark:text-emerald-400"
          >
            <MessageCircle className="h-3 w-3" aria-hidden="true" />
            {interpolate(t.chat.footerWhatsapp, { owner })}
          </a>
        </div>
        {/* Consent notice at the point of collection (DPDP); its version is stored
            with each lead/ticket (core/domain/consent.ts). */}
        <p className="mt-1 px-1 text-[10px] text-slate-400 dark:text-slate-500">
          {interpolate(t.chat.consentNotice, { owner })}{" "}
          <Link href="/privacy" className="underline hover:text-slate-600 dark:hover:text-slate-300">
            {t.chat.privacyLink}
          </Link>
        </p>
      </div>
    </>
  );
}

function Welcome({ owner, onPick }: { owner: string; onPick: (text: string) => void }) {
  const { t } = useI18n();
  const shop = useShop();
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex h-full flex-col justify-center"
    >
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-brand-accent shadow-lg shadow-brand/30">
        <Sparkles className="h-7 w-7 text-white" aria-hidden="true" />
      </div>
      <p className="text-center text-base font-semibold text-slate-900 dark:text-white">
        {interpolate(t.chat.greetingTitle, { shortName: shop.short_name })}
      </p>
      <p className="mx-auto mt-1.5 max-w-[300px] text-center text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        {interpolate(t.chat.greetingBody, { owner })}
      </p>
      <div className="mt-6 grid grid-cols-1 gap-2">
        {t.chat.suggestions.map((s, i) => (
          <motion.button
            key={s}
            type="button"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            onClick={() => onPick(s)}
            data-track="suggestion_clicked"
            className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-left text-xs text-slate-700 transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-sm dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
          >
            {s}
            <ArrowUp className="h-3.5 w-3.5 rotate-45 text-slate-400 transition-colors group-hover:text-brand" aria-hidden="true" />
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}

function ThinkingDots() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-md border border-slate-200/80 bg-white px-4 py-3 shadow-sm dark:border-slate-700/80 dark:bg-slate-800"
    >
      {[0, 0.15, 0.3].map((delay) => (
        <motion.span
          key={delay}
          className="h-1.5 w-1.5 rounded-full bg-brand-accent"
          animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.9, repeat: Infinity, delay }}
        />
      ))}
    </motion.div>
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
