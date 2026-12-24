/**
 * Server-side i18n access for Server Components, route handlers and
 * server actions. The language in the address (/hi/…) wins, then the
 * visitor's locale cookie, then Accept-Language.
 */

import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, LOCALE_HEADER, isLocale, negotiateLocale, type Locale } from "./config";
import { getDictionary, type Dictionary } from "./dictionaries";

export async function getLocale(): Promise<Locale> {
  const requested = await headers();
  const fromAddress = requested.get(LOCALE_HEADER);
  if (isLocale(fromAddress)) return fromAddress;
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  return negotiateLocale(requested.get("accept-language"));
}

export async function getI18n(): Promise<{ locale: Locale; t: Dictionary }> {
  const locale = await getLocale();
  return { locale, t: getDictionary(locale) };
}
