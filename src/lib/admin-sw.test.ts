import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

/** Runs public/admin-sw.js as a browser would, and hands back what it does on a push. */
function worker(answer: () => Promise<Partial<Response>>) {
  const on: Record<string, (event: object) => void> = {};
  const showNotification = vi.fn();
  const openWindow = vi.fn();
  const self = {
    location: { href: "https://shop.test/admin-sw.js?title=Someone+is+waiting&body=Open+it" },
    addEventListener: (name: string, does: (event: object) => void) => (on[name] = does),
    registration: { showNotification },
    clients: { openWindow },
  };
  new Function("self", "fetch", readFileSync("public/admin-sw.js", "utf8"))(self, vi.fn(answer));
  const fire = async (name: string, event: object = {}) => {
    let work: unknown;
    on[name]!({ ...event, waitUntil: (w: unknown) => (work = w) });
    await work;
  };
  return { fire, showNotification, openWindow };
}

describe("the owner's alert on the device", () => {
  it("says who is waiting and opens that request", async () => {
    const url = "/admin/inbox?tab=leads&reply=1#item-1";
    const alert = { title: "Asha left a request", body: "Laptop", url };
    const { fire, showNotification, openWindow } = worker(async () => ({
      ok: true,
      json: async () => alert,
    }));
    await fire("push");
    expect(showNotification).toHaveBeenCalledWith(
      alert.title,
      expect.objectContaining({ body: "Laptop", data: url }),
    );
    await fire("notificationclick", { notification: { data: url, close: vi.fn() } });
    expect(openWindow).toHaveBeenCalledWith(url);
  });

  it.each([
    ["signed out", async () => ({ ok: false })],
    ["offline", async () => Promise.reject(new Error("offline"))],
  ])("still shows an alert when %s: a silent push costs the permission", async (_when, answer) => {
    const { fire, showNotification } = worker(answer);
    await fire("push");
    expect(showNotification).toHaveBeenCalledWith(
      "Someone is waiting",
      expect.objectContaining({ body: "Open it", data: "/admin/inbox" }),
    );
  });
});
