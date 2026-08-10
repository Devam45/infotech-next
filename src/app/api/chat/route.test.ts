/**
 * Unit tests for POST /api/chat.
 *
 * Strategy: import the POST function directly, invoke with a
 * NextRequest-shaped mock, assert on the returned Response. Uses
 * vi.mock to substitute the container's agentOrchestrator AND
 * chatRateLimiter so we don't hit real services.
 *
 * Tests cover:
 *   - Rate limit denied -> 429 with Retry-After header
 *   - Rate limit allowed -> proceeds normally
 *   - Happy path returns a streaming response from the orchestrator
 *   - Invalid JSON returns 400
 *   - Missing messages field returns 400 (Zod validation)
 *   - Too many messages returns 400 (>100 cap)
 *   - Wrong role enum returns 400
 *   - OrchestratorUnavailableError produces the offline stream response
 *   - Any other error returns 500
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the container BEFORE importing the route. vi.mock calls are
// hoisted above regular top-level code, so we can't just reference
// module-level variables from inside the factory (they don't
// exist yet at hoist time). Use vi.hoisted() to create the mocks
// in the same hoisted phase.
const { mockProcess, mockOrchestratorResult, mockRateLimitCheck } = vi.hoisted(() => {
  const mockOrchestratorResult = {
    toUIMessageStreamResponse: vi.fn(() => new Response("mocked-stream", { status: 200 })),
  };
  const mockProcess = vi.fn<
    (request: { messages: unknown[] }) => Promise<typeof mockOrchestratorResult>
  >(async () => mockOrchestratorResult);

  // Default: rate limit allows every request. Individual tests
  // override this via .mockResolvedValueOnce when testing the 429 path.
  const mockRateLimitCheck = vi.fn<
    (identifier: string) => Promise<{
      allowed: boolean;
      limit: number;
      remaining: number;
      retryAfterMs: number;
    }>
  >(async () => ({
    allowed: true,
    limit: 20,
    remaining: 19,
    retryAfterMs: 0,
  }));

  return { mockProcess, mockOrchestratorResult, mockRateLimitCheck };
});

vi.mock("@/infrastructure/container", () => ({
  container: {
    agentOrchestrator: {
      process: mockProcess,
    },
    chatRateLimiter: {
      check: mockRateLimitCheck,
    },
  },
}));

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

function makeRequest(body: unknown, options: { badJson?: boolean; ip?: string } = {}) {
  const bodyString = options.badJson ? "not valid json{{{" : JSON.stringify(body);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (options.ip) {
    headers["x-forwarded-for"] = options.ip;
  }
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers,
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
  mockRateLimitCheck.mockClear();
  // Reset default success behaviors
  mockProcess.mockResolvedValue(mockOrchestratorResult);
  mockOrchestratorResult.toUIMessageStreamResponse.mockReturnValue(
    new Response("mocked-stream", { status: 200 }),
  );
  mockRateLimitCheck.mockResolvedValue({
    allowed: true,
    limit: 20,
    remaining: 19,
    retryAfterMs: 0,
  });
});

// ---------------------------------------------------------------------------
// Rate limiting
// ---------------------------------------------------------------------------

describe("POST /api/chat — rate limiting", () => {
  it("returns 429 when the rate limiter denies the request", async () => {
    mockRateLimitCheck.mockResolvedValueOnce({
      allowed: false,
      limit: 20,
      remaining: 0,
      retryAfterMs: 42_000,
    });

    const res = await POST(makeRequest(makeValidBody()));
    expect(res.status).toBe(429);
  });

  it("sets Retry-After header (in seconds) when denied", async () => {
    mockRateLimitCheck.mockResolvedValueOnce({
      allowed: false,
      limit: 20,
      remaining: 0,
      retryAfterMs: 42_000,
    });

    const res = await POST(makeRequest(makeValidBody()));
    expect(res.headers.get("Retry-After")).toBe("42");
  });

  it("sets X-RateLimit-Limit and X-RateLimit-Remaining headers on 429", async () => {
    mockRateLimitCheck.mockResolvedValueOnce({
      allowed: false,
      limit: 20,
      remaining: 0,
      retryAfterMs: 30_000,
    });

    const res = await POST(makeRequest(makeValidBody()));
    expect(res.headers.get("X-RateLimit-Limit")).toBe("20");
    expect(res.headers.get("X-RateLimit-Remaining")).toBe("0");
  });

  it("returns retryAfterSeconds in the JSON body", async () => {
    mockRateLimitCheck.mockResolvedValueOnce({
      allowed: false,
      limit: 20,
      remaining: 0,
      retryAfterMs: 30_500,
    });

    const res = await POST(makeRequest(makeValidBody()));
    const body = (await res.json()) as {
      error: string;
      retryAfterSeconds: number;
    };
    expect(body.error.toLowerCase()).toContain("too many");
    // 30500ms rounds up to 31s
    expect(body.retryAfterSeconds).toBe(31);
  });

  it("checks rate limit BEFORE body parsing (denies even malformed requests)", async () => {
    mockRateLimitCheck.mockResolvedValueOnce({
      allowed: false,
      limit: 20,
      remaining: 0,
      retryAfterMs: 1000,
    });

    // Send malformed JSON — should still 429, not 400
    const res = await POST(makeRequest({}, { badJson: true }));
    expect(res.status).toBe(429);
    // Verify body parsing didn't happen (orchestrator not called)
    expect(mockProcess).not.toHaveBeenCalled();
  });

  it("passes the extracted IP to the rate limiter", async () => {
    await POST(makeRequest(makeValidBody(), { ip: "1.2.3.4" }));
    expect(mockRateLimitCheck).toHaveBeenCalledWith("1.2.3.4");
  });

  it("uses 'unknown' when no IP headers are present", async () => {
    await POST(makeRequest(makeValidBody()));
    expect(mockRateLimitCheck).toHaveBeenCalledWith("unknown");
  });

  it("proceeds to the orchestrator when rate limit allows", async () => {
    // Default rate limit mock allows; verify orchestrator IS called
    await POST(makeRequest(makeValidBody()));
    expect(mockProcess).toHaveBeenCalledOnce();
  });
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
    expect(res.status).toBe(200);
    const contentType = res.headers.get("content-type") ?? "";
    expect(contentType.toLowerCase()).toContain("stream");
  });

  it("does NOT call orchestrator.toUIMessageStreamResponse() on failure", async () => {
    mockProcess.mockRejectedValueOnce(
      new OrchestratorUnavailableError("Down", new Error("primary"), new Error("fallback")),
    );

    await POST(makeRequest(makeValidBody()));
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
