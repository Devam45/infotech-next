/**
 * Server-side i18n access for Server Components, route handlers and
 * server actions. Reads the visitor's locale cookie, falling back to
 * Accept-Language.
 */

import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, isLocale, negotiateLocale, type Locale } from "./config";
import { getDictionary, type Dictionary } from "./dictionaries";

export function getLocale(): Locale {
  const fromCookie = cookies().get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  return negotiateLocale(headers().get("accept-language"));
}

export function getI18n(): { locale: Locale; t: Dictionary } {
  const locale = getLocale();
  return { locale, t: getDictionary(locale) };
}
