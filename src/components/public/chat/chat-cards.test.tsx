import { fireEvent, render, screen, within } from "@testing-library/react";
import type { UIMessage } from "ai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { interpolate } from "@/i18n/format";
import { ShopProvider } from "@/components/providers/ShopProvider";
import { makeShopSettings } from "@/test-utils/fixtures";
import type { RepairScene } from "@/components/public/shop3d/repair-scene";
import { ChatMessage } from "./ChatMessage";

const t = getDictionary("en");
const laptop = t.repairs.devices.laptop;
const closeChat = vi.fn();
vi.mock("./ChatProvider", () => ({
  useChatController: () => ({
    closeChat,
    machines: [
      {
        device: "laptop",
        name: laptop.name,
        whatsapp: laptop.whatsapp,
        jobs: laptop.jobs.map((job) => job.title),
      },
    ],
  }),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
let scene: RepairScene;
vi.mock("@/components/public/shop3d/repair-scene", () => ({
  buildRepairs: async () => scene,
}));

const onAsk = vi.fn();
beforeEach(() => {
  onAsk.mockClear();
  closeChat.mockClear();
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as never;
  scene = {
    show: vi.fn(),
    cover: true,
    alone: false,
    setNight: vi.fn(),
    aim: vi.fn(),
    replay: vi.fn(),
    onLens: () => {},
    onPick: () => {},
    start: async () => {},
    dispose: vi.fn(),
  };
});

const show = (parts: unknown[], props: Partial<Parameters<typeof ChatMessage>[0]> = {}) =>
  render(
    <I18nProvider locale="en" dictionary={t}>
      <ShopProvider settings={makeShopSettings()}>
        <ChatMessage
          message={{ id: "a1", role: "assistant", parts } as unknown as UIMessage}
          onAsk={onAsk}
          newest
          {...props}
        />
      </ShopProvider>
    </I18nProvider>,
  );
const tool = (name: string, input: unknown, output: unknown) => ({
  type: `tool-${name}`,
  toolCallId: "c1",
  state: "output-available",
  input,
  output,
});

describe("the machine, opened at the fault", () => {
  const heat = { type: "data-repair", data: { device: "laptop", job: 3 } };
  const what = `${laptop.name}: ${laptop.jobs[3]!.title}`;

  it("names the repair, opens the full page there, and books it here", () => {
    show([heat]);
    expect(screen.getByRole("heading", { name: what })).toBeInTheDocument();
    const large = screen.getByRole("link", { name: t.chat.machine.large });
    expect(large).toHaveAttribute("href", "/repairs/laptop#job-3");
    fireEvent.click(large);
    expect(closeChat).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: t.chat.machine.book }));
    expect(onAsk).toHaveBeenCalledWith(interpolate(t.chat.machine.bookMessage, { what }));
  });

  it("sends the owner the repair with the customer's own words", () => {
    const question = {
      id: "u1",
      role: "user",
      parts: [{ type: "text", text: "it burns my legs" }],
    } as UIMessage;
    show([heat], { question });
    const href = screen.getByRole("link", { name: "Send to Asha" }).getAttribute("href")!;
    expect(href).toContain("https://wa.me/919000000001?text=");
    const text = decodeURIComponent(href.split("text=")[1]!);
    expect(text).toBe(`${laptop.whatsapp}${laptop.jobs[3]!.title}\n\nit burns my legs`);
  });

  it("follows a tap on another part of the machine, with a way back", async () => {
    show([heat]);
    await vi.waitFor(() => expect(scene.alone).toBe(true));
    await vi.waitFor(() => expect(scene.cover).toBe(false));
    // The battery is the fifth step of the laptop, and job 1 in the texts.
    await vi.waitFor(() => {
      scene.onPick(4);
      expect(screen.getByRole("heading")).toHaveTextContent(laptop.jobs[1]!.title);
    });
    fireEvent.click(screen.getByRole("button", { name: `Back to ${laptop.jobs[3]!.title}` }));
    expect(screen.getByRole("heading")).toHaveTextContent(laptop.jobs[3]!.title);
  });

  it("is one quiet line further up in the chat, and nothing for a repair the shop doesn't know", () => {
    const { rerender, container } = show([heat], { newest: false });
    expect(
      screen.getByRole("link", { name: new RegExp(laptop.jobs[3]!.title) }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<div />);
    show([{ type: "data-repair", data: { device: "phone", job: 99 } }]);
    expect(container.textContent).toBe("");
  });
});

describe("comparing products", () => {
  const product = (id: string, specs: Record<string, unknown>) => ({
    id,
    name: `Laptop ${id}`,
    brand: null,
    model: null,
    category: "laptops",
    condition: "new",
    priceMin: null,
    priceMax: null,
    inStock: true,
    imageUrl: null,
    specs,
    url: `/inventory/${id}`,
    similarity: 0.7,
  });
  const products = [product("A", { RAM: "8 GB", GPU: "RTX 3050" }), product("B", { RAM: "16 GB" })];

  it("puts them side by side in one tap, and back", () => {
    show([tool("search_inventory", { query: "laptop" }, { products })]);
    fireEvent.click(screen.getByRole("button", { name: t.chat.compare.show }));
    const table = within(screen.getByRole("table"));
    expect(table.getByRole("link", { name: "Laptop A" })).toHaveAttribute("href", "/inventory/A");
    const row = (name: string) =>
      within(table.getByRole("rowheader", { name }).closest("tr")!)
        .getAllByRole("cell")
        .map((c) => c.textContent);
    expect(row("RAM")).toEqual(["8 GB", "16 GB"]);
    expect(row("GPU")).toEqual(["RTX 3050", t.chat.compare.missing]);
    expect(row(t.chat.compare.price)).toEqual(Array(2).fill(t.common.priceOnRequest));
    fireEvent.click(screen.getByRole("button", { name: t.chat.compare.hide }));
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("starts side by side when the customer asked to compare, never for a single product", () => {
    const asked = { query: "laptop", compare: true };
    const { unmount } = show([tool("search_inventory", asked, { products })]);
    expect(screen.getByRole("table")).toBeInTheDocument();
    unmount();
    show([tool("search_inventory", asked, { products: products.slice(0, 1) })]);
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByRole("button", { name: t.chat.compare.show })).toBeNull();
  });
});

describe("choosing with a few taps", () => {
  const questions = [
    { question: "What will you use it for?", options: ["College", "Gaming"] },
    { question: "Which screen size?", options: ["Small", "Large"] },
  ];
  const card = [tool("ask_choices", { questions }, { shown: true })];

  it("asks one question at a time, with a way back, and sends all answers together", () => {
    show(card);
    fireEvent.click(screen.getByRole("button", { name: "Gaming" }));
    fireEvent.click(screen.getByRole("button", { name: t.common.back }));
    fireEvent.click(screen.getByRole("button", { name: "College" }));
    expect(onAsk).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: t.chat.choices.unsure }));
    expect(onAsk).toHaveBeenCalledWith(
      `What will you use it for? College\nWhich screen size? ${t.chat.choices.unsure}`,
    );
  });

  it("only shows what was asked once the chat went on", () => {
    show(card, { newest: false });
    expect(screen.getByText(/What will you use it for\?/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
