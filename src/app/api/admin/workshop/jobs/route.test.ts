import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "@/lib/errors";

const h = vi.hoisted(() => ({
  checkOwner: vi.fn(),
  container: {} as Record<string, unknown>,
}));

vi.mock("@/infrastructure/auth/owner-guard", () => ({ checkOwner: h.checkOwner }));
vi.mock("@/infrastructure/container", () => ({ container: h.container }));

const { GET, POST } = await import("./route");

const owner = { status: "owner", user: { email: "owner@example.com" } };
const post = (body: unknown) =>
  new Request("http://localhost/api/admin/workshop/jobs", {
    method: "POST",
    body: JSON.stringify(body),
  });

beforeEach(() => {
  vi.clearAllMocks();
  for (const key of Object.keys(h.container)) delete h.container[key];
  h.checkOwner.mockResolvedValue(owner);
});

describe("/api/admin/workshop/jobs", () => {
  it("rejects anonymous callers with 401 and non-owners with 403", async () => {
    h.checkOwner.mockResolvedValueOnce({ status: "anonymous" });
    expect((await POST(post({}))).status).toBe(401);

    h.checkOwner.mockResolvedValueOnce({ status: "forbidden", user: {} });
    expect((await POST(post({}))).status).toBe(403);
  });

  it("answers 503 when the workshop has no model", async () => {
    h.container.workshopService = null;

    const res = await POST(post({}));

    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ code: "workshop_unavailable" });
  });

  it("starts a job and answers 201", async () => {
    const startJob = vi.fn(async () => ({ id: "11111111-1111-4111-8111-111111111111" }));
    h.container.workshopService = { startJob };

    const res = await POST(post({ ticketId: "22222222-2222-4222-8222-222222222222" }));

    expect(res.status).toBe(201);
    expect(startJob).toHaveBeenCalledWith({ ticketId: "22222222-2222-4222-8222-222222222222" });
  });

  it("rejects a ticket id that is not a UUID with 400", async () => {
    h.container.workshopService = { startJob: vi.fn() };

    expect((await POST(post({ ticketId: "abc" }))).status).toBe(400);
  });

  it("maps NotFoundError to 404", async () => {
    h.container.workshopService = {
      startJob: vi.fn(async () => {
        throw new NotFoundError("Ticket", "x");
      }),
    };

    const res = await POST(post({ ticketId: "22222222-2222-4222-8222-222222222222" }));

    expect(res.status).toBe(404);
  });

  it("lists open jobs", async () => {
    const listOpen = vi.fn(async () => [{ id: "j1" }]);
    h.container.workshopService = {};
    h.container.workshopJobs = { listOpen };

    const res = await GET();

    expect(await res.json()).toEqual({ jobs: [{ id: "j1" }] });
    expect(listOpen).toHaveBeenCalledWith(20);
  });
});
