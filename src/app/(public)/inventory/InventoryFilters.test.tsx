import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { InventoryFilters } from "./InventoryFilters";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const t = getDictionary("en");
const laptops = { slug: "laptops", label: "Laptops" };

function renderFilters(categories: Array<{ slug: string; label: string }>) {
  render(
    <I18nProvider locale="en" dictionary={t}>
      <InventoryFilters categories={categories} brands={["Dell", "HP"]} />
    </I18nProvider>,
  );
}

describe("InventoryFilters", () => {
  it("offers no category menu while only one category has products", () => {
    renderFilters([laptops]);
    expect(screen.queryByRole("combobox", { name: t.inventory.category })).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: t.inventory.brand })).toBeInTheDocument();
  });

  it("offers the category menu once a second category has products", () => {
    renderFilters([laptops, { slug: "printers", label: "Printers" }]);
    expect(screen.getByRole("combobox", { name: t.inventory.category })).toBeInTheDocument();
  });
});
