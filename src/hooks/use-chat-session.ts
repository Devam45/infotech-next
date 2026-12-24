"use client";

/**
 * useChatSession — identity and local cache for the chat widget.
 *
 * - sessionId: random UUID kept in sessionStorage (this browser tab only);
 *   sent as the useChat id, which the API uses to find this visitor's
 *   conversation row.
 * - initialMessages: last cached UI messages (including tool results, so
 *   product cards survive a refresh).
 * - While the tab is open the chat stays. A page loaded more than 12 hours
 *   after the last message starts over, so a browser that brings back
 *   yesterday's tabs doesn't bring back yesterday's chat.
 * - Persistence of record is server-side (POST /api/chat saves the
 *   transcript); if the local cache is empty we fetch it back once.
 *
 * Only call this from client-only components (the chat is loaded with
 * ssr:false), so reading sessionStorage during initial state is safe.
 */

import { useCallback, useEffect, useState } from "react";
import type { UIMessage } from "ai";
import { loadConversation } from "@/app/api/chat/session-actions";
import { getOrCreateSessionId, newSessionId, writeSessionId } from "@/lib/session-id";

const MESSAGES_KEY = "iss_chat_messages";
const LAST_ACTIVE_KEY = "iss_chat_last_active";
const MAX_CACHED_MESSAGES = 60;
const OLD_CHAT_MS = 12 * 60 * 60 * 1000;

function read<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked or full — the chat still works without cache.
  }
}

function isOld(): boolean {
  const last = read<number>(LAST_ACTIVE_KEY);
  return typeof last === "number" && Date.now() - last > OLD_CHAT_MS;
}

/** Forget this tab's chat and return the id of a new one. */
function startOver(): string {
  const id = newSessionId();
  writeSessionId(id);
  write(MESSAGES_KEY, []);
  write(LAST_ACTIVE_KEY, null);
  return id;
}

export function useChatSession() {
  const [sessionId, setSessionId] = useState<string>(() =>
    isOld() ? startOver() : getOrCreateSessionId(),
  );
  const [initialMessages, setInitialMessages] = useState<UIMessage[]>(() => {
    const cached = read<UIMessage[]>(MESSAGES_KEY);
    return Array.isArray(cached) ? cached : [];
  });
  const [serverMessages, setServerMessages] = useState<UIMessage[] | null>(null);

  // Rehydrate from the server when there is no local history, or when a
  // refresh cut off the last answer.
  useEffect(() => {
    if (initialMessages.at(-1)?.role === "assistant") return;
    let cancelled = false;
    void loadConversation(sessionId).then((stored) => {
      if (cancelled || stored.length === 0) return;
      setServerMessages(
        stored.map(
          (m, i) =>
            ({
              id: `restored-${i}`,
              role: m.role,
              parts: [{ type: "text", text: m.content }],
            }) as UIMessage,
        ),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [sessionId, initialMessages]);

  const persist = useCallback((messages: UIMessage[]) => {
    write(MESSAGES_KEY, messages.slice(-MAX_CACHED_MESSAGES));
    write(LAST_ACTIVE_KEY, Date.now());
  }, []);

  const reset = useCallback(() => {
    const id = startOver();
    setInitialMessages([]);
    setServerMessages(null);
    setSessionId(id);
  }, []);

  return { sessionId, initialMessages, serverMessages, persist, reset };
}
