# ADR-007: Show Price Ranges, Not Exact Prices, Publicly

**Status:** Accepted
**Date:** 2026-05

## Context

The owner negotiates prices. Publishing exact prices online undermines this and creates pressure to match online competitors who run at razor-thin margins. However, customers want some idea of price before engaging.

## Decision

- Each product stores `price_min` and `price_max` (integer rupees)
- The public site and chatbot show the **range** (e.g., "around ₹45,000 – ₹55,000")
- Exact prices are revealed only on direct contact with the owner

## Alternatives Considered

1. **Show exact prices**
   Rejected: hurts negotiation; matches Amazon's pricing pressure.

2. **Show no prices at all**
   Rejected: too opaque; customers bounce.

3. **Show "starting at" prices only**
   Rejected: misleading; ranges are more honest.

## Consequences

**Positive**

- Owner retains pricing flexibility per customer
- Customer gets enough info to qualify themselves out (or in)
- Honest signaling — ranges are accurate to actual deals

**Negative**

- Some customers want exact pricing before contact and may bounce
- Marketing must communicate this approach naturally

**Mitigation**

- Chat is one tap away; bot can describe what's in stock without prices first if needed
- WhatsApp escape hatch for customers preferring human contact
