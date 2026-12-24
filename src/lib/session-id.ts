/**
 * Anonymous browser session id, shared by the chat (as its conversation
 * key) and analytics (so events join to the conversation). A random UUID
 * in sessionStorage — no cookies, no fingerprinting, nothing personal.
 *
 * sessionStorage belongs to one browser tab: closing the tab (or the
 * browser) ends the chat, and another tab or person starts a new one. A tab
 * the browser brings back 12 hours later starts over too (use-chat-session).
 */

export const SESSION_ID_KEY = "iss_chat_session_id";
/** Knowing a session id is the capability to read its transcript: random UUIDs only. */
export const SESSION_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Chats used to live in localStorage with no end; what older versions left there. */
const LEGACY_KEYS = [SESSION_ID_KEY, "iss_chat_messages"];

export function newSessionId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // Browsers before randomUUID (2021): a v4 UUID from the same secure source.
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function readSessionId(): string | null {
  try {
    const raw = sessionStorage.getItem(SESSION_ID_KEY);
    const id = raw ? (JSON.parse(raw) as unknown) : null;
    return typeof id === "string" && SESSION_ID_PATTERN.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function writeSessionId(id: string): void {
  try {
    sessionStorage.setItem(SESSION_ID_KEY, JSON.stringify(id));
  } catch {
    // Storage blocked — the id lives for this page only.
  }
}

/** The current session id, creating and storing one if needed. */
export function getOrCreateSessionId(): string {
  const existing = readSessionId();
  if (existing) return existing;
  try {
    for (const key of LEGACY_KEYS) localStorage.removeItem(key);
  } catch {
    // Storage blocked — nothing was kept there either.
  }
  const id = newSessionId();
  writeSessionId(id);
  return id;
}
