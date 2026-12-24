import type { Locale } from "../config";
import { en, type Dictionary } from "./en";
import { hi } from "./hi";
import { mr } from "./mr";

export type { Dictionary };

const DICTIONARIES: Record<Locale, Dictionary> = { en, hi, mr };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}

/** The dictionary minus what only the server (repair pages) or the admin uses, for public client bundles. */
export function publicDictionary(dict: Dictionary): Partial<Dictionary> {
  const { admin: _admin, repairs: _repairs, ...rest } = dict;
  return rest as Partial<Dictionary>;
}
