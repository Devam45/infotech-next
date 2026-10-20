"use client";

/**
 * Client-side i18n context. The root layout provides the public part of
 * the dictionary; the admin layout re-provides it with the admin section.
 */

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Locale } from "./config";
import type { Dictionary } from "./dictionaries";

interface I18nValue {
  locale: Locale;
  t: Dictionary;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Partial<Dictionary>;
  children: ReactNode;
}) {
  const parent = useContext(I18nContext);
  const value = useMemo<I18nValue>(
    () => ({
      locale,
      t: { ...(parent?.t ?? {}), ...dictionary } as Dictionary,
    }),
    [locale, dictionary, parent],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside <I18nProvider>");
  return value;
}
