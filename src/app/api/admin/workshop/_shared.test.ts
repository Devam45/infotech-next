import { describe, expect, it, vi } from "vitest";

vi.mock("@/infrastructure/auth/owner-guard", () => ({ checkOwner: vi.fn() }));
vi.mock("@/infrastructure/container", () => ({ container: {} }));

const { RecordDraftBodySchema } = await import("./_shared");
const { InMemoryJobs, buildTestService, scriptedGenerateObject } =
  await import("@/core/workshop/test-fakes");

describe("RecordDraftBodySchema", () => {
  it("accepts every draft the server itself writes", async () => {
    const drafter = scriptedGenerateObject({
      drafter: [
        {
          device_type: "laptop",
          brand_model: "HP 15s-fq5111TU",
          symptom: "Dead, no charging light",
          root_cause: "DC-in cable burnt at the board connector",
          fix: "Replaced the DC-in cable",
          parts: ["DC-in cable", "  ", ""],
          ruled_out: ["", "charger"],
          helped: ["F1"],
          confirmed_cause_rank: 1,
        },
      ],
    });
    const jobs = new InMemoryJobs();
    const { service } = buildTestService({ jobs, generateObject: drafter.fn });
    const job = await service.startJob({ ticketId: null });
    await jobs.update(job.id, {
      evidence: [
        {
          id: "F1",
          kind: "forum",
          title: "A very long forum thread title ".repeat(12),
          url: `https://forum.example.org/t/${"a".repeat(900)}`,
          recordId: null,
          text: "Check the DC-in cable",
          videoId: null,
          durationSec: null,
        },
      ],
    });

    const { draft } = await service.draftRecord(job.id, "dc cable replaced");
    const parsed = RecordDraftBodySchema.safeParse(draft);

    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
    expect(draft.parts).toEqual(["DC-in cable"]);
    expect(draft.ruled_out).toEqual(["charger"]);
  });
});
