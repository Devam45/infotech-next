import { describe, expect, it } from "vitest";
import type { Evidence, RepairRecordDraft } from "@/ports/IWorkshop";
import type { Ticket } from "@/ports/types";
import type { RecordDraftOutput } from "./schemas";
import {
  FakeEmbeddings,
  InMemoryJobs,
  InMemoryRecords,
  RecordingAudit,
  RecordingScores,
  buildTestService,
  scriptedGenerateObject,
} from "./test-fakes";

const evidence: Evidence[] = [
  {
    id: "R1",
    kind: "repair",
    title: "HP 15s-fq2xxx: Replaced the DC-in cable",
    url: null,
    recordId: "rec-old",
    text: "laptop HP 15s-fq2xxx. Symptom: dead. Cause: DC-in cable. Fix: replaced.",
    videoId: null,
    durationSec: null,
  },
  {
    id: "F1",
    kind: "forum",
    title: "HP 15s dead, no LED",
    url: "https://example.org/t/1",
    recordId: null,
    text: "Check the DC-in cable first",
    videoId: null,
    durationSec: null,
  },
];

const drafted = (overrides: Partial<RecordDraftOutput> = {}): RecordDraftOutput => ({
  device_type: "laptop",
  brand_model: "HP 15s-fq5111TU",
  symptom: "Dead, no charging light; another charger didn't help",
  root_cause: "DC-in cable, burnt pin at the board connector",
  fix: "Replaced the DC-in cable",
  parts: ["DC-in cable"],
  ruled_out: ["charger", "battery"],
  helped: ["R1", "F9"],
  confirmed_cause_rank: 1,
  ...overrides,
});

const asDraft = (o: RecordDraftOutput): RepairRecordDraft => ({
  device_type: o.device_type,
  brand_model: o.brand_model,
  symptom: o.symptom,
  root_cause: o.root_cause,
  fix: o.fix,
  parts: o.parts,
  ruled_out: o.ruled_out,
  helped: [],
});

async function setup(opts: { drafter?: RecordDraftOutput[]; ticket?: Partial<Ticket> } = {}) {
  const scripted = scriptedGenerateObject({ drafter: opts.drafter ?? [drafted()] });
  const jobs = new InMemoryJobs();
  const records = new InMemoryRecords();
  const audit = new RecordingAudit();
  const scores = new RecordingScores();
  const embeddings = new FakeEmbeddings();
  const built = buildTestService({
    jobs,
    records,
    audit,
    scores,
    embeddings,
    generateObject: scripted.fn,
  });
  if (opts.ticket) {
    built.tickets.tickets.set("t-1", {
      id: "t-1",
      device_type: "laptop",
      brand_model: "HP 15s-fq5111TU",
      problem_description: "dead",
      status: "in_progress",
      ...opts.ticket,
    } as Ticket);
  }
  const job = await built.service.startJob({ ticketId: opts.ticket ? "t-1" : null });
  await jobs.update(job.id, { evidence, first_trace_id: "t1" });
  const [first, second] = await jobs.saveSuggestions(job.id, 1, [
    { rank: 1, cause: "DC-in cable", check_step: "Meter 19 V", warning: null, sources: [] },
    { rank: 2, cause: "Power button board", check_step: "Bridge pads", warning: null, sources: [] },
  ]);
  return { ...built, scripted, jobs, records, audit, scores, embeddings, job, first, second };
}

