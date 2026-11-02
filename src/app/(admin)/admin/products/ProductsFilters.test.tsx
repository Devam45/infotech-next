import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { ProductsFilters } from "./ProductsFilters";

const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/admin/products",
  useSearchParams: () => new URLSearchParams("q=dell&page=2"),
}));

const admin = getDictionary("en").admin;

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  replace.mockReset();
});

function renderFilters() {
  render(
    <I18nProvider locale="en" dictionary={{ admin }}>
      <ProductsFilters categories={[]} brands={[]} />
    </I18nProvider>,
  );
}

describe("ProductsFilters", () => {
  it("leaves the URL (and its page number) alone when the page opens", async () => {
    renderFilters();
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(replace).not.toHaveBeenCalled();
  });

  it("searches 300 ms after typing and goes back to page 1", async () => {
    renderFilters();
    fireEvent.change(screen.getByLabelText(admin.products.searchLabel), {
      target: { value: "hp" },
    });
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(replace).toHaveBeenCalledWith("/admin/products?q=hp");
  });
});
