/**
 * PostgREST `or` filter for the admin inbox search: the customer's name
 * contains the words typed, or their phone contains the digits typed.
 * Only letters, marks (Devanagari vowel signs) and digits pass through, so
 * the filter syntax (commas, parentheses, dots) cannot be injected.
 */
export function customerSearchFilter(query: string): string | null {
  const words = query.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  if (words.length === 0) return null;
  const terms = [`customer_name.ilike.*${words.join("*")}*`];
  const digits = query.replace(/\D/g, "");
  if (digits.length >= 3) terms.push(`customer_phone.ilike.*${digits}*`);
  return terms.join(",");
}
