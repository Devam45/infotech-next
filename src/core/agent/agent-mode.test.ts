import { describe, expect, it } from "vitest";
import { assignAgentMode } from "./agent-mode";

describe("assignAgentMode", () => {
  it("uses the fixed mode when not experimenting", () => {
    expect(assignAgentMode("single", "abc-123-xyz")).toBe("single");
    expect(assignAgentMode("multi", "abc-123-xyz")).toBe("multi");
  });

  it("assigns a stable arm per session and splits sessions roughly evenly", () => {
    const id = "3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f";
    expect(assignAgentMode("ab", id)).toBe(assignAgentMode("ab", id));
    let multi = 0;
    for (let i = 0; i < 1000; i++) if (assignAgentMode("ab", `session-${i}-x`) === "multi") multi++;
    expect(multi).toBeGreaterThan(420);
    expect(multi).toBeLessThan(580);
  });
});
