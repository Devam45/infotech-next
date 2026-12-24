import { fireEvent, render, screen, within } from "@testing-library/react";
import type { UIMessage } from "ai";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { ShopProvider } from "@/components/providers/ShopProvider";
import { makeShopSettings } from "@/test-utils/fixtures";
import { ChatProvider, useChatController } from "./ChatProvider";

const chat = vi.hoisted(() => ({ messages: [] as UIMessage[], sendMessage: vi.fn() }));
vi.mock("@ai-sdk/react", () => ({
  useChat: () => ({
    ...chat,
    status: "ready",
    error: undefined,
    regenerate: vi.fn(),
    stop: vi.fn(),
    setMessages: vi.fn(),
    clearError: vi.fn(),
  }),
}));
vi.mock("@/hooks/use-chat-session", () => ({
  useChatSession: () => ({
    sessionId: "s1",
    initialMessages: [],
    serverMessages: null,
    persist: vi.fn(),
    reset: vi.fn(),
    renewIfIdle: vi.fn(),
  }),
}));
vi.mock("@/components/analytics/track", () => ({ track: vi.fn(), sendFeedback: vi.fn() }));

const t = getDictionary("en");
const laptop = t.repairs.devices.laptop;

function Opener() {
  const { openChat } = useChatController();
  return <button onClick={() => openChat()}>open</button>;
}

async function openAssistant() {
  render(
    <I18nProvider locale="en" dictionary={t}>
      <ShopProvider settings={makeShopSettings()}>
        <ChatProvider
          machines={[
            { device: "laptop", name: laptop.name, jobs: laptop.jobs.map((j) => j.title) },
          ]}
        >
          <Opener />
        </ChatProvider>
      </ShopProvider>
    </I18nProvider>,
  );
  fireEvent.click(screen.getByText("open"));
  return screen.findByRole("dialog");
}

// The window is loaded on demand; here it is loaded once, before the clock runs.
beforeAll(() => import("./ChatDialog"));
beforeEach(() => {
  chat.messages = [];
  chat.sendMessage.mockClear();
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as never;
  Element.prototype.scrollTo = vi.fn() as never;
});

describe("the assistant's first screen", () => {
  it("asks about a machine's common problem in two taps, with a way back", async () => {
    const dialog = within(await openAssistant());
    fireEvent.click(dialog.getByRole("button", { name: t.gallery.device.laptop }));
    fireEvent.click(dialog.getByRole("button", { name: t.chat.otherMachine }));
    fireEvent.click(dialog.getByRole("button", { name: t.gallery.device.laptop }));
    fireEvent.click(dialog.getByRole("button", { name: laptop.jobs[1]!.title }));
    expect(chat.sendMessage).toHaveBeenCalledWith({
      text: expect.stringContaining(`${laptop.name}: ${laptop.jobs[1]!.title}`),
    });
  });

  it("starts the sentence for a problem that is not in the list, and sends nothing", async () => {
    const dialog = within(await openAssistant());
    fireEvent.click(dialog.getByRole("button", { name: t.gallery.device.laptop }));
    fireEvent.click(dialog.getByRole("button", { name: t.chat.otherProblem }));
    expect(dialog.getByRole("textbox", { name: t.chat.inputLabel })).toHaveValue(
      `${laptop.name}: `,
    );
    expect(chat.sendMessage).not.toHaveBeenCalled();
  });

  it("still offers the example questions", async () => {
    const dialog = within(await openAssistant());
    fireEvent.click(dialog.getByRole("button", { name: t.chat.suggestions[0] }));
    expect(chat.sendMessage).toHaveBeenCalledWith({ text: t.chat.suggestions[0] });
  });
});

describe("a conversation", () => {
  it("copies an answer and can grow and shrink", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    chat.messages = [
      { id: "u1", role: "user", parts: [{ type: "text", text: "SSD?" }] },
      { id: "a1", role: "assistant", parts: [{ type: "text", text: "Go for an **SSD**." }] },
    ];
    const dialog = within(await openAssistant());
    fireEvent.click(dialog.getByRole("button", { name: t.chat.copy }));
    expect(writeText).toHaveBeenCalledWith("Go for an **SSD**.");
    expect(await dialog.findByRole("button", { name: t.chat.copied })).toBeInTheDocument();

    fireEvent.click(dialog.getByRole("button", { name: t.chat.expand }));
    fireEvent.click(dialog.getByRole("button", { name: t.chat.shrink }));
    expect(dialog.getByRole("button", { name: t.chat.expand })).toBeVisible();
  });
});
