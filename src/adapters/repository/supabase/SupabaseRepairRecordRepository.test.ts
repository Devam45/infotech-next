import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
vi.mock("./client", () => ({ getSupabaseAdminClient: vi.fn() }));

import { ConflictError } from "@/lib/errors";
import type { RepairRecordDraft } from "@/ports/IWorkshop";
import { SupabaseRepairRecordRepository } from "./SupabaseRepairRecordRepository";

const draft: RepairRecordDraft = {
  device_type: "laptop",
  brand_model: "HP 15s-fq5111TU",
  symptom: "Dead, no charging light; another charger didn't help",
  root_cause: "DC-in cable, burnt pin at the board connector",
  fix: "Replaced the DC-in cable",
  parts: ["DC-in cable"],
  ruled_out: ["charger", "battery"],
  helped: [
    { kind: "forum", title: "HP community thread", url: "https://example.org/t/1", recordId: null },
  ],
};

// A row as the database returns it (no embedding column is ever selected).
const row = {
  id: "r1",
  job_id: "j1",
  ...draft,
  suggested_rank: 1,
  confirmed_at: "2026-11-01T10:00:00Z",
  updated_at: "2026-11-01T10:00:00Z",
};

describe("SupabaseRepairRecordRepository.search", () => {
  it("calls the RPC and maps rows to matches", async () => {
    const rpc = vi.fn(async () => ({
      data: [{ ...row, similarity: 0.82, model_match: 0.9 }],
      error: null,
    }));
    const repo = new SupabaseRepairRecordRepository({ rpc } as unknown as SupabaseClient);

    const matches = await repo.search({
      embedding: [0.1],
      text: "hp 15s",
      limit: 5,
      minSimilarity: 0.6,
      modelWeight: 0.5,
    });

    expect(rpc).toHaveBeenCalledWith("search_repair_records", {
      query_embedding: [0.1],
      query_text: "hp 15s",
      match_threshold: 0.6,
      model_weight: 0.5,
      match_count: 5,
    });
    expect(matches).toEqual([{ record: row, similarity: 0.82, modelMatch: 0.9 }]);
  });
});

describe("SupabaseRepairRecordRepository.insert", () => {
  it("stores the draft with its job and embedding and returns the record", async () => {
    const inserted: unknown[] = [];
    let selected = "";
    const client = {
      from: () => ({
        insert: (payload: unknown) => {
          inserted.push(payload);
          return {
            select: (columns: string) => {
              selected = columns;
              return { single: async () => ({ data: row, error: null }) };
            },
          };
        },
      }),
    } as unknown as SupabaseClient;

    const record = await new SupabaseRepairRecordRepository(client).insert({
      draft,
      job_id: "j1",
      suggested_rank: 1,
      embedding: [0.1, 0.2],
    });

    expect(inserted).toEqual([
      { ...draft, job_id: "j1", suggested_rank: 1, embedding: [0.1, 0.2] },
    ]);
    expect(selected).not.toContain("embedding");
    expect(record).toEqual(row);
  });

  it("raises ConflictError when the job already has a record", async () => {
    const client = {
      from: () => ({
        insert: () => ({
          select: () => ({
            single: async () => ({
              data: null,
              error: { code: "23505", message: "duplicate key value violates unique constraint" },
            }),
          }),
        }),
      }),
    } as unknown as SupabaseClient;

    await expect(
      new SupabaseRepairRecordRepository(client).insert({
        draft,
        job_id: "j1",
        suggested_rank: null,
        embedding: [0.1],
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});
