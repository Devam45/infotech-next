/**
 * Pure helpers that turn shop facts into links and display strings.
 * Lives in lib (a leaf layer), so it takes plain values — callers pass
 * fields from the ShopSettings record.
 */

/** Digits-only form used by wa.me and tel: links. */
export function phoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

/** wa.me deeplink with a prefilled message. */
export function whatsappUrl(phoneE164: string, message?: string): string {
  const base = `https://wa.me/${phoneDigits(phoneE164)}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** tel: link that keeps a leading + for international numbers. */
export function telUrl(phone: string): string {
  const trimmed = phone.trim();
  return `tel:${trimmed.startsWith("+") ? "+" : ""}${phoneDigits(trimmed)}`;
}

export interface AddressParts {
  address_street: string;
  address_locality: string;
  address_region: string;
  postal_code: string;
}

/** Street on its own lines (split on commas), then "Locality, Region PIN". */
export function addressLines(a: AddressParts): string[] {
  const street = a.address_street
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return [...street, `${a.address_locality}, ${a.address_region} ${a.postal_code}`.trim()];
}

export function oneLineAddress(a: AddressParts): string {
  return addressLines(a).join(", ");
}

/** Google Maps search link for the shop. */
export function mapsSearchUrl(shopName: string, a: AddressParts): string {
  const q = `${shopName}, ${a.address_locality}, ${a.address_region} ${a.postal_code}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/** Embeddable map URL (no API key) centred on coordinates or the address. */
export function mapsEmbedUrl(
  shopName: string,
  a: AddressParts,
  coords: { latitude: number | null; longitude: number | null },
): string {
  const q =
    coords.latitude != null && coords.longitude != null
      ? `${coords.latitude},${coords.longitude}`
      : `${shopName}, ${oneLineAddress(a)}`;
  return `https://www.google.com/maps?q=${encodeURIComponent(q)}&z=17&output=embed`;
}

/** Split a short name into a lead word and the rest, for two-tone wordmarks. */
export function splitWordmark(shortName: string): [string, string] {
  const [first = "", ...rest] = shortName.trim().split(/\s+/);
  return [first, rest.join(" ")];
}
