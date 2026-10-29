import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  revalidateTag: vi.fn(),
  // A stand-in data cache: one entry per (keyParts, args).
  unstable_cache: vi.fn(
    (fn: (...a: unknown[]) => Promise<unknown>, keyParts: string[], opts: unknown) => {
      const store = new Map<string, Promise<unknown>>();
      const cached = (...args: unknown[]) => {
        const key = JSON.stringify([keyParts, args]);
        if (!store.has(key)) store.set(key, fn(...args));
        return store.get(key)!;
      };
      return Object.assign(cached, { opts });
    },
  ),
}));
vi.mock("next/cache", () => h);

const { cachedRepository } = await import("./cached-repository");

function fakeRepo() {
  return {
    table: "products",
    find: vi.fn(async (filter: { brand?: string }) => [`row:${filter.brand ?? "all"}`]),
    count: vi.fn(async () => 3),
    update: vi.fn(async (id: string) => ({ id })),
  };
}

beforeEach(() => vi.clearAllMocks());

describe("cachedRepository", () => {
  it("serves repeat reads from the cache, keyed by their arguments", async () => {
    const repo = fakeRepo();
    const cached = cachedRepository(repo, "products");
    expect(await cached.find({ brand: "Dell" })).toEqual(["row:Dell"]);
    expect(await cached.find({ brand: "Dell" })).toEqual(["row:Dell"]);
    expect(await cached.find({ brand: "HP" })).toEqual(["row:HP"]);
    expect(repo.find).toHaveBeenCalledTimes(2);
    expect(h.unstable_cache).toHaveBeenCalledWith(expect.any(Function), ["products", "find"], {
      tags: ["products"],
      revalidate: 300,
    });
  });

  it("runs writes directly and clears the repository's cache afterwards", async () => {
    const repo = fakeRepo();
    const cached = cachedRepository(repo, "products");
    expect(await cached.update("p1")).toEqual({ id: "p1" });
    expect(repo.update).toHaveBeenCalledWith("p1");
    expect(h.revalidateTag).toHaveBeenCalledWith("products");
  });

  it("does not clear the cache when a write fails", async () => {
    const repo = fakeRepo();
    repo.update.mockRejectedValueOnce(new Error("db down"));
    await expect(cachedRepository(repo, "products").update("p1")).rejects.toThrow("db down");
    expect(h.revalidateTag).not.toHaveBeenCalled();
  });

  it("passes plain properties through", () => {
    expect(cachedRepository(fakeRepo(), "products").table).toBe("products");
  });
});
