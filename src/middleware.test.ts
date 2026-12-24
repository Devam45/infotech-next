// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

const getClaims = vi.hoisted(() => vi.fn(async () => ({})));
vi.mock("@/adapters/auth/supabase/ssr", () => ({
  createMiddlewareSupabaseClient: () => ({ auth: { getClaims } }),
}));

import { middleware } from "./middleware";

const visit = (path: string, cookie?: string) =>
  middleware(
    new NextRequest(`https://shop.example${path}`, cookie ? { headers: { cookie } } : undefined),
  );

describe("language addresses", () => {
  it("shows the normal page in that language and remembers the choice", async () => {
    const res = await visit("/hi/inventory?brand=HP");
    expect(res.headers.get("x-middleware-rewrite")).toBe("https://shop.example/inventory?brand=HP");
    expect(res.headers.get("x-middleware-request-x-locale")).toBe("hi");
    expect(res.cookies.get("iss_locale")?.value).toBe("hi");
  });

  it("leaves an unchanged choice alone", async () => {
    const res = await visit("/mr", "iss_locale=mr");
    expect(res.headers.get("x-middleware-rewrite")).toBe("https://shop.example/");
    expect(res.cookies.get("iss_locale")).toBeUndefined();
  });

  // The admin's own script policy and session refresh hang on its real address.
  it.each(["/hi/admin", "/hi/admin/inbox", "/mr/login", "/hi/api/chat", "/hi//admin"])(
    "never opens %s",
    async (path) => {
      expect((await visit(path)).headers.get("x-middleware-rewrite")).toBeNull();
    },
  );

  it("still gives admin pages the strict script policy", async () => {
    const res = await visit("/admin");
    expect(res.headers.get("content-security-policy")).toContain("nonce-");
    expect(getClaims).toHaveBeenCalled();
  });
});
