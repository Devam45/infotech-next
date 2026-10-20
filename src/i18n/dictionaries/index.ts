import type { Locale } from "../config";
import { en, type Dictionary } from "./en";
import { hi } from "./hi";
import { mr } from "./mr";

export type { Dictionary };

const DICTIONARIES: Record<Locale, Dictionary> = { en, hi, mr };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}

/** The dictionary minus the admin section, for public client bundles. */
export function publicDictionary(dict: Dictionary): Partial<Dictionary> {
  const { admin: _admin, ...rest } = dict as Dictionary & { admin?: unknown };
  return rest as Partial<Dictionary>;
}
