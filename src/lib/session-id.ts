/**
 * Anonymous browser session id, shared by the chat (as its conversation
 * key) and analytics (so events join to the conversation). A random UUID
 * in localStorage — no cookies, no fingerprinting, nothing personal.
 */

export const SESSION_ID_KEY = "iss_chat_session_id";
const VALID_SESSION_ID = /^[A-Za-z0-9-]{8,100}$/;

export function newSessionId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function readSessionId(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_ID_KEY);
    const id = raw ? (JSON.parse(raw) as unknown) : null;
    return typeof id === "string" && VALID_SESSION_ID.test(id) ? id : null;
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
