/**
 * Integration tests for ResendEmailAdapter.
 * Hits the REAL Resend API — requires RESEND_API_KEY and OWNER_EMAIL in
 * .env.local. On the free tier, OWNER_EMAIL must be the address the Resend
 * account was registered with, and `from` must be onboarding@resend.dev.
 *
 * The "delivers" test asserts Resend ACCEPTED the message (returned an id).
 * Actual inbox delivery is checked manually the first time.
 */

import { describe, it, expect } from "vitest";
import { ResendEmailAdapter } from "./ResendEmailAdapter";

const apiKey = process.env.RESEND_API_KEY!;
const owner = process.env.OWNER_EMAIL!;
const FROM = "onboarding@resend.dev";

const adapter = new ResendEmailAdapter(apiKey);

describe("ResendEmailAdapter (integration)", () => {
  it("send() delivers a notification and returns a message id", async () => {
    const result = await adapter.send({
      from: FROM,
      to: [owner],
      subject: "InfoTech-Next test: new lead notification",
      html: "<h2>New lead</h2><p>This is a test notification from the integration suite.</p>",
      text: "New lead. This is a test notification from the integration suite.",
    });
    expect(result.messageId).toBeTruthy();
    expect(result.sentAt).toBeInstanceOf(Date);
  }, 20000);

  it("send() rejects an empty recipient list", async () => {
    await expect(
      adapter.send({ from: FROM, to: [], subject: "x", html: "<p>x</p>" }),
    ).rejects.toThrow();
  });

  it("send() rejects an invalid email address", async () => {
    await expect(
      adapter.send({ from: FROM, to: ["not-an-email"], subject: "x", html: "<p>x</p>" }),
    ).rejects.toThrow();
  });

  it("send() rejects an empty subject", async () => {
    await expect(
      adapter.send({ from: FROM, to: [owner], subject: "  ", html: "<p>x</p>" }),
    ).rejects.toThrow();
  });

  it("send() rejects an empty html body", async () => {
    await expect(
      adapter.send({ from: FROM, to: [owner], subject: "x", html: "" }),
    ).rejects.toThrow();
  });
});
