/** Short, human-quotable reference like "L-1A2B3C" (lead) or "T-1A2B3C" (repair or installation). */
export function referenceCode(prefix: "L" | "T", id: string): string {
  return `${prefix}-${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}
