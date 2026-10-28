import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  settings: vi.fn(async () => ({ short_name: "Test Shop" })),
}));

vi.mock("@/infrastructure/shop-settings", () => ({ getShopSettings: mocks.settings }));
vi.mock("@/i18n/server", async () => {
  const { getDictionary } = await import("@/i18n/dictionaries");
  return { getI18n: async () => ({ t: getDictionary("en"), locale: "en" }) };
});

import { GET } from "./route";

describe("GET /admin.webmanifest", () => {
  beforeEach(() => mocks.settings.mockClear());

  it("opens the dashboard as a standalone app, named from shop settings", async () => {
    const res = await GET();
    expect(res.headers.get("content-type")).toContain("application/manifest+json");
    const body = await res.json();
    expect(body).toMatchObject({
      start_url: "/admin",
      display: "standalone",
      name: "Test Shop — Owner dashboard",
      short_name: "Owner dashboard",
    });
    expect(body.icons.some((i: { purpose: string }) => i.purpose === "maskable")).toBe(true);
  });

  it("still serves a manifest when settings can't be read", async () => {
    mocks.settings.mockRejectedValueOnce(new Error("db down"));
    const body = await (await GET()).json();
    expect(body.name).toBe("Owner dashboard");
  });
});
