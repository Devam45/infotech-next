/**
 * ConversationService — server-side chat persistence.
 *
 * The chat API route owns persistence (the browser no longer writes
 * transcripts): it ensures a conversation row exists for the session
 * before the agent runs — so captured leads/tickets can link to it — and
 * saves the canonical message list when the reply stream ends.
 *
 * Stored transcript format (conversations.messages jsonb):
 *   { role, content, timestamp, tools? }
 * `tools` lists the agent actions taken in that turn (e.g. search_inventory),
 * which the admin transcript view shows as badges.
 */

import type { IConversationRepository } from "@/ports/IRepository";
import type { Conversation } from "@/ports/types";
import type { SupportedLanguage } from "@/ports/ILanguageDetector";
import { logger } from "@/lib/logger";

export interface StoredMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  tools?: string[];
}

/** Minimal structural view of an AI SDK UIMessage. */
export interface UIMessageLike {
  role: string;
  parts?: ReadonlyArray<{ type: string; text?: string }>;
}

export class ConversationService {
  constructor(
    private readonly repo: IConversationRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /**
   * Find or create the conversation row for a chat session.
   * Returns null (never throws) so chat keeps working if the DB is down.
   */
  async ensureSession(
    sessionId: string,
    language: SupportedLanguage,
  ): Promise<Conversation | null> {
    try {
      const existing = await this.repo.findBySessionId(sessionId);
      if (existing) return existing;
      return await this.repo.create({
        session_id: sessionId,
        messages: [],
        language,
        detected_intent: null,
        message_count: 0,
        customer_name: null,
        customer_phone: null,
      });
    } catch (err) {
      logger.error("could not ensure conversation session", {
        err: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }

  /**
   * Replace the stored transcript with the canonical history, keeping the
   * original timestamps of messages already stored. Never throws.
   */
  async saveTranscript(
    conversationId: string,
    messages: UIMessageLike[],
    language: SupportedLanguage,
  ): Promise<void> {
    try {
      const current = await this.repo.findById(conversationId);
      const previous = (current?.messages ?? []) as Partial<StoredMessage>[];
      const stored = toStoredMessages(messages, previous, this.now().toISOString());
      await this.repo.update(conversationId, {
        messages: stored,
        message_count: stored.length,
        language,
      });
    } catch (err) {
      logger.error("could not save conversation transcript", {
        conversationId,
        err: err instanceof Error ? err.message : String(err),
      });
    }
  }

  /** Stored transcript for a session, or [] when none exists. */
  async loadTranscript(sessionId: string): Promise<StoredMessage[]> {
    const conversation = await this.repo.findBySessionId(sessionId);
    if (!conversation) return [];
    return (conversation.messages as unknown[]).filter(isStoredMessage);
  }
}

export function isStoredMessage(m: unknown): m is StoredMessage {
  const r = m as Partial<StoredMessage> | null;
  return (
    typeof r === "object" &&
    r !== null &&
    (r.role === "user" || r.role === "assistant") &&
    typeof r.content === "string"
  );
}

/**
 * Convert UI messages to the stored transcript shape. Tool parts are named
 * `tool-<toolName>` in the AI SDK; we record the tool names per message.
 */
export function toStoredMessages(
  messages: UIMessageLike[],
  previous: Partial<StoredMessage>[],
  nowIso: string,
): StoredMessage[] {
  const out: StoredMessage[] = [];
  for (const m of messages) {
    if (m.role !== "user" && m.role !== "assistant") continue;
    const parts = m.parts ?? [];
    const content = parts
      .filter((p) => p.type === "text" && typeof p.text === "string")
      .map((p) => p.text!.trim())
      .filter(Boolean)
      .join("\n\n");
    const tools = [
      ...new Set(parts.filter((p) => p.type.startsWith("tool-")).map((p) => p.type.slice(5))),
    ];
    if (!content && tools.length === 0) continue;

    const prior = previous[out.length];
    const sameMessage = prior?.role === m.role && prior?.content === content;
    out.push({
      role: m.role,
      content,
      timestamp: sameMessage && prior?.timestamp ? prior.timestamp : nowIso,
      ...(tools.length > 0 ? { tools } : {}),
    });
  }
  return out;
}
