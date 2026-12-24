import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { InventoryFilters } from "./InventoryFilters";

const push = vi.fn();
let query = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(query),
}));

const t = getDictionary("en");
const laptops = { slug: "laptops", label: "Laptops" };

beforeEach(() => {
  push.mockClear();
  query = "";
});

function renderFilters(categories: Array<{ slug: string; label: string }>) {
  render(
    <I18nProvider locale="en" dictionary={t}>
      <InventoryFilters categories={categories} brands={["Dell", "HP"]} head={null}>
        <p>The list</p>
      </InventoryFilters>
    </I18nProvider>,
  );
}

describe("InventoryFilters", () => {
  it("offers no categories while only one category has products", () => {
    renderFilters([laptops]);
    expect(screen.queryByRole("group", { name: t.inventory.category })).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: t.inventory.brand })).toBeInTheDocument();
    expect(screen.getByText("The list")).toBeInTheDocument();
  });

  it("offers the categories once a second category has products", () => {
    renderFilters([laptops, { slug: "printers", label: "Printers" }]);
    expect(screen.getByRole("group", { name: t.inventory.category })).toBeInTheDocument();
  });

  it("keeps the search when a brand is chosen, and goes back to page one", () => {
    query = "q=gaming&page=2";
    renderFilters([laptops]);
    const brands = within(screen.getByRole("group", { name: t.inventory.brand }));
    fireEvent.click(brands.getByRole("button", { name: "Dell" }));
    expect(push).toHaveBeenCalledWith("/inventory?q=gaming&brand=Dell", { scroll: false });
  });
});
