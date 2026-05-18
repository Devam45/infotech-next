# Project Charter — InfoTech-Next

> **Status:** Draft v1.0
> **Author:** [Your Name]
> **Last Updated:** May 2026
> **Document Type:** Project Charter

---

## 1. Project Identity

| Field                | Value                                                |
| -------------------- | ---------------------------------------------------- |
| **Project Codename** | InfoTech-Next                                        |
| **Product Name**     | Infotech Prime (the shop's public-facing brand)      |
| **Type**             | Full-stack web application with agentic AI assistant |
| **Domain**           | Local retail / SMB digital transformation            |
| **Scale**            | Single-location retail shop, India                   |
| **Owner / Sponsor**  | [Owner Name] (shop owner)                            |
| **Engineering Lead** | [Your Name]                                          |
| **Target Launch**    | 6 weeks from kickoff                                 |

---

## 2. Vision Statement

> Empower a local computer retail and repair shop in Kalyan to compete with e-commerce giants by giving every customer a personal, intelligent shopping assistant — available 24/7, in their own language — while keeping the human owner at the center of every transaction.

---

## 3. Problem Statement

### The Business Problem

Small computer shops in tier-2 Indian cities face three converging pressures:

1. **Discoverability gap:** Customers research products online (Amazon, Flipkart) before visiting any local shop. Shops without a digital presence are invisible during this research phase.
2. **Trust deficit:** Customers don't know what's in stock, what the shop offers, or whether their problem can be fixed — until they physically walk in.
3. **Owner bandwidth:** A non-technical owner cannot field every "is X in stock" or "do you repair Y" call while running the shop. Most inquiries go unanswered after hours.

### What We Are NOT Solving

- We are NOT building an e-commerce platform with cart/checkout/payment. The owner prefers personal contact for every sale (relationship-driven, negotiable pricing).
- We are NOT competing with Amazon on selection. We are differentiating on local service, trust, and human expertise.
- We are NOT replacing the owner with AI. The AI is a front-desk assistant; every transaction routes to the human.

---

## 4. Solution Overview

A modern, mobile-first website with three core experiences:

1. **Shop discovery** — Public site showcasing the shop, services, customer reviews, repair gallery, live inventory.
2. **Agentic AI assistant** — Multilingual (English + Hindi) chatbot that understands intent (buy / repair / install / inquire), gathers requirements naturally, searches inventory or knowledge base, and routes qualified leads to the owner via email/WhatsApp.
3. **Owner control panel** — Mobile-friendly dashboard for the non-technical owner to manage inventory, view leads/tickets, and moderate reviews — all from his phone.

---

## 5. Strategic Objectives

| #   | Objective                                     | Success Metric (KPI)                                        |
| --- | --------------------------------------------- | ----------------------------------------------------------- |
| O1  | Establish 24/7 digital presence               | Site live with full content; Google Maps indexed            |
| O2  | Capture inquiries that previously walked away | ≥ 10 qualified leads/month within 3 months                  |
| O3  | Reduce inbound "is X in stock" calls          | ≥ 50% of stock inquiries answered by bot, not phone         |
| O4  | Make the shop discoverable in local searches  | Rank top 5 for "computer shop Kalyan" within 6 months       |
| O5  | Showcase repair credibility                   | Before/after gallery with ≥ 20 cases within 6 months        |
| O6  | Owner adoption                                | Inventory updated within 24h of stock change, ≥ 90% of days |

---

## 6. Scope

### In Scope (v1)

- Public website (responsive, mobile-first) with shop info, services, FAQ, contact, reviews, repair gallery, live inventory
- Agentic AI chatbot supporting four intents: buy, repair, install, general info
- Two languages: English + Hindi
- Owner admin dashboard: inventory CRUD, lead/ticket inbox, review moderation, gallery management
- Lead capture with structured email notifications to owner
- WhatsApp click-to-chat integration
- Vector-based product search and RAG over shop knowledge base
- Provider-agnostic architecture (LLM, DB, email, hosting all swappable)

### Out of Scope (deferred to v2+)

- Online payments / checkout
- Marathi language support (planned v1.5)
- Customer accounts / order history
- WhatsApp Business API (bot replies inside WhatsApp directly)
- Voice input for chatbot
- Lead analytics dashboard for owner
- Multi-location support
- Native mobile apps (iOS/Android)

---

## 7. Stakeholders

| Stakeholder                         | Role                  | Interest                                      |
| ----------------------------------- | --------------------- | --------------------------------------------- |
| Shop owner                          | Primary user, sponsor | Increased customers, easy daily use           |
| Shop customers                      | End users             | Quick answers, trust, convenience             |
| Engineering (you)                   | Builder, maintainer   | Portfolio-grade build, learning, low ops cost |
| Walk-in repair customers            | Secondary users       | Estimate before visiting                      |
| Bulk buyers (offices, institutions) | Future segment        | Quote requests, professional appearance       |

---

## 8. Constraints

| Type               | Constraint                                                         |
| ------------------ | ------------------------------------------------------------------ |
| **Budget**         | Zero monetary cost — all infrastructure must use free tiers        |
| **Timeline**       | 6 weeks, part-time effort                                          |
| **Skills**         | Single-developer project; full-stack + AI/RAG capability available |
| **Hardware**       | Development on i5-10400F, 16GB RAM, GTX 1660 SUPER 6GB             |
| **Owner adoption** | Owner is non-technical; UI must be brutally simple                 |
| **Language**       | Bot must handle English and Hindi naturally                        |
| **Locality**       | India-centric (₹ currency, Indian phone formats, IST timezone)     |

---

## 9. Assumptions

- Free tiers (Vercel, Supabase, Gemini, Resend) remain available throughout the project lifecycle
- The shop's traffic stays within free tier limits (estimated < 5,000 visits/month)
- Owner is willing to commit ~15 minutes/day to inventory updates
- Owner has a smartphone with reliable internet connectivity
- Customers in Kalyan have at least basic smartphone literacy

---

## 10. High-Level Risks

| Risk                          | Likelihood | Impact   | Mitigation                                                         |
| ----------------------------- | ---------- | -------- | ------------------------------------------------------------------ |
| Owner doesn't adopt dashboard | High       | Critical | Ruthless UX simplification; in-person onboarding; usage tracking   |
| LLM hallucinates inventory    | Medium     | High     | Strict system prompt; "only mention tool results" rule; eval suite |
| Free tier limits hit          | Low        | Medium   | Provider abstraction allows quick swap; monitor usage              |
| Hindi bot quality below par   | Medium     | Medium   | Curate Hindi knowledge base manually; user can switch to English   |
| Customer abandons during chat | Medium     | Medium   | Keep flow short; offer WhatsApp escape hatch at any point          |

Full risk register in `05-planning/risk-register.md`.

---

## 11. Definition of Done (v1)

The project is considered v1-complete when **all** of the following are true:

- [ ] Public site is live on a production URL with HTTPS
- [ ] All five public pages are functional: Home, Inventory, About, FAQ, Contact
- [ ] Chatbot handles all four intents end-to-end with real test conversations
- [ ] Owner can add/edit/delete a product from his mobile phone in under 60 seconds
- [ ] At least 1 lead and 1 ticket have been created via the bot and received by owner
- [ ] Knowledge base has ≥ 20 documents indexed in vector store
- [ ] Hindi conversations work correctly
- [ ] WhatsApp click-to-chat is operational
- [ ] Repair gallery shows ≥ 5 before/after examples
- [ ] Site loads in under 3 seconds on a mid-range Android phone on 4G
- [ ] Provider abstraction verified by swapping LLM provider in dev (Gemini ↔ Groq)

---

## 12. Document Map

This charter is the entry point. Detailed documentation lives in:

```
docs/
├── 01-charter/                  ← you are here
├── 02-requirements/
│   ├── business-requirements.md (BRD)
│   ├── functional-requirements.md (FRD)
│   └── non-functional-requirements.md (NFR)
├── 03-design/
│   ├── high-level-design.md (HLD)
│   ├── low-level-design.md (LLD)
│   ├── data-model.md
│   ├── api-contracts.md
│   ├── agent-design.md
│   └── provider-abstraction.md
├── 04-adr/                      ← Architecture Decision Records
├── 05-planning/
│   ├── project-plan.md
│   ├── risk-register.md
│   └── acceptance-criteria.md
└── 06-knowledge-base/           ← raw knowledge for RAG
```
