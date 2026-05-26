/**
 * Integration tests for SupabaseConversationRepository.
 * Hits the REAL Supabase database — requires .env.local.
 *
 * Includes a concurrency test proving appendMessages is atomic:
 * many parallel appends must not lose any messages.
 */

import { describe, it, expect, afterAll } from "vitest";
import { SupabaseConversationRepository } from "./SupabaseConversationRepository";
import type { ConversationInput } from "@/ports/types";

const repo = new SupabaseConversationRepository();
const createdIds: string[] = [];

function sampleConversation(overrides?: Partial<ConversationInput>): ConversationInput {
  return {
    session_id: `test-session-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    messages: [],
    language: "en",
    detected_intent: null,
    message_count: 0,
    customer_name: null,
    customer_phone: null,
    ...overrides,
  };
}

afterAll(async () => {
  for (const id of createdIds) {
    await repo.delete(id);
  }
});

describe("SupabaseConversationRepository (integration)", () => {
  it("create() inserts and returns a conversation", async () => {
    const created = await repo.create(sampleConversation());
    createdIds.push(created.id);
    expect(created.id).toBeTruthy();
    expect(created.message_count).toBe(0);
    expect(created.messages).toEqual([]);
  });

  it("findById() returns the created conversation", async () => {
    const created = await repo.create(sampleConversation());
    createdIds.push(created.id);
    const found = await repo.findById(created.id);
    expect(found?.id).toBe(created.id);
  });

  it("findBySessionId() returns the conversation for that session", async () => {
    const sid = `sess-${Date.now()}`;
    const created = await repo.create(sampleConversation({ session_id: sid }));
    createdIds.push(created.id);
    const found = await repo.findBySessionId(sid);
    expect(found?.id).toBe(created.id);
  });

  it("findBySessionId() returns null for an unknown session", async () => {
    const found = await repo.findBySessionId("no-such-session-xyz");
    expect(found).toBeNull();
  });

  it("appendMessages() adds messages and bumps message_count", async () => {
    const created = await repo.create(sampleConversation());
    createdIds.push(created.id);

    const after1 = await repo.appendMessages(created.id, [{ role: "user", content: "Hi" }]);
    expect(after1.message_count).toBe(1);
    expect(after1.messages.length).toBe(1);

    const after2 = await repo.appendMessages(created.id, [
      { role: "assistant", content: "Hello!" },
      { role: "user", content: "Do you have laptops?" },
    ]);
    expect(after2.message_count).toBe(3);
    expect(after2.messages.length).toBe(3);
  });

  it("appendMessages() throws NotFoundError for a missing conversation", async () => {
    await expect(
      repo.appendMessages("00000000-0000-0000-0000-000000000000", [{ x: 1 }]),
    ).rejects.toThrow();
  });

  // THE KEY TEST — race condition / atomicity
  it("appendMessages() is atomic under concurrent appends (no lost updates)", async () => {
    const created = await repo.create(sampleConversation());
    createdIds.push(created.id);

    // Fire 20 appends in parallel, each adding one distinct message.
    const N = 20;
    const appends = Array.from({ length: N }, (_, i) =>
      repo.appendMessages(created.id, [{ seq: i }]),
    );
    await Promise.all(appends);

    // If appends were atomic, ALL 20 messages survived.
    const final = await repo.findById(created.id);
    expect(final?.message_count).toBe(N);
    expect(final?.messages.length).toBe(N);

    // And every distinct seq value is present (none overwritten).
    const seqs = new Set((final?.messages as Array<{ seq: number }>).map((m) => m.seq));
    expect(seqs.size).toBe(N);
  });
});
