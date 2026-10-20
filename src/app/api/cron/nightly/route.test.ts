import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  env: { CRON_SECRET: "a-very-long-cron-secret-123" as string | undefined },
  run: vi.fn(async () => ({ intentsClassified: 3, answersJudged: 2, errors: [] as string[] })),
}));

vi.mock("@/infrastructure/env", () => ({ env: mocks.env }));
vi.mock("@/infrastructure/container", () => ({
  container: { createNightlyJob: () => ({ run: mocks.run }) },
}));

import { GET } from "./route";

const call = (auth?: string) =>
  GET(
    new Request("http://localhost/api/cron/nightly", {
      headers: auth ? { authorization: auth } : {},
    }) as unknown as Parameters<typeof GET>[0],
  );

beforeEach(() => {
  vi.clearAllMocks();
  mocks.env.CRON_SECRET = "a-very-long-cron-secret-123";
});

describe("GET /api/cron/nightly", () => {
  it("runs the nightly job for Vercel Cron", async () => {
    const res = await call("Bearer a-very-long-cron-secret-123");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, intentsClassified: 3, answersJudged: 2 });
  });

  it("rejects missing or wrong secrets", async () => {
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    expect(mocks.run).not.toHaveBeenCalled();
  });

  it("is disabled when no CRON_SECRET is configured", async () => {
    mocks.env.CRON_SECRET = undefined;
    expect((await call("Bearer ")).status).toBe(401);
  });
});
