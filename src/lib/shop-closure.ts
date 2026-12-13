/**
 * A temporary closure: whole days the shop is shut, as calendar dates in the
 * shop's time zone. From now until its last day ends, the site shows a notice,
 * and the open badge and the chat treat those days as closed. The day after,
 * everything is back to normal without a deploy.
 */

export interface ShopClosure {
  /** First closed day, YYYY-MM-DD. */
  from: string;
  /** Last closed day (inclusive), YYYY-MM-DD. */
  until: string;
  /** Why, in English, for the chat. The site's wording (en/hi/mr) is the dictionaries' `closure` section. */
  reason: string;
}

// shortcut: one closure set in code for the December 2026 renovation; move it to
// Admin → Settings (shop_settings) when the owner needs to post closures themselves.
export const SHOP_CLOSURE: ShopClosure | null = {
  from: "2026-12-14",
  until: "2026-12-19",
  reason: "renovation work",
};

/** YYYY-MM-DD of `now` in the given IANA time zone. */
export function zonedDate(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** The calendar date `days` after a YYYY-MM-DD date. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! + days)).toISOString().slice(0, 10);
}

/** "2026-12-20" → "Sunday, 20 December 2026" (English, for the chat and its graders). */
export function longDate(date: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** Whether the shop is shut all day on `date` (YYYY-MM-DD). */
export function isClosureDay(closure: ShopClosure | null | undefined, date: string): boolean {
  return !!closure && date >= closure.from && date <= closure.until;
}

/** Whether customers should be told about the closure at `now`: until its last day ends. */
export function closureAnnounced(
  closure: ShopClosure | null | undefined,
  now: Date,
  timeZone: string,
): closure is ShopClosure {
  return !!closure && zonedDate(now, timeZone) <= closure.until;
}
