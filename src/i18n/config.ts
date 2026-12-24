/**
 * Locale configuration — pure, importable from server and client code.
 *
 * Public pages have an address per language: /faq, /hi/faq, /mr/faq. The
 * middleware shows the same page for all three and stores the language in a
 * cookie. Addresses without a language follow that cookie, then the browser's
 * Accept-Language (search engines send none and get English).
 */

export const LOCALES = ["en", "hi", "mr"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "iss_locale";
export const LOCALE_COOKIE_OPTIONS = {
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
  sameSite: "lax",
} as const;
/** Request header the middleware sets on /hi and /mr addresses. */
export const LOCALE_HEADER = "x-locale";

export interface LocaleMeta {
  /** Name of the language in that language, for the switcher. */
  nativeName: string;
  /** Short switcher label. */
  short: string;
  /** BCP-47 tag for <html lang> and Intl formatting. */
  tag: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  en: { nativeName: "English", short: "EN", tag: "en-IN" },
  hi: { nativeName: "हिन्दी", short: "हि", tag: "hi-IN" },
  mr: { nativeName: "मराठी", short: "म", tag: "mr-IN" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** "/hi/faq" → hi and "/faq". English has no prefix: any other address → null and itself. */
export function splitLocalePath(pathname: string): { locale: Locale | null; path: string } {
  const [, first, ...rest] = pathname.split("/");
  if (!isLocale(first) || first === DEFAULT_LOCALE) return { locale: null, path: pathname };
  return { locale: first, path: `/${rest.join("/")}` };
}

/** The address of a page in one language, e.g. "/faq" → "/hi/faq". */
export function localePath(locale: Locale, path: string): string {
  if (locale === DEFAULT_LOCALE) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/**
 * Pick the best supported locale from an Accept-Language header,
 * honouring q-weights. Returns DEFAULT_LOCALE when nothing matches.
 */
export function negotiateLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const ranked = acceptLanguage
    .split(",")
    .map((entry, index) => {
      const [tag = "", ...params] = entry.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { base: tag.toLowerCase().split("-")[0] ?? "", q: q ? Number(q.slice(2)) : 1, index };
    })
    .filter((e) => e.base && Number.isFinite(e.q) && e.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  return ranked.map((e) => e.base).find(isLocale) ?? DEFAULT_LOCALE;
}
