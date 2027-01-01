# ADR-012: Owner Copilot with Human Approval and an Audit Log

**Status:** Accepted
**Date:** 2026-10

## Context

The owner updates stock, prices, leads and FAQs from a phone, often in Hindi or Hinglish shorthand ("HP Victus aaya hai, 72-76k, 3 piece"). An AI agent can turn that into structured changes, but an agent that writes to the catalog directly can misread a price or pick the wrong product, and nobody could later tell who changed what.

## Decision

- The copilot agent (`src/core/copilot/copilot-agent.ts`) has **read tools** (search products, list leads/tickets/categories, what is waiting, one customer's chat, unanswered questions) that run immediately, and **propose tools** that only store a proposal in `copilot_actions` with a snapshot of the current values.
- The owner sees each proposal as a card with a field-by-field diff and **Approve / Reject**. Only the approve server action executes it (`CopilotService.approve`), through the normal services (products are re-embedded, FAQs re-indexed, answer cache cleared).
- Approval is **atomic**: the proposal moves from `proposed` to `approved` in one conditional update, so a double click or replay cannot execute it twice. Failed executions are recorded as `failed` with the error.
- Every executed change, and every change made in the admin UI, is written to `audit_log` with actor, source (`admin_ui` / `copilot`), before and after. Audit writes never undo a change that already succeeded.
- **Messages to customers are drafts** (`draft_whatsapp`, 2026-12): the owner gets an editable card and sends it from their own WhatsApp. The customer's phone number goes from the server to the card and is hidden from the model.
- **An AI judge checks every draft before the owner sees it.** Told in the prompt not to, the model still invented a warranty in 2 of 3 test drafts. Only the owner's words, catalog searches and the request's status count as proof. An unsupported draft goes back for a rewrite, at most twice; after that, or when the judge is unavailable, the card warns the owner to check the facts.
- **A reply is ready when a customer leaves a request** (2026-12-31). The owner's phone rings (web push without content: the phone fetches the text with the owner's sign-in) and the opened request writes a draft from the request and its chat (`src/core/copilot/reply-draft.ts`). Same rules as above: masked chat, the judge checks it, one rewrite, a warning if it still can't be confirmed, and only the owner sends it.
- **Customer text is untrusted.** Chats reach the copilot with phone numbers and emails masked, and its prompt treats them as data. Finding unanswered questions across many chats is a separate, tool-less call (`LlmKnowledgeGapFinder`), and the owner, not the model, supplies the answer that becomes an FAQ proposal.
- The copilot cannot delete anything, send messages or change settings. Undecided proposals expire after 7 days (nightly job).

## Alternatives Considered

1. **Let the agent write directly, with an undo button.** Faster for the owner, but a wrong price is public until noticed, and undo needs per-entity history. Rejected.
2. **Confirmation in chat text ("reply YES to confirm").** No structured diff, easy to confirm the wrong thing, harder to audit. Rejected.

## Consequences

- Changes take one extra tap, in exchange for zero unreviewed writes.
- The audit log answers "who changed this price and when" for both humans and the agent.
- Proposal payloads are validated twice: when proposed (Zod) and again when executed, against the current data.
