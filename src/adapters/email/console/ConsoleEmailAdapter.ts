/**
 * Console implementation of IEmailProvider for development and tests.
 *
 * Sends nothing — it logs the email to stdout via the structured logger and
 * returns a synthetic message id. This lets local dev exercise the full
 * notification flow without burning Resend quota or sending real mail.
 *
 * Selected when EMAIL_PROVIDER=console (the default outside production).
 * Applies the same boundary validation as the real adapter so dev behaviour
 * matches production for malformed input.
 */

import type { IEmailProvider, EmailMessage, EmailSendResult } from "@/ports/IEmailProvider";
import { ValidationError } from "@/lib/errors";
import { logger } from "@/lib/logger";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class ConsoleEmailAdapter implements IEmailProvider {
  async send(message: EmailMessage): Promise<EmailSendResult> {
    if (message.to.length === 0) {
      throw new ValidationError("Email must have at least one recipient");
    }
    for (const addr of [
      message.from,
      ...message.to,
      ...(message.cc ?? []),
      ...(message.bcc ?? []),
    ]) {
      if (!EMAIL_RE.test(addr)) {
        throw new ValidationError(`Invalid email address: ${addr}`);
      }
    }
    if (message.subject.trim().length === 0) {
      throw new ValidationError("Email subject cannot be empty");
    }
    if (message.html.trim().length === 0) {
      throw new ValidationError("Email html body cannot be empty");
    }

    const messageId = `console-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    logger.info("[ConsoleEmailAdapter] email (not sent — dev mode)", {
      messageId,
      from: message.from,
      to: message.to,
      cc: message.cc,
      bcc: message.bcc,
      subject: message.subject,
      replyTo: message.replyTo,
      // Log a preview of the body, not the whole HTML, to keep logs readable.
      htmlPreview: message.html.slice(0, 200),
    });

    return { messageId, sentAt: new Date() };
  }
}
