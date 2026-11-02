import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
vi.mock("./client", () => ({ getSupabaseAdminClient: vi.fn() }));

import { SupabaseErrorLogRepository } from "./SupabaseErrorLogRepository";

// Rows as the database returns them: newest first.
const rows = [
  {
    level: "warn",
    message: "model failover",
    detail: "err: timeout",
    created_at: "2026-10-29T10:00:00Z",
  },
  { level: "error", message: "request failed", detail: null, created_at: "2026-10-29T09:00:00Z" },
  {
    level: "warn",
    message: "model failover",
    detail: "err: 429",
    created_at: "2026-10-28T10:00:00Z",
  },
];

const fakeClient = {
  from: () => ({
    select: () => ({
      gte: () => ({ order: () => ({ limit: async () => ({ data: rows, error: null }) }) }),
    }),
  }),
} as unknown as SupabaseClient;

describe("SupabaseErrorLogRepository.summarize", () => {
  it("groups by level and message, most frequent first, with the latest detail", async () => {
    const summary = await new SupabaseErrorLogRepository(fakeClient).summarize(
      "2026-10-01T00:00:00Z",
    );
    expect(summary).toEqual([
      {
        level: "warn",
        message: "model failover",
        count: 2,
        lastSeen: "2026-10-29T10:00:00Z",
        lastDetail: "err: timeout",
      },
      {
        level: "error",
        message: "request failed",
        count: 1,
        lastSeen: "2026-10-29T09:00:00Z",
        lastDetail: null,
      },
    ]);
  });
});
