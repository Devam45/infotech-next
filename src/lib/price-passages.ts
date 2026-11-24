/**
 * Knowledge-base files wrap their price passages in <!-- price --> … <!-- /price -->
 * (see knowledge-base/README.md). Normally only the markers are dropped; while the
 * shop's prices are on request (PRICES_ON_REQUEST) the passages go as well, so the
 * chat has no price to repeat.
 *
 * Stored chunks overlap, so one can start or end inside a passage: an unmatched
 * closing marker drops what comes before it, an unmatched opening marker what
 * comes after, and a marker cut in half at the start is ignored.
 * shortcut: assumes a passage is shorter than a chunk (~2,000 chars); a longer one
 * could leave a middle chunk with no marker. Keep price passages short.
 */

const OPEN = "<!-- price -->";
const CLOSE = "<!-- /price -->";

/** Length of a marker's tail (at least "-->") that an overlapping chunk starts with. */
function cutMarkerLength(text: string): number {
  for (const marker of [OPEN, CLOSE])
    for (let i = 1; i <= marker.length - 3; i++)
      if (text.startsWith(marker.slice(i))) return marker.length - i;
  return 0;
}

export function knowledgeText(text: string, pricesOnRequest: boolean): string {
  let rest = text.slice(cutMarkerLength(text));

  const firstClose = rest.indexOf(CLOSE);
  const firstOpen = rest.indexOf(OPEN);
  if (firstClose !== -1 && (firstOpen === -1 || firstClose < firstOpen)) {
    rest =
      (pricesOnRequest ? "" : rest.slice(0, firstClose)) + rest.slice(firstClose + CLOSE.length);
  }

  let out = "";
  let open = rest.indexOf(OPEN);
  while (open !== -1) {
    out += rest.slice(0, open);
    const close = rest.indexOf(CLOSE, open);
    const end = close === -1 ? rest.length : close;
    if (!pricesOnRequest) out += rest.slice(open + OPEN.length, end);
    rest = close === -1 ? "" : rest.slice(close + CLOSE.length);
    open = rest.indexOf(OPEN);
  }
  return (out + rest).trim();
}
