"use client";

/**
 * useChatSession — identity and local cache for the chat widget.
 *
 * - sessionId: random UUID kept in localStorage; sent as the useChat id,
 *   which the API uses to find this visitor's conversation row.
 * - initialMessages: last cached UI messages (including tool results, so
 *   product cards survive a refresh).
 * - Persistence of record is server-side (POST /api/chat saves the
 *   transcript); if the local cache is empty we fetch it back once.
 *
 * Only call this from client-only components (the chat is loaded with
 * ssr:false), so reading localStorage during initial state is safe.
 */

import { useCallback, useEffect, useState } from "react";
import type { UIMessage } from "ai";
import { loadConversation } from "@/app/api/chat/session-actions";
import { getOrCreateSessionId, newSessionId, writeSessionId } from "@/lib/session-id";

const MESSAGES_KEY = "iss_chat_messages";
const MAX_CACHED_MESSAGES = 60;

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or quota exceeded — the chat still works without cache.
  }
}

export function useChatSession() {
  const [sessionId, setSessionId] = useState<string>(getOrCreateSessionId);
  const [initialMessages, setInitialMessages] = useState<UIMessage[]>(() => {
    const cached = read<UIMessage[]>(MESSAGES_KEY);
    return Array.isArray(cached) ? cached : [];
  });
  const [serverMessages, setServerMessages] = useState<UIMessage[] | null>(null);

  // Rehydrate from the server only when there is no local history.
  useEffect(() => {
    if (initialMessages.length > 0) return;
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
  }, [sessionId, initialMessages.length]);

  const persist = useCallback((messages: UIMessage[]) => {
    write(MESSAGES_KEY, messages.slice(-MAX_CACHED_MESSAGES));
  }, []);

  const reset = useCallback(() => {
    const id = newSessionId();
    writeSessionId(id);
    write(MESSAGES_KEY, []);
    setInitialMessages([]);
    setServerMessages(null);
    setSessionId(id);
  }, []);

  return { sessionId, initialMessages, serverMessages, persist, reset };
}
