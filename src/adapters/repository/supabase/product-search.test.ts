import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
vi.mock("./client", () => ({ getSupabaseAdminClient: vi.fn() }));
import { SupabaseProductRepository } from "./SupabaseProductRepository";

/** Records the `or` filters a search sends to the database. */
function recorder() {
  const or = vi.fn();
  const query: Record<string, unknown> = {};
  for (const m of ["select", "eq", "order", "range"]) query[m] = () => query;
  query.or = (f: string) => (or(f), query);
  query.then = (done: (r: object) => void) => done({ data: [], count: 0, error: null });
  const repo = new SupabaseProductRepository({ from: () => query } as unknown as SupabaseClient);
  return { or, repo };
}

describe("product search filter", () => {
  it.each([
    ["hp 15s-fq5111TU", "*hp*15s*fq5111TU*"],
    ["hp, dell (i5)", "*hp*dell*i5*"],
    ["x,quantity.gt.5", "*x*quantity*gt*5*"],
    ["50%_", "*50*"],
  ])("%s can only ever be search words, never filter syntax", async (search, term) => {
    const { or, repo } = recorder();
    await repo.find({ search });
    await repo.count({ search });
    const filter = `name.ilike.${term},brand.ilike.${term},model.ilike.${term}`;
    expect(or.mock.calls).toEqual([[filter], [filter]]);
  });

  it("searches nothing when only punctuation is typed", async () => {
    const { or, repo } = recorder();
    await repo.find({ search: " ,.() " });
    expect(or).not.toHaveBeenCalled();
  });
});
