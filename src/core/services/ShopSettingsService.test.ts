import { describe, expect, it, vi } from "vitest";
import type { IShopSettingsRepository } from "@/ports/IRepository";
import { ValidationError } from "@/lib/errors";
import { makeShopSettings } from "@/test-utils/fixtures";
import { ShopSettingsService } from "./ShopSettingsService";

function setup() {
  let now = 0;
  const repo = {
    get: vi.fn(async () => makeShopSettings()),
    update: vi.fn(async (input) => ({ ...input, updated_at: "2026-09-24T00:00:00Z" })),
  };
  const service = new ShopSettingsService(
    repo as unknown as IShopSettingsRepository,
    1000,
    () => now,
  );
  return { repo, service, advance: (ms: number) => (now += ms) };
}

function validInput() {
  const { updated_at: _u, ...input } = makeShopSettings();
  return input;
}

describe("ShopSettingsService.get", () => {
  it("caches within the TTL and refreshes after it", async () => {
    const { repo, service, advance } = setup();
    await service.get();
    await service.get();
    expect(repo.get).toHaveBeenCalledTimes(1);
    advance(1001);
    await service.get();
    expect(repo.get).toHaveBeenCalledTimes(2);
  });

  it("coalesces concurrent cache misses", async () => {
    const { repo, service } = setup();
    await Promise.all([service.get(), service.get(), service.get()]);
    expect(repo.get).toHaveBeenCalledTimes(1);
  });

  it("reloads after invalidate()", async () => {
    const { repo, service } = setup();
    await service.get();
    service.invalidate();
    await service.get();
    expect(repo.get).toHaveBeenCalledTimes(2);
  });
});

describe("ShopSettingsService.update", () => {
  it("persists valid input and serves it from cache", async () => {
    const { repo, service } = setup();
    const saved = await service.update({ ...validInput(), owner_name: "New Owner" });
    expect(saved.owner_name).toBe("New Owner");
    expect((await service.get()).owner_name).toBe("New Owner");
    expect(repo.get).not.toHaveBeenCalled();
  });

  it("rejects malformed phone numbers", async () => {
    const { repo, service } = setup();
    await expect(service.update({ ...validInput(), phone_mobile: "98202" })).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(repo.update).not.toHaveBeenCalled();
  });

  it("rejects overlapping opening windows", async () => {
    const { service } = setup();
    const input = validInput();
    input.weekly_hours.tue = [
      { open: "10:00", close: "14:00" },
      { open: "13:00", close: "18:00" },
    ];
    await expect(service.update(input)).rejects.toThrow(/weekly_hours\.tue: overlap/);
  });

  it("rejects unknown time zones", async () => {
    const { service } = setup();
    await expect(service.update({ ...validInput(), time_zone: "Mars/Olympus" })).rejects.toThrow(
      /time_zone/,
    );
  });
});
