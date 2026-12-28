import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { ShopProvider } from "@/components/providers/ShopProvider";
import { makeShopSettings } from "@/test-utils/fixtures";
import { ChatProvider, useChatController } from "./ChatProvider";

vi.mock("@/app/api/chat/session-actions", () => ({ loadConversation: vi.fn(async () => []) }));
vi.mock("@/components/analytics/track", () => ({ track: vi.fn(), sendFeedback: vi.fn() }));

const t = getDictionary("en");
/** Finishes the answer to the n-th question sent. */
let answer: Array<(text: string) => void>;

function Page() {
  const { openChat } = useChatController();
  return (
    <>
      <button onClick={() => openChat()}>open</button>
      <button onClick={() => openChat("About the Dell")}>ask about the Dell</button>
    </>
  );
}

async function openChat(button = "open") {
  fireEvent.click(screen.getByText(button));
  await screen.findByRole("dialog");
}
/** The conversation; an answer is also repeated outside it for screen readers. */
const log = () => within(screen.getByRole("log"));
async function closeChat() {
  fireEvent.click(screen.getByRole("button", { name: t.common.close }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}
function ask(text: string) {
  fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: t.chat.send }));
}

beforeAll(() => import("./ChatDialog"));
beforeEach(() => {
  answer = [];
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as never;
  Element.prototype.scrollTo = vi.fn() as never;
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      const text = new Promise<string>((done) => answer.push(done));
      const stream = createUIMessageStream({
        execute: async ({ writer }) => {
          const delta = await text;
          writer.write({ type: "text-start", id: "1" });
          writer.write({ type: "text-delta", id: "1", delta });
          writer.write({ type: "text-end", id: "1" });
        },
      });
      return createUIMessageStreamResponse({ stream });
    }),
  );
  render(
    <I18nProvider locale="en" dictionary={t}>
      <ShopProvider settings={makeShopSettings()}>
        <ChatProvider>
          <Page />
        </ChatProvider>
      </ShopProvider>
    </I18nProvider>,
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

describe("the chat while the tab is open", () => {
  it("is still there after closing the window and opening it again", async () => {
    await openChat();
    ask("Are you open?");
    await waitFor(() => expect(answer).toHaveLength(1));
    act(() => answer[0]!("Yes, until 8 pm."));
    await log().findByText("Yes, until 8 pm.");

    await closeChat();
    await openChat();
    expect(log().getByText("Are you open?")).toBeInTheDocument();
    expect(log().getByText("Yes, until 8 pm.")).toBeInTheDocument();
  });

  it("goes on while the window is closed", async () => {
    await openChat();
    ask("Are you open?");
    await waitFor(() => expect(answer).toHaveLength(1));
    await closeChat();
    act(() => answer[0]!("Yes, until 8 pm."));
    await openChat();
    expect(await log().findByText("Yes, until 8 pm.")).toBeInTheDocument();
  });

  it("is still there an hour later, with the sentence that was not sent yet", async () => {
    await openChat();
    ask("Are you open?");
    await waitFor(() => expect(answer).toHaveLength(1));
    act(() => answer[0]!("Yes, until 8 pm."));
    await log().findByText("Yes, until 8 pm.");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "And on Sun" } });
    await closeChat();
    vi.useFakeTimers({ now: Date.now() + 60 * 60_000, toFake: ["Date"] });
    await openChat();
    expect(log().getByText("Yes, until 8 pm.")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveValue("And on Sun");
  });

  it("sends a question from the page after the answer that is still coming", async () => {
    await openChat();
    ask("Are you open?");
    await waitFor(() => expect(answer).toHaveLength(1));
    await closeChat();
    await openChat("ask about the Dell");
    act(() => answer[0]!("Yes, until 8 pm."));
    expect(await log().findByText("About the Dell")).toBeInTheDocument();
    await waitFor(() => expect(answer).toHaveLength(2));
  });

  it("keeps a question for a refresh in the middle of an answer", async () => {
    await openChat();
    ask("Are you open?");
    await waitFor(() => expect(answer).toHaveLength(1));
    expect(sessionStorage.getItem("iss_chat_messages")).toContain("Are you open?");
  });
});
