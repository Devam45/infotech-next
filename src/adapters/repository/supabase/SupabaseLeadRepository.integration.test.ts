/**
 * Integration tests for SupabaseLeadRepository.
 * Hits the REAL Supabase database — requires .env.local.
 * Run with: pnpm test:integration
 */

import { describe, it, expect, afterAll } from "vitest";
import { SupabaseLeadRepository } from "./SupabaseLeadRepository";
import type { LeadInput } from "@/ports/types";

const repo = new SupabaseLeadRepository();
const createdIds: string[] = [];

function sampleLead(overrides?: Partial<LeadInput>): LeadInput {
  return {
    conversation_id: null,
    suggested_product_id: null,
    customer_name: "Test Customer",
    customer_phone: "+919876543210",
    intent: "Wants a gaming laptop under 80k",
    requirements: { budget: 80000, use: "gaming" },
    notes: null,
    owner_notes: null,
    status: "new",
    ...overrides,
  };
}

afterAll(async () => {
  for (const id of createdIds) {
    await repo.delete(id);
  }
});

describe("SupabaseLeadRepository (integration)", () => {
  it("create() inserts and returns a lead with an id", async () => {
    const created = await repo.create(sampleLead());
    createdIds.push(created.id);
    expect(created.id).toBeTruthy();
    expect(created.customer_name).toBe("Test Customer");
    expect(created.status).toBe("new");
    expect(created.requirements).toEqual({ budget: 80000, use: "gaming" });
  });

  it("findById() returns the created lead", async () => {
    const created = await repo.create(sampleLead());
    createdIds.push(created.id);
    const found = await repo.findById(created.id);
    expect(found?.id).toBe(created.id);
  });

  it("findById() returns null for a non-existent id", async () => {
    const found = await repo.findById("00000000-0000-0000-0000-000000000000");
    expect(found).toBeNull();
  });

  it("findByStatus() returns leads of that status", async () => {
    const created = await repo.create(sampleLead({ status: "qualified" }));
    createdIds.push(created.id);
    const results = await repo.findByStatus("qualified");
    expect(results.some((l) => l.id === created.id)).toBe(true);
    expect(results.every((l) => l.status === "qualified")).toBe(true);
  });

  it("findRecentByPhone() returns the most recent lead for a phone", async () => {
    const phone = `+9198765${Date.now().toString().slice(-5)}`;
    const first = await repo.create(sampleLead({ customer_phone: phone, intent: "first" }));
    createdIds.push(first.id);
    // small delay so created_at differs
    await new Promise((r) => setTimeout(r, 50));
    const second = await repo.create(sampleLead({ customer_phone: phone, intent: "second" }));
    createdIds.push(second.id);

    const recent = await repo.findRecentByPhone(phone);
    expect(recent?.id).toBe(second.id);
    expect(recent?.intent).toBe("second");
  });

  it("findRecentByPhone() returns null for an unknown phone", async () => {
    const recent = await repo.findRecentByPhone("+919000000000");
    expect(recent).toBeNull();
  });

  it("update() changes status and owner_notes", async () => {
    const created = await repo.create(sampleLead());
    createdIds.push(created.id);
    const updated = await repo.update(created.id, {
      status: "contacted",
      owner_notes: "Called, will visit Saturday",
    });
    expect(updated.status).toBe("contacted");
    expect(updated.owner_notes).toBe("Called, will visit Saturday");
  });

  it("update() throws NotFoundError for a missing lead", async () => {
    await expect(
      repo.update("00000000-0000-0000-0000-000000000000", { status: "won" }),
    ).rejects.toThrow();
  });

  it("delete() removes a lead (idempotent)", async () => {
    const created = await repo.create(sampleLead());
    await repo.delete(created.id);
    const found = await repo.findById(created.id);
    expect(found).toBeNull();
    await expect(repo.delete(created.id)).resolves.toBeUndefined();
  });
});
