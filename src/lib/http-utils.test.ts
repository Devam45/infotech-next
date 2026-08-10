/**
 * Unit tests for http-utils.
 *
 * The utility is pure — given headers, return an IP. Tests are
 * table-driven for header combinations.
 */

import { describe, it, expect } from "vitest";
import type { NextRequest } from "next/server";
import { extractClientIp } from "./http-utils";

function makeReq(headers: Record<string, string>): NextRequest {
  return {
    headers: {
      get(name: string): string | null {
        return headers[name.toLowerCase()] ?? null;
      },
    },
  } as unknown as NextRequest;
}

describe("extractClientIp", () => {
  it("uses x-vercel-forwarded-for when present", () => {
    const req = makeReq({ "x-vercel-forwarded-for": "1.2.3.4" });
    expect(extractClientIp(req)).toBe("1.2.3.4");
  });

  it("prefers x-vercel-forwarded-for over x-forwarded-for", () => {
    const req = makeReq({
      "x-vercel-forwarded-for": "1.2.3.4",
      "x-forwarded-for": "5.6.7.8",
    });
    expect(extractClientIp(req)).toBe("1.2.3.4");
  });

  it("uses first IP from comma-separated x-forwarded-for", () => {
    const req = makeReq({
      "x-forwarded-for": "1.2.3.4, 5.6.7.8, 9.10.11.12",
    });
    expect(extractClientIp(req)).toBe("1.2.3.4");
  });

  it("trims whitespace from the extracted IP", () => {
    const req = makeReq({
      "x-forwarded-for": "  1.2.3.4  , 5.6.7.8",
    });
    expect(extractClientIp(req)).toBe("1.2.3.4");
  });

  it("falls back to x-real-ip when forwarded headers are absent", () => {
    const req = makeReq({ "x-real-ip": "1.2.3.4" });
    expect(extractClientIp(req)).toBe("1.2.3.4");
  });

  it("returns 'unknown' when no IP headers are present", () => {
    const req = makeReq({});
    expect(extractClientIp(req)).toBe("unknown");
  });

  it("returns 'unknown' when headers are empty strings", () => {
    const req = makeReq({
      "x-forwarded-for": "",
      "x-real-ip": "",
    });
    expect(extractClientIp(req)).toBe("unknown");
  });

  it("handles IPv6 addresses correctly", () => {
    const req = makeReq({
      "x-forwarded-for": "2001:db8::1, 5.6.7.8",
    });
    expect(extractClientIp(req)).toBe("2001:db8::1");
  });

  it("handles a single IP in x-forwarded-for (no commas)", () => {
    const req = makeReq({ "x-forwarded-for": "1.2.3.4" });
    expect(extractClientIp(req)).toBe("1.2.3.4");
  });
});
