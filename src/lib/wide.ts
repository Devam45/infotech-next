/**
 * Room for text beside a 3D picture. Phones and upright tablets put the
 * picture above the text instead. In the styles this is the
 * `wide:` variant, and `narrow:` is its opposite.
 */
export const WIDE = "(min-width: 640px) and (min-aspect-ratio: 1/1)";

export const isWide = () => window.matchMedia(WIDE).matches;
