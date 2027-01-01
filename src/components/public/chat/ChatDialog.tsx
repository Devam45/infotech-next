"use client";

/**
 * ChatDialog — the AI assistant panel.
 *
 * Bottom right on desktop, where it can grow to a wide reading column; the
 * whole screen on phones. Built on the Radix dialog primitive for focus
 * trapping, Escape-to-close and screen-reader semantics. Only finished
 * answers are announced to screen readers (not every streamed word).
 *
 * Wire format: useChat → POST /api/chat with { id: sessionId, messages,
 * locale }. The server links the session to a conversation row, runs the
 * agent, streams text + tool parts, and saves the transcript at the end.
 * A photo of a problem is put into words first (use-problem-photo.ts); the
 * small copy shown beside those words never leaves the tab.
 */

import "@/lib/zod-jitless";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, m } from "framer-motion";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Camera,
  Maximize2,
  MessageCircle,
  Mic,
  Minimize2,
  RotateCcw,
  RotateCw,
  Sparkles,
  Square,
  X,
} from "lucide-react";

import { useI18n } from "@/i18n/client";
import type { Dictionary } from "@/i18n/dictionaries";
import { LOCALE_META } from "@/i18n/config";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatSession } from "@/hooks/use-chat-session";
import { useSpeechInput } from "@/hooks/use-speech-input";
import { whatsappUrl } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { isStill } from "@/components/public/use-story";
import { HoldButton } from "@/components/public/ui/HoldButton";
import { ChatMessage, canRateMessage, messageText } from "./ChatMessage";
import { useChatController } from "./ChatProvider";
import { ChatWelcome } from "./ChatWelcome";
import { PhotoPick } from "./PhotoPick";
import { useProblemPhoto, type PhotoTrouble } from "./use-problem-photo";

/**
 * The conversation lives here and not in the panel: closing the window only
 * takes the panel away, so an answer goes on and the chat is still there
 * when the window opens again.
 */
