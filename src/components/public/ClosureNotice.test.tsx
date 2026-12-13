import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/infrastructure/shop-settings", async () => {
  const { makeShopSettings } = await import("@/test-utils/fixtures");
  return { getShopSettings: async () => makeShopSettings() };
});
vi.mock("@/i18n/server", async () => {
  const { en } = await import("@/i18n/dictionaries/en");
  return { getI18n: async () => ({ locale: "en", t: en }) };
});

import { ClosureNotice } from "./ClosureNotice";

// These follow SHOP_CLOSURE (14–19 December 2026).
afterEach(() => vi.useRealTimers());

describe("ClosureNotice", () => {
  it("announces the dates, the reason and the reopening day ahead of the closure", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-13T18:30:00+05:30") });
    render(await ClosureNotice());
    const notice = screen.getByRole("complementary", { name: "Shop closure notice" });
    expect(notice).toHaveTextContent("Shop closed 14–19 December 2026");
    expect(notice).toHaveTextContent("Renovation work. We reopen on Sunday, 20 December.");
  });

  it("stays up on the last closed day", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-19T23:59:00+05:30") });
    expect(await ClosureNotice()).not.toBeNull();
  });

  it("is gone from the 20th, when the site is back to normal", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-20T00:00:00+05:30") });
    expect(await ClosureNotice()).toBeNull();
  });
});
