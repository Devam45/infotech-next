/**
 * Unit tests for phone-utils.
 *
 * Strategy: table-driven tests covering every common Indian phone format
 * the model might capture from a customer conversation. Each input is
 * paired with its expected normalized output (or null for rejects).
 */

import { describe, it, expect } from "vitest";
import { normalizeIndianPhone, formatIndianPhoneForDisplay } from "./phone-utils";

// ---------------------------------------------------------------------------
// normalizeIndianPhone — happy paths
// ---------------------------------------------------------------------------

describe("normalizeIndianPhone — accepts common formats", () => {
  const cases: Array<[string, string]> = [
    ["+91 98202 61344", "+919820261344"],
    ["+919820261344", "+919820261344"],
    ["919820261344", "+919820261344"],
    ["9820261344", "+919820261344"],
    ["98202-61344", "+919820261344"],
    ["98202 61344", "+919820261344"],
    ["(982) 026-1344", "+919820261344"],
    ["098202-61344", "+919820261344"], // leading 0
    ["0 9820261344", "+919820261344"],
    ["+91-9820261344", "+919820261344"],
    ["+91.9820.261.344", "+919820261344"],
    ["  9820261344  ", "+919820261344"], // surrounding whitespace
  ];

  for (const [input, expected] of cases) {
    it(`normalizes "${input}" -> "${expected}"`, () => {
      expect(normalizeIndianPhone(input)).toBe(expected);
    });
  }
});

// ---------------------------------------------------------------------------
// normalizeIndianPhone — rejections
// ---------------------------------------------------------------------------

describe("normalizeIndianPhone — rejects bad inputs", () => {
  const cases: Array<[string, string]> = [
    ["", "empty string"],
    ["   ", "whitespace only"],
    ["abc", "letters only"],
    ["12345", "too few digits"],
    ["123456789", "9 digits"],
    ["12345678901", "11 digits, no leading 91"],
    ["1234567890", "10 digits but starts with 1 (not a mobile)"],
    ["5234567890", "10 digits but starts with 5 (not a mobile)"],
    ["I will call later", "no digits"],
    ["98202", "5 digits"],
    ["+91", "no national number"],
  ];

  for (const [input, why] of cases) {
    it(`rejects "${input}" (${why})`, () => {
      expect(normalizeIndianPhone(input)).toBeNull();
    });
  }

  it("rejects non-string inputs", () => {
    // @ts-expect-error: testing runtime behaviour with bad types
    expect(normalizeIndianPhone(null)).toBeNull();
    // @ts-expect-error: testing runtime behaviour with bad types
    expect(normalizeIndianPhone(undefined)).toBeNull();
    // @ts-expect-error: testing runtime behaviour with bad types
    expect(normalizeIndianPhone(9820261344)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// normalizeIndianPhone — mobile starting digit validation
// ---------------------------------------------------------------------------

describe("normalizeIndianPhone — accepts all valid mobile starting digits", () => {
  for (const start of ["6", "7", "8", "9"]) {
    it(`accepts a number starting with ${start}`, () => {
      const input = `${start}820261344`;
      expect(normalizeIndianPhone(input)).toBe(`+91${input}`);
    });
  }

  for (const start of ["0", "1", "2", "3", "4", "5"]) {
    it(`rejects a 10-digit number starting with ${start}`, () => {
      // 10 digits, doesn't start with 6-9 -> not a mobile.
      const input = `${start}820261344`;
      expect(normalizeIndianPhone(input)).toBeNull();
    });
  }
});

// ---------------------------------------------------------------------------
// formatIndianPhoneForDisplay
// ---------------------------------------------------------------------------

describe("formatIndianPhoneForDisplay", () => {
  it("formats E.164 to display format with spaces", () => {
    expect(formatIndianPhoneForDisplay("+919820261344")).toBe("+91 98202 61344");
  });

  it("returns input unchanged if not E.164 Indian format", () => {
    expect(formatIndianPhoneForDisplay("9820261344")).toBe("9820261344");
    expect(formatIndianPhoneForDisplay("+1234")).toBe("+1234");
    expect(formatIndianPhoneForDisplay("")).toBe("");
  });
});
