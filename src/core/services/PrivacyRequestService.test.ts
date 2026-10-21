import { describe, expect, it, vi } from "vitest";
import { PrivacyRequestService, maskedPhone } from "./PrivacyRequestService";
import type { PersonalDataExport } from "@/ports/IPrivacyRepository";

const exported: PersonalDataExport = {
  phone: "+919876543210",
  generated_at: "2026-10-21T00:00:00Z",
  leads: [{ id: "l1" }],
  tickets: [],
  conversations: [{ id: "c1" }, { id: "c2" }],
  answer_ratings: [{ value: 1 }],
};

function setup() {
  const repo = {
    exportByPhone: vi.fn(async () => exported),
    deleteByPhone: vi.fn(async () => ({
      leads: 1,
      tickets: 0,
      conversations: 2,
      chat_turns: 5,
      feedback: 1,
      events: 7,
    })),
  };
  const audit = { record: vi.fn(async () => undefined), list: vi.fn() };
  return { repo, audit, service: new PrivacyRequestService(repo, audit) };
}

describe("PrivacyRequestService", () => {
  it("normalizes the phone and counts what is held, without logging", async () => {
    const { repo, audit, service } = setup();
    const result = await service.find("98765 43210");
    expect(repo.exportByPhone).toHaveBeenCalledWith("+919876543210");
    expect(result).toEqual({
      ok: true,
      value: { leads: 1, tickets: 0, conversations: 2, ratings: 1 },
    });
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("rejects an invalid phone before touching data", async () => {
    const { repo, service } = setup();
    expect(await service.erase("12345", "owner@x.in")).toEqual({
      ok: false,
      reason: "invalid_phone",
    });
    expect(repo.deleteByPhone).not.toHaveBeenCalled();
  });

  it("audits exports and deletions without the full phone number", async () => {
    const { audit, service } = setup();
    await service.export("+91 98765 43210", "owner@x.in");
    await service.erase("9876543210", "owner@x.in");
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "privacy.export", entity_id: "••••3210" }),
    );
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "privacy.delete",
        after: expect.objectContaining({ events: 7 }),
      }),
    );
    expect(JSON.stringify(audit.record.mock.calls)).not.toContain("9876543210");
  });

  it("masks all but the last four digits", () => {
    expect(maskedPhone("+919876543210")).toBe("••••3210");
  });
});
