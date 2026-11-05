/**
 * The shop's own photographs, one entry per place on the site that shows one.
 * Alt text lives in the dictionaries under `photos.<key>`.
 *
 * Real photos of the shop, edited only for crop, level and light. Blurred before
 * publishing: the live CCTV screen and old prices on a poster and a banner.
 *
 * shortcut: cropped from WhatsApp copies (1600 px), so they look slightly soft on
 * high-density phones; re-crop from the camera originals when they're available.
 */
export const SHOP_PHOTOS = {
  shopFront: { src: "/photos/shop-front.jpg", width: 743, height: 557 },
  shopCounter: { src: "/photos/shop-counter.jpg", width: 1420, height: 1065 },
  shopShelves: { src: "/photos/shop-shelves.jpg", width: 1190, height: 540 },
  shopBoard: { src: "/photos/shop-board.jpg", width: 1200, height: 900 },
} as const;
