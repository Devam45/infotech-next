/**
 * Port for sending transactional emails.
 *
 * Implementations:
 * - ResendEmailAdapter (default, free tier 3,000 emails/month)
 * - ConsoleEmailAdapter (dev/test, logs to stdout)
 *
 * Used by NotificationService in core/ to alert the shop owner
 * when new leads, tickets, or other events occur.
 */
export interface IEmailProvider {
  /**
   * Send a single transactional email.
   *
   * @param message - The email content and recipient(s)
   * @returns Provider's message ID for tracking (or null if not supported)
   * @throws ExternalServiceError if the email provider is unavailable
   * @throws ValidationError if the message fails basic validation
   */
  send(message: EmailMessage): Promise<EmailSendResult>;
}

/**
 * The content and metadata of an email to be sent.
 */
export interface EmailMessage {
  /** Sender email — must be from a verified domain */
  from: string;
  /** One or more recipient emails */
  to: string[];
  /** Optional CC recipients */
  cc?: string[];
  /** Optional BCC recipients */
  bcc?: string[];
  /** Email subject line */
  subject: string;
  /** HTML body — should also have a plain-text fallback */
  html: string;
  /** Plain-text version for clients that don't render HTML */
  text?: string;
  /** Optional reply-to header (e.g., customer's email) */
  replyTo?: string;
}

/**
 * Result of a successful send attempt.
 */
export interface EmailSendResult {
  /** Provider's unique identifier for this email (Resend gives an ID) */
  messageId: string;
  /** When the provider accepted the message (not when delivered) */
  sentAt: Date;
}
