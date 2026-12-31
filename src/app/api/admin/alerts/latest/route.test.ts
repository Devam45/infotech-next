import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeLead, makeTicket } from "@/test-utils/fixtures";

const { denied, leads, tickets } = vi.hoisted(() => ({
  denied: vi.fn(),
  leads: vi.fn(),
  tickets: vi.fn(),
}));
vi.mock("@/infrastructure/auth/owner-guard", () => ({ ownerGuardResponse: denied }));
vi.mock("@/infrastructure/container", () => ({
  container: { leadRepository: { search: leads }, ticketRepository: { search: tickets } },
}));
vi.mock("@/i18n/server", async () => {
  const { getDictionary } = await import("@/i18n/dictionaries");
  return { getI18n: async () => ({ t: getDictionary("en"), locale: "en" }) };
});

import { GET } from "./route";

beforeEach(() => {
  denied.mockResolvedValue(null);
  leads.mockResolvedValue([]);
  tickets.mockResolvedValue([]);
});

describe("GET /api/admin/alerts/latest", () => {
  it("tells a stranger nothing", async () => {
    denied.mockResolvedValue(new Response(null, { status: 401 }));
    leads.mockClear();
    expect((await GET()).status).toBe(401);
    expect(leads).not.toHaveBeenCalled();
  });

  it("names the newest request and leads to it with a reply, but never shows the number", async () => {
    leads.mockResolvedValue([makeLead({ created_at: "2026-12-01T10:00:00Z" })]);
    const ticket = makeTicket({ created_at: "2026-12-01T11:00:00Z" });
    tickets.mockResolvedValue([ticket]);
    const res = await GET();
    const alert = await res.json();
    expect(alert.title).toContain(ticket.customer_name);
    expect(alert.body).toContain(ticket.problem_description);
    expect(alert.url).toBe(`/admin/inbox?tab=tickets&reply=${ticket.id}#item-${ticket.id}`);
    expect(JSON.stringify(alert)).not.toContain(ticket.customer_phone.slice(-10));
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("says that alerts work when nothing is waiting", async () => {
    expect(await (await GET()).json()).toMatchObject({ url: "/admin/inbox" });
  });
});
