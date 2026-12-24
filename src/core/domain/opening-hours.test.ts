import { describe, expect, it } from "vitest";
import type { WeeklyHours } from "@/ports/types";
import {
  isOpenAtTime,
  computeOpenStatus,
  groupWeeklyHours,
  toMinutes,
  validateWeeklyHours,
  zonedNow,
} from "./opening-hours";

const split = [
  { open: "10:00", close: "14:00" },
  { open: "17:00", close: "21:00" },
];
const HOURS: WeeklyHours = {
  mon: [{ open: "10:00", close: "13:00" }],
  tue: split,
  wed: split,
  thu: split,
  fri: split,
  sat: split,
  sun: split,
};
const TZ = "Asia/Kolkata";

/** Build a UTC Date for a given IST wall-clock time (IST = UTC+5:30). */
function ist(isoLocal: string): Date {
  return new Date(`${isoLocal}+05:30`);
}

describe("computeOpenStatus with a closure", () => {
  // Monday 14 to Saturday 19 December 2026; Sunday the 20th is a normal day.
  const closure = { from: "2026-12-14", until: "2026-12-19", reason: "renovation work" };

  it("keeps the day before the closure normal", () => {
    expect(computeOpenStatus(HOURS, ist("2026-12-13T12:00:00"), TZ, closure)).toMatchObject({
      open: true,
    });
  });

  it("skips the closed days when the shop shuts the evening before", () => {
    expect(computeOpenStatus(HOURS, ist("2026-12-13T21:30:00"), TZ, closure)).toEqual({
      open: false,
      next: { weekday: "sun", dayOffset: 7, opensAtMinutes: 600 },
      reopens: "2026-12-20",
    });
  });

  it("is closed during opening hours on a closed day", () => {
    expect(computeOpenStatus(HOURS, ist("2026-12-15T11:00:00"), TZ, closure)).toEqual({
      open: false,
      next: { weekday: "sun", dayOffset: 5, opensAtMinutes: 600 },
      reopens: "2026-12-20",
    });
  });

  it("opens again as usual the day after", () => {
    expect(computeOpenStatus(HOURS, ist("2026-12-20T10:30:00"), TZ, closure)).toMatchObject({
      open: true,
    });
  });

  it("leaves other weeks unchanged", () => {
    expect(computeOpenStatus(HOURS, ist("2026-12-21T22:00:00"), TZ, closure)).toEqual(
      computeOpenStatus(HOURS, ist("2026-12-21T22:00:00"), TZ),
    );
  });
});

describe("toMinutes", () => {
  it("parses HH:MM and rejects malformed values", () => {
    expect(toMinutes("09:30")).toBe(570);
    expect(toMinutes("24:00")).toBeNaN();
    expect(toMinutes("9am")).toBeNaN();
  });
});

describe("zonedNow", () => {
  it("resolves weekday and minutes in the shop time zone", () => {
    // 2026-09-21 is a Monday.
    expect(zonedNow(ist("2026-09-21T10:15:00"), TZ)).toEqual({ weekday: "mon", minutes: 615 });
  });
});

describe("computeOpenStatus", () => {
  it("is open inside a window and reports minutes until close", () => {
    const s = computeOpenStatus(HOURS, ist("2026-09-22T13:40:00"), TZ); // Tue
    expect(s).toEqual({ open: true, closesAtMinutes: 840, minutesUntilClose: 20 });
  });

  it("is closed during the lunch break and opens later today", () => {
    const s = computeOpenStatus(HOURS, ist("2026-09-22T15:00:00"), TZ);
    expect(s).toEqual({
      open: false,
      next: { weekday: "tue", dayOffset: 0, opensAtMinutes: 1020 },
    });
  });

  it("rolls over to the next day after closing", () => {
    const s = computeOpenStatus(HOURS, ist("2026-09-21T13:30:00"), TZ); // Mon after half-day
    expect(s).toEqual({
      open: false,
      next: { weekday: "tue", dayOffset: 1, opensAtMinutes: 600 },
    });
  });

  it("skips fully closed days", () => {
    const closedMonday: WeeklyHours = { ...HOURS, mon: [] };
    const s = computeOpenStatus(closedMonday, ist("2026-09-20T22:00:00"), TZ); // Sun night
    expect(s).toEqual({
      open: false,
      next: { weekday: "tue", dayOffset: 2, opensAtMinutes: 600 },
    });
  });

  it("returns next=null when the schedule is empty", () => {
    const empty = Object.fromEntries(
      Object.keys(HOURS).map((d) => [d, []]),
    ) as unknown as WeeklyHours;
    expect(computeOpenStatus(empty, new Date(), TZ)).toEqual({ open: false, next: null });
  });
});

describe("validateWeeklyHours", () => {
  it("accepts a valid schedule", () => {
    expect(validateWeeklyHours(HOURS)).toEqual({});
  });

  it("flags malformed, inverted and overlapping windows", () => {
    const bad: WeeklyHours = {
      ...HOURS,
      mon: [{ open: "10", close: "13:00" }],
      tue: [{ open: "14:00", close: "10:00" }],
      wed: [
        { open: "10:00", close: "14:00" },
        { open: "13:00", close: "18:00" },
      ],
    };
    expect(validateWeeklyHours(bad)).toEqual({
      mon: "invalid_time",
      tue: "close_before_open",
      wed: "overlap",
    });
  });
});

describe("groupWeeklyHours", () => {
  it("collapses consecutive days with the same windows", () => {
    const groups = groupWeeklyHours(HOURS);
    expect(groups.map((g) => g.days)).toEqual([
      ["mon"],
      ["tue", "wed", "thu", "fri", "sat", "sun"],
    ]);
    expect(groups[1]!.windows).toEqual([
      { openMinutes: 600, closeMinutes: 840 },
      { openMinutes: 1020, closeMinutes: 1260 },
    ]);
  });

  it("keeps closed days as groups with no windows", () => {
    const groups = groupWeeklyHours({ ...HOURS, wed: [] });
    expect(groups.map((g) => [g.days.join(","), g.windows.length])).toEqual([
      ["mon", 1],
      ["tue", 2],
      ["wed", 0],
      ["thu,fri,sat,sun", 2],
    ]);
  });
});

describe("isOpenAtTime", () => {
  it("follows that day's own windows", () => {
    expect(isOpenAtTime(HOURS, "tue", 11 * 60)).toBe(true);
    expect(isOpenAtTime(HOURS, "tue", 15 * 60)).toBe(false);
    expect(isOpenAtTime(HOURS, "tue", 21 * 60)).toBe(false);
  });

  it("takes the next day with hours when the shop is shut that day", () => {
    expect(isOpenAtTime({ ...HOURS, sun: [], mon: [] }, "sun", 18 * 60)).toBe(true);
  });

  it("is shut when no day has hours", () => {
    const none = { mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] };
    expect(isOpenAtTime(none, "mon", 12 * 60)).toBe(false);
  });
});
