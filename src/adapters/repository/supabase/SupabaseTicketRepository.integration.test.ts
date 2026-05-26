/**
 * Integration tests for SupabaseTicketRepository.
 * Hits the REAL Supabase database — requires .env.local.
 * Run with: pnpm test:integration
 */

import { describe, it, expect, afterAll } from "vitest";
import { SupabaseTicketRepository } from "./SupabaseTicketRepository";
import type { TicketInput } from "@/ports/types";

const repo = new SupabaseTicketRepository();
const createdIds: string[] = [];

function sampleTicket(overrides?: Partial<TicketInput>): TicketInput {
  return {
    conversation_id: null,
    customer_name: "Test Customer",
    customer_phone: "+919876543210",
    device_type: "laptop",
    brand_model: "Lenovo Legion 5",
    problem_description: "Overheating and random shutdowns under load",
    urgency: "medium",
    estimated_price_min: null,
    estimated_price_max: null,
    preferred_time: null,
    is_installation: false,
    status: "new",
    owner_notes: null,
    ...overrides,
  };
}

afterAll(async () => {
  for (const id of createdIds) {
    await repo.delete(id);
  }
});

describe("SupabaseTicketRepository (integration)", () => {
  it("create() inserts and returns a ticket with an id", async () => {
    const created = await repo.create(sampleTicket());
    createdIds.push(created.id);
    expect(created.id).toBeTruthy();
    expect(created.device_type).toBe("laptop");
    expect(created.status).toBe("new");
  });

  it("findById() returns the created ticket", async () => {
    const created = await repo.create(sampleTicket());
    createdIds.push(created.id);
    const found = await repo.findById(created.id);
    expect(found?.id).toBe(created.id);
  });

  it("findById() returns null for a non-existent id", async () => {
    const found = await repo.findById("00000000-0000-0000-0000-000000000000");
    expect(found).toBeNull();
  });

  it("findByStatus() returns tickets of that status", async () => {
    const created = await repo.create(sampleTicket({ status: "in_progress" }));
    createdIds.push(created.id);
    const results = await repo.findByStatus("in_progress");
    expect(results.some((t) => t.id === created.id)).toBe(true);
    expect(results.every((t) => t.status === "in_progress")).toBe(true);
  });

  it("findOpenByDeviceType() returns open tickets of that device type", async () => {
    const open = await repo.create(sampleTicket({ device_type: "cctv", status: "new" }));
    const closed = await repo.create(sampleTicket({ device_type: "cctv", status: "completed" }));
    createdIds.push(open.id, closed.id);

    const results = await repo.findOpenByDeviceType("cctv");
    // The "new" CCTV ticket is open and should appear
    expect(results.some((t) => t.id === open.id)).toBe(true);
    // The "completed" CCTV ticket is NOT open and should be excluded
    expect(results.some((t) => t.id === closed.id)).toBe(false);
    // Everything returned is a CCTV ticket with an open status
    expect(results.every((t) => t.device_type === "cctv")).toBe(true);
    expect(results.every((t) => t.status === "new" || t.status === "in_progress")).toBe(true);
  });

  it("update() changes status and owner_notes", async () => {
    const created = await repo.create(sampleTicket());
    createdIds.push(created.id);
    const updated = await repo.update(created.id, {
      status: "in_progress",
      owner_notes: "Diagnosed: thermal paste replacement needed",
      estimated_price_min: 800,
      estimated_price_max: 1500,
    });
    expect(updated.status).toBe("in_progress");
    expect(updated.owner_notes).toContain("thermal paste");
    expect(updated.estimated_price_min).toBe(800);
    expect(updated.estimated_price_max).toBe(1500);
  });

  it("update() throws NotFoundError for a missing ticket", async () => {
    await expect(
      repo.update("00000000-0000-0000-0000-000000000000", { status: "completed" }),
    ).rejects.toThrow();
  });

  it("delete() removes a ticket (idempotent)", async () => {
    const created = await repo.create(sampleTicket());
    await repo.delete(created.id);
    const found = await repo.findById(created.id);
    expect(found).toBeNull();
    await expect(repo.delete(created.id)).resolves.toBeUndefined();
  });
});
