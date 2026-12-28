import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/api/chat/session-actions", () => ({ loadConversation: vi.fn(async () => []) }));

import { loadConversation } from "@/app/api/chat/session-actions";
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
  sessionStorage.clear();
  localStorage.clear();
});

describe("useChatSession", () => {
  it("continues the chat of a tab that is still open, hours later", () => {
    seedChat(11 * 60);
    const { result } = renderHook(() => useChatSession());
    expect(result.current.sessionId).toBe(OLD_ID);
    expect(result.current.initialMessages).toHaveLength(1);
  });

  it("starts a new chat when the browser brings back a tab 12 hours later", () => {
    seedChat(12 * 60 + 1);
    const { result } = renderHook(() => useChatSession());
    expect(result.current.sessionId).not.toBe(OLD_ID);
    expect(result.current.initialMessages).toEqual([]);
  });

  it("asks the server for an answer that a refresh cut off", async () => {
    vi.mocked(loadConversation).mockResolvedValueOnce([
      { role: "user", content: "hi" },
      { role: "assistant", content: "hello" },
    ] as never);
    seedChat(1);
    const { result } = renderHook(() => useChatSession());
    await waitFor(() => expect(result.current.serverMessages).toHaveLength(2));
  });
});
