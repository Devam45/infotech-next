import { fireEvent, render, screen, within } from "@testing-library/react";
import type { UIMessage } from "ai";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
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
  }),
}));
vi.mock("@/components/analytics/track", () => ({ track: vi.fn(), sendFeedback: vi.fn() }));

// There is no canvas here to make the pictures smaller with.
vi.mock("./shrink-photo", () => ({
  shrinkPhoto: async () => ({
    file: new Blob(["x"], { type: "image/jpeg" }),
    small: "data:image/jpeg;base64,small",
  }),
}));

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
          photos
          machines={[
            {
              device: "laptop",
              name: laptop.name,
              whatsapp: laptop.whatsapp,
              jobs: laptop.jobs.map((j) => j.title),
            },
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

describe("a photo of the problem", () => {
  const photo = new File(["x"], "screen.jpg", { type: "image/jpeg" });
  const seen = "The screen has a crack from the lower left corner.";
  const answer = (status: number, body: unknown) =>
    vi.fn(
      async (_url: string, _init: RequestInit) => new Response(JSON.stringify(body), { status }),
    );
  const choose = async (fetching: ReturnType<typeof answer>) => {
    vi.stubGlobal("fetch", fetching);
    const dialog = within(await openAssistant());
    fireEvent.change(dialog.getAllByLabelText(t.chat.photo.send)[0]!, {
      target: { files: [photo] },
    });
    return dialog;
  };
  afterEach(() => vi.unstubAllGlobals());

  it("goes out as a message in words, with a small copy that stays in this tab", async () => {
    const found = { seen, model: "HP Pavilion 14", repair: { device: "laptop", job: 0 } };
    const fetching = answer(200, found);
    await choose(fetching);
    await vi.waitFor(() => expect(chat.sendMessage).toHaveBeenCalled());
    expect(chat.sendMessage).toHaveBeenCalledWith({
      text: `My photo shows: ${seen} Model: HP Pavilion 14. It looks like: ${laptop.name}: ${laptop.jobs[0]!.title}. ${t.chat.photo.ask}`,
      metadata: { photo: "data:image/jpeg;base64,small" },
    });
    const body = fetching.mock.calls[0]![1].body as FormData;
    expect(body.get("locale")).toBe("en");
    expect((body.get("file") as File).name).toBe("photo.jpg");
  });

  it("says why nothing came of it, and lets the visitor try another", async () => {
    const dialog = await choose(answer(422, { code: "not_machine" }));
    expect(await dialog.findByText(t.chat.photo.notMachine)).toBeInTheDocument();
    expect(dialog.getByLabelText(t.chat.photo.another)).toBeInTheDocument();
    expect(chat.sendMessage).not.toHaveBeenCalled();
  });

  it("comes into view also for a reader who had scrolled up", async () => {
    chat.messages = [{ id: "u1", role: "user", parts: [{ type: "text", text: "SSD?" }] }];
    vi.stubGlobal("fetch", answer(422, { code: "not_machine" }));
    const dialog = within(await openAssistant());
    const log = dialog.getByRole("log");
    Object.defineProperties(log, {
      scrollHeight: { value: 2000 },
      clientHeight: { value: 500 },
    });
    for (const scrollTop of [1000, 200]) {
      log.scrollTop = scrollTop;
      fireEvent.scroll(log);
    }
    vi.mocked(log.scrollTo).mockClear();
    fireEvent.change(dialog.getByLabelText(t.chat.photo.send), { target: { files: [photo] } });
    await dialog.findByText(t.chat.photo.notMachine);
    expect(log.scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ top: 2000 }));
  });

  it("points to the owner when photos can't be read now", async () => {
    const dialog = await choose(answer(503, { code: "unavailable" }));
    expect(await dialog.findByText(/send the photo to Asha on WhatsApp/)).toBeInTheDocument();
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
