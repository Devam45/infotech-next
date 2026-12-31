/**
 * Pictures made for the site (3D renders, no brand logos), shown until the owner
 * uploads a real photo. An uploaded photo always wins; nothing here needs changing then.
 *
 * Files: `public/samples/<name>.webp`. A category's picture has the category's slug as
 * its name; a product gets its own only where the category's would look wrong.
 */
export const SAMPLE_PICTURES = {
  categories: [
    "laptops",
    "desktops",
    "printers",
    "cctv",
    "cameras",
    "nvr-dvr",
    "keyboards",
    "mice",
    "speakers",
    "headphones",
    "cables",
    "ram",
    "storage",
    "graphics-cards",
    "networking",
    "accessories",
  ],
  products: {
    "3c41d429-77f0-4e20-a6ac-9ae991bf5d97": "lenovo-thinkpad-e14",
    "75c628d1-be7a-4239-a377-9ec531686df1": "hp-pavilion-15-gaming",
    "9e2767fe-d9f0-4226-ac14-38c1487d0c05": "dell-inspiron-15-3000",
    "49900fc6-c598-4f04-8376-8c9a44c5697c": "refurbished-laptop-and-desktop",
  } as Record<string, string>,
};

const file = (name: string) => `/samples/${name}.webp`;

/** The picture for a type of product, or null when there is none. */
export function categorySample(slug: string | null | undefined): string | null {
  return slug && SAMPLE_PICTURES.categories.includes(slug) ? file(slug) : null;
}

/** The picture for a product without a photo: its own, else its category's, else null. */
export function samplePicture(id: string, slug: string | null | undefined): string | null {
  const own = SAMPLE_PICTURES.products[id];
  return own ? file(own) : categorySample(slug);
}
