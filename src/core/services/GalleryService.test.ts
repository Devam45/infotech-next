import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { GalleryService, type CreateGalleryItemInput } from "./GalleryService";
import type { IGalleryRepository } from "@/ports/IRepository";
import type { IStorageProvider } from "@/ports/IStorageProvider";
import type { GalleryItem } from "@/ports/types";

function makeGalleryItem(over?: Partial<GalleryItem>): GalleryItem {
  return {
    id: "g1",
    title: "Test repair",
    description: null,
    device_type: "laptop",
    before_image_path: "g1/before.jpg",
    after_image_path: "g1/after.jpg",
    is_published: false,
    sort_order: 0,
    created_at: "2026-01-01T00:00:00Z",
    ...over,
  };
}

function makeInput(): CreateGalleryItemInput {
  return {
    title: "Test repair",
    description: "Did a thing",
    device_type: "laptop",
    is_published: false,
    sort_order: 0,
    before: { data: Buffer.from("before-bytes"), contentType: "image/jpeg" },
    after: { data: Buffer.from("after-bytes"), contentType: "image/jpeg" },
  };
}

function makeFakes(opts: { uploadFailsOnSecond?: boolean; rowInsertThrows?: Error }) {
  let uploadCallCount = 0;
  const repo: Partial<IGalleryRepository> = {
    create: vi.fn(async () => {
      if (opts.rowInsertThrows) throw opts.rowInsertThrows;
      return makeGalleryItem();
    }),
    findAll: vi.fn(async () => [makeGalleryItem()]),
    findById: vi.fn(async () => makeGalleryItem()),
    update: vi.fn(async (_id, patch) => makeGalleryItem({ ...patch })),
    delete: vi.fn(async () => undefined),
  };
  const storage: Partial<IStorageProvider> = {
    upload: vi.fn(async (_bucket: string, path: string) => {
      uploadCallCount++;
      if (opts.uploadFailsOnSecond && uploadCallCount === 2) {
        throw new Error("network blip on second upload");
      }
      return { url: `https://example.com/${path}`, path, size: 100 };
    }),
    delete: vi.fn(async () => undefined),
    getPublicUrl: vi.fn((_b, p) => `https://example.com/${p}`),
  };
  return {
    repo,
    storage,
    svc: new GalleryService(repo as IGalleryRepository, storage as IStorageProvider),
  };
}

describe("GalleryService", () => {
  let originalUUID: typeof crypto.randomUUID;
  beforeEach(() => {
    // Pin uuid for deterministic paths in assertions
    originalUUID = crypto.randomUUID;
    Object.defineProperty(crypto, "randomUUID", {
      value: vi.fn(() => "g1"),
      configurable: true,
    });
  });
  afterEach(() => {
    Object.defineProperty(crypto, "randomUUID", { value: originalUUID, configurable: true });
  });

  it("uploads both images then creates the row on happy path", async () => {
    const { repo, storage, svc } = makeFakes({});
    const res = await svc.create(makeInput());

    expect(storage.upload).toHaveBeenCalledTimes(2);
    expect(repo.create).toHaveBeenCalledOnce();
    expect(res.id).toBe("g1");

    // Both paths recorded in the row
    const createArg = vi.mocked(repo.create!).mock.calls[0]?.[0];
    expect(createArg?.before_image_path).toMatch(/g1\/before\./);
    expect(createArg?.after_image_path).toMatch(/g1\/after\./);
  });

  it("cleans up the first blob if the second upload fails", async () => {
    const { repo, storage, svc } = makeFakes({ uploadFailsOnSecond: true });
    await expect(svc.create(makeInput())).rejects.toThrow(/network blip/);

    expect(repo.create).not.toHaveBeenCalled();
    // Cleanup should have been attempted for the first (already-uploaded) blob
    expect(storage.delete).toHaveBeenCalledTimes(1);
  });

  it("cleans up both blobs if the row insert fails", async () => {
    const { repo, storage, svc } = makeFakes({
      rowInsertThrows: new Error("UNIQUE violation"),
    });
    await expect(svc.create(makeInput())).rejects.toThrow(/UNIQUE/);

    expect(storage.upload).toHaveBeenCalledTimes(2);
    expect(repo.create).toHaveBeenCalledOnce();
    // Both blobs cleaned up
    expect(storage.delete).toHaveBeenCalledTimes(2);
  });

  it("setPublished delegates to repo.update with is_published patch", async () => {
    const { repo, svc } = makeFakes({});
    await svc.setPublished("g1", true);
    expect(repo.update).toHaveBeenCalledWith("g1", { is_published: true });
  });
});
