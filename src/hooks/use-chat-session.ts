"use client";

/**
 * useChatSession — session lifecycle hook for the AI chat widget (INF-079).
 *
 * Two-tier persistence:
 *   Tier 1 — localStorage: instant rehydration on page load, no server round-trip
 *   Tier 2 — Supabase: background sync after each AI turn for admin visibility
 *
 * Key design decision (fix for rehydration bug):
 *   We do NOT pass messages to useChat's initialMessages/messages option.
 *   Instead, this hook signals when rehydration is complete via `isRehydrated`
 *   and `rehydratedMessages`, and the caller uses setMessages() to seed them.
 *
 *   Why: useChat (v4) locks in the messages prop at mount time. If localStorage
 *   is read async (inside a useEffect, as required for SSR safety), the hook has
 *   already initialised with an empty array before the real messages are ready.
 *   Calling setMessages() after mount correctly seeds the history.
 *
 * localStorage keys (iss_ prefix avoids collisions):
 *   iss_chat_session_id  — stable UUID per browser
 *   iss_chat_messages    — serialised message list
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { UIMessage } from "ai";
import {
  loadConversation,
  syncConversation,
  type StoredMessage,
} from "@/app/api/chat/session-actions";
import { logger } from "@/lib/logger";

// ============================================================================
// CONSTANTS
// ============================================================================

const SESSION_ID_KEY = "iss_chat_session_id";
const MESSAGES_KEY = "iss_chat_messages";
const MAX_CACHED_MESSAGES = 100;

// ============================================================================
// HELPERS
// ============================================================================

function readLocalStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeLocalStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode / quota — degrade gracefully
  }
}

function removeLocalStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function generateSessionId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function storedToUIMessage(stored: StoredMessage, index: number): UIMessage {
  return {
    id: `rehydrated-${index}`,
    role: stored.role,
    parts: [{ type: "text", text: stored.content }],
  } as unknown as UIMessage;
}

function trimMessages<T>(messages: T[]): T[] {
  if (messages.length <= MAX_CACHED_MESSAGES) return messages;
  return messages.slice(messages.length - MAX_CACHED_MESSAGES);
}

// ============================================================================
// HOOK
// ============================================================================

export interface UseChatSessionReturn {
  sessionId: string;
  /**
   * Becomes true once localStorage (and optionally Supabase) rehydration
   * is complete. Caller should call setMessages(rehydratedMessages) when
   * this flips from false → true.
   */
  isRehydrated: boolean;
  /**
   * The messages loaded from localStorage / Supabase. Empty array while
   * rehydrating or when no previous session exists.
   */
  rehydratedMessages: UIMessage[];
  /**
   * Call after each AI response completes. Writes to localStorage and
   * triggers a background Supabase sync.
   */
  onMessagesUpdate: (messages: UIMessage[]) => void;
  /**
   * Clear the session. Call with setMessages from useChat.
   * Generates a new sessionId, clears localStorage, resets message list.
   */
  resetSession: (setMessages: (msgs: UIMessage[]) => void) => void;
}

export function useChatSession(): UseChatSessionReturn {
  const [sessionId, setSessionId] = useState<string>("");
  const [isRehydrated, setIsRehydrated] = useState(false);
  const [rehydratedMessages, setRehydratedMessages] = useState<UIMessage[]>([]);
  const syncInFlight = useRef(false);

  // ── Mount: initialise sessionId and rehydrate messages ───────────────────

  useEffect(() => {
    if (typeof window === "undefined") {
      setIsRehydrated(true);
      return;
    }

    // Step 1: generate / restore session ID
    let id = readLocalStorage<string>(SESSION_ID_KEY);
    if (!id || typeof id !== "string") {
      id = generateSessionId();
      writeLocalStorage(SESSION_ID_KEY, id);
    }
    setSessionId(id);

    // Step 2: try to read from localStorage immediately (synchronous)
    const cached = readLocalStorage<UIMessage[]>(MESSAGES_KEY);
    if (cached && Array.isArray(cached) && cached.length > 0) {
      setRehydratedMessages(cached);
      // Mark rehydrated immediately so the UI can seed useChat.
      // We'll silently upgrade from server if it has more messages.
      setIsRehydrated(true);
    }

    // Step 3: background server fetch to get authoritative history.
    // If the server has MORE messages than localStorage (e.g. another device
    // added messages), we upgrade. In most cases this is a no-op.
    const serverSessionId = id;
    void (async () => {
      try {
        const result = await loadConversation(serverSessionId);
        if (result.found && result.messages.length > 0) {
          const uiMessages = result.messages.map(storedToUIMessage);
          setRehydratedMessages((current) => {
            if (uiMessages.length > current.length) {
              writeLocalStorage(MESSAGES_KEY, trimMessages(uiMessages));
              return uiMessages;
            }
            return current;
          });
        }
      } catch (err) {
        logger.warn("server rehydration failed; using localStorage cache", {
          err: err instanceof Error ? err.message : String(err),
        });
      } finally {
        // Ensure we're marked rehydrated even if localStorage was empty
        // and the server call failed.
        setIsRehydrated(true);
      }
    })();
  }, []);

  // ── Message sync ──────────────────────────────────────────────────────────

  const onMessagesUpdate = useCallback(
    (messages: UIMessage[]) => {
      if (!sessionId || messages.length === 0) return;
      const trimmed = trimMessages(messages);

      // Always write localStorage synchronously — instant on next page load.
      writeLocalStorage(MESSAGES_KEY, trimmed);

      // Background Supabase sync — fire and forget.
      if (syncInFlight.current) return;
      syncInFlight.current = true;

      void syncConversation({
        sessionId,
        messages: trimmed as unknown as Parameters<typeof syncConversation>[0]["messages"],
      })
        .catch((err) => {
          logger.warn("background session sync failed", {
            err: err instanceof Error ? err.message : String(err),
          });
        })
        .finally(() => {
          syncInFlight.current = false;
        });
    },
    [sessionId],
  );

  // ── Reset ─────────────────────────────────────────────────────────────────

  const resetSession = useCallback((setMessages: (msgs: UIMessage[]) => void) => {
    removeLocalStorage(SESSION_ID_KEY);
    removeLocalStorage(MESSAGES_KEY);

    const newId = generateSessionId();
    writeLocalStorage(SESSION_ID_KEY, newId);
    setSessionId(newId);
    setRehydratedMessages([]);

    // Reset useChat's message list via the passed-in setter.
    setMessages([]);

    logger.info("chat session reset", { newSessionId: newId });
  }, []);

  return {
    sessionId,
    isRehydrated,
    rehydratedMessages,
    onMessagesUpdate,
    resetSession,
  };
}
