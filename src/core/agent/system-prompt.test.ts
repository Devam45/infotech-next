/**
 * Smoke tests for the system prompt.
 *
 * We don't test the MODEL'S behavior here (that's the job of the eval
 * suite in Phase 6.5). We test that the prompt EXPORTS CORRECTLY — it
 * isn't truncated, contains expected anchor phrases, references the
 * right shop info from seo.ts, and the date-injection helper produces
 * the expected shape.
 *
 * This catches the failure mode where someone edits the prompt and
 * accidentally breaks template-literal interpolation, or drops a
 * critical section. Cheap insurance.
 */

import { describe, it, expect } from "vitest";
import {
  SYSTEM_PROMPT,
  SYSTEM_PROMPT_VERSION,
  buildSystemPromptWithContext,
} from "./system-prompt";

describe("SYSTEM_PROMPT — structural integrity", () => {
  it("is a non-empty string", () => {
    expect(typeof SYSTEM_PROMPT).toBe("string");
    expect(SYSTEM_PROMPT.length).toBeGreaterThan(2000);
  });

  it("does not contain any unresolved template placeholders", () => {
    // A template literal that failed to interpolate would leave behind
    // a literal "${" or "undefined". Cheap check for both.
    expect(SYSTEM_PROMPT).not.toContain("${");
    expect(SYSTEM_PROMPT).not.toContain("undefined");
  });

  it("references the shop's actual name and owner", () => {
    expect(SYSTEM_PROMPT).toContain("Infotech Systems and Solutions");
    expect(SYSTEM_PROMPT).toContain("Rahul Dixit");
    expect(SYSTEM_PROMPT).toContain("Dombivli East");
  });

  it("includes the shop's contact information", () => {
    expect(SYSTEM_PROMPT).toContain("+91 98202 61344");
    expect(SYSTEM_PROMPT).toContain("0251-2801545");
  });

  it("references all six authorized brand partners", () => {
    for (const brand of ["Dell", "Acer", "Asus", "Intel", "Lenovo", "HP"]) {
      expect(SYSTEM_PROMPT).toContain(brand);
    }
  });
});

describe("SYSTEM_PROMPT — required sections", () => {
  // These anchor phrases mark the major sections of the prompt.
  // If anyone drops a section accidentally, the corresponding test
  // fails with a clear pointer to what's missing.
  const REQUIRED_SECTIONS = [
    "SHOP INFORMATION",
    "VOICE AND STYLE",
    "SCOPE: WHAT YOU HANDLE",
    "KNOWLEDGE BASE AND TOOL USE",
    "DEFLECTION",
    "TIME AWARENESS",
    "INTENT PLAYBOOKS",
    "CONVERSATION CONTINUITY",
    "HONESTY DEFAULTS",
  ];

  for (const section of REQUIRED_SECTIONS) {
    it(`contains the "${section}" section`, () => {
      expect(SYSTEM_PROMPT).toContain(section);
    });
  }
});

describe("SYSTEM_PROMPT — tool references", () => {
  it("documents all four expected tools", () => {
    // Each tool name must appear by name so the prompt's tool-discipline
    // section matches the actual tools we'll register in INF-072.
    for (const tool of ["query_knowledge", "search_inventory", "create_lead", "create_ticket"]) {
      expect(SYSTEM_PROMPT).toContain(tool);
    }
  });

  it("contains the search-first directive (the hallucination guard)", () => {
    expect(SYSTEM_PROMPT).toContain("MUST call query_knowledge");
  });
});

describe("SYSTEM_PROMPT_VERSION", () => {
  it("follows semver", () => {
    expect(SYSTEM_PROMPT_VERSION).toMatch(/^v\d+\.\d+\.\d+$/);
  });
});

describe("buildSystemPromptWithContext", () => {
  it("prepends a current date/time line", () => {
    const now = new Date("2026-06-18T14:30:00Z");
    const prompt = buildSystemPromptWithContext(now);
    expect(prompt.startsWith("CURRENT DATE AND TIME (IST):")).toBe(true);
  });

  it("formats the time in IST (Asia/Kolkata)", () => {
    // 14:30 UTC = 20:00 IST (UTC+5:30)
    const now = new Date("2026-06-18T14:30:00Z");
    const prompt = buildSystemPromptWithContext(now);
    // Should mention 8:00 PM (or 20:00) — IST conversion
    expect(prompt).toMatch(/8:00\s?PM|20:00/i);
  });

  it("includes the day name for human readability", () => {
    // June 18 2026 is a Thursday
    const now = new Date("2026-06-18T14:30:00Z");
    const prompt = buildSystemPromptWithContext(now);
    expect(prompt).toContain("Thursday");
  });

  it("includes the full SYSTEM_PROMPT after the context line", () => {
    const prompt = buildSystemPromptWithContext();
    expect(prompt).toContain(SYSTEM_PROMPT);
  });

  it("defaults to the current real time when called with no argument", () => {
    const prompt = buildSystemPromptWithContext();
    // Just verify it doesn't crash and produces a non-empty string.
    expect(prompt.length).toBeGreaterThan(SYSTEM_PROMPT.length);
  });
});
