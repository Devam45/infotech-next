import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flush, resetAnalyticsForTests, sendFeedback, track } from "./track";
import { SESSION_ID_KEY } from "@/lib/session-id";

async function bodyOf(call: unknown[]): Promise<unknown> {
  return JSON.parse(await (call[1] as Blob).text());
}

describe("track", () => {
  let beacon: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.setItem(SESSION_ID_KEY, JSON.stringify("3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f"));
    beacon = vi.fn(() => true);
    Object.defineProperty(navigator, "sendBeacon", { value: beacon, configurable: true });
  });

  afterEach(() => {
    resetAnalyticsForTests();
    vi.useRealTimers();
    sessionStorage.clear();
  });

  it("batches events and sends them together after a short delay", async () => {
    track("chat_opened", { surface: "fab" });
    track("suggestion_clicked", { surface: "chat" });
    expect(beacon).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1500);
    expect(beacon).toHaveBeenCalledTimes(1);
    expect(beacon.mock.calls[0]![0]).toBe("/api/events");
    expect(await bodyOf(beacon.mock.calls[0]!)).toEqual({
      kind: "events",
      sessionId: "3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f",
      events: [
        { name: "chat_opened", surface: "fab" },
        { name: "suggestion_clicked", surface: "chat" },
      ],
    });
  });

  it("keeps a developer's own clicks out of the shop's numbers", () => {
    vi.stubEnv("NODE_ENV", "development");
    track("chat_opened", { surface: "fab" });
    flush();
    vi.unstubAllEnvs();
    expect(beacon).not.toHaveBeenCalled();
  });

  it("flushes immediately when the page is hidden", () => {
    track("escalation_clicked", { surface: "chat", properties: { channel: "whatsapp" } });
    window.dispatchEvent(new Event("pagehide"));
    expect(beacon).toHaveBeenCalledTimes(1);
  });

  it("splits large queues into batches of 20", () => {
    for (let i = 0; i < 25; i++) track("chat_opened");
    flush();
    expect(beacon).toHaveBeenCalledTimes(2);
  });

  it("sends feedback immediately", async () => {
    sendFeedback("msg-1", -1);
    expect(await bodyOf(beacon.mock.calls[0]!)).toEqual({
      kind: "feedback",
      sessionId: "3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f",
      messageId: "msg-1",
      value: -1,
    });
  });

  it("falls back to fetch when sendBeacon refuses", () => {
    beacon.mockReturnValue(false);
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    vi.stubGlobal("fetch", fetchMock);
    track("chat_opened");
    flush();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/events",
      expect.objectContaining({ keepalive: true }),
    );
    vi.unstubAllGlobals();
  });

  it("creates a session id when none exists", async () => {
    sessionStorage.clear();
    sendFeedback("msg-1", 1);
    const body = (await bodyOf(beacon.mock.calls[0]!)) as { sessionId: string };
    expect(body.sessionId).toMatch(/^[A-Za-z0-9-]{8,100}$/);
    expect(JSON.parse(sessionStorage.getItem(SESSION_ID_KEY)!)).toBe(body.sessionId);
  });
});
