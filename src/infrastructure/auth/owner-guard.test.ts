import { describe, expect, it, vi } from "vitest";
import type { Factor } from "@supabase/supabase-js";

vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  cache: <T>(fn: T) => fn, // server-only in React 18
}));
vi.mock("@/adapters/auth/supabase/ssr", () => ({}));
vi.mock("@/infrastructure/env", () => ({ env: { OWNER_EMAIL: "owner@example.com" } }));

const { needsSecondFactor, verifiedFactors } = await import("./owner-guard");

const factor = (status: "verified" | "unverified") =>
  ({ id: status, status, factor_type: "totp", created_at: "", updated_at: "" }) as Factor;

describe("needsSecondFactor", () => {
  it("asks for the code only when a verified authenticator exists and the session is not aal2", () => {
    expect(needsSecondFactor({ factors: [factor("verified")] }, "aal1")).toBe(true);
    expect(needsSecondFactor({ factors: [factor("verified")] }, "aal2")).toBe(false);
    expect(needsSecondFactor({ factors: [factor("verified")] }, null)).toBe(true);
  });

  it("does not block sign-in for a setup that was started but never confirmed", () => {
    expect(needsSecondFactor({ factors: [factor("unverified")] }, "aal1")).toBe(false);
    expect(needsSecondFactor({ factors: undefined }, "aal1")).toBe(false);
    expect(verifiedFactors({ factors: [factor("unverified"), factor("verified")] })).toHaveLength(
      1,
    );
  });
});
