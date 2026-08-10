/**
 * Unit tests for POST /api/chat.
 *
 * Strategy: import the POST function directly, invoke with a
 * NextRequest-shaped mock, assert on the returned Response. Uses
 * vi.mock to substitute the container's agentOrchestrator so we
 * don't hit real LLM providers.
 *
 * Tests cover:
 *   - Happy path returns a streaming response from the orchestrator
 *   - Invalid JSON returns 400
 *   - Missing messages field returns 400 (Zod validation)
 *   - Too many messages returns 400 (>100 cap)
 *   - Wrong role enum returns 400
 *   - OrchestratorUnavailableError produces the offline stream response
 *   - Any other error returns 500
 *   - Wrong HTTP method (not tested — Next.js routes only export what they export)
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the container BEFORE importing the route. vi.mock calls are
// hoisted above regular top-level code, so we can't just reference
// module-level `mockProcess` from inside the factory (it doesn't
// exist yet at hoist time). Use vi.hoisted() to create the mocks
// in the same hoisted phase.
const { mockProcess, mockOrchestratorResult } = vi.hoisted(() => {
  const mockOrchestratorResult = {
    toUIMessageStreamResponse: vi.fn(() => new Response("mocked-stream", { status: 200 })),
  };
  // Explicit signature so mock.calls has a proper tuple shape we can
  // index safely under strict TypeScript (noUncheckedIndexedAccess).
  const mockProcess = vi.fn<
    (request: { messages: unknown[] }) => Promise<typeof mockOrchestratorResult>
  >(async () => mockOrchestratorResult);
  return { mockProcess, mockOrchestratorResult };
});

vi.mock("@/infrastructure/container", () => ({
  container: {
    agentOrchestrator: {
      process: mockProcess,
    },
  },
}));

// Mock logger to prevent noise
vi.mock("@/lib/logger", () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

// Now safe to import the route AND the error class it uses.
import { POST } from "./route";
import { OrchestratorUnavailableError } from "@/core/agent/AgentOrchestrator";

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function makeRequest(body: unknown, options: { badJson?: boolean } = {}) {
  const bodyString = options.badJson ? "not valid json{{{" : JSON.stringify(body);
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: bodyString,
  }) as unknown as import("next/server").NextRequest;
}

function makeValidBody() {
  return {
    messages: [
      {
        id: "m1",
        role: "user",
        parts: [{ type: "text", text: "Hello" }],
      },
    ],
  };
}

beforeEach(() => {
  mockProcess.mockClear();
  mockOrchestratorResult.toUIMessageStreamResponse.mockClear();
  // Reset the default success behavior
  mockProcess.mockResolvedValue(mockOrchestratorResult);
  mockOrchestratorResult.toUIMessageStreamResponse.mockReturnValue(
    new Response("mocked-stream", { status: 200 }),
  );
});

// ---------------------------------------------------------------------------
// Happy path
// ---------------------------------------------------------------------------

describe("POST /api/chat — happy path", () => {
  it("calls the orchestrator with the parsed messages", async () => {
    await POST(makeRequest(makeValidBody()));
    expect(mockProcess).toHaveBeenCalledOnce();
    const arg = mockProcess.mock.calls[0]?.[0];
    expect(arg).toBeDefined();
    expect(arg!.messages).toHaveLength(1);
    expect((arg!.messages[0] as { role: string }).role).toBe("user");
  });

  it("returns the orchestrator's streaming Response", async () => {
    const res = await POST(makeRequest(makeValidBody()));
    expect(res.status).toBe(200);
    expect(mockOrchestratorResult.toUIMessageStreamResponse).toHaveBeenCalledOnce();
  });

  it("accepts messages with roles user, assistant, and system", async () => {
    const body = {
      messages: [
        { id: "1", role: "system", parts: [] },
        { id: "2", role: "user", parts: [] },
        { id: "3", role: "assistant", parts: [] },
      ],
    };
    const res = await POST(makeRequest(body));
    expect(res.status).toBe(200);
  });

  it("accepts messages with extra fields (passthrough)", async () => {
    const body = {
      messages: [
        {
          id: "m1",
          role: "user",
          parts: [{ type: "text", text: "hi" }],
          // Extra fields from a newer AI SDK version
          createdAt: "2026-06-19T00:00:00Z",
          experimental_attachments: [],
        },
      ],
    };
    const res = await POST(makeRequest(body));
    expect(res.status).toBe(200);
  });
});

// ---------------------------------------------------------------------------
// Validation errors
// ---------------------------------------------------------------------------

describe("POST /api/chat — validation errors", () => {
  it("returns 400 for invalid JSON body", async () => {
    const res = await POST(makeRequest({}, { badJson: true }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error.toLowerCase()).toContain("invalid json");
    expect(mockProcess).not.toHaveBeenCalled();
  });

  it("returns 400 when messages field is missing", async () => {
    const res = await POST(makeRequest({}));
    expect(res.status).toBe(400);
    expect(mockProcess).not.toHaveBeenCalled();
  });

  it("returns 400 when messages is not an array", async () => {
    const res = await POST(makeRequest({ messages: "not an array" }));
    expect(res.status).toBe(400);
    expect(mockProcess).not.toHaveBeenCalled();
  });

  it("returns 400 when a message has an invalid role", async () => {
    const res = await POST(
      makeRequest({
        messages: [{ id: "1", role: "root", parts: [] }],
      }),
    );
    expect(res.status).toBe(400);
    expect(mockProcess).not.toHaveBeenCalled();
  });

  it("returns 400 when messages array exceeds 100 entries", async () => {
    const tooMany = {
      messages: Array.from({ length: 101 }, (_, i) => ({
        id: `m${i}`,
        role: "user" as const,
        parts: [],
      })),
    };
    const res = await POST(makeRequest(tooMany));
    expect(res.status).toBe(400);
    expect(mockProcess).not.toHaveBeenCalled();
  });

  it("accepts exactly 100 messages (at the boundary)", async () => {
    const atLimit = {
      messages: Array.from({ length: 100 }, (_, i) => ({
        id: `m${i}`,
        role: "user" as const,
        parts: [],
      })),
    };
    const res = await POST(makeRequest(atLimit));
    expect(res.status).toBe(200);
  });

  it("returns 400 body with issues array when validation fails", async () => {
    const res = await POST(makeRequest({ messages: "wrong" }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as {
      error: string;
      issues: unknown[];
    };
    expect(body.error).toBeDefined();
    expect(Array.isArray(body.issues)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// OrchestratorUnavailableError -> synthetic offline message
// ---------------------------------------------------------------------------

describe("POST /api/chat — orchestrator unavailable", () => {
  it("returns 200 with a streaming offline message when both LLMs fail", async () => {
    mockProcess.mockRejectedValueOnce(
      new OrchestratorUnavailableError(
        "Both models failed",
        new Error("Gemini 429"),
        new Error("Groq 500"),
      ),
    );

    const res = await POST(makeRequest(makeValidBody()));

    // Returns 200 (successful stream) even though LLMs are down —
    // customer sees a normal-looking assistant reply.
    expect(res.status).toBe(200);
    // The response IS a stream — content-type indicates it
    const contentType = res.headers.get("content-type") ?? "";
    expect(contentType.toLowerCase()).toContain("stream");
  });

  it("does NOT call orchestrator.toUIMessageStreamResponse() on failure", async () => {
    mockProcess.mockRejectedValueOnce(
      new OrchestratorUnavailableError("Down", new Error("primary"), new Error("fallback")),
    );

    await POST(makeRequest(makeValidBody()));

    // The offline stream is constructed separately; the orchestrator's
    // stream conversion method should not be reached in the failure path.
    expect(mockOrchestratorResult.toUIMessageStreamResponse).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Unexpected errors -> 500
// ---------------------------------------------------------------------------

describe("POST /api/chat — unexpected errors", () => {
  it("returns 500 when orchestrator throws a non-OrchestratorUnavailableError", async () => {
    mockProcess.mockRejectedValueOnce(new Error("Some unexpected server bug"));

    const res = await POST(makeRequest(makeValidBody()));
    expect(res.status).toBe(500);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBeDefined();
    // Don't leak internal error details to the client
    expect(body.error.toLowerCase()).not.toContain("some unexpected server bug");
  });

  it("returns 500 for non-Error throws too (safety)", async () => {
    mockProcess.mockRejectedValueOnce("string-error");

    const res = await POST(makeRequest(makeValidBody()));
    expect(res.status).toBe(500);
  });
});
