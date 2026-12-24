import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { ShopProvider } from "@/components/providers/ShopProvider";
import { makeShopSettings } from "@/test-utils/fixtures";
import { RepairStory, type StoryMachine } from "./RepairStory";

const openChat = vi.fn();
let path = "/repairs/printer";
vi.mock("@/components/public/chat/ChatProvider", () => ({
  useChatController: () => ({ openChat }),
}));
vi.mock("@/components/public/shop3d/repair-scene", () => ({ buildRepairs: async () => null }));
vi.mock("next/navigation", () => ({
  usePathname: () => path,
  useRouter: () => ({ push: vi.fn() }),
}));

const t = getDictionary("en");
const machines = (["laptop", "desktop", "printer", "cctv"] as const).map(
  (device): StoryMachine => ({ device, ...t.repairs.devices[device] }),
);

beforeEach(() => {
  openChat.mockClear();
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as never;
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn() as never;
});

function renderStory(below?: number) {
  render(
    <I18nProvider locale="en" dictionary={t}>
      <ShopProvider settings={makeShopSettings()}>
        <RepairStory index={{ title: "Repairs", intro: "Bring it in." }} machines={machines} />
        <div
          ref={(el) => {
            if (el && below !== undefined)
              el.getBoundingClientRect = () => ({ top: below }) as DOMRect;
          }}
        />
      </ShopProvider>
    </I18nProvider>,
  );
}

describe("RepairStory", () => {
  it("offers every machine and the way back to all repairs, wherever you are", () => {
    path = "/hi/repairs/printer";
    renderStory();
    const tabs = screen.getByRole("navigation", { name: t.story.machines });
    expect(within(tabs).getByRole("link", { name: t.story.all })).toHaveAttribute(
      "href",
      "/repairs",
    );
    for (const { device } of machines)
      expect(within(tabs).getByRole("link", { name: t.gallery.device[device] })).toHaveAttribute(
        "href",
        `/repairs/${device}`,
      );
  });

  it("gives every repair of the machine its own step with what you can do", () => {
    path = "/repairs/laptop";
    renderStory();
    for (const job of t.repairs.devices.laptop.jobs) {
      const step = screen.getByRole("heading", { name: job.title }).closest("[data-panel]");
      const inside = within(step as HTMLElement);
      expect(inside.getByRole("link", { name: t.story.book })).toHaveAttribute(
        "href",
        expect.stringContaining(encodeURIComponent(job.title)),
      );
      fireEvent.click(inside.getByRole("button", { name: t.common.askAi }));
      expect(openChat).toHaveBeenLastCalledWith(expect.stringContaining(job.title));
    }
  });

  it("starts with a choice of machine on the main repairs page", () => {
    path = "/repairs";
    renderStory();
    expect(screen.getByRole("heading", { level: 1, name: "Repairs" })).toBeVisible();
    for (const { name, device } of machines)
      expect(screen.getByRole("link", { name })).toHaveAttribute("href", `/repairs/${device}`);
  });

  it("starts at the picture when the router lands on the part under it", () => {
    path = "/repairs/laptop";
    renderStory(80);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("leaves the page where the browser's Back button puts it", () => {
    path = "/repairs/laptop";
    renderStory(-400);
    expect(window.scrollTo).not.toHaveBeenCalled();
  });
});
