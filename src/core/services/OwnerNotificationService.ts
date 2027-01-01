/**
 * OwnerNotificationService — emails the shop owner and rings their phone when
 * the assistant captures a lead or repair ticket.
 *
 * Guarantees (acceptance criteria E):
 *   - Includes customer name, tap-to-call + WhatsApp links, a summary,
 *     the full chat transcript, and a timestamp in the shop's time zone.
 *   - NEVER throws. The lead/ticket is already saved before this runs;
 *     an email outage is logged and must not break the conversation.
 *   - Bounded latency: a slow email API is abandoned after `timeoutMs`.
 */

import type { IEmailProvider } from "@/ports/IEmailProvider";
import type { IOwnerAlert } from "@/ports/IOwnerAlert";
import type { Conversation, Lead, ShopSettings, Ticket } from "@/ports/types";
import { logger } from "@/lib/logger";

export interface OwnerNotificationConfig {
  from: string;
  to: string[];
  /** Absolute base URL of the site, for links into /admin. */
  siteUrl: string;
  timeoutMs?: number;
}

interface TranscriptLine {
  role: string;
  content: string;
}

const DEFAULT_TIMEOUT_MS = 5_000;

export class OwnerNotificationService {
  constructor(
    private readonly email: IEmailProvider,
    private readonly getSettings: () => Promise<ShopSettings>,
    private readonly config: OwnerNotificationConfig,
    /** Null until alerts are set up. */
    private readonly alert: Pick<IOwnerAlert, "ring"> | null = null,
  ) {}

  async notifyLead(lead: Lead, conversation: Conversation | null): Promise<boolean> {
    const rung = this.alert?.ring();
    const settings = await this.safeSettings();
    const rows: Array<[string, string]> = [
      ["Looking for", lead.intent ?? "—"],
      ...Object.entries(lead.requirements ?? {}).map(
        ([k, v]) => [humanize(k), stringify(v)] as [string, string],
      ),
    ];
    if (lead.notes) rows.push(["Notes", lead.notes]);

    const sent = await this.send({
      subject: `New lead: ${lead.customer_name} — ${lead.intent ?? "product enquiry"}`,
      heading: "New sales lead from the website assistant",
      customerName: lead.customer_name,
      customerPhone: lead.customer_phone,
      createdAt: lead.created_at,
      rows,
      conversation,
      adminPath: `/admin/inbox?tab=leads&reply=${lead.id}#item-${lead.id}`,
      settings,
    });
    await rung;
    return sent;
  }

  async notifyTicket(ticket: Ticket, conversation: Conversation | null): Promise<boolean> {
    const rung = this.alert?.ring();
    const settings = await this.safeSettings();
    const kind = ticket.is_installation ? "installation" : "repair";
    const rows: Array<[string, string]> = [
      ["Device", [ticket.device_type, ticket.brand_model].filter(Boolean).join(" — ")],
      ["Problem", ticket.problem_description],
      ["Urgency", ticket.urgency],
    ];
    if (ticket.preferred_time) rows.push(["Preferred time", ticket.preferred_time]);

    const sent = await this.send({
      subject: `New ${kind} ticket: ${ticket.customer_name} — ${ticket.device_type}${
        ticket.urgency === "high" ? " (URGENT)" : ""
      }`,
      heading: `New ${kind} request from the website assistant`,
      customerName: ticket.customer_name,
      customerPhone: ticket.customer_phone,
      createdAt: ticket.created_at,
      rows,
      conversation,
      adminPath: `/admin/inbox?tab=tickets&reply=${ticket.id}#item-${ticket.id}`,
      settings,
    });
    await rung;
    return sent;
  }

  // --------------------------------------------------------------------------

