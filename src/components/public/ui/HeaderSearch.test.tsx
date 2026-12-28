import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { HeaderSearch } from "./HeaderSearch";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/" }));

const t = getDictionary("en");
beforeEach(() => {
  push.mockClear();
  render(
    <I18nProvider locale="en" dictionary={t}>
      <HeaderSearch />
    </I18nProvider>,
  );
});
const button = () => screen.getByRole("button", { name: t.nav.search });

describe("HeaderSearch", () => {
  it("opens on the icon and searches the stock for the words typed", () => {
    expect(button()).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button());
    const field = screen.getByRole("searchbox");
    expect(field).toHaveFocus();
    fireEvent.change(field, { target: { value: " ssd & ram " } });
    fireEvent.submit(field);
    expect(push).toHaveBeenCalledWith("/inventory?q=ssd%20%26%20ram");
    expect(button()).toHaveAttribute("aria-expanded", "false");
  });

  it("closes on Escape and gives the focus back to the icon", () => {
    fireEvent.click(button());
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    expect(button()).toHaveAttribute("aria-expanded", "false");
    expect(button()).toHaveFocus();
    expect(push).not.toHaveBeenCalled();
  });
});
