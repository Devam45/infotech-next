/** `text` cut to at most `max` characters at a word boundary, with "…" if shortened. */
export function summary(text: string | null | undefined, max: number): string {
  const s = (text ?? "").trim().replace(/\s+/g, " ");
  if (s.length <= max) return s;
  const cut = s.lastIndexOf(" ", max - 1);
  return `${s.slice(0, cut > 0 ? cut : max - 1).replace(/[\s,.;:–—-]+$/, "")}…`;
}
