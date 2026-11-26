import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SESSION_ID_KEY,
  SESSION_ID_PATTERN,
  getOrCreateSessionId,
  newSessionId,
} from "./session-id";

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
  localStorage.clear();
});

describe("getOrCreateSessionId", () => {
  it("keeps the id in this browser tab only, so a closed browser or a new tab starts fresh", () => {
    const id = getOrCreateSessionId();
    expect(JSON.parse(sessionStorage.getItem(SESSION_ID_KEY)!)).toBe(id);
    expect(localStorage.getItem(SESSION_ID_KEY)).toBeNull();
    expect(getOrCreateSessionId()).toBe(id);
  });

  it("clears the chat that older versions kept in permanent browser storage", () => {
    localStorage.setItem(SESSION_ID_KEY, JSON.stringify("11111111-1111-4111-8111-111111111111"));
    localStorage.setItem("iss_chat_messages", "[]");
    getOrCreateSessionId();
    expect(localStorage.getItem(SESSION_ID_KEY)).toBeNull();
    expect(localStorage.getItem("iss_chat_messages")).toBeNull();
  });
});

describe("newSessionId", () => {
  it("returns a random v4 UUID", () => {
    const a = newSessionId();
    expect(a).toMatch(SESSION_ID_PATTERN);
    expect(a).not.toBe(newSessionId());
  });

  it("still makes a v4 UUID from the secure random source on browsers without randomUUID", () => {
    vi.stubGlobal("crypto", { getRandomValues: (b: Uint8Array) => b.fill(0xab) });
    expect(newSessionId()).toBe("abababab-abab-4bab-abab-abababababab");
  });
});
