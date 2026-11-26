import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/api/chat/session-actions", () => ({ loadConversation: vi.fn(async () => []) }));

import { SESSION_ID_KEY } from "@/lib/session-id";
import { useChatSession } from "./use-chat-session";

const OLD_ID = "11111111-1111-4111-8111-111111111111";

/** A tab whose last chat message was `minutesAgo` minutes ago. */
function seedChat(minutesAgo: number) {
  sessionStorage.setItem(SESSION_ID_KEY, JSON.stringify(OLD_ID));
  sessionStorage.setItem(
    "iss_chat_messages",
    JSON.stringify([{ id: "m1", role: "user", parts: [{ type: "text", text: "hi" }] }]),
  );
  sessionStorage.setItem("iss_chat_last_active", JSON.stringify(Date.now() - minutesAgo * 60_000));
}

afterEach(() => {
  vi.useRealTimers();
  sessionStorage.clear();
  localStorage.clear();
});

describe("useChatSession", () => {
  it("continues a chat that had a message in the last 30 minutes", () => {
    seedChat(5);
    const { result } = renderHook(() => useChatSession());
    expect(result.current.sessionId).toBe(OLD_ID);
    expect(result.current.initialMessages).toHaveLength(1);
  });

  it("starts a new chat after 30 minutes without messages, e.g. when the browser restores its tabs", () => {
    seedChat(31);
    const { result } = renderHook(() => useChatSession());
    expect(result.current.sessionId).not.toBe(OLD_ID);
    expect(result.current.initialMessages).toEqual([]);
  });

  it("starts a new chat when a tab left open is used again after 30 minutes", () => {
    seedChat(0);
    const { result } = renderHook(() => useChatSession());
    vi.useFakeTimers({ now: Date.now() + 31 * 60_000 });
    act(() => result.current.renewIfIdle());
    expect(result.current.sessionId).not.toBe(OLD_ID);
    expect(result.current.initialMessages).toEqual([]);
  });
});