describe("WorkshopService records", () => {
  it("confirmRecord is idempotent, also when two confirms race", async () => {
    const t = await setup();
    const { draft } = await t.service.draftRecord(t.job.id, "dc cable replaced, pin was burnt");

    const [a, b] = await Promise.all([
      t.service.confirmRecord(t.job.id, draft, 1, "owner@example.com"),
      t.service.confirmRecord(t.job.id, draft, 1, "owner@example.com"),
    ]);
    const c = await t.service.confirmRecord(t.job.id, draft, 1, "owner@example.com");

    expect(t.records.records).toHaveLength(1);
    expect(new Set([a.record.id, b.record.id, c.record.id]).size).toBe(1);
    expect((await t.jobs.findById(t.job.id))?.status).toBe("closed");
  });

  it("masks contact details before storing", async () => {
    const t = await setup();
    const draft = asDraft(drafted({ symptom: "call 98200 12345 or ram@example.com, dead" }));

    await t.service.confirmRecord(t.job.id, draft, null, "owner@example.com");

    expect(t.records.records[0]!.symptom).toBe("call [PHONE] or [EMAIL], dead");
    expect(t.embeddings.texts.join(" ")).not.toContain("98200");
  });

  it("confirming a job from Inbox completes the ticket and audits it", async () => {
    const t = await setup({ ticket: { status: "in_progress" } });

    const result = await t.service.confirmRecord(
      t.job.id,
      asDraft(drafted()),
      1,
      "owner@example.com",
    );

    expect(result.ticketCompleted).toBe(true);
    expect((await t.tickets.findById("t-1"))?.status).toBe("completed");
    expect(t.audit.entries.map((e) => e.action)).toEqual([
      "ticket.update",
      "repair_record.confirm",
    ]);
    expect(t.audit.entries[0]).toMatchObject({
      actor: "owner@example.com",
      source: "admin_ui",
      entity_type: "ticket",
      entity_id: "t-1",
      before: { status: "in_progress" },
      after: { status: "completed" },
    });
  });

  it("a retry after a failed finish completes the job and the ticket", async () => {
    const t = await setup({ ticket: { status: "in_progress" } });
    const update = t.tickets.update.bind(t.tickets);
    let failOnce = true;
    t.tickets.update = async (id: string, patch: Partial<Ticket>) => {
      if (failOnce) {
        failOnce = false;
        throw new Error("database unavailable");
      }
      return update(id, patch);
    };

    await expect(
      t.service.confirmRecord(t.job.id, asDraft(drafted()), 1, "owner@example.com"),
    ).rejects.toThrow("database unavailable");
    expect((await t.jobs.findById(t.job.id))?.status).toBe("open");

    const retry = await t.service.confirmRecord(
      t.job.id,
      asDraft(drafted()),
      1,
      "owner@example.com",
    );

    expect(retry.ticketCompleted).toBe(true);
    expect((await t.tickets.findById("t-1"))?.status).toBe("completed");
    expect((await t.jobs.findById(t.job.id))?.status).toBe("closed");
    expect(t.records.records).toHaveLength(1);
    expect(t.audit.entries.filter((e) => e.action === "repair_record.confirm")).toHaveLength(1);
  });

  it("leaves an already completed ticket alone", async () => {
    const t = await setup({ ticket: { status: "completed" } });

    const result = await t.service.confirmRecord(
      t.job.id,
      asDraft(drafted()),
      1,
      "owner@example.com",
    );

    expect(result.ticketCompleted).toBe(false);
    expect(t.audit.entries.map((e) => e.action)).toEqual(["repair_record.confirm"]);
  });

  it("scores first-suggestion accuracy on the first trace", async () => {
    const t = await setup();
    await t.service.setOutcome(t.first!.id, "found");
    const { draft, suggestedRank } = await t.service.draftRecord(t.job.id, "dc cable replaced");

    await t.service.confirmRecord(t.job.id, draft, suggestedRank, "owner@example.com");

    expect(t.scores.scores).toEqual([
      { traceId: "t1", name: "workshop.first_correct", value: 1 },
      { traceId: "t1", name: "workshop.top3", value: 1 },
    ]);
  });

  it("scores zero when the real cause was not among the suggestions", async () => {
    const t = await setup({ drafter: [drafted({ confirmed_cause_rank: null })] });
    const { draft, suggestedRank } = await t.service.draftRecord(t.job.id, "it was the RAM");

    await t.service.confirmRecord(t.job.id, draft, suggestedRank, "owner@example.com");

    expect(suggestedRank).toBeNull();
    expect(t.scores.scores.map((s) => s.value)).toEqual([0, 0]);
  });

  it("uses the tapped Found it rank over the drafter's guess", async () => {
    const t = await setup({ drafter: [drafted({ confirmed_cause_rank: 1 })] });
    await t.service.setOutcome(t.second!.id, "found");

    const { suggestedRank } = await t.service.draftRecord(t.job.id, "power board ribbon reseated");

    expect(suggestedRank).toBe(2);
  });

  it("turns cited evidence into sources and drops ids that don't exist", async () => {
    const t = await setup();

    const { draft } = await t.service.draftRecord(t.job.id, "dc cable replaced");

    expect(draft.helped.map((s) => [s.kind, s.recordId ?? s.url])).toEqual([["repair", "rec-old"]]);
    const prompt = String(t.scripted.calls[0]?.prompt);
    expect(prompt).toContain("dc cable replaced");
    expect(prompt).toContain("[R1]");
  });

  it("editing a record re-embeds it and audits before and after", async () => {
    const t = await setup();
    const { record } = await t.service.confirmRecord(
      t.job.id,
      asDraft(drafted()),
      1,
      "owner@example.com",
    );
    const embedded = t.embeddings.texts.length;

    const edited = await t.service.updateRecord(
      record.id,
      { ...asDraft(drafted()), fix: "Replaced the DC-in cable and cleaned the connector" },
      "owner@example.com",
    );

    expect(edited.fix).toBe("Replaced the DC-in cable and cleaned the connector");
    expect(t.embeddings.texts).toHaveLength(embedded + 1);
    expect(t.embeddings.texts.at(-1)).toContain("cleaned the connector");
    expect(t.audit.entries.at(-1)).toMatchObject({
      action: "repair_record.update",
      entity_id: record.id,
      before: { fix: "Replaced the DC-in cable" },
      after: { fix: "Replaced the DC-in cable and cleaned the connector" },
    });
  });

  it("deleting a record audits what was deleted", async () => {
    const t = await setup();
    const { record } = await t.service.confirmRecord(
      t.job.id,
      asDraft(drafted()),
      1,
      "owner@example.com",
    );

    await t.service.deleteRecord(record.id, "owner@example.com");

    expect(t.records.records).toHaveLength(0);
    expect(t.audit.entries.at(-1)).toMatchObject({
      action: "repair_record.delete",
      entity_id: record.id,
      before: { brand_model: "HP 15s-fq5111TU" },
    });
  });

  it("adds a fix he already knows without a job", async () => {
    const t = await setup({ drafter: [drafted({ helped: ["R1"], confirmed_cause_rank: 2 })] });

    const draft = await t.service.draftKnownFix("hp 15s dead no led: dc cable, every time");
    const record = await t.service.saveKnownFix(draft, "owner@example.com");

    expect(draft.helped).toEqual([]);
    expect(record).toMatchObject({ job_id: null, suggested_rank: null });
    expect(t.audit.entries.at(-1)).toMatchObject({ action: "repair_record.add" });
  });

  it("searches records by meaning when a query is given", async () => {
    const t = await setup();
    await t.service.confirmRecord(t.job.id, asDraft(drafted()), 1, "owner@example.com");

    const found = await t.service.listRecords({ query: "no power hp", limit: 20, offset: 0 });
    const recent = await t.service.listRecords({ limit: 20, offset: 0 });

    expect(found.map((r) => r.brand_model)).toEqual(["HP 15s-fq5111TU"]);
    expect(t.embeddings.texts.at(-1)).toBe("no power hp");
    expect(recent).toHaveLength(1);
  });
});
