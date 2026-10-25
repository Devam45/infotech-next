/**
 * Dropdown options for the shop's time zone and country, from the
 * runtime's own Intl data (no hand-kept lists). The saved value is always
 * included, so an unusual stored value still shows.
 */

export interface Option {
  value: string;
  label: string;
}

export function timeZoneOptions(current: string): Option[] {
  const zones =
    typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  return Array.from(new Set([current, ...zones].filter(Boolean)))
    .sort()
    .map((zone) => ({ value: zone, label: zone.replaceAll("_", " ") }));
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** ISO 3166 two-letter codes the runtime can name, labelled in the admin's language. */
export function countryOptions(current: string, locale: string): Option[] {
  const names = new Intl.DisplayNames([locale], { type: "region", fallback: "none" });
  const options: Option[] = [];
  for (const a of LETTERS) {
    for (const b of LETTERS) {
      const code = a + b;
      const name = names.of(code);
      if (name) options.push({ value: code, label: `${name} (${code})` });
      else if (code === current) options.push({ value: code, label: code });
    }
  }
  return options.sort((x, y) => x.label.localeCompare(y.label, locale));
}
