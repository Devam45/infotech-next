# ADR-014: Data Protection in the Database (DPDP Act 2023)

**Status:** Accepted
**Date:** 2026-10

## Context

The privacy policy promises that chats and enquiries that didn't lead to a purchase, and usage events and answer ratings, are deleted after 12 months; that customers can ask what we hold and have it deleted (answered within 30 days); and the DPDP Act 2023 expects notice at the point of collection. Before this change nothing deleted chats, a data request meant hand-written SQL, and leads didn't record which notice the customer saw.

## Decision

- **Retention runs inside Postgres** (`apply_retention()`, migration 0007), scheduled nightly by **pg_cron** (03:15 IST). It doesn't depend on the app, Vercel Cron or a secret being configured. Rules mirror the policy exactly:
  - leads not `won` and tickets `cancelled`, untouched for 12 months → deleted
  - chats untouched for 12 months → deleted, unless they are the context of a purchase (won lead) or a repair (non-cancelled ticket) — those are customer records
  - `chat_turns`, `turn_feedback`, `analytics_events` older than 12 months → deleted
  - audit entries of deleted leads/tickets keep the fact of the change but lose their before/after values
  - every run is logged in `audit_log` (source `system`); a dry-run mode shows what would go; intervals under 1 month are refused (guards against an accidental wipe)
- **Customer requests by phone** (`export_personal_data()`, `delete_personal_data()`): one transaction each, service role only. Admin → Privacy requests finds, downloads (built in the browser; the phone never appears in a URL) or erases, after confirmation. Exports and deletions are audited with only the last four digits.
- **Consent at the point of collection**: a notice under the chat input with a link to the policy, the assistant states the purpose when it first asks for a number, and every lead/ticket stores `consent_notice_version` (`core/domain/consent.ts`).
- The app's own event-retention step in the nightly job was removed: one place deletes data.

**Update, December 2026:** `analytics_events` also records public page views: the page's path, the host name of the website that linked to it, and the tab's random session ID, for every visitor and not only people who chat. No IP address, no search words, no cookie. The same 12-month deletion applies and the privacy policy says so.

## Consequences

- Positive: the policy's promises are enforced by the database itself and tested by `infrastructure/db/tests/0007_data_protection.test.sql` (runs in a rolled-back transaction, safe on production). Data requests take a minute and leave an audit trail.
- Negative: retention logic is SQL, not TypeScript — reviewed and tested separately from the unit tests.
- Risks and mitigations: deleting the wrong data → dry run, minimum interval, protected purchase/repair records, rollback test. A customer sharing one device with family → deletion covers chats tied to the phone number and device-level usage records, not other chats on that device.

## Notes

Next in WS1: encryption of phone/name columns (pgcrypto/Vault), masked-by-default numbers with an audited reveal, Presidio for names in free text.
