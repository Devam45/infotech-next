// @vitest-environment node
import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IProductPhotoReader } from "@/ports/IProductPhotoReader";

const guard = vi.fn(async (): Promise<Response | null> => null);
const read = vi.fn<IProductPhotoReader["read"]>();
vi.mock("@/infrastructure/auth/owner-guard", () => ({ ownerGuardResponse: () => guard() }));
vi.mock("@/infrastructure/container", () => ({
  container: {
    productPhotoReader: { read: (...args: Parameters<typeof read>) => read(...args) },
    categoryRepository: {
      findAllActive: async () => [{ id: "cat-1", slug: "laptops", name: "Laptops" }],
    },
  },
}));

const { POST } = await import("./route");

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
function post(...files: Uint8Array[]) {
  const body = new FormData();
  for (const bytes of files) body.append("file", new File([bytes as BlobPart], "p.jpg"));
  return POST(new Request("https://shop.test", { method: "POST", body }) as NextRequest);
}
const draft = {
  name: "HP 15s Laptop",
  brand: "HP",
  model: null,
  categorySlug: "laptops",
  specs: [],
  description: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  guard.mockResolvedValue(null);
  read.mockResolvedValue({ status: "read", draft });
});

describe("POST /api/admin/products/from-photo", () => {
  it("turns anyone but the owner away before reading anything", async () => {
    guard.mockResolvedValue(new Response(null, { status: 401 }));
    expect((await post(JPEG)).status).toBe(401);
    expect(read).not.toHaveBeenCalled();
  });

  it("returns the draft with the shop's own category id", async () => {
    const res = await post(JPEG, JPEG);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      name: "HP 15s Laptop",
      brand: "HP",
      model: null,
      specs: [],
      description: null,
      category_id: "cat-1",
    });
  });

  it("refuses no photo, too many photos, and files that aren't photos", async () => {
    expect((await post()).status).toBe(400);
    expect((await post(JPEG, JPEG, JPEG)).status).toBe(400);
    expect((await post(new TextEncoder().encode("<html>"))).status).toBe(400);
    expect(read).not.toHaveBeenCalled();
  });

  it("tells the form why there is no draft", async () => {
    read.mockResolvedValueOnce({ status: "no_product" });
    expect((await post(JPEG)).status).toBe(422);
    read.mockResolvedValueOnce({ status: "unavailable" });
    const res = await post(JPEG);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ code: "unavailable" });
  });
});
