"use server";

/**
 * Chat session rehydration (read-only).
 *
 * Transcripts are written server-side by POST /api/chat when each reply
 * finishes; the browser only reads them back — e.g. on a new device or
 * after localStorage was cleared. Session ids are random UUIDs held in the
 * visitor's localStorage, so knowing one is the capability to read it.
 */

import { container } from "@/infrastructure/container";
import type { StoredMessage } from "@/core/services/ConversationService";
import { logger } from "@/lib/logger";

const SESSION_ID = /^[A-Za-z0-9-]{8,100}$/;

export async function loadConversation(sessionId: string): Promise<StoredMessage[]> {
  if (typeof sessionId !== "string" || !SESSION_ID.test(sessionId)) return [];
  try {
    return await container.conversationService.loadTranscript(sessionId);
  } catch (err) {
    logger.warn("loadConversation failed; starting fresh", {
      err: err instanceof Error ? err.message : String(err),
    });
    return [];
  }
}
