import { describe, expect, it } from "vitest";
import { en } from "./en";
import { hi } from "./hi";
import { mr } from "./mr";

type Leaf = { path: string; value: string };

function leaves(node: unknown, path = ""): Leaf[] {
  if (typeof node === "string") return [{ path, value: node }];
  if (Array.isArray(node)) return node.flatMap((v, i) => leaves(v, `${path}[${i}]`));
  if (node && typeof node === "object") {
    return Object.entries(node).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
  }
  return [];
}

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const DEVANAGARI = /[ऀ-ॿ]/;

describe.each([
  ["hi", hi],
  ["mr", mr],
])("%s dictionary", (_name, dict) => {
  const source = new Map(leaves(en).map((l) => [l.path, l.value]));
  const target = new Map(leaves(dict).map((l) => [l.path, l.value]));

  it("has exactly the same keys and array lengths as English", () => {
    expect([...target.keys()].sort()).toEqual([...source.keys()].sort());
  });

  it("keeps every {placeholder} from the English string", () => {
    const mismatches = [...source].filter(
      ([path, value]) =>
        JSON.stringify(placeholders(value)) !==
        JSON.stringify(placeholders(target.get(path) ?? "")),
    );
    expect(mismatches.map(([p]) => p)).toEqual([]);
  });

  it("is actually translated (most prose is in Devanagari)", () => {
    const prose = [...target].filter(([path]) => {
      const en = source.get(path) ?? "";
      return en.split(" ").length >= 4;
    });
    const translated = prose.filter(([, v]) => DEVANAGARI.test(v));
    expect(translated.length / prose.length).toBeGreaterThan(0.95);
  });
});
