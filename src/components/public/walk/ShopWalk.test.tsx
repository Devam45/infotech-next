import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { ShopProvider } from "@/components/providers/ShopProvider";
import { makeShopSettings } from "@/test-utils/fixtures";
import { ShopWalk } from "./ShopWalk";
import { walkStops } from "./walk-stops";

const openChat = vi.fn();
vi.mock("@/components/public/chat/ChatProvider", () => ({
  useChatController: () => ({ openChat }),
}));
// No WebGL here, as on some old phones: everything must work without the 3D picture.
vi.mock("@/components/public/shop3d/shop-scene", () => ({ buildShop: async () => null }));

const t = getDictionary("en");
const names = ["Model a", "Model b", "Model c"];
const stops = walkStops(
  names.map((name, i) => ({
    slug: "laptops",
    product: {
      id: `p${i}`,
      name,
      brand: "Dell",
      model: null,
      condition: "refurbished" as const,
      isFeatured: false,
      inStock: true,
      priceMin: null,
      priceMax: null,
      keySpecs: [["RAM", "8GB"]] as Array<[string, string]>,
      imageUrl: null,
      sampleUrl: null,
    },
  })),
  t,
  { locality: "Testnagar" },
);

beforeEach(() => {
  openChat.mockClear();
  window.history.replaceState(null, "", "/");
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as never;
  Element.prototype.scrollIntoView = vi.fn();
  // jsdom has no layout: put the panels one below the other.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const at = [...document.querySelectorAll("[data-panel]")].indexOf(this);
    return { top: at * 1000, bottom: at * 1000 + 1000 } as DOMRect;
  });
});

function renderWalk() {
  render(
    <I18nProvider locale="en" dictionary={t}>
      <ShopProvider settings={makeShopSettings()}>
        <ShopWalk stops={stops} now={12 * 60} />
      </ShopProvider>
    </I18nProvider>,
  );
}
const open = (name: string) =>
  fireEvent.click(screen.getByRole("link", { name: new RegExp(name) }));

describe("ShopWalk", () => {
  it("shows no gate switch while there is no gate to open", () => {
    renderWalk();
    expect(screen.queryByRole("switch", { name: t.walk.gate })).toBeNull();
  });

  it("opens a product in place with every option", () => {
    renderWalk();
    open("Model b");
    expect(window.location.search).toBe("?see=p1");
    expect(screen.getByRole("heading", { name: "Dell Model b" })).toBeVisible();
    expect(screen.getByRole("link", { name: t.walk.details })).toHaveAttribute(
      "href",
      "/inventory/p1",
    );
    const card = screen.getByTestId("walk-item");
    expect(within(card).getByRole("link", { name: t.common.whatsapp })).toHaveAttribute(
      "href",
      expect.stringContaining("Dell%20Model%20b"),
    );
    expect(within(card).getByRole("link", { name: t.fab.call })).toHaveAttribute(
      "href",
      "tel:+919000000001",
    );
    fireEvent.click(within(card).getByRole("button", { name: t.common.askAi }));
    expect(openChat).toHaveBeenCalledWith(expect.stringContaining("Dell Model b"));
  });

  it("steps to the next item and round to the first", () => {
    renderWalk();
    open("Model c");
    fireEvent.click(within(screen.getByTestId("walk-item")).getByRole("button", { name: "Next" }));
    expect(screen.getByRole("heading", { name: "Dell Model a" })).toBeVisible();
    expect(window.location.search).toBe("?see=p0");
  });

  it("goes back to the list with the button, Escape and the browser's Back", async () => {
    renderWalk();
    open("Model a");
    fireEvent.click(screen.getByRole("button", { name: "Back to Laptops" }));
    await waitFor(() => expect(screen.queryByTestId("walk-item")).toBeNull());
    expect(window.location.search).toBe("");

    open("Model a");
    fireEvent.keyDown(screen.getByTestId("walk-item"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("walk-item")).toBeNull());

    open("Model a");
    window.history.back();
    await waitFor(() => expect(screen.queryByTestId("walk-item")).toBeNull());
  });

  it("opens the item a shared link points to", () => {
    window.history.replaceState(null, "", "/?see=repair-printer");
    renderWalk();
    expect(screen.getByRole("heading", { name: t.repairs.devices.printer.name })).toBeVisible();
  });

  it("always offers the way back, the stops and the way on", () => {
    renderWalk();
    const bar = screen.getByRole("navigation", { name: t.walk.label });
    expect(within(bar).getByRole("button", { name: t.common.back })).toBeDisabled();
    expect(within(bar).getByRole("button", { name: t.common.next })).toBeEnabled();
    for (const stop of Object.values(t.walk.stops))
      expect(within(bar).getByRole("button", { name: stop.name })).toBeEnabled();
  });
});
