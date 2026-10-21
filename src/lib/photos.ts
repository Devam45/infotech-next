/**
 * The shop's own photographs, one entry per place on the site that shows one.
 * Alt text lives in the dictionaries under `photos.<key>`.
 *
 * shortcut: these are labelled SVG placeholders; replace each with the real
 * photo in /public/photos and update src, width and height here.
 */
export const SHOP_PHOTOS = {
  shopFront: { src: "/photos/shop-front.svg", width: 1200, height: 900 },
  ownerCounter: { src: "/photos/owner-counter.svg", width: 1200, height: 900 },
  repairBench: { src: "/photos/repair-bench.svg", width: 1200, height: 900 },
  shopInterior: { src: "/photos/shop-interior.svg", width: 1200, height: 900 },
} as const;
