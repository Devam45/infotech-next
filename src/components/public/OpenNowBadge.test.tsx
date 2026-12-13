import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShopProvider } from "@/components/providers/ShopProvider";
import { I18nProvider } from "@/i18n/client";
import { publicDictionary } from "@/i18n/dictionaries";
import { en } from "@/i18n/dictionaries/en";
import { makeShopSettings } from "@/test-utils/fixtures";
import { OpenNowBadge } from "./OpenNowBadge";

afterEach(() => vi.useRealTimers());

/** The badge's text at an IST wall-clock time (fixture: Sunday opens at 10 am). */
function badgeAt(isoLocal: string) {
  vi.useFakeTimers({ now: new Date(`${isoLocal}+05:30`) });
  render(
    <I18nProvider locale="en" dictionary={publicDictionary(en)}>
      <ShopProvider settings={makeShopSettings()}>
        <OpenNowBadge />
      </ShopProvider>
    </I18nProvider>,
  );
  return screen.getByRole("status");
}

// These follow SHOP_CLOSURE (14–19 December 2026).
describe("OpenNowBadge around the shop's closure", () => {
  it("gives the reopening date, not 'tomorrow', when the shop shuts the evening before", () => {
    expect(badgeAt("2026-12-13T21:30:00")).toHaveTextContent("Closed · Opens 20 Dec, 10 am");
  });

  it("shows closed during normal opening hours on a closed day", () => {
    expect(badgeAt("2026-12-15T11:00:00")).toHaveTextContent("Closed · Opens 20 Dec, 10 am");
  });

  it("is back to normal on the 20th", () => {
    expect(badgeAt("2026-12-20T11:00:00")).toHaveTextContent("Open now");
  });
});
