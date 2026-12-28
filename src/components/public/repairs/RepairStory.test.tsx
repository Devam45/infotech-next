import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { ShopProvider } from "@/components/providers/ShopProvider";
import { makeShopSettings } from "@/test-utils/fixtures";
import type { StoryMachine } from "./InsideOut";
import { RepairStory } from "./RepairStory";

const openChat = vi.fn();
let path = "/repairs/printer";
vi.mock("@/components/public/chat/ChatProvider", () => ({
  useChatController: () => ({ openChat }),
}));
// No WebGL here, as on some old phones: everything must work without the 3D picture.
vi.mock("@/components/public/shop3d/repair-scene", () => ({ buildRepairs: async () => null }));
vi.mock("next/navigation", () => ({ usePathname: () => path }));

const t = getDictionary("en");
const machines = (["laptop", "desktop", "printer", "cctv"] as const).map(
  (device): StoryMachine => ({ device, ...t.repairs.devices[device] }),
);
const { jobs } = t.repairs.devices.laptop;

beforeEach(() => {
  openChat.mockClear();
  window.history.replaceState(null, "", "/");
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as never;
  window.scrollTo = vi.fn() as never;
});

function renderStory(at: string, below?: number) {
  path = at;
  const story = () => (
    <I18nProvider locale="en" dictionary={t}>
      <ShopProvider settings={makeShopSettings()}>
        <RepairStory
          index={{ title: "Repairs", intro: "Bring it in.", whatsapp: "Hi!" }}
          machines={machines}
        />
        <div
          ref={(el) => {
            if (el && below !== undefined)
              el.getBoundingClientRect = () => ({ top: below }) as DOMRect;
          }}
        />
      </ShopProvider>
    </I18nProvider>
  );
  const { rerender } = render(story());
  return (to: string) => {
    path = to;
    rerender(story());
  };
}
const panel = () => within(screen.getByTestId("repair-panel"));
const takeCoverOff = () => fireEvent.click(screen.getByRole("switch", { name: t.story.cover }));
const pick = (title: string) =>
  fireEvent.click(panel().getByRole("button", { name: new RegExp(`^${title}`) }));

describe("RepairStory", () => {
  it("offers every machine and the way back to all repairs, wherever you are", () => {
    renderStory("/hi/repairs/printer");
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

  it("opens every repair of the machine with what you can do about it", () => {
    renderStory("/repairs/laptop");
    takeCoverOff();
    for (const [i, job] of jobs.entries()) {
      pick(job.title);
      expect(window.location.hash).toBe(`#job-${i}`);
      expect(panel().getByRole("link", { name: t.story.book })).toHaveAttribute(
        "href",
        expect.stringContaining(encodeURIComponent(job.title)),
      );
      fireEvent.click(panel().getByRole("button", { name: t.common.askAi }));
      expect(openChat).toHaveBeenLastCalledWith(expect.stringContaining(job.title));
      fireEvent.click(panel().getByRole("button", { name: t.repairs.devices.laptop.name }));
    }
    expect(window.location.hash).toBe("");
  });

  it("steps through the repairs, and Escape goes back one level at a time", () => {
    renderStory("/repairs/laptop");
    takeCoverOff();
    pick(jobs[0]!.title);
    fireEvent.click(panel().getByRole("button", { name: t.common.previous }));
    const last = panel().getByRole("heading", { name: jobs.at(-1)!.title });
    fireEvent.keyDown(last, { key: "ArrowRight" });
    const first = panel().getByRole("heading", { name: jobs[0]!.title });
    fireEvent.keyDown(first, { key: "Escape" });
    fireEvent.keyDown(panel().getByRole("heading"), { key: "Escape" });
    expect(screen.getByRole("switch", { name: t.story.cover })).not.toBeChecked();
  });

  it("opens the repair a link names", () => {
    window.history.replaceState(null, "", "#job-2");
    renderStory("/repairs/laptop");
    expect(panel().getByRole("heading", { name: jobs[2]!.title })).toBeVisible();
  });

  it("keeps the cover off when the machine changes, with the new machine's list", () => {
    const goTo = renderStory("/repairs/laptop");
    takeCoverOff();
    pick(jobs[0]!.title);
    window.history.replaceState(null, "", "/repairs/printer");
    goTo("/repairs/printer");
    expect(
      panel().getByRole("heading", { name: t.repairs.devices.printer.name }),
    ).toBeInTheDocument();
  });

  it("names the page on the main repairs page and on a machine's page", () => {
    const goTo = renderStory("/repairs");
    expect(screen.getByRole("heading", { level: 1, name: "Repairs" })).toBeVisible();
    goTo("/repairs/cctv");
    expect(
      screen.getByRole("heading", { level: 1, name: t.repairs.devices.cctv.title }),
    ).toBeVisible();
  });

  it("starts at the picture when the router lands on the part under it", () => {
    renderStory("/repairs/laptop", 80);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("leaves the page where the browser's Back button puts it", () => {
    renderStory("/repairs/laptop", -400);
    expect(window.scrollTo).not.toHaveBeenCalled();
  });
});
