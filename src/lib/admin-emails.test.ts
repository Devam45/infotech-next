import { describe, expect, it } from "vitest";
import { isAllowedAdminEmail, parseAdminEmails } from "./admin-emails";

describe("parseAdminEmails", () => {
  it("returns an empty set for missing input", () => {
    expect(parseAdminEmails(undefined).size).toBe(0);
    expect(parseAdminEmails("").size).toBe(0);
  });

  it("splits, trims, lowercases and drops empties", () => {
    const set = parseAdminEmails(" Owner@Shop.in , ,staff@shop.in ");
    expect([...set]).toEqual(["owner@shop.in", "staff@shop.in"]);
  });
});

describe("isAllowedAdminEmail", () => {
  const list = parseAdminEmails("owner@shop.in");

  it("accepts an allowlisted email regardless of case", () => {
    expect(isAllowedAdminEmail("OWNER@shop.in", list)).toBe(true);
  });

  it("rejects other emails and missing emails", () => {
    expect(isAllowedAdminEmail("stranger@example.com", list)).toBe(false);
    expect(isAllowedAdminEmail(undefined, list)).toBe(false);
    expect(isAllowedAdminEmail("", list)).toBe(false);
  });
});
