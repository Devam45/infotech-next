import { describe, expect, it } from "vitest";
import { getDictionary } from "@/i18n/dictionaries";
import type { ProductCardData } from "@/components/public/product-card-data";
import { MAX_ON_SHELF, walkStops, type ShelfProduct } from "./walk-stops";

const t = getDictionary("en");
const vars = { locality: "Testnagar" };

function product(id: string, over: Partial<ProductCardData> = {}): ProductCardData {
  return {
    id,
    name: `Model ${id}`,
    brand: "Dell",
    model: null,
    condition: "new",
    isFeatured: false,
    inStock: true,
    priceMin: null,
    priceMax: null,
    keySpecs: [["RAM", "8GB"]],
    imageUrl: null,
    sampleUrl: null,
    ...over,
  };
}
const shelf = (slug: string, ...ids: string[]): ShelfProduct[] =>
  ids.map((id) => ({ slug, product: product(id) }));

describe("walkStops", () => {
  it("puts real laptops and desktops on the counter, each opening its own page", () => {
    const [laptops] = walkStops([...shelf("laptops", "a"), ...shelf("desktops", "b")], t, vars);
    expect(laptops!.items.map((i) => [i.id, i.kind, i.href])).toEqual([
      ["a", "laptop", "/inventory/a"],
      ["b", "tower", "/inventory/b"],
    ]);
    expect(laptops!.items[0]!.whatsapp).toContain("Dell Model a");
    expect(laptops!.items[0]!.ask).toContain("Dell Model a");
  });

  it("keeps to what fits on the counter", () => {
    const many = shelf("laptops", ..."abcdefghij");
    expect(walkStops(many, t, vars)[0]!.items).toHaveLength(MAX_ON_SHELF);
  });

  it("offers all four repairs, each opening its machine", () => {
    const repairs = walkStops([], t, vars)[1]!;
    expect(repairs.items.map((i) => i.href)).toEqual([
      "/repairs/laptop",
      "/repairs/desktop",
      "/repairs/printer",
      "/repairs/cctv",
    ]);
  });

  it("sends buyers to the shop when no printer is listed, and to the shelf when one is", () => {
    const buy = (stock: ShelfProduct[]) =>
      walkStops(stock, t, vars)[2]!.items.find((i) => i.id === "buy-printer")!.href;
    expect(buy([])).toBe("/contact");
    expect(buy(shelf("printers", "p"))).toBe("/inventory?category=printers");
  });

  it("shows listed cameras and recorders before the CCTV work", () => {
    const cctv = walkStops([...shelf("cameras", "c"), ...shelf("nvr-dvr", "n")], t, vars)[3]!;
    expect(cctv.items.slice(0, 2).map((i) => [i.id, i.kind])).toEqual([
      ["c", "camera"],
      ["n", "recorder"],
    ]);
    expect(cctv.items.at(-1)!.href).toBe("/repairs/cctv");
  });

  it("hangs each kind of CCTV thing once; the rest are listed without a model", () => {
    const { items } = walkStops(shelf("cameras", "c", "d"), t, vars)[3]!;
    const models = items.map((i) => i.kind).filter(Boolean);
    expect([...models].sort()).toEqual(["cable", "camera", "recorder", "tv"]);
    expect(items).toHaveLength(6);
  });

  it("never repeats an id, so every item has its own address", () => {
    const ids = walkStops(shelf("laptops", "a", "b"), t, vars).flatMap((s) =>
      s.items.map((i) => i.id),
    );
    expect(new Set(ids).size).toBe(ids.length);
  });
});
