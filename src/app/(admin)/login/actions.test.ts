import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  signIn: vi.fn(),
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
    auth: { signInWithPassword: h.signIn, signOut: vi.fn() },
  }),
}));
vi.mock("@/infrastructure/auth/owner-guard", () => ({
  isOwnerEmail: (e?: string) => e === "owner@example.com",
}));
vi.mock("@/infrastructure/container", () => ({
  container: {
    loginRateLimiter: { check: h.rateCheck },
    accountLoginRateLimiter: { check: h.accountCheck },
  },
}));

const { loginAction } = await import("./actions");

const run = (email: string, password = "secret") => {
  const fd = new FormData();
  fd.set("email", email);
  fd.set("password", password);
  return loginAction({ error: null }, fd);
};

beforeEach(() => {
  vi.clearAllMocks();
  h.rateCheck.mockResolvedValue({ allowed: true, retryAfterMs: 0 });
  h.accountCheck.mockResolvedValue({ allowed: true, retryAfterMs: 0 });
  h.signIn.mockResolvedValue({ data: { user: { email: "owner@example.com" } }, error: null });
});

describe("loginAction throttling", () => {
  it("signs the owner in when both budgets allow it", async () => {
    await expect(run("Owner@Example.com")).rejects.toThrow("REDIRECT /admin");
    expect(h.rateCheck).toHaveBeenCalledWith("1.2.3.4:owner@example.com");
    expect(h.accountCheck).toHaveBeenCalledWith("owner@example.com");
  });

  it("refuses before asking Supabase once the account's hourly budget is spent", async () => {
    h.accountCheck.mockResolvedValue({ allowed: false, retryAfterMs: 600_000 });
    expect(await run("owner@example.com")).toEqual({ error: "throttled", retryAfterSeconds: 600 });
    expect(h.signIn).not.toHaveBeenCalled();
  });

  it("does not spend the account budget on an IP that is already throttled", async () => {
    h.rateCheck.mockResolvedValue({ allowed: false, retryAfterMs: 60_000 });
    expect(await run("owner@example.com")).toEqual({ error: "throttled", retryAfterSeconds: 60 });
    expect(h.accountCheck).not.toHaveBeenCalled();
  });
});
