import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  checkOwner: vi.fn(),
  revalidatePath: vi.fn(),
  confirmRecord: vi.fn(),
}));

vi.mock("@/infrastructure/auth/owner-guard", () => ({ checkOwner: h.checkOwner }));
vi.mock("next/cache", () => ({ revalidatePath: h.revalidatePath }));
vi.mock("@/infrastructure/container", () => ({
  container: { workshopService: { confirmRecord: h.confirmRecord } },
}));

const { POST } = await import("./route");

const JOB = "11111111-1111-4111-8111-111111111111";
const draft = {
  device_type: "laptop",
  brand_model: "HP 15s-fq5111TU",
  symptom: "Dead, no charging light",
  root_cause: "DC-in cable burnt",
  fix: "Replaced the DC-in cable",
  parts: ["DC-in cable"],
  ruled_out: ["charger"],
  helped: [{ kind: "forum", title: "HP thread", url: "https://example.org/t/1", recordId: null }],
};
const confirm = (body: unknown) =>
  POST(
    new Request(`http://localhost/api/admin/workshop/jobs/${JOB}/confirm`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: JOB }) },
  );

beforeEach(() => {
  vi.clearAllMocks();
  h.checkOwner.mockResolvedValue({ status: "owner", user: { email: "owner@example.com" } });
});

describe("POST /api/admin/workshop/jobs/[id]/confirm", () => {
  it("revalidates the inbox when a ticket was completed", async () => {
    h.confirmRecord.mockResolvedValueOnce({ record: { id: "r1" }, ticketCompleted: true });

    const res = await confirm({ draft, suggestedRank: 1 });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ record: { id: "r1" } });
    expect(h.confirmRecord).toHaveBeenCalledWith(JOB, draft, 1, "owner@example.com");
    expect(h.revalidatePath).toHaveBeenCalledWith("/admin/inbox");
    expect(h.revalidatePath).toHaveBeenCalledWith("/admin", "layout");
  });

  it("leaves the inbox cache alone when no ticket changed", async () => {
    h.confirmRecord.mockResolvedValueOnce({ record: { id: "r1" }, ticketCompleted: false });

    await confirm({ draft, suggestedRank: null });

    expect(h.revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects a source link that is not http(s)", async () => {
    const bad = { ...draft, helped: [{ ...draft.helped[0], url: "javascript:alert(1)" }] };

    expect((await confirm({ draft: bad, suggestedRank: 1 })).status).toBe(400);
    expect(h.confirmRecord).not.toHaveBeenCalled();
  });
});
