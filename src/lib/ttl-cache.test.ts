import { describe, expect, it, vi } from "vitest";
import { ttlCache } from "./ttl-cache";

describe("ttlCache", () => {
  it("caches within the TTL, coalesces concurrent calls and refreshes after expiry", async () => {
    let t = 0;
    const load = vi.fn(async () => t);
    const get = ttlCache(load, 100, () => t);
    await Promise.all([get(), get()]);
    expect(load).toHaveBeenCalledTimes(1);
    t = 150;
    expect(await get()).toBe(150);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("does not cache failures", async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce("ok");
    const get = ttlCache(load, 1000);
    await expect(get()).rejects.toThrow("down");
    await expect(get()).resolves.toBe("ok");
  });
});
