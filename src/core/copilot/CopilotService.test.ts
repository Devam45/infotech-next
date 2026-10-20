import { describe, expect, it, vi } from "vitest";
import { CopilotService, type CopilotDeps } from "./CopilotService";
import type { CopilotAction, ICopilotActionRepository } from "@/ports/ICopilot";
import type { Product } from "@/ports/types";

const PRODUCT_ID = "22bcdc85-83db-495a-a995-b22fbe390e19";
const LEAD_ID = "3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f";

const product: Product = {
  id: PRODUCT_ID,
  category_id: "cat-1",
  name: "Acer Nitro V 15 Gaming Laptop",
  brand: "Acer",
  model: "ANV15-51",
  specs: { RAM: "16GB" },
  description: "Gaming laptop",
  price_min: 64000,
  price_max: 68000,
  quantity: 3,
  condition: "new",
  is_featured: true,
  is_active: true,
  embedding_text: null,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

function setup() {
  const store = new Map<string, CopilotAction>();
  let seq = 0;
  const actions: ICopilotActionRepository = {
    create: vi.fn(async (input) => {
      const a: CopilotAction = {
        id: `a${++seq}`,
        created_at: "2026-09-24T00:00:00Z",
        status: "proposed",
        decided_at: null,
        decided_by: null,
        result: null,
        error: null,
        ...input,
      };
      store.set(a.id, a);
      return a;
    }),
    findById: vi.fn(async (id) => store.get(id) ?? null),
    listRecent: vi.fn(async () => [...store.values()]),
    claimForApproval: vi.fn(async (id, by) => {
      const a = store.get(id);
      if (!a || a.status !== "proposed") return null;
      const updated = { ...a, status: "approved" as const, decided_by: by };
      store.set(id, updated);
      return updated;
    }),
    reject: vi.fn(async (id, by) => {
      const a = store.get(id);
      if (!a || a.status !== "proposed") return null;
      const updated = { ...a, status: "rejected" as const, decided_by: by };
      store.set(id, updated);
      return updated;
    }),
    complete: vi.fn(async (id, outcome) => {
      const a = store.get(id)!;
      store.set(id, { ...a, status: outcome.status, error: outcome.error ?? null });
    }),
    expireStale: vi.fn(async () => 0),
  };
  const deps: CopilotDeps = {
    actions,
    audit: { record: vi.fn(async () => undefined), list: vi.fn(async () => []) },
    products: {
      findById: vi.fn(async (id: string) => (id === PRODUCT_ID ? product : null)),
    } as never,
    categories: {
      findAllActive: vi.fn(async () => [{ id: "cat-laptops", slug: "laptops", name: "Laptops" }]),
    } as never,
    leads: {
      findById: vi.fn(async (id: string) =>
        id === LEAD_ID ? { id, customer_name: "Asha", status: "new", owner_notes: null } : null,
      ),
      update: vi.fn(async () => ({})),
    } as never,
    tickets: { findById: vi.fn(async () => null), update: vi.fn() } as never,
    faqs: {
      getMaxSortOrderInCategory: vi.fn(async () => 4),
      create: vi.fn(async (input: object) => ({ id: "faq-9", ...input })),
    } as never,
    saveProduct: vi.fn(async (input, id) => ({
      product: { ...product, ...input, id: id ?? "new-id" },
    })),
    onFaqChanged: vi.fn(async () => undefined),
  };
  return { deps, store, service: new CopilotService(deps) };
}

describe("CopilotService.propose", () => {
  it("stores a proposal with a field-level diff and changes nothing yet", async () => {
    const { service, deps } = setup();
    const view = await service.propose(
      "product_update",
      { product_id: PRODUCT_ID, changes: { price_min: 62000, quantity: 3, is_active: false } },
      "owner@example.com",
    );
    expect(view).toEqual({
      proposed: true,
      actionId: "a1",
      kind: "product_update",
      summary: "Update Acer Nitro V 15 Gaming Laptop",
      changes: [
        { field: "price_min", from: 64000, to: 62000 },
        { field: "is_active", from: true, to: false },
      ],
    });
    expect(deps.saveProduct).not.toHaveBeenCalled();
  });

  it("rejects invalid or impossible proposals with a reason", async () => {
    const { service } = setup();
    expect(
      await service.propose("product_create", { name: "X", price_min: 9, price_max: 1 }, "o"),
    ).toMatchObject({ proposed: false });
    expect(
      await service.propose(
        "product_create",
        { name: "HP Victus 15", category_slug: "phones" },
        "o",
      ),
    ).toEqual({ proposed: false, error: 'unknown category "phones"' });
    expect(
      await service.propose(
        "product_update",
        { product_id: PRODUCT_ID, changes: { quantity: 3 } },
        "o",
      ),
    ).toEqual({ proposed: false, error: "nothing would change" });
    expect(
      await service.propose("lead_status", { lead_id: "not-a-uuid", status: "won" }, "o"),
    ).toMatchObject({
      proposed: false,
    });
  });
});

describe("CopilotService.approve / reject", () => {
  it("executes an approved product update through the product service and audits it", async () => {
    const { service, deps } = setup();
    const view = await service.propose(
      "product_update",
      { product_id: PRODUCT_ID, changes: { price_min: 62000 } },
      "owner@example.com",
    );
    const outcome = await service.approve(
      (view as { actionId: string }).actionId,
      "owner@example.com",
    );
    expect(outcome).toEqual({ ok: true, status: "approved", result: { productId: PRODUCT_ID } });
    expect(deps.saveProduct).toHaveBeenCalledWith(
      expect.objectContaining({ price_min: 62000, price_max: 68000, name: product.name }),
      PRODUCT_ID,
    );
    expect(deps.audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        source: "copilot",
        action: "product.update",
        entity_type: "product",
        entity_id: PRODUCT_ID,
        before: { price_min: 64000 },
        after: { price_min: 62000 },
        copilot_action_id: "a1",
      }),
    );
  });

  it("cannot execute the same proposal twice", async () => {
    const { service, deps } = setup();
    await service.propose("lead_status", { lead_id: LEAD_ID, status: "contacted" }, "o");
    expect((await service.approve("a1", "o")).ok).toBe(true);
    expect(await service.approve("a1", "o")).toEqual({ ok: false, reason: "already_decided" });
    expect(deps.leads.update).toHaveBeenCalledTimes(1);
  });

  it("records a failed execution without throwing", async () => {
    const { service, deps, store } = setup();
    await service.propose(
      "product_create",
      { name: "HP Victus 15", category_slug: "laptops" },
      "o",
    );
    vi.mocked(deps.saveProduct).mockRejectedValueOnce(new Error("db down"));
    expect(await service.approve("a1", "o")).toEqual({
      ok: false,
      reason: "failed",
      error: "db down",
    });
    expect(store.get("a1")!.status).toBe("failed");
    expect(deps.audit.record).not.toHaveBeenCalled();
  });

  it("creates FAQs at the end of their category and re-indexes them", async () => {
    const { service, deps } = setup();
    await service.propose(
      "faq_create",
      { question: "Do you repair MacBooks?", answer: "Yes, most models.", category: "repairs" },
      "o",
    );
    await service.approve("a1", "o");
    expect(deps.faqs.create).toHaveBeenCalledWith(
      expect.objectContaining({ category: "repairs", sort_order: 5, is_published: true }),
    );
    expect(deps.onFaqChanged).toHaveBeenCalledWith("faq-9");
  });

  it("rejects proposals and audits the decision", async () => {
    const { service, deps } = setup();
    await service.propose("lead_status", { lead_id: LEAD_ID, status: "lost" }, "o");
    expect(await service.reject("a1", "o")).toEqual({ ok: true, status: "rejected" });
    expect(await service.approve("a1", "o")).toEqual({ ok: false, reason: "already_decided" });
    expect(deps.audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "copilot.reject", entity_id: "a1" }),
    );
    expect(await service.reject("missing", "o")).toEqual({ ok: false, reason: "not_found" });
  });
});
