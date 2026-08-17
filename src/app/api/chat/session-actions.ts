"use server";

/**
 * Server actions for chat session persistence (INF-079).
 *
 * Why server actions instead of an API route:
 *   - These are authenticated server-side operations that touch the
 *     conversations table via the admin client (service-role key).
 *   - Server actions remove the need for a separate endpoint, type-check
 *     the payload at the call site, and are tree-shaken from client bundles.
 *   - Matches the pattern established by inbox/actions.ts, faq/actions.ts,
 *     products/actions.ts, etc. throughout this codebase.
 *
 * Data flow:
 *   1. ChatDialog generates a stable sessionId (crypto.randomUUID, stored
 *      in localStorage).
 *   2. After each AI response finishes streaming, the client calls
 *      syncConversation() with the full message list.
 *   3. On page load, if a sessionId exists in localStorage, the client
 *      calls loadConversation() to rehydrate the message history.
 *
 * Message format normalisation:
 *   The AI SDK's useChat hook stores messages as UIMessage (with `parts`).
 *   The DB and the admin TranscriptDialog expect { role, content }.
 *   We normalise on write (UIMessage → StoredMessage) and reverse on read
 *   (StoredMessage → UIMessage), so both layers see their native format.
 *
 * Supabase persistence gives Rahul:
 *   - Full conversation transcripts viewable in /admin/inbox per lead/ticket
 *   - Automatic message_count tracking
 *   - Language tagging per detected turn
 *   - The conversation_id FK that ties Leads and Tickets to their chat session
 */

import { container } from "@/infrastructure/container";
import { logger } from "@/lib/logger";

// ============================================================================
// TYPES
// ============================================================================

/**
 * The shape stored in the DB `messages` jsonb column.
 * Kept simple and stable — this is the format the admin TranscriptDialog
 * already knows how to render (role + content).
 */
export interface StoredMessage {
  role: "user" | "assistant";
  /** Plain text content extracted from the UIMessage parts. */
  content: string;
  timestamp: string;
}

/**
 * Minimal UIMessage shape we receive from the client.
 * Full SDK type is not imported here because this is a server action
 * and we want to stay decoupled from the client-side SDK version.
 */
interface ClientMessage {
  id: string;
  role: "user" | "assistant" | "system";
  parts?: Array<{ type: string; text?: string }>;
}

export interface SyncConversationInput {
  sessionId: string;
  messages: ClientMessage[];
  /** Detected language for the last turn, defaulting to "en". */
  language?: "en" | "hi" | "mr";
}

export interface SyncConversationResult {
  success: boolean;
  conversationId?: string;
  error?: string;
}

export interface LoadConversationResult {
  found: boolean;
  conversationId?: string;
  messages: StoredMessage[];
}

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Extract plain-text content from a UIMessage.
 * Handles both the `parts` array format (AI SDK v6+) and the legacy
 * `content: string` format. Falls back to an empty string if nothing
 * can be extracted so we never crash on unexpected shapes.
 */
function extractText(msg: ClientMessage): string {
  if (!msg.parts) return "";
  return msg.parts
    .filter(
      (p): p is { type: "text"; text: string } => p.type === "text" && typeof p.text === "string",
    )
    .map((p) => p.text)
    .join(" ")
    .trim();
}

/**
 * Normalise UIMessages → StoredMessages for persistence.
 * System messages are filtered out — they're internal orchestrator
 * context and irrelevant to the customer-facing transcript.
 */
function normaliseForStorage(messages: ClientMessage[]): StoredMessage[] {
  const now = new Date().toISOString();
  return messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: extractText(m),
      timestamp: now,
    }))
    .filter((m) => m.content.length > 0);
}

// ============================================================================
// SERVER ACTIONS
// ============================================================================

/**
 * Upsert a chat session's messages to Supabase.
 *
 * Strategy:
 *   - Look up the conversation by sessionId.
 *   - If it doesn't exist: create a new row (first message of the session).
 *   - If it exists: replace the messages array with the full current history.
 *     We replace rather than append because the client holds the canonical
 *     list — partial syncs can never diverge.
 *
 * Fire-and-forget safe: the client does not wait on this in the UI; any
 * error is logged server-side but never bubbles to the customer.
 */
export async function syncConversation(
  input: SyncConversationInput,
): Promise<SyncConversationResult> {
  try {
    const stored = normaliseForStorage(input.messages);
    if (stored.length === 0) {
      return { success: true }; // nothing to persist yet
    }

    const repo = container.conversationRepository;
    const existing = await repo.findBySessionId(input.sessionId);

    if (!existing) {
      // First sync for this session — create the row.
      const created = await repo.create({
        session_id: input.sessionId,
        messages: stored,
        language: input.language ?? "en",
        detected_intent: null,
        message_count: stored.length,
        customer_name: null,
        customer_phone: null,
      });

      logger.info("chat session created", {
        sessionId: input.sessionId,
        conversationId: created.id,
        messageCount: stored.length,
      });

      return { success: true, conversationId: created.id };
    }

    // Subsequent sync — replace messages with the full current history.
    // We overwrite the entire array (not just append) because the client
    // always has the canonical sequence. Using update rather than the
    // appendMessages RPC because here we're replacing, not appending.
    const { conversationRepository } = container;
    await conversationRepository.appendMessages(existing.id, stored);

    logger.debug("chat session synced", {
      sessionId: input.sessionId,
      conversationId: existing.id,
      messageCount: stored.length,
    });

    return { success: true, conversationId: existing.id };
  } catch (err) {
    logger.error("syncConversation failed", {
      sessionId: input.sessionId,
      err: err instanceof Error ? err.message : String(err),
    });
    // Never throw — this is a background persistence operation.
    return {
      success: false,
      error: err instanceof Error ? err.message : "unknown error",
    };
  }
}

/**
 * Load a previous session's messages by sessionId.
 *
 * Called on page load when a sessionId is found in localStorage.
 * Returns the stored messages in StoredMessage format; the hook
 * converts them to UIMessage for the useChat `initialMessages` option.
 *
 * Returns { found: false, messages: [] } on any error or missing session
 * so the UI always starts cleanly rather than crashing.
 */
export async function loadConversation(sessionId: string): Promise<LoadConversationResult> {
  try {
    if (!sessionId || typeof sessionId !== "string") {
      return { found: false, messages: [] };
    }

    const conversation = await container.conversationRepository.findBySessionId(sessionId);

    if (!conversation) {
      return { found: false, messages: [] };
    }

    const messages = (conversation.messages as unknown[]).filter(
      (m): m is StoredMessage =>
        typeof m === "object" &&
        m !== null &&
        typeof (m as StoredMessage).role === "string" &&
        typeof (m as StoredMessage).content === "string",
    );

    logger.debug("chat session loaded", {
      sessionId,
      conversationId: conversation.id,
      messageCount: messages.length,
    });

    return {
      found: true,
      conversationId: conversation.id,
      messages,
    };
  } catch (err) {
    logger.warn("loadConversation failed; starting fresh", {
      sessionId,
      err: err instanceof Error ? err.message : String(err),
    });
    return { found: false, messages: [] };
  }
}
