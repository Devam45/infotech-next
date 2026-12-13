/**
 * Locale-aware formatting helpers (pure; server + client).
 */

import { LOCALE_META, type Locale } from "./config";

/** Replace `{name}` placeholders. Unknown placeholders are left intact. */
export function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}

/** Indian-grouped rupees, e.g. ₹1,25,000. */
export function formatRupees(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(LOCALE_META[locale].tag, {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
    numberingSystem: "latn",
  }).format(amount);
}

/** "₹45,000 – ₹52,000", a single bound, or null when neither is known. */
export function formatPriceRange(
  min: number | null | undefined,
  max: number | null | undefined,
  locale: Locale,
): string | null {
  if (min != null && max != null && min !== max) {
    return `${formatRupees(min, locale)} – ${formatRupees(max, locale)}`;
  }
  const single = min ?? max;
  return single != null ? formatRupees(single, locale) : null;
}

/** Minutes since midnight → localized clock time ("2 PM", "दोपहर 2 बजे"). */
export function formatClock(minutes: number, locale: Locale): string {
  const date = new Date(Date.UTC(2000, 0, 1, Math.floor(minutes / 60), minutes % 60));
  return new Intl.DateTimeFormat(LOCALE_META[locale].tag, {
    hour: "numeric",
    minute: minutes % 60 === 0 ? undefined : "2-digit",
    hour12: true,
    timeZone: "UTC",
    numberingSystem: "latn",
  }).format(date);
}

/** Date (and optionally time) in the given zone, e.g. "22 Sept 2026, 2:05 pm". */
export function formatDateTime(
  iso: string | Date,
  locale: Locale,
  options: { timeZone?: string; withTime?: boolean } = {},
): string {
  return new Intl.DateTimeFormat(LOCALE_META[locale].tag, {
    dateStyle: "medium",
    ...(options.withTime ? { timeStyle: "short" } : {}),
    timeZone: options.timeZone ?? "Asia/Kolkata",
    numberingSystem: "latn",
  }).format(typeof iso === "string" ? new Date(iso) : iso);
}

/** A calendar date (YYYY-MM-DD) as written, e.g. "Sunday, 20 December". */
export function formatCalendarDate(
  date: string,
  locale: Locale,
  options: Intl.DateTimeFormatOptions,
): string {
  // UTC on both sides, so the day never shifts with the reader's time zone.
  return new Intl.DateTimeFormat(LOCALE_META[locale].tag, {
    ...options,
    timeZone: "UTC",
    numberingSystem: "latn",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** A span of calendar dates (YYYY-MM-DD), e.g. "14–19 December 2026". */
export function formatDateRange(from: string, until: string, locale: Locale): string {
  return new Intl.DateTimeFormat(LOCALE_META[locale].tag, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
    numberingSystem: "latn",
  }).formatRange(new Date(`${from}T00:00:00Z`), new Date(`${until}T00:00:00Z`));
}

/** Relative time like "5 minutes ago" / "5 मिनट पहले". */
export function formatRelative(iso: string, locale: Locale, now = Date.now()): string {
  const diffSec = Math.round((new Date(iso).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(LOCALE_META[locale].tag, { numeric: "auto" });
  const abs = Math.abs(diffSec);
  if (abs < 60) return rtf.format(diffSec, "second");
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diffSec / 86400), "day");
  return formatDateTime(iso, locale);
}

/**
 * Public price label (ADR-007: exact prices are never shown publicly).
 * A real range renders as "₹45,000 – ₹52,000"; a single known value
 * renders as the approximate label ("Around ₹45,000"); nothing known
 * renders as "Price on request".
 */
export function publicPriceLabel(
  min: number | null | undefined,
  max: number | null | undefined,
  locale: Locale,
  labels: { onRequest: string; approx: string },
): string {
  if (min != null && max != null && min !== max) {
    return `${formatRupees(Math.min(min, max), locale)} – ${formatRupees(Math.max(min, max), locale)}`;
  }
  const single = min ?? max;
  if (single == null) return labels.onRequest;
  return interpolate(labels.approx, { price: formatRupees(single, locale) });
}
