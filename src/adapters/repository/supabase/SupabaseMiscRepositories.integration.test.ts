/**
 * Integration tests for Category, Review, and Gallery repositories.
 * Hits the REAL Supabase database — requires .env.local.
 */

import { describe, it, expect, afterAll } from "vitest";
import {
  SupabaseCategoryRepository,
  SupabaseReviewRepository,
  SupabaseGalleryRepository,
} from "./SupabaseMiscRepositories";
import type { ReviewInput, GalleryItemInput } from "@/ports/types";

const categories = new SupabaseCategoryRepository();
const reviews = new SupabaseReviewRepository();
const gallery = new SupabaseGalleryRepository();

const createdReviewIds: string[] = [];
const createdGalleryIds: string[] = [];

afterAll(async () => {
  for (const id of createdReviewIds) await reviews.delete(id);
  for (const id of createdGalleryIds) await gallery.delete(id);
});

describe("Category repository (integration)", () => {
  it("findAllActive() returns the seeded categories ordered by sort_order", async () => {
    const all = await categories.findAllActive();
    expect(all.length).toBeGreaterThanOrEqual(1);
    expect(all.every((c) => c.is_active)).toBe(true);
    // sort_order should be non-decreasing
    const orders = all.map((c) => c.sort_order);
    expect([...orders].sort((a, b) => a - b)).toEqual(orders);
  });

  it("findBySlug() returns a category for a known slug", async () => {
    const all = await categories.findAllActive();
    const first = all[0];
    const found = await categories.findBySlug(first.slug);
    expect(found?.id).toBe(first.id);
  });

  it("findBySlug() returns null for an unknown slug", async () => {
    const found = await categories.findBySlug("no-such-slug-xyz");
    expect(found).toBeNull();
  });
});

describe("Review repository (integration)", () => {
  function sampleReview(overrides?: Partial<ReviewInput>): ReviewInput {
    return {
      customer_name: "Test Reviewer",
      rating: 5,
      comment: "Excellent service, fixed my laptop quickly.",
      is_approved: false,
      is_featured: false,
      ...overrides,
    };
  }

  it("create() inserts a review starting unapproved", async () => {
    const r = await reviews.create(sampleReview());
    createdReviewIds.push(r.id);
    expect(r.id).toBeTruthy();
    expect(r.is_approved).toBe(false);
  });

  it("findPending() includes unapproved reviews", async () => {
    const r = await reviews.create(sampleReview());
    createdReviewIds.push(r.id);
    const pending = await reviews.findPending();
    expect(pending.some((x) => x.id === r.id)).toBe(true);
    expect(pending.every((x) => x.is_approved === false)).toBe(true);
  });

  it("update() can approve and feature a review", async () => {
    const r = await reviews.create(sampleReview());
    createdReviewIds.push(r.id);
    const updated = await reviews.update(r.id, { is_approved: true, is_featured: true });
    expect(updated.is_approved).toBe(true);
    expect(updated.is_featured).toBe(true);
  });

  it("findFeatured() returns approved + featured reviews", async () => {
    const r = await reviews.create(sampleReview({ is_approved: true, is_featured: true }));
    createdReviewIds.push(r.id);
    const featured = await reviews.findFeatured(50);
    expect(featured.some((x) => x.id === r.id)).toBe(true);
    expect(featured.every((x) => x.is_approved && x.is_featured)).toBe(true);
  });

  it("findAllApproved() excludes pending reviews", async () => {
    const approved = await reviews.create(sampleReview({ is_approved: true }));
    const pending = await reviews.create(sampleReview({ is_approved: false }));
    createdReviewIds.push(approved.id, pending.id);
    const all = await reviews.findAllApproved();
    expect(all.some((x) => x.id === approved.id)).toBe(true);
    expect(all.some((x) => x.id === pending.id)).toBe(false);
  });

  it("update() throws NotFoundError for a missing review", async () => {
    await expect(
      reviews.update("00000000-0000-0000-0000-000000000000", { is_approved: true }),
    ).rejects.toThrow();
  });
});

describe("Gallery repository (integration)", () => {
  function sampleItem(overrides?: Partial<GalleryItemInput>): GalleryItemInput {
    return {
      title: "Laptop screen replacement",
      description: "Cracked screen swapped with OEM part",
      device_type: "laptop",
      before_image_path: "gallery/before-1.jpg",
      after_image_path: "gallery/after-1.jpg",
      is_published: false,
      sort_order: 0,
      ...overrides,
    };
  }

  it("create() inserts a gallery item", async () => {
    const item = await gallery.create(sampleItem());
    createdGalleryIds.push(item.id);
    expect(item.id).toBeTruthy();
    expect(item.device_type).toBe("laptop");
  });

  it("findAllPublished() returns only published items", async () => {
    const pub = await gallery.create(sampleItem({ is_published: true }));
    const draft = await gallery.create(sampleItem({ is_published: false }));
    createdGalleryIds.push(pub.id, draft.id);
    const published = await gallery.findAllPublished();
    expect(published.some((x) => x.id === pub.id)).toBe(true);
    expect(published.some((x) => x.id === draft.id)).toBe(false);
    expect(published.every((x) => x.is_published)).toBe(true);
  });

  it("update() publishes a draft item", async () => {
    const item = await gallery.create(sampleItem({ is_published: false }));
    createdGalleryIds.push(item.id);
    const updated = await gallery.update(item.id, { is_published: true });
    expect(updated.is_published).toBe(true);
  });

  it("update() throws NotFoundError for a missing item", async () => {
    await expect(
      gallery.update("00000000-0000-0000-0000-000000000000", { is_published: true }),
    ).rejects.toThrow();
  });
});
