import { afterEach, describe, expect, it, vi } from "vitest";
import { SESSION_ID_PATTERN, newSessionId } from "./session-id";

afterEach(() => vi.unstubAllGlobals());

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
