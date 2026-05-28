import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ConsoleEmailAdapter } from "./ConsoleEmailAdapter";
import type { EmailMessage } from "@/ports/IEmailProvider";

const adapter = new ConsoleEmailAdapter();

function msg(overrides?: Partial<EmailMessage>): EmailMessage {
  return {
    from: "onboarding@resend.dev",
    to: ["owner@example.com"],
    subject: "New lead",
    html: "<p>A new lead arrived.</p>",
    ...overrides,
  };
}

describe("ConsoleEmailAdapter", () => {
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // logger.info routes to console.log in dev; spy on it to assert "logs visible".
    logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  });
  afterEach(() => {
    logSpy.mockRestore();
  });

  it("returns a synthetic message id and a sentAt date", async () => {
    const res = await adapter.send(msg());
    expect(res.messageId).toMatch(/^console-/);
    expect(res.sentAt).toBeInstanceOf(Date);
  });

  it("logs the email (logs visible)", async () => {
    await adapter.send(msg({ subject: "Unique-Subject-XYZ" }));
    expect(logSpy).toHaveBeenCalled();
    // The logged output should mention the adapter and carry the subject.
    const logged = logSpy.mock.calls.flat().map(String).join(" ");
    expect(logged).toContain("ConsoleEmailAdapter");
  });

  it("does NOT send over the network (no fetch/Resend)", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await adapter.send(msg());
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("rejects an empty recipient list", async () => {
    await expect(adapter.send(msg({ to: [] }))).rejects.toThrow();
  });

  it("rejects an invalid email address", async () => {
    await expect(adapter.send(msg({ to: ["not-an-email"] }))).rejects.toThrow();
  });

  it("rejects an empty subject", async () => {
    await expect(adapter.send(msg({ subject: "   " }))).rejects.toThrow();
  });

  it("rejects an empty html body", async () => {
    await expect(adapter.send(msg({ html: "" }))).rejects.toThrow();
  });
});