export function ChatDialog() {
  const { isOpen, closeChat } = useChatController();
  const { locale } = useI18n();
  const { sessionId, initialMessages, serverMessages, persist, reset } = useChatSession();
  const [big, setBig] = useState(false);
  const [text, setText] = useState("");

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ body, id, messages, trigger, messageId }) => ({
          body: {
            ...body,
            id,
            // Notes for this window only, such as the small copy of a photo.
            messages: messages.map(({ metadata: _metadata, ...message }) => message),
            trigger,
            messageId,
            locale,
          },
        }),
      }),
    [locale],
  );
  const chat = useChat({ id: sessionId, messages: initialMessages, transport });
  const { messages, status, setMessages, sendMessage, clearError } = chat;
  const photo = useProblemPhoto((words, small) => {
    clearError();
    void sendMessage({ text: words, metadata: { photo: small } });
  });

  // On a phone the window covers everything, so also the page a link in it opens.
  const path = usePathname();
  const shownPath = useRef(path);
  useEffect(() => {
    if (shownPath.current === path) return;
    shownPath.current = path;
    if (window.innerWidth < 640) closeChat();
  }, [path, closeChat]);

  // Saved with each question and each finished answer, so a refresh keeps both.
  useEffect(() => {
    if (status !== "streaming" && messages.length > 0) persist(messages);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- not for every streamed word
  }, [status]);

  // Server-restored history — only if it knows more than this tab does.
  useEffect(() => {
    if (serverMessages) {
      setMessages((now) => (serverMessages.length > now.length ? serverMessages : now));
    }
  }, [serverMessages, setMessages]);

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={(open) => !open && closeChat()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={cn(
            "fixed inset-0 z-50 bg-coal/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            !big && "sm:bg-transparent",
          )}
        />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          data-analytics-surface="chat"
          className={cn(
            "fixed z-50 flex flex-col overflow-hidden bg-paper outline-none",
            "inset-0 sm:inset-auto sm:bottom-6 sm:right-6 sm:rounded-2xl sm:shadow-lift sm:ring-1 sm:ring-line",
            big
              ? "sm:h-[calc(100vh-3rem)] sm:w-[min(56rem,calc(100vw-3rem))]"
              : "sm:h-[min(48rem,calc(100vh-3rem))] sm:w-[30rem]",
            "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=closed]:slide-out-to-bottom-4 data-[state=open]:slide-in-from-bottom-4",
          )}
        >
          {/* Keyed by session so "new conversation" mounts a fresh chat. */}
          <ChatPanel
            key={sessionId}
            chat={chat}
            text={text}
            setText={setText}
            photo={photo}
            onReset={reset}
            big={big}
            onBig={() => setBig((was) => !was)}
          />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** Where every line of the window starts and ends, also when it is wide. */
const COLUMN = "mx-auto w-full max-w-[44rem] px-5";

function ChatPanel({
  chat,
  text,
  setText,
  photo: { photo, read, cancel: cancelPhoto },
  onReset,
  big,
  onBig,
}: {
  chat: ReturnType<typeof useChat>;
  /** What is typed but not sent yet. */
  text: string;
  setText: (text: string) => void;
  photo: ReturnType<typeof useProblemPhoto>;
  onReset: () => void;
  big: boolean;
  onBig: () => void;
}) {
  const { t, locale } = useI18n();
  const shop = useShop();
  const { takePendingMessage, takePendingPhoto, pendingVersion, closeChat, photos } =
    useChatController();
  const owner = shop.owner_name.split(" ")[0] ?? shop.owner_name;

  const { messages, sendMessage, status, error, regenerate, stop, clearError } = chat;

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const isBusy = status === "submitted" || status === "streaming";
  const reading = photo.state === "reading";
  const follow = useRef(true);
  const lastTop = useRef(0);
  const [away, setAway] = useState(false);

  const send = useCallback(
    (raw: string) => {
      const value = raw.trim();
      if (!value || isBusy || reading) return;
      clearError();
      cancelPhoto(); // a photo that failed: the visitor writes instead
      follow.current = true;
      void sendMessage({ text: value });
      setText("");
    },
    [isBusy, reading, sendMessage, clearError, cancelPhoto, setText],
  );

  const readPhoto = (file: File) => {
    follow.current = true;
    void read(file);
  };

  // Messages queued by openChat("…") from elsewhere on the page; one that
  // comes during an answer waits for its end.
  useEffect(() => {
    if (isBusy || reading) return;
    const queued = takePendingMessage();
    if (queued) send(queued);
    const queuedPhoto = takePendingPhoto();
    if (queuedPhoto) readPhoto(queuedPhoto);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run per queued message only
  }, [pendingVersion, isBusy, reading]);

  // Keep the newest words in view while they arrive, unless the reader has
  // scrolled up to read something again.
  const toLatest = useCallback(() => {
    follow.current = true;
    const el = scrollRef.current;
    el?.scrollTo({ top: el.scrollHeight, behavior: isStill() ? "instant" : "smooth" });
  }, []);
  useEffect(() => {
    if ((messages.length > 0 || photo.state !== "none") && follow.current) toLatest();
  }, [messages, status, photo, toLatest]);
  function onScroll() {
    const el = scrollRef.current!;
    const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    if (atEnd) follow.current = true;
    else if (el.scrollTop < lastTop.current) follow.current = false;
    lastTop.current = el.scrollTop;
    setAway(!follow.current);
  }

  // Focus the box only where there's a pointer and keyboard; on touch
  // screens the keyboard would cover the suggestions.
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const id = setTimeout(() => inputRef.current?.focus(), 150);
    return () => clearTimeout(id);
  }, []);

  // A started sentence: the cursor goes behind it.
  const started = useRef(false);
  const start = (sentence: string) => {
    started.current = true;
    setText(sentence);
  };
  useLayoutEffect(() => {
    if (!started.current) return;
    started.current = false;
    inputRef.current?.focus();
    inputRef.current?.setSelectionRange(text.length, text.length);
  }, [text]);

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
  const trouble = photo.state === "failed" ? describePhotoTrouble(photo.why, t.chat) : null;

  const empty = messages.length === 0 && photo.state === "none";

  return (
    <>
      {/* Over the picture at first, then a bar of its own. */}
      <div
        className={cn(
          "dark flex shrink-0 items-center gap-1 py-2.5 pl-5 pr-2.5 text-ink",
          empty ? "absolute inset-x-0 top-0 z-10" : "bg-stone",
        )}
      >
        <span className="flex h-10 shrink-0 items-center rounded-lg bg-white px-2">
          <Image src="/logo-iss.png" alt="" width={44} height={25} className="h-5 w-auto" />
        </span>
        <div className="min-w-0 flex-1 pl-2">
          <DialogPrimitive.Title className="truncate font-display text-lg leading-tight">
            {t.chat.title}
          </DialogPrimitive.Title>
          <p className="truncate text-sm leading-snug text-ink/80">
            {isBusy ? t.chat.statusBusy : t.chat.statusIdle}
          </p>
        </div>
        <button
          type="button"
          onClick={onBig}
          className="knob hidden transition-colors hover:bg-ink/10 sm:inline-grid"
          aria-label={big ? t.chat.shrink : t.chat.expand}
          title={big ? t.chat.shrink : t.chat.expand}
        >
          {big ? (
            <Minimize2 className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Maximize2 className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          onClick={closeChat}
          className="knob transition-colors hover:bg-ink/10"
          aria-label={t.common.close}
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Messages */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="h-full overflow-y-auto overscroll-contain"
          data-testid="chat-messages"
          role="log"
          aria-live="off"
        >
          {empty ? (
            <ChatWelcome
              owner={owner}
              onSend={send}
              onStart={start}
              onPhoto={photos ? readPhoto : undefined}
            />
          ) : (
            <div className={cn(COLUMN, "flex flex-col gap-6 pb-6 pt-5")}>
              {messages.map((m, i) => (
                <ChatMessage
                  key={m.id}
                  message={m as UIMessage}
                  onAsk={send}
                  newest={i === messages.length - 1}
                  question={messages.slice(0, i).findLast((one) => one.role === "user")}
                  streaming={isBusy && i === messages.length - 1}
                  showFeedback={canRateMessage(m as UIMessage, isBusy && i === messages.length - 1)}
                />
              ))}
              {showThinking && (
                <p className="flex items-center gap-2.5 text-ink-soft">
                  <Sparkles className="h-5 w-5 text-warm" aria-hidden="true" />
                  <span className="shimmer-text">{t.chat.statusBusy}</span>
                </p>
              )}
              {photo.state === "reading" && (
                <div className="flex flex-col items-end gap-2">
                  {photo.small && (
                    // eslint-disable-next-line @next/next/no-img-element -- the visitor's own photo, from this tab
                    <img
                      src={photo.small}
                      alt={t.chat.photo.alt}
                      className="max-h-56 max-w-[70%] rounded-2xl"
                    />
                  )}
                  <p className="flex w-full items-center gap-2.5 text-ink-soft">
                    <Sparkles className="h-5 w-5 text-warm" aria-hidden="true" />
                    <span className="shimmer-text">{t.chat.photo.reading}</span>
                    <button type="button" onClick={cancelPhoto} className="link ml-auto">
                      {t.common.cancel}
                    </button>
                  </p>
                </div>
              )}
              {trouble && (
                <div role="alert" className="rounded-xl bg-sheet px-4 pb-2 pt-3">
                  <p>{interpolate(trouble, { owner })}</p>
                  <div className="flex flex-wrap items-center gap-x-5">
                    <PhotoPick
                      label={t.chat.photo.another}
                      onPhoto={readPhoto}
                      className="link rounded text-aqua"
                    >
                      <Camera className="h-5 w-5" aria-hidden="true" />
                      {t.chat.photo.another}
                    </PhotoPick>
                    <button type="button" onClick={cancelPhoto} className="link text-ink-soft">
                      {t.common.close}
                    </button>
                  </div>
                </div>
              )}
              {!isBusy && messages.length > 0 && (
                <HoldButton
                  onConfirm={onReset}
                  question={t.chat.newChatConfirm}
                  className="btn mt-1 min-h-11 self-start px-3.5 text-[15px] text-ink-soft"
                >
                  <RotateCcw aria-hidden="true" />
                  {t.chat.newChatHold}
                </HoldButton>
              )}
            </div>
          )}
        </div>
        {away && !empty && (
          <button
            type="button"
            onClick={toLatest}
            aria-label={t.chat.toLatest}
            title={t.chat.toLatest}
            className="knob absolute bottom-3 left-1/2 -ml-[1.375rem] rounded-full bg-brand text-brand-ink shadow-lift"
          >
            <ArrowDown className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>
      {/* Announce each finished answer once, not every streamed token. */}
      <p className="sr-only" aria-live="polite">
        {reading ? t.chat.photo.reading : isBusy ? t.chat.statusBusy : finishedAnswer}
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
                className="btn btn-line min-h-11 px-3 text-[15px]"
              >
                <RotateCw aria-hidden="true" /> {t.common.retry}
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      {/* Composer */}
      <div className={cn(COLUMN, "shrink-0 px-4 pb-2 pt-2 sm:px-5")}>
        <div className="flex items-end gap-1 rounded-2xl bg-paper p-1.5 pl-4 shadow-[inset_0_0_0_1px_rgb(var(--input))] transition-shadow duration-150 focus-within:shadow-[inset_0_0_0_2px_rgb(var(--c-accent))] dark:bg-sheet">
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={speech.listening ? t.chat.voice.listening : t.chat.placeholder}
            rows={1}
            maxLength={2000}
            aria-label={t.chat.inputLabel}
            className="max-h-36 min-h-12 flex-1 resize-none bg-transparent py-3 text-[17px] leading-6 text-ink outline-none [field-sizing:content] placeholder:text-base placeholder:text-ink-soft focus-visible:outline-none"
          />
          {photos && !isBusy && !text && !reading && (
            <PhotoPick
              label={t.chat.photo.send}
              onPhoto={readPhoto}
              className="inline-grid h-12 w-11 shrink-0 place-items-center rounded-xl text-ink transition-colors hover:bg-sheet"
            >
              <Camera className="h-5 w-5" aria-hidden="true" />
            </PhotoPick>
          )}
          {speech.supported && !isBusy && (
            <button
              type="button"
              onClick={speech.listening ? speech.stop : speech.start}
              data-track={speech.listening ? undefined : "voice_input_used"}
              aria-label={speech.listening ? t.chat.voice.stop : t.chat.voice.start}
              aria-pressed={speech.listening}
              className={cn(
                "inline-grid h-12 w-12 shrink-0 place-items-center rounded-xl transition-colors",
                speech.listening ? "bg-danger text-paper" : "text-ink hover:bg-sheet",
              )}
            >
              {speech.listening ? (
                <span aria-hidden="true" className="flex h-5 items-center gap-[3px]">
                  {[0, 200, 90, 300].map((delay) => (
                    <span
                      key={delay}
                      className="sound-bar h-full w-[3px] rounded-full bg-current"
                      style={{ animationDelay: `-${delay}ms` }}
                    />
                  ))}
                </span>
              ) : (
                <Mic className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          )}
          {isBusy ? (
            <button
              type="button"
              onClick={() => void stop()}
              aria-label={t.chat.stop}
              className="inline-grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ink text-paper"
            >
              <Square className="h-4 w-4 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => send(text)}
              disabled={!text.trim() || reading}
              aria-label={t.chat.send}
              className="inline-grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand text-brand-ink transition-[background-color,color,transform] duration-150 active:scale-95 disabled:cursor-not-allowed disabled:bg-mist disabled:text-ink-soft"
            >
              <ArrowUp className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="mt-2 text-[13px] leading-snug text-ink-soft">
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
          className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold hover:underline"
        >
          <MessageCircle className="h-5 w-5 text-ok" aria-hidden="true" />
          {interpolate(t.chat.footerWhatsapp, { owner })}
        </a>
      </div>
    </>
  );
}

function describePhotoTrouble(why: PhotoTrouble, chat: Dictionary["chat"]): string {
  return {
    not_machine: chat.photo.notMachine,
    bad_image: chat.photo.badImage,
    rate_limited: chat.errors.rateLimited,
    unavailable: chat.photo.unavailable,
  }[why];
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
