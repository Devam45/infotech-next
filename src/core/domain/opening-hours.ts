/**
 * Opening-hours calculations over the owner-editable weekly schedule.
 *
 * Pure and locale-agnostic: functions return minutes and weekday keys,
 * never formatted strings. UI and prompt layers format them for the
 * reader's language. The schedule itself lives in shop_settings, so the
 * owner can change hours without a deploy.
 */

import type { OpeningWindow, WeeklyHours, Weekday } from "@/ports/types";
import { WEEKDAYS } from "@/ports/types";
import { addDays, isClosureDay, zonedDate, type ShopClosure } from "@/lib/shop-closure";

/** JS getDay() order (0 = Sunday) mapped to our weekday keys. */
const JS_DAY_TO_WEEKDAY: readonly Weekday[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export type OpenStatus =
  | { open: true; closesAtMinutes: number; minutesUntilClose: number }
  | {
      open: false;
      /** Next opening, or null if the schedule has no open windows at all. */
      next: { weekday: Weekday; dayOffset: number; opensAtMinutes: number } | null;
      /** Set when a closure keeps the shop shut until `next`: that day, YYYY-MM-DD. */
      reopens?: string;
    };

/** "HH:MM" → minutes since midnight. Returns NaN for malformed input. */
export function toMinutes(hhmm: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return Number.NaN;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Wall-clock weekday + minutes for `now` in the given IANA time zone. */
export function zonedNow(now: Date, timeZone: string): { weekday: Weekday; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekday = get("weekday").toLowerCase().slice(0, 3) as Weekday;
  return { weekday, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

function sortedWindows(
  windows: OpeningWindow[] | undefined,
): Array<{ start: number; end: number }> {
  return (windows ?? [])
    .map((w) => ({ start: toMinutes(w.open), end: toMinutes(w.close) }))
    .filter((w) => Number.isFinite(w.start) && Number.isFinite(w.end) && w.end > w.start)
    .sort((a, b) => a.start - b.start);
}

/** Whether the shop is open at a time of day; a day without hours borrows the next day's. */
export function isOpenAtTime(hours: WeeklyHours, day: Weekday, minutes: number): boolean {
  const from = WEEKDAYS.indexOf(day);
  const windows = [...WEEKDAYS.slice(from), ...WEEKDAYS.slice(0, from)]
    .map((d) => sortedWindows(hours[d]))
    .find((w) => w.length > 0);
  return Boolean(windows?.some((w) => minutes >= w.start && minutes < w.end));
}

/** Whether the shop is open at `now`, and when it next opens/closes; closure days count as closed. */
export function computeOpenStatus(
  hours: WeeklyHours,
  now: Date,
  timeZone: string,
  closure?: ShopClosure | null,
): OpenStatus {
  const { weekday, minutes } = zonedNow(now, timeZone);
  const date = zonedDate(now, timeZone);
  const closedToday = isClosureDay(closure, date);
  const today = closedToday ? [] : sortedWindows(hours[weekday]);

  const current = today.find((w) => minutes >= w.start && minutes < w.end);
  if (current) {
    return {
      open: true,
      closesAtMinutes: current.end,
      minutesUntilClose: current.end - minutes,
    };
  }

  const laterToday = today.find((w) => w.start > minutes);
  if (laterToday) {
    return { open: false, next: { weekday, dayOffset: 0, opensAtMinutes: laterToday.start } };
  }

  const todayIndex = JS_DAY_TO_WEEKDAY.indexOf(weekday);
  // A week past the closure's last day always reaches an open day, if there is one.
  const closureDaysLeft =
    closure && closure.until >= date
      ? (Date.parse(closure.until) - Date.parse(date)) / 86_400_000
      : 0;
  let skippedClosure = closedToday;
  for (let offset = 1; offset <= 7 + closureDaysLeft; offset++) {
    const day = JS_DAY_TO_WEEKDAY[(todayIndex + offset) % 7]!;
    const nextDate = addDays(date, offset);
    if (isClosureDay(closure, nextDate)) {
      skippedClosure = true;
      continue;
    }
    const first = sortedWindows(hours[day])[0];
    if (first) {
      const next = { weekday: day, dayOffset: offset, opensAtMinutes: first.start };
      return skippedClosure ? { open: false, next, reopens: nextDate } : { open: false, next };
    }
  }
  return { open: false, next: null };
}

/** Validation errors for a schedule, keyed by weekday. Empty when valid. */
export function validateWeeklyHours(hours: WeeklyHours): Partial<Record<Weekday, string>> {
  const errors: Partial<Record<Weekday, string>> = {};
  for (const day of WEEKDAYS) {
    const raw = hours[day] ?? [];
    const windows = raw.map((w) => ({ start: toMinutes(w.open), end: toMinutes(w.close) }));
    if (windows.some((w) => !Number.isFinite(w.start) || !Number.isFinite(w.end))) {
      errors[day] = "invalid_time";
      continue;
    }
    if (windows.some((w) => w.end <= w.start)) {
      errors[day] = "close_before_open";
      continue;
    }
    const sorted = [...windows].sort((a, b) => a.start - b.start);
    if (sorted.some((w, i) => i > 0 && w.start < sorted[i - 1]!.end)) {
      errors[day] = "overlap";
    }
  }
  return errors;
}

export interface HoursGroup {
  days: Weekday[];
  windows: Array<{ openMinutes: number; closeMinutes: number }>;
}

/** Collapse consecutive weekdays with identical windows (Mon-first order). */
export function groupWeeklyHours(hours: WeeklyHours): HoursGroup[] {
  const groups: HoursGroup[] = [];
  let lastKey = "";
  for (const day of WEEKDAYS) {
    const windows = sortedWindows(hours[day]).map((w) => ({
      openMinutes: w.start,
      closeMinutes: w.end,
    }));
    const key = JSON.stringify(windows);
    const last = groups[groups.length - 1];
    if (last && key === lastKey) last.days.push(day);
    else groups.push({ days: [day], windows });
    lastKey = key;
  }
  return groups;
}
