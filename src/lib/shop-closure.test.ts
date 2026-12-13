import { describe, expect, it } from "vitest";
import {
  addDays,
  closureAnnounced,
  isClosureDay,
  zonedDate,
  type ShopClosure,
} from "./shop-closure";

const CLOSURE: ShopClosure = { from: "2026-12-14", until: "2026-12-19", reason: "renovation work" };
const TZ = "Asia/Kolkata";

/** A UTC Date for an IST wall-clock time (IST = UTC+5:30). */
const ist = (isoLocal: string) => new Date(`${isoLocal}+05:30`);

describe("zonedDate", () => {
  it("gives the calendar date in the shop's time zone, not UTC", () => {
    expect(zonedDate(ist("2026-12-20T00:10:00"), TZ)).toBe("2026-12-20"); // still the 19th in UTC
    expect(zonedDate(ist("2026-12-19T23:59:00"), TZ)).toBe("2026-12-19");
  });
});

describe("addDays", () => {
  it("moves across month and year ends", () => {
    expect(addDays("2026-12-19", 1)).toBe("2026-12-20");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("isClosureDay", () => {
  it("covers the first and last day and nothing outside them", () => {
    expect(isClosureDay(CLOSURE, "2026-12-13")).toBe(false);
    expect(isClosureDay(CLOSURE, "2026-12-14")).toBe(true);
    expect(isClosureDay(CLOSURE, "2026-12-19")).toBe(true);
    expect(isClosureDay(CLOSURE, "2026-12-20")).toBe(false);
    expect(isClosureDay(null, "2026-12-15")).toBe(false);
  });
});

describe("closureAnnounced", () => {
  it("shows the notice ahead of the closure and through its last day", () => {
    expect(closureAnnounced(CLOSURE, ist("2026-12-13T18:30:00"), TZ)).toBe(true);
    expect(closureAnnounced(CLOSURE, ist("2026-12-16T12:00:00"), TZ)).toBe(true);
    expect(closureAnnounced(CLOSURE, ist("2026-12-19T23:59:00"), TZ)).toBe(true);
  });

  it("stops at midnight after the last day, so the site is back to normal on the 20th", () => {
    expect(closureAnnounced(CLOSURE, ist("2026-12-20T00:00:00"), TZ)).toBe(false);
    expect(closureAnnounced(null, ist("2026-12-16T12:00:00"), TZ)).toBe(false);
  });
});
