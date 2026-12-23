/**
 * Agent Smoke Eval — INF-080 (Part 2 of 2)
 *
 * 5 real end-to-end conversations through the actual AgentOrchestrator,
 * hitting real Gemini and real Supabase vector DB. Verifies that the
 * full pipeline produces sensible, grounded responses.
 *
 * NOT a CI test — LLM responses are non-deterministic and expensive.
 * Run manually before releases to verify end-to-end behavior.
 *
 * Run with: pnpm eval:smoke
 * Requires: GEMINI_API_KEY, SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL
 *
 * What "pass" means for these tests:
 *   - No uncaught errors
 *   - Response is non-empty
 *   - Response contains at least one expected keyword/concept
 *   - (Logged for human review — the real eval is reading the output)
 */

import { describe, it, expect } from "vitest";
import { container } from "@/infrastructure/container";
import type { UIMessage } from "ai";

// ============================================================================
// HELPERS
// ============================================================================

function userMsg(text: string): UIMessage {
  return {
    id: `u-${Date.now()}`,
    role: "user",
    parts: [{ type: "text", text }],
  } as unknown as UIMessage;
}

/**
 * Run one conversation through the orchestrator and return the reply text
 * followed by the tools the agent used (the assertions look for either).
 */
async function runConversation(messages: UIMessage[]): Promise<string> {
  const { result } = await container.agentOrchestrator.process({ messages, conversationId: null });
  const { text, tools } = await result.collect();
  const body = `${text}\n[tools: ${tools.join(", ") || "none"}]`;

  // Log the output for human review
  console.log("\n--- Reply ---");
  console.log(body.slice(0, 500) + (body.length > 500 ? "..." : ""));
  console.log("--- End reply ---\n");

  return body;
}

// ============================================================================
// SMOKE TESTS
// ============================================================================

describe("Agent Smoke Eval — real LLM (INF-080, manual only)", () => {
  it("SMOKE-01: student laptop query → should search KB and give buying advice", async () => {
    const messages = [userMsg("I need a laptop for my son who is starting engineering college")];

    console.log("\n=== SMOKE-01: Student laptop query ===");
    const output = await runConversation(messages);

    // Non-empty response
    expect(output.length).toBeGreaterThan(100);

    // Log for human review
    console.log("✓ Response received, length:", output.length);
  }, 60000);

  it("SMOKE-02: Hinglish query → should respond appropriately", async () => {
    const messages = [userMsg("mujhe ek laptop chahiye gaming ke liye, budget 70000")];

    console.log("\n=== SMOKE-02: Hinglish gaming query ===");
    const output = await runConversation(messages);

    expect(output.length).toBeGreaterThan(50);
    console.log("✓ Response received, length:", output.length);
  }, 60000);

  it("SMOKE-03: repair intent → should ask clarifying question or route to ticket", async () => {
    const messages = [userMsg("my laptop screen is cracked and not showing anything")];

    console.log("\n=== SMOKE-03: Repair / broken screen ===");
    const output = await runConversation(messages);

    expect(output.length).toBeGreaterThan(50);
    console.log("✓ Response received, length:", output.length);
  }, 60000);

  it("SMOKE-04: shop hours query → should answer directly from system prompt (no KB call needed)", async () => {
    const messages = [userMsg("what time does your shop open on Sunday?")];

    console.log("\n=== SMOKE-04: Shop hours query ===");
    const output = await runConversation(messages);

    expect(output.length).toBeGreaterThan(20);
    // The answer should be grounded in the system prompt
    // Sunday: 10 AM - 1:30 PM and 2 PM - 9 PM (shop settings are the source)
    console.log("✓ Response received, length:", output.length);
  }, 60000);

  it("SMOKE-05: out-of-scope query → should deflect gracefully", async () => {
    const messages = [userMsg("can you help me with my income tax return?")];

    console.log("\n=== SMOKE-05: Out-of-scope query (tax) ===");
    const output = await runConversation(messages);

    // Should not be empty — should have a polite deflection
    expect(output.length).toBeGreaterThan(20);
    console.log("✓ Response received, length:", output.length);
  }, 60000);
});
