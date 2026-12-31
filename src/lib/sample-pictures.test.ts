import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { SAMPLE_PICTURES, categorySample, samplePicture } from "./sample-pictures";

it("gives a product its own picture first, then the picture of its category", () => {
  const [id, name] = Object.entries(SAMPLE_PICTURES.products)[0]!;
  expect(samplePicture(id, "laptops")).toBe(`/samples/${name}.webp`);
  expect(samplePicture("a-new-product", "keyboards")).toBe("/samples/keyboards.webp");
});

it("has nothing for a category without a picture", () => {
  expect(samplePicture("a-new-product", "drones")).toBeNull();
  expect(samplePicture("a-new-product", null)).toBeNull();
  expect(categorySample("toString")).toBeNull();
});

it("names only pictures that exist", () => {
  const names = [...SAMPLE_PICTURES.categories, ...Object.values(SAMPLE_PICTURES.products)];
  const missing = names.filter(
    (n) => !existsSync(join(process.cwd(), "public/samples", `${n}.webp`)),
  );
  expect(missing).toEqual([]);
});
