# ADR-006: No Online Payments / Checkout in v1

**Status:** Accepted
**Date:** 2026-05

## Context

A natural assumption for any retail website is online checkout. However, the shop's business model is deliberately relationship-driven: prices are negotiable, payments include cash/UPI/card with EMI options discussed in person, and the owner derives a meaningful advantage from face-to-face customer contact.

## Decision

**Do not implement online payments, cart, or checkout in v1.** The bot's role is to qualify leads; transactions close offline.

## Alternatives Considered

1. **Full checkout with Razorpay**
   Rejected: changes the business model; owner does not want online-only transactions; adds substantial regulatory complexity (refunds, GST, T&C).

2. **"Request a quote" only**
   Accepted as a subset — exactly what `create_lead` already does, just without the e-commerce framing.

3. **Cart but pay later in person**
   Rejected: confusing UX; provides little value over the chat-based lead capture.

## Consequences

**Positive**

- Massive scope reduction
- Aligned with owner's actual workflow
- Avoids payment compliance burden (PCI, RBI rules, refund processes)
- Keeps the human relationship at the center

**Negative**

- Customers expecting instant gratification (Amazon-trained) may bounce
- "Add to cart" mental model is not available

**Mitigation**

- Clear, friendly framing: "Chat with us to confirm availability and best price"
- Multiple contact options surfaced (chat, WhatsApp, phone)
- Fast lead response promised in marketing copy

## Notes

This is one of the most important scope decisions. Revisit only if the business genuinely wants to compete on online checkout, which would be a different project.
