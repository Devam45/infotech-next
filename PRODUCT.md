# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Local customers** in and around Dombivli East (Maharashtra, India): families, students and small businesses buying a laptop, desktop, printer or CCTV setup, or bringing a device for repair. Mostly on phones, often in English, Hindi (incl. romanized Hinglish) or Marathi.
- **The owner, Rahul Dixit**, who runs the shop and uses the admin mostly on his phone at the counter: new leads and repair requests, stock and price updates, reviews, FAQs. Non-technical.

## Product Purpose

The shop's website, AI assistant and owner admin. Success: a visitor finds out what the shop has and what it costs (as a range), asks a question in their own language, and leaves a name and number so Rahul can follow up — and Rahul can act on that within a minute.

## Positioning

A real, family-run neighbourhood computer shop (since 2010) whose assistant searches the shop's actual stock and FAQs — not a marketplace. Prices are shown as ranges and confirmed by Rahul in person; requests get a reference code (L-…, T-…) like a counter slip.

## Operating Context

- Shop No. 1/A, Parshuram Bhuvan, Bhagat Singh Road, Dombivli East; split hours (morning, afternoon break, evening) set in admin settings.
- Customers reach the shop by WhatsApp, phone, the AI chat or walking in.
- Authorized dealer brands are configured in settings (currently Dell, Acer, Asus, Intel, Lenovo, HP).

## Capabilities and Constraints

- Trilingual UI (en / hi / mr); Devanagari must render well.
- AI assistant (chat dialog) with stock search, knowledge base, lead/ticket capture, consent notice.
- Owner admin: products, inbox (leads/tickets), chats, insights, gallery, reviews, FAQ, audit log, privacy requests, settings, copilot.
- Stack: Next.js 14 App Router, Tailwind, Radix/shadcn-style primitives, framer-motion. No framework migration.

## Brand Commitments

- Name "Infotech Systems and Solutions" (short "Infotech Systems"), logo `public/logo-iss.png` (blue oval "ISS"). Brand blue #1E40AF.
- Voice: plain, warm, honest; prices are ranges "confirmed by Rahul"; never pushy.

## Evidence on Hand

- Real product photos: only one product (Acer Nitro V 15, 2 images). One repair-gallery entry. Real reviews in the database.
- Real shop photos (supplied 2026-11-05, in `public/photos`): the signboard, the counter, the shelves, the board on the lane.
- **Absent, must not be fabricated:** photographs of the repair bench or Rahul.
- Products without uploaded photos show a labelled sample picture (Devam, 2026-12-31) until the real photo is uploaded.

## Product Principles

1. Real over impressive: show real stock, real hours, real prices as ranges; no invented proof.
2. The owner's phone is the admin's primary screen.
3. Every language is first-class.
4. One clear next step on every screen: ask, WhatsApp, or call.
