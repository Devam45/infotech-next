/**
 * Integration tests for SupabaseStorageAdapter.
 * Hits REAL Supabase Storage — requires .env.local.
 *
 * Proves the acceptance criterion: upload + retrieve work and the public URL
 * is actually accessible (we fetch it back). Each test cleans up its file.
 */

import { describe, it, expect, afterAll } from "vitest";
import { SupabaseStorageAdapter } from "./SupabaseStorageAdapter";

const storage = new SupabaseStorageAdapter();
const BUCKET = "product-images";
const uploaded: string[] = [];

// A tiny valid 1x1 PNG (67 bytes).
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

function testPath(): string {
  return `__test__/${Date.now()}-${Math.random().toString(36).slice(2)}.png`;
}

afterAll(async () => {
  for (const p of uploaded) await storage.delete(BUCKET, p);
});

describe("SupabaseStorageAdapter (integration)", () => {
  it("upload() stores a file and returns a public URL + size", async () => {
    const path = testPath();
    const res = await storage.upload(BUCKET, path, {
      data: PNG_1X1,
      contentType: "image/png",
    });
    uploaded.push(path);
    expect(res.path).toBe(path);
    expect(res.size).toBe(PNG_1X1.length);
    expect(res.url).toContain(BUCKET);
    expect(res.url).toContain(path);
  }, 20000);

  it("the public URL is actually accessible (acceptance criterion)", async () => {
    const path = testPath();
    const { url } = await storage.upload(BUCKET, path, {
      data: PNG_1X1,
      contentType: "image/png",
    });
    uploaded.push(path);

    const resp = await fetch(url);
    expect(resp.ok).toBe(true);
    const bytes = Buffer.from(await resp.arrayBuffer());
    expect(bytes.length).toBe(PNG_1X1.length);
  }, 20000);

  it("upload() rejects an unsupported content type", async () => {
    await expect(
      storage.upload(BUCKET, testPath(), { data: PNG_1X1, contentType: "application/zip" }),
    ).rejects.toThrow();
  });

  it("upload() rejects an empty file", async () => {
    await expect(
      storage.upload(BUCKET, testPath(), { data: Buffer.alloc(0), contentType: "image/png" }),
    ).rejects.toThrow();
  });

  it("upload() without upsert rejects a duplicate path", async () => {
    const path = testPath();
    await storage.upload(BUCKET, path, { data: PNG_1X1, contentType: "image/png" });
    uploaded.push(path);
    await expect(
      storage.upload(BUCKET, path, { data: PNG_1X1, contentType: "image/png" }),
    ).rejects.toThrow();
  }, 20000);

  it("upload() with upsert replaces an existing file", async () => {
    const path = testPath();
    await storage.upload(BUCKET, path, { data: PNG_1X1, contentType: "image/png" });
    uploaded.push(path);
    await expect(
      storage.upload(BUCKET, path, { data: PNG_1X1, contentType: "image/png", upsert: true }),
    ).resolves.toMatchObject({ path });
  }, 20000);

  it("list() finds an uploaded file under its prefix", async () => {
    const prefix = `__test__/list-${Date.now()}`;
    const path = `${prefix}/file.png`;
    await storage.upload(BUCKET, path, { data: PNG_1X1, contentType: "image/png" });
    uploaded.push(path);

    const files = await storage.list(BUCKET, prefix);
    expect(files.some((f) => f.path === path)).toBe(true);
  }, 20000);

  it("delete() removes a file and is idempotent", async () => {
    const path = testPath();
    await storage.upload(BUCKET, path, { data: PNG_1X1, contentType: "image/png" });
    await storage.delete(BUCKET, path);

    // Deleting again should not throw.
    await expect(storage.delete(BUCKET, path)).resolves.toBeUndefined();
  }, 20000);
});
