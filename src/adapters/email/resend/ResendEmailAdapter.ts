/**
 * Resend implementation of IEmailProvider — owner notification sender.
 *
 * Used by the notification flow to alert the shop owner of new leads/tickets.
 *
 * Free-tier note: until a custom domain is verified in Resend, `from` must be
 * "onboarding@resend.dev" and emails can only be delivered to the address the
 * Resend account was registered with (our OWNER_EMAIL). Once a domain is
 * verified, pass a branded from-address via the constructor.
 */

import { Resend } from "resend";
import type { IEmailProvider, EmailMessage, EmailSendResult } from "@/ports/IEmailProvider";
import { ValidationError, ExternalServiceError } from "@/lib/errors";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Accepts "addr@x.y" or the display-name form "Shop Name <addr@x.y>". */
function isValidAddress(value: string): boolean {
  const named = /^[^<>]*<([^<>]+)>$/.exec(value.trim());
  return EMAIL_RE.test(named ? named[1]! : value.trim());
}

export class ResendEmailAdapter implements IEmailProvider {
  private readonly client: Resend;

  constructor(apiKey: string) {
    this.client = new Resend(apiKey);
  }

  async send(message: EmailMessage): Promise<EmailSendResult> {
    // Basic validation at the boundary.
    if (message.to.length === 0) {
      throw new ValidationError("Email must have at least one recipient");
    }
    for (const addr of [
      message.from,
      ...message.to,
      ...(message.cc ?? []),
      ...(message.bcc ?? []),
    ]) {
      if (!isValidAddress(addr)) {
        throw new ValidationError(`Invalid email address: ${addr}`);
      }
    }
    if (message.subject.trim().length === 0) {
      throw new ValidationError("Email subject cannot be empty");
    }
    if (message.html.trim().length === 0) {
      throw new ValidationError("Email html body cannot be empty");
    }

    const { data, error } = await this.client.emails.send({
      from: message.from,
      to: message.to,
      cc: message.cc,
      bcc: message.bcc,
      subject: message.subject,
      html: message.html,
      // Resend requires html OR text; we always send html and include text if given.
      text: message.text ?? "",
      replyTo: message.replyTo,
    });

    if (error) {
      throw new ExternalServiceError("resend", `send failed: ${error.message}`, {
        retryable: true,
        cause: error,
      });
    }
    if (!data?.id) {
      throw new ExternalServiceError("resend", "send returned no message id", {
        retryable: true,
      });
    }

    return { messageId: data.id, sentAt: new Date() };
  }
}
