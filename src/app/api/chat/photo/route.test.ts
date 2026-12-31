// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const allow = { allowed: true, limit: 10, remaining: 9, retryAfterMs: 0 };
  return {
    allow,
    read: vi.fn(),
    perIp: vi.fn(async () => allow),
    perDay: vi.fn(async () => allow),
    settings: vi.fn(async () => ({ assistant_enabled: true })),
  };
});
vi.mock("@/infrastructure/container", () => ({
  container: {
    faultPhotoReader: { read: mocks.read },
    chatPhotoLimiter: { check: mocks.perIp },
    chatPhotoDayLimiter: { check: mocks.perDay },
    shopSettingsService: { get: mocks.settings },
  },
}));

import { NextRequest } from "next/server";
import { POST } from "./route";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const send = (bytes: Uint8Array | null = JPEG, locale = "hi") => {
  const body = new FormData();
  if (bytes) body.append("file", new File([bytes as BlobPart], "a.jpg", { type: "image/jpeg" }));
  body.append("locale", locale);
  return POST(new NextRequest("http://test/api/chat/photo", { method: "POST", body }));
};
const finding = { seen: "टूटी स्क्रीन", model: null, repair: { device: "laptop", job: 0 } };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.read.mockResolvedValue({ status: "read", finding });
});

describe("POST /api/chat/photo", () => {
  it("answers with what the photo shows, in the visitor's language", async () => {
    const res = await send();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(finding);
    const [photo, locale] = mocks.read.mock.calls[0]!;
    expect(photo.contentType).toBe("image/jpeg");
    expect(locale).toBe("hi");
  });

  it("reads the bytes, not the name: a file that is no picture is refused", async () => {
    const res = await send(new TextEncoder().encode("<svg onload=alert(1)>"));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ code: "bad_image" });
    expect((await send(null)).status).toBe(400);
    expect(mocks.read).not.toHaveBeenCalled();
  });

  it("stops a visitor who sends too many, and keeps some of the day's free calls for the chat", async () => {
    const full = { ...mocks.allow, allowed: false, retryAfterMs: 1_000 };
    mocks.perIp.mockResolvedValueOnce(full);
    expect((await send()).status).toBe(429);
    mocks.perDay.mockResolvedValueOnce(full);
    expect(await (await send()).json()).toEqual({ code: "unavailable" });
    expect(mocks.read).not.toHaveBeenCalled();
  });

  it("says there is no machine in it, or that photos can't be read now", async () => {
    mocks.read.mockResolvedValueOnce({ status: "not_machine" });
    expect((await send()).status).toBe(422);
    mocks.read.mockResolvedValueOnce({ status: "unavailable" });
    expect((await send()).status).toBe(503);
  });

  it("makes no model call while the owner has paused the assistant", async () => {
    mocks.settings.mockResolvedValueOnce({ assistant_enabled: false });
    expect((await send()).status).toBe(503);
    expect(mocks.read).not.toHaveBeenCalled();
  });
});
