"use client";

/**
 * ChatProvider — lets any public component open the AI assistant,
 * optionally with a question to send straight away (hero prompt bar,
 * "Ask AI about this product", FAQ fallbacks…).
 *
 * The chat UI (AI SDK, markdown, cards) is code-split and only
 * downloaded when the browser is idle or the visitor opens it, keeping
 * it out of the critical path for first paint.
 */

import dynamic from "next/dynamic";
import type { DeviceType } from "@/core/domain/Ticket";
import type { AnalyticsSurface } from "@/core/domain/analytics-events";
import { pageSurface } from "@/components/analytics/click-tracking";
import { track } from "@/components/analytics/track";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

const loadDialog = () => import("./ChatDialog").then((m) => m.ChatDialog);
const ChatDialog = dynamic(loadDialog, { ssr: false });

/** A machine the shop repairs, with its common problems, for the first screen. */
export interface ChatMachine {
  device: DeviceType;
  name: string;
  /** Start of the WhatsApp message to the owner; the problem follows it. */
  whatsapp: string;
  jobs: string[];
}

interface ChatController {
  isOpen: boolean;
  machines: ChatMachine[];
  /** Whether the assistant can look at a photo of the problem. */
  photos: boolean;
  /**
   * Open the assistant; a `message` or a `photo` of a problem is sent immediately.
   * `surface` says where it was opened from (defaults to the current page).
   */
  openChat: (message?: string, options?: { surface?: AnalyticsSurface; photo?: File }) => void;
  closeChat: () => void;
  /** Take (and clear) the queued message. Used by the dialog. */
  takePendingMessage: () => string | null;
  takePendingPhoto: () => File | null;
  pendingVersion: number;
}

const NO_MACHINES: ChatMachine[] = [];

const ChatContext = createContext<ChatController | null>(null);

export function ChatProvider({
  children,
  machines = NO_MACHINES,
  photos = false,
}: {
  children: ReactNode;
  machines?: ChatMachine[];
  photos?: boolean;
}) {
  const [isOpen, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [pendingVersion, setPendingVersion] = useState(0);
  const pending = useRef<string | null>(null);
  const pendingPhoto = useRef<File | null>(null);
  const openRef = useRef(false);

  // Warm the chat chunk once the page is idle so opening feels instant.
  useEffect(() => {
    const warm = () => void loadDialog();
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(warm);
    else setTimeout(warm, 3000);
  }, []);

  const openChat = useCallback<ChatController["openChat"]>((message, options) => {
    if (message?.trim()) {
      pending.current = message.trim();
      setPendingVersion((v) => v + 1);
    }
    if (options?.photo) {
      pendingPhoto.current = options.photo;
      setPendingVersion((v) => v + 1);
    }
    if (!openRef.current) {
      track("chat_opened", {
        surface: options?.surface ?? pageSurface(window.location.pathname),
        properties: { prefilled: Boolean(message?.trim()) },
      });
    }
    openRef.current = true;
    setMounted(true);
    setOpen(true);
  }, []);

  const closeChat = useCallback(() => {
    openRef.current = false;
    setOpen(false);
  }, []);

  const takePendingMessage = useCallback(() => {
    const msg = pending.current;
    pending.current = null;
    return msg;
  }, []);

  const takePendingPhoto = useCallback(() => {
    const photo = pendingPhoto.current;
    pendingPhoto.current = null;
    return photo;
  }, []);

  const value = useMemo(
    () => ({
      isOpen,
      machines,
      photos,
      openChat,
      closeChat,
      takePendingMessage,
      takePendingPhoto,
      pendingVersion,
    }),
    [
      isOpen,
      machines,
      photos,
      openChat,
      closeChat,
      takePendingMessage,
      takePendingPhoto,
      pendingVersion,
    ],
  );

  return (
    <ChatContext.Provider value={value}>
      {children}
      {mounted && <ChatDialog />}
    </ChatContext.Provider>
  );
}

export function useChatController(): ChatController {
  const value = useContext(ChatContext);
  if (!value) throw new Error("useChatController must be used inside <ChatProvider>");
  return value;
}
