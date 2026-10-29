import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  checkOwner: vi.fn(),
  challengeAndVerify: vi.fn(),
  rateCheck: vi.fn(),
  accountCheck: vi.fn(),
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT ${to}`);
  }),
}));

vi.mock("next/navigation", () => ({ redirect: h.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: () => new Headers({ "x-forwarded-for": "1.2.3.4" }) }));
vi.mock("@/adapters/auth/supabase/ssr", () => ({
  createServerSupabaseClient: async () => ({
    auth: { mfa: { challengeAndVerify: h.challengeAndVerify } },
  }),
}));
vi.mock("@/infrastructure/auth/owner-guard", () => ({
  checkOwner: h.checkOwner,
  verifiedFactors: (u: { factors: Array<{ status: string }> }) =>
    u.factors.filter((f) => f.status === "verified"),
}));
vi.mock("@/infrastructure/container", () => ({
  container: {
    loginRateLimiter: { check: h.rateCheck },
    accountLoginRateLimiter: { check: h.accountCheck },
  },
}));

const { verifyMfaAction } = await import("./actions");

const totp = (id: string) => ({ id, status: "verified", factor_type: "totp" });
const form = (code: string) => {
  const fd = new FormData();
  fd.set("code", code);
  return fd;
};
const run = (code: string) => verifyMfaAction({ error: null }, form(code));

beforeEach(() => {
  vi.clearAllMocks();
  h.rateCheck.mockResolvedValue({ allowed: true, retryAfterMs: 0 });
  h.accountCheck.mockResolvedValue({ allowed: true, retryAfterMs: 0 });
  h.checkOwner.mockResolvedValue({
    status: "mfa_required",
    user: { id: "u1", factors: [totp("phone"), totp("backup")] },
  });
});

describe("verifyMfaAction", () => {
  it("rejects anything that is not 6 digits without spending an attempt", async () => {
    expect(await run("12345")).toEqual({ error: "invalid" });
    expect(h.rateCheck).not.toHaveBeenCalled();
  });

  it("accepts a code from the backup phone and opens the admin", async () => {
    h.challengeAndVerify
      .mockResolvedValueOnce({ error: { message: "invalid code" } })
      .mockResolvedValueOnce({ error: null });
    await expect(run("123 456")).rejects.toThrow("REDIRECT /admin");
    expect(h.challengeAndVerify).toHaveBeenLastCalledWith({ factorId: "backup", code: "123456" });
  });

  it("says the code was wrong when no authenticator accepts it", async () => {
    h.challengeAndVerify.mockResolvedValue({ error: { message: "invalid code" } });
    expect(await run("000000")).toEqual({ error: "code" });
  });

  it("stops guessing after the attempt budget", async () => {
    h.rateCheck.mockResolvedValue({ allowed: false, retryAfterMs: 120_000 });
    expect(await run("000000")).toEqual({ error: "throttled", retryAfterSeconds: 120 });
    expect(h.challengeAndVerify).not.toHaveBeenCalled();
  });

  it("stops guessing from many IPs once the account's hourly budget is spent", async () => {
    h.accountCheck.mockResolvedValue({ allowed: false, retryAfterMs: 600_000 });
    expect(await run("000000")).toEqual({ error: "throttled", retryAfterSeconds: 600 });
    expect(h.accountCheck).toHaveBeenCalledWith("mfa:u1");
    expect(h.challengeAndVerify).not.toHaveBeenCalled();
  });

  it("sends signed-out visitors back to the password step", async () => {
    h.checkOwner.mockResolvedValue({ status: "anonymous" });
    await expect(run("123456")).rejects.toThrow("REDIRECT /login");
  });
});
