/**
 * Integration test for GET /api/health.
 * Calls the route handler directly (it pings the real DB + storage).
 * Requires .env.local.
 */

import { describe, it, expect } from "vitest";
import { GET } from "./route";

describe("GET /api/health (integration)", () => {
  it("returns 200 with all checks ok when providers are healthy", async () => {
    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.status).toBe("ok");

    // All providers report a status (acceptance criterion)
    for (const name of ["database", "storage", "llm", "embedding", "email"]) {
      expect(body.checks[name]).toBeDefined();
      expect(body.checks[name].status).toBe("ok");
    }

    // Public endpoint: no model/provider names or error details.
    expect(body.providers).toBeUndefined();
    expect(JSON.stringify(body)).not.toContain("detail");
    expect(typeof body.timestamp).toBe("string");
  }, 20000);

  it("each check reports a status and a duration", async () => {
    const res = await GET();
    const body = await res.json();
    for (const name of Object.keys(body.checks)) {
      expect(["ok", "error"]).toContain(body.checks[name].status);
      expect(typeof body.checks[name].durationMs).toBe("number");
    }
  }, 20000);
});
