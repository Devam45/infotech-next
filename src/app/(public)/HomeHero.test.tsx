import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { ShopProvider } from "@/components/providers/ShopProvider";
import { makeShopSettings } from "@/test-utils/fixtures";
import { HomeHero, type HeroStock } from "./HomeHero";

vi.mock("@/components/public/chat/ChatProvider", () => ({
  useChatController: () => ({ openChat: vi.fn() }),
}));
vi.stubGlobal(
  "IntersectionObserver",
  class {
    observe() {}
    disconnect() {}
  },
);

const t = getDictionary("en");
const empty = { count: 0, min: null, max: null };

function unitLink(name: string) {
  const table = screen.getByLabelText(t.table.label);
  return within(table).getByRole("link", { name: new RegExp(`^${name}`) });
}

function renderHero(stock: HeroStock) {
  render(
    <I18nProvider locale="en" dictionary={t}>
      <ShopProvider settings={makeShopSettings()}>
        <HomeHero stock={stock} />
      </ShopProvider>
    </I18nProvider>,
  );
}

describe("HomeHero", () => {
  it("sends a category with nothing listed to the contact page, not an empty list", () => {
    renderHero({ laptops: { count: 5, min: 20000, max: 60000 }, cctv: empty, printers: empty });
    expect(unitLink(t.services.items.laptops.title)).toHaveAttribute(
      "href",
      "/inventory?category=laptops",
    );
    expect(unitLink(t.services.items.printers.title)).toHaveAttribute("href", "/contact");
    expect(unitLink(t.services.items.cctv.title)).toHaveAttribute("href", "/contact");
  });

  it("opens a category's shelf once it has something listed", () => {
    renderHero({ laptops: empty, cctv: { count: 2, min: null, max: null }, printers: empty });
    expect(unitLink(t.services.items.cctv.title)).toHaveAttribute(
      "href",
      "/inventory?category=cctv",
    );
  });

  it("names the ask button in words, not just an arrow icon", () => {
    renderHero({ laptops: empty, cctv: empty, printers: empty });
    expect(screen.getByRole("button", { name: t.hero.askButton })).toHaveTextContent(
      t.hero.askButton,
    );
  });
});
