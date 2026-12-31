import { describe, expect, it, vi } from "vitest";
import type { IEmailProvider } from "@/ports/IEmailProvider";
import { makeConversation, makeLead, makeShopSettings, makeTicket } from "@/test-utils/fixtures";
import { OwnerNotificationService } from "./OwnerNotificationService";

function setup(send: IEmailProvider["send"], to = ["owner@example.com"]) {
  const email: IEmailProvider = { send: vi.fn(send) };
  const service = new OwnerNotificationService(email, async () => makeShopSettings(), {
    from: "Assistant <onboarding@resend.dev>",
    to,
    siteUrl: "https://shop.example",
    timeoutMs: 50,
  });
  return { email, service };
}

const ok: IEmailProvider["send"] = async () => ({ messageId: "m1", sentAt: new Date() });

describe("OwnerNotificationService.notifyLead", () => {
  it("emails the owner with contact links, requirements and transcript", async () => {
    const { email, service } = setup(ok);
    const sent = await service.notifyLead(makeLead(), makeConversation());

    expect(sent).toBe(true);
    const msg = vi.mocked(email.send).mock.calls[0]![0];
    expect(msg.to).toEqual(["owner@example.com"]);
    expect(msg.subject).toContain("Priya Sharma");
    expect(msg.html).toContain("tel:+919876543210");
    expect(msg.html).toContain("https://wa.me/919876543210");
    expect(msg.html).toContain("Use Case"); // humanized requirement key
    expect(msg.html).toContain("Need a laptop for college"); // transcript
    expect(msg.html).toContain("https://shop.example/admin/inbox?tab=leads");
    expect(msg.text).toContain("Customer: Need a laptop for college");
  });

  it("escapes customer-provided HTML", async () => {
    const { email, service } = setup(ok);
    await service.notifyLead(makeLead({ customer_name: "<script>x</script>" }), null);
    const msg = vi.mocked(email.send).mock.calls[0]![0];
    expect(msg.html).not.toContain("<script>x</script>");
    expect(msg.html).toContain("&lt;script&gt;");
  });

  it("returns false instead of throwing when the email provider fails", async () => {
    const { service } = setup(async () => {
      throw new Error("resend down");
    });
    await expect(service.notifyLead(makeLead(), null)).resolves.toBe(false);
  });

  it("gives up after the timeout", async () => {
    const { service } = setup(() => new Promise(() => undefined));
    await expect(service.notifyLead(makeLead(), null)).resolves.toBe(false);
  });

  it("skips sending when no recipients are configured", async () => {
    const { email, service } = setup(ok, []);
    await expect(service.notifyLead(makeLead(), null)).resolves.toBe(false);
    expect(email.send).not.toHaveBeenCalled();
  });
});

describe("the owner's phone", () => {
  it("rings for a request also when the email fails, and the email leads to a ready reply", async () => {
    const alert = { ring: vi.fn(async () => undefined) };
    const send = vi.fn(async (_message: { html: string }) => {
      throw new Error("resend down");
    });
    const service = new OwnerNotificationService(
      { send } as never,
      async () => makeShopSettings(),
      { from: "a", to: ["owner@example.com"], siteUrl: "https://shop.example" },
      alert,
    );
    const lead = makeLead();
    await service.notifyLead(lead, null);
    await service.notifyTicket(makeTicket(), null);
    expect(alert.ring).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0]![0].html).toContain(`&amp;reply=${lead.id}#item-${lead.id}`);
  });
});

describe("OwnerNotificationService.notifyTicket", () => {
  it("flags urgent tickets and installation requests in the subject", async () => {
    const { email, service } = setup(ok);
    await service.notifyTicket(makeTicket({ urgency: "high", is_installation: true }), null);
    const msg = vi.mocked(email.send).mock.calls[0]![0];
    expect(msg.subject).toMatch(/installation ticket/);
    expect(msg.subject).toContain("URGENT");
    expect(msg.html).toContain("HP LaserJet");
  });
});
