import { describe, expect, it } from "vitest";
import { negotiateLocale } from "./config";
import {
  formatCalendarDate,
  formatClock,
  formatDateRange,
  formatRupees,
  interpolate,
  publicPriceLabel,
} from "./format";

const labels = { onRequest: "Price on request", approx: "Around {price}" };

describe("interpolate", () => {
  it("fills known placeholders and leaves unknown ones", () => {
    expect(interpolate("Hi {name}, {missing}", { name: "Asha" })).toBe("Hi Asha, {missing}");
  });
});

describe("formatRupees", () => {
  it("uses Indian digit grouping", () => {
    expect(formatRupees(125000, "en")).toBe("₹1,25,000");
    expect(formatRupees(125000, "hi")).toBe("₹1,25,000");
  });
});

describe("publicPriceLabel", () => {
  it("shows ranges", () => {
    expect(publicPriceLabel(45000, 52000, "en", labels)).toBe("₹45,000 – ₹52,000");
  });

  it("never shows a bare exact price", () => {
    expect(publicPriceLabel(45000, 45000, "en", labels)).toBe("Around ₹45,000");
    expect(publicPriceLabel(null, 30000, "en", labels)).toBe("Around ₹30,000");
  });

  it("falls back to on-request", () => {
    expect(publicPriceLabel(null, null, "en", labels)).toBe("Price on request");
  });
});

describe("formatClock", () => {
  it("formats minutes as a localized clock time", () => {
    expect(formatClock(14 * 60, "en").toLowerCase()).toBe("2 pm");
    expect(formatClock(17 * 60 + 30, "en").toLowerCase()).toBe("5:30 pm");
  });
});

describe("calendar dates", () => {
  it("formats a day as written, whatever the reader's time zone", () => {
    const long = { weekday: "long", day: "numeric", month: "long" } as const;
    expect(formatCalendarDate("2026-12-20", "en", long)).toBe("Sunday, 20 December");
    expect(formatCalendarDate("2026-12-20", "hi", long)).toBe("रविवार, 20 दिसंबर");
  });

  it("formats a span of days compactly", () => {
    expect(formatDateRange("2026-12-14", "2026-12-19", "en")).toBe("14–19 December 2026");
  });
});

describe("negotiateLocale", () => {
  it("honours q-weights and falls back to English", () => {
    expect(negotiateLocale("mr-IN,mr;q=0.9,en;q=0.8")).toBe("mr");
    expect(negotiateLocale("fr-FR,hi;q=0.5,en;q=0.9")).toBe("en");
    expect(negotiateLocale("de-DE")).toBe("en");
    expect(negotiateLocale(null)).toBe("en");
  });
});
