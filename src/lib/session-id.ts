/**
 * Anonymous browser session id, shared by the chat (as its conversation
 * key) and analytics (so events join to the conversation). A random UUID
 * in localStorage — no cookies, no fingerprinting, nothing personal.
 */

export const SESSION_ID_KEY = "iss_chat_session_id";
/** Knowing a session id is the capability to read its transcript: random UUIDs only. */
export const SESSION_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    const raw = localStorage.getItem(SESSION_ID_KEY);
    const id = raw ? (JSON.parse(raw) as unknown) : null;
    return typeof id === "string" && SESSION_ID_PATTERN.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function writeSessionId(id: string): void {
  try {
    localStorage.setItem(SESSION_ID_KEY, JSON.stringify(id));
  } catch {
    // Private mode or quota exceeded — the id lives for this page only.
  }
}

/** The current session id, creating and storing one if needed. */
export function getOrCreateSessionId(): string {
  const existing = readSessionId();
  if (existing) return existing;
  const id = newSessionId();
  writeSessionId(id);
  return id;
}
