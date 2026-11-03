import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
vi.mock("./client", () => ({ getSupabaseAdminClient: vi.fn() }));

import { NotFoundError } from "@/lib/errors";
import type { NewSuggestion } from "@/ports/IWorkshop";
import { SupabaseWorkshopJobRepository } from "./SupabaseWorkshopJobRepository";

const general = { kind: "general" as const, title: "General knowledge", url: null, recordId: null };
const items: NewSuggestion[] = [
  {
    rank: 2,
    cause: "Short on the 19 V input",
    check_step: "Meter the rail to ground",
    warning: null,
    sources: [general],
  },
  {
    rank: 1,
    cause: "DC-in cable",
    check_step: "Meter 19 V at the board end",
    warning: null,
    sources: [general],
  },
];

const suggestionRow = (rank: number, cause: string) => ({
  id: `s${rank}`,
  job_id: "j1",
  round: 1,
  rank,
  cause,
  check_step: "check",
  warning: null,
  sources: [general],
  outcome: null,
  created_at: "2026-11-03T10:00:00Z",
});

describe("SupabaseWorkshopJobRepository.saveSuggestions", () => {
  it("inserts one row per item with the job and round, returned in rank order", async () => {
    const inserted: Array<Record<string, unknown>> = [];
    const client = {
      from: (table: string) => {
        expect(table).toBe("workshop_suggestions");
        return {
          insert: (rows: Array<Record<string, unknown>>) => {
            inserted.push(...rows);
            return {
              // The database may return rows in any order.
              select: async () => ({
                data: [
                  suggestionRow(2, "Short on the 19 V input"),
                  suggestionRow(1, "DC-in cable"),
                ],
                error: null,
              }),
            };
          },
        };
      },
    } as unknown as SupabaseClient;

    const saved = await new SupabaseWorkshopJobRepository(client).saveSuggestions("j1", 1, items);

    expect(inserted).toHaveLength(2);
    expect(inserted[0]).toEqual({
      job_id: "j1",
      round: 1,
      rank: 2,
      cause: "Short on the 19 V input",
      check_step: "Meter the rail to ground",
      warning: null,
      sources: [general],
    });
    expect(saved.map((s) => s.rank)).toEqual([1, 2]);
  });
});

describe("SupabaseWorkshopJobRepository.setOutcome", () => {
  it("writes the outcome for that suggestion and returns it", async () => {
    const calls: unknown[] = [];
    const client = {
      from: () => ({
        update: (patch: unknown) => {
          calls.push(patch);
          return {
            eq: (column: string, value: string) => {
              calls.push([column, value]);
              return {
                select: () => ({
                  maybeSingle: async () => ({
                    data: { ...suggestionRow(1, "DC-in cable"), outcome: "ruled_out" },
                    error: null,
                  }),
                }),
              };
            },
          };
        },
      }),
    } as unknown as SupabaseClient;

    const s = await new SupabaseWorkshopJobRepository(client).setOutcome("s1", "ruled_out");

    expect(calls).toEqual([{ outcome: "ruled_out" }, ["id", "s1"]]);
    expect(s.outcome).toBe("ruled_out");
  });

  it("raises NotFoundError for an unknown suggestion", async () => {
    const client = {
      from: () => ({
        update: () => ({
          eq: () => ({
            select: () => ({ maybeSingle: async () => ({ data: null, error: null }) }),
          }),
        }),
      }),
    } as unknown as SupabaseClient;

    await expect(
      new SupabaseWorkshopJobRepository(client).setOutcome("missing", "found"),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("SupabaseWorkshopJobRepository.closeIfOpen", () => {
  function fakeClient(rows: unknown[]) {
    const calls: unknown[] = [];
    const db = {
      from: (table: string) => {
        calls.push(table);
        return {
          update: (patch: unknown) => {
            calls.push(patch);
            const chain = {
              eq: (column: string, value: string) => {
                calls.push([column, value]);
                return chain;
              },
              select: async () => ({ data: rows, error: null }),
            };
            return chain;
          },
        };
      },
    } as unknown as SupabaseClient;
    return { db, calls };
  }

  it("closes the job only while it is open and reports that it did", async () => {
    const { db, calls } = fakeClient([{ id: "j1" }]);

    expect(await new SupabaseWorkshopJobRepository(db).closeIfOpen("j1")).toBe(true);
    expect(calls).toEqual([
      "workshop_jobs",
      { status: "closed" },
      ["id", "j1"],
      ["status", "open"],
    ]);
  });

  it("reports false when the job was already closed", async () => {
    const { db } = fakeClient([]);

    expect(await new SupabaseWorkshopJobRepository(db).closeIfOpen("j1")).toBe(false);
  });
});
