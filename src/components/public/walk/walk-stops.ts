/**
 * What stands at each stop of the 3D shop: the products in stock, and the
 * work the shop does. Every item says where it leads and what to ask, so the
 * page can open it with its options.
 */

import { DeviceTypeSchema } from "@/core/domain/Ticket";
import { interpolate } from "@/i18n/format";
import type { Dictionary } from "@/i18n/dictionaries";
import { productTitle } from "@/lib/product-title";
import type { ProductCardData } from "@/components/public/product-card-data";
import type { ThingKind } from "@/components/public/shop3d/shop-scene";

export type StopKey = keyof Dictionary["walk"]["stops"];

export interface ShelfProduct {
  /** Slug of the product's category. */
  slug: string;
  product: ProductCardData;
}

export interface WalkItem {
  id: string;
  /** Its model in the 3D shop, or null when there is no room for one. */
  kind: ThingKind | null;
  /** Printed on its screen or box. */
  label: string;
  name: string;
  body: string;
  href: string;
  /** The words on the button that leads to `href`. */
  action: string;
  whatsapp: string;
  ask: string;
  product?: ProductCardData;
}

export interface WalkStop {
  key: StopKey;
  items: WalkItem[];
}

/** The counter holds six; the rest are one tap away in the stock list. */
export const MAX_ON_SHELF = 6;
/** Beside the ink and the repairs there is room for two boxes. */
const MAX_BOXES = 2;

export function walkStops(
  shelf: ShelfProduct[],
  t: Dictionary,
  vars: Record<string, string>,
): WalkStop[] {
  const devices = t.repairs.devices;

  const products = (slugs: string[], kindOf: (slug: string) => ThingKind, max: number) =>
    shelf
      .filter((s) => slugs.includes(s.slug))
      .slice(0, max)
      .map(({ slug, product }): WalkItem => {
        const name = productTitle(product.brand, product.name);
        return {
          id: product.id,
          kind: kindOf(slug),
          label: product.brand ?? name,
          name,
          body: product.keySpecs.map(([, value]) => value).join(" · "),
          href: `/inventory/${product.id}`,
          action: t.walk.details,
          whatsapp: interpolate(t.wa.product, { product: name }),
          ask: interpolate(t.product.askAiPrompt, { product: name }),
          product,
        };
      });

  const job = (device: keyof typeof devices, index: number, kind: ThingKind): WalkItem => {
    const { title, body } = devices[device].jobs[index]!;
    return {
      id: `${device}-${index}`,
      kind,
      label: title,
      name: title,
      body,
      href: `/repairs/${device}#job-${index}`,
      action: t.walk.seeRepair,
      whatsapp: `${devices[device].whatsapp}${title}`,
      ask: interpolate(t.walk.askAbout, { what: title }),
    };
  };

  const repair = (device: keyof typeof devices, kind: ThingKind): WalkItem => ({
    id: `repair-${device}`,
    kind,
    label: t.gallery.device[device],
    name: devices[device].name,
    body: interpolate(devices[device].intro, vars),
    href: `/repairs/${device}`,
    action: t.walk.seeRepair,
    whatsapp: devices[device].whatsapp,
    ask: interpolate(t.walk.askAbout, { what: devices[device].name }),
  });

  const benchModel = { laptop: "laptop", desktop: "openPc", printer: "printer", cctv: "camera" };
  const printers = products(["printers"], () => "printer", MAX_BOXES);
  const buyPrinter: WalkItem = {
    id: "buy-printer",
    kind: printers.length ? null : "printer",
    label: t.walk.buyPrinter,
    name: t.walk.buyPrinter,
    body: t.services.items.printers.description,
    href: printers.length ? "/inventory?category=printers" : "/contact",
    action: printers.length ? t.hero.browse : t.cta.visit,
    whatsapp: t.walk.buyPrinterMessage,
    ask: t.walk.buyPrinterMessage,
  };

  const cameras = products(
    ["cctv", "cameras", "nvr-dvr"],
    (slug) => (slug === "nvr-dvr" ? "recorder" : "camera"),
    MAX_ON_SHELF,
  );
  // One camera, recorder, cable and TV hang in the corner: the first of each kind gets it.
  const taken = new Set<ThingKind | null>();
  const cctv = [
    ...cameras,
    job("cctv", 0, "camera"),
    job("cctv", 1, "recorder"),
    job("cctv", 2, "cable"),
    job("cctv", 3, "tv"),
  ].map((item) => {
    const free = !taken.has(item.kind);
    taken.add(item.kind);
    return free ? item : { ...item, kind: null };
  });

  return [
    {
      key: "laptops",
      items: products(
        ["laptops", "desktops"],
        (slug) => (slug === "desktops" ? "tower" : "laptop"),
        MAX_ON_SHELF,
      ),
    },
    {
      key: "repairs",
      items: DeviceTypeSchema.options.map((d) => repair(d, benchModel[d] as ThingKind)),
    },
    {
      key: "printers",
      items: [...printers, buyPrinter, job("printer", 2, "ink"), repair("printer", "printer")].map(
        // The bench already uses this id for the same repair.
        (item) => (item.id === "repair-printer" ? { ...item, id: "fix-printer" } : item),
      ),
    },
    { key: "cctv", items: cctv },
  ];
}