  private async safeSettings(): Promise<ShopSettings | null> {
    try {
      return await this.getSettings();
    } catch (err) {
      logger.warn("owner notification: settings unavailable, using defaults", {
        err: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }

  private async send(input: {
    subject: string;
    heading: string;
    customerName: string;
    customerPhone: string;
    createdAt: string;
    rows: Array<[string, string]>;
    conversation: Conversation | null;
    adminPath: string;
    settings: ShopSettings | null;
  }): Promise<boolean> {
    if (this.config.to.length === 0) {
      logger.warn("owner notification skipped: no recipients configured");
      return false;
    }

    const timeZone = input.settings?.time_zone ?? "UTC";
    const when = new Intl.DateTimeFormat("en-IN", {
      timeZone,
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(input.createdAt));
    const digits = input.customerPhone.replace(/\D/g, "");
    const transcript = toTranscript(input.conversation);
    const adminUrl = new URL(input.adminPath, this.config.siteUrl).toString();

    const html = renderHtml({ ...input, when, digits, transcript, adminUrl, timeZone });
    const text = renderText({ ...input, when, transcript, adminUrl });

    const sending = this.email.send({
      from: this.config.from,
      to: this.config.to,
      subject: input.subject,
      html,
      text,
    });

    try {
      await withTimeout(sending, this.config.timeoutMs ?? DEFAULT_TIMEOUT_MS);
      logger.info("owner notification sent", { subject: input.subject });
      return true;
    } catch (err) {
      logger.error("owner notification failed (record is saved)", {
        subject: input.subject,
        err: err instanceof Error ? err.message : String(err),
      });
      return false;
    }
  }
}

// ============================================================================
// Rendering helpers
// ============================================================================

function toTranscript(conversation: Conversation | null): TranscriptLine[] {
  if (!conversation) return [];
  return (conversation.messages as unknown[])
    .filter((m): m is TranscriptLine => {
      const r = m as Partial<TranscriptLine>;
      return typeof r?.role === "string" && typeof r?.content === "string";
    })
    .map((m) => ({ role: m.role, content: m.content }));
}

function humanize(key: string): string {
  const spaced = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function stringify(v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (Array.isArray(v)) return v.map(stringify).join(", ");
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHtml(i: {
  heading: string;
  customerName: string;
  customerPhone: string;
  digits: string;
  when: string;
  timeZone: string;
  rows: Array<[string, string]>;
  transcript: TranscriptLine[];
  adminUrl: string;
  settings: ShopSettings | null;
}): string {
  const rows = i.rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#64748b;vertical-align:top;white-space:nowrap">${escapeHtml(
          k,
        )}</td><td style="padding:6px 0;color:#0f172a">${escapeHtml(v)}</td></tr>`,
    )
    .join("");

  const transcript =
    i.transcript.length === 0
      ? `<p style="color:#64748b">No transcript available.</p>`
      : i.transcript
          .map((m) => {
            const isCustomer = m.role === "user";
            return `<div style="margin:0 0 8px;padding:8px 12px;border-radius:10px;background:${
              isCustomer ? "#e7edf6" : "#f8fafc"
            }"><div style="font-size:11px;color:#64748b;margin-bottom:2px">${
              isCustomer ? "Customer" : "Assistant"
            }</div><div style="white-space:pre-wrap;color:#0f172a">${escapeHtml(m.content)}</div></div>`;
          })
          .join("");

  const button = (href: string, label: string, bg: string) =>
    `<a href="${href}" style="display:inline-block;margin:0 8px 8px 0;padding:10px 16px;border-radius:8px;background:${bg};color:#fff;text-decoration:none;font-weight:600">${label}</a>`;

  return `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Segoe UI,Roboto,Arial,sans-serif">
<div style="max-width:600px;margin:0 auto;padding:24px">
  <div style="background:#fff;border-radius:14px;padding:24px;border:1px solid #e2e8f0">
    <p style="margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#1b2b4d">${escapeHtml(
      i.settings?.short_name ?? "Website assistant",
    )}</p>
    <h1 style="margin:0 0 16px;font-size:20px;color:#0f172a">${escapeHtml(i.heading)}</h1>
    <p style="margin:0 0 4px;font-size:18px;font-weight:600;color:#0f172a">${escapeHtml(i.customerName)}</p>
    <p style="margin:0 0 16px;color:#334155">${escapeHtml(i.customerPhone)}</p>
    ${button(`tel:${i.customerPhone}`, "Call now", "#1b2b4d")}
    ${button(`https://wa.me/${i.digits}`, "WhatsApp", "#15734d")}
    <table style="width:100%;margin:16px 0;border-collapse:collapse;font-size:14px">${rows}</table>
    <p style="margin:0 0 20px;font-size:12px;color:#64748b">Received ${escapeHtml(i.when)} (${escapeHtml(
      i.timeZone,
    )})</p>
    <h2 style="margin:0 0 10px;font-size:15px;color:#0f172a">Conversation</h2>
    ${transcript}
    <p style="margin:20px 0 0">${button(escapeHtml(i.adminUrl), "See it with a ready reply", "#0d1526")}</p>
  </div>
</div></body></html>`;
}

function renderText(i: {
  heading: string;
  customerName: string;
  customerPhone: string;
  when: string;
  rows: Array<[string, string]>;
  transcript: TranscriptLine[];
  adminUrl: string;
}): string {
  return [
    i.heading,
    "",
    `${i.customerName} — ${i.customerPhone}`,
    ...i.rows.map(([k, v]) => `${k}: ${v}`),
    `Received: ${i.when}`,
    "",
    "Conversation:",
    ...i.transcript.map((m) => `${m.role === "user" ? "Customer" : "Assistant"}: ${m.content}`),
    "",
    `Admin inbox: ${i.adminUrl}`,
  ].join("\n");
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}
