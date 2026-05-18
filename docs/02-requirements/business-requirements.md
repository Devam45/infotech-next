# Business Requirements Document (BRD) — InfoTech-Next

> **Version:** 1.0
> **Audience:** Business stakeholders, sponsor, future hires

---

## 1. Business Context

Infotech Prime is an established neighborhood computer shop in Kalyan, Maharashtra. It sells laptops, desktops, printers, CCTV systems, and accessories, and provides repair services for laptops, desktops, printers, and CCTV. The owner has built the business on personal trust and word-of-mouth over many years.

In 2024–2026, two market shifts threaten this model:

1. **Consumer behavior:** Customers research online before visiting any local shop. If the shop is invisible online, it's effectively invisible to the research phase.
2. **Competitive landscape:** E-commerce giants (Amazon, Flipkart, Croma) absorb both the discovery and the transaction. Local shops are reduced to "last resort when Amazon delivery fails."

The shop has competitive advantages that are _not visible online_: hands-on repair expertise, on-site CCTV installation, willingness to negotiate, personal service, immediate availability. The goal of InfoTech-Next is to **make those advantages visible and accessible digitally**.

---

## 2. Business Objectives

| ID   | Business Goal                                                        | Why It Matters                                     |
| ---- | -------------------------------------------------------------------- | -------------------------------------------------- |
| BO-1 | Acquire customers who research online                                | These customers currently bypass the shop entirely |
| BO-2 | Convert inquiries that today go unanswered (after-hours, busy times) | Lost calls = lost revenue                          |
| BO-3 | Build trust before the first visit                                   | Reviews + repair gallery establish credibility     |
| BO-4 | Establish a defensible local digital brand                           | Hard for Amazon to replicate "your local expert"   |
| BO-5 | Reduce owner's repetitive answering load                             | Frees owner to focus on actual sales and repairs   |

---

## 3. Business Capabilities Required

### BC-1: Digital Storefront

The business must present itself online with a professional, trustworthy appearance — shop information, services, owner details, testimonials, location, hours.

### BC-2: Live Product Catalog

Customers must be able to see what's currently in stock without calling. The owner must be able to update the catalog without technical help.

### BC-3: Intelligent Inquiry Handling

The system must understand free-form customer questions and either:

- Answer factually if it's an info question, or
- Gather enough detail to forward a qualified lead/ticket to the owner

### BC-4: Lead and Ticket Capture

Every inquiry that shows real intent (named customer, contact number, defined need) must be saved and pushed to the owner via email/notification — never lost.

### BC-5: Owner Workbench

A single place where the owner can: see new leads/tickets, mark them resolved, update inventory, manage gallery and reviews.

### BC-6: Multilingual Customer Conversation

The shop's customer base in Kalyan is bilingual (English / Hindi). The system must serve both.

### BC-7: Trust Amplification

Customer reviews, before-and-after repair photos, owner identity, real address — all surfaced prominently.

### BC-8: Personal Contact Pathway

WhatsApp and phone must be one tap away on every page. Some customers prefer human contact from the start.

---

## 4. Out of Scope for v1

| Capability                   | Reason                                                                   |
| ---------------------------- | ------------------------------------------------------------------------ |
| Online payments              | Owner prefers to negotiate prices in person; relationship-based business |
| Online order tracking        | Sales close offline; no need for tracking                                |
| Customer login / accounts    | Adds friction; bot collects what's needed per session                    |
| Inventory pricing visibility | Owner's competitive advantage is negotiable pricing                      |
| Vendor / supplier management | Internal back-office, separate concern                                   |
| GST invoicing / accounting   | Already handled by owner's existing process                              |
| Marathi language             | Will be added in v1.5                                                    |

---

## 5. Success Metrics

### Quantitative

| Metric                                        | Target (3 months) | Target (6 months) |
| --------------------------------------------- | ----------------- | ----------------- |
| Monthly unique visitors                       | 500               | 2,000             |
| Qualified leads via bot                       | 10/month          | 30/month          |
| Qualified repair tickets via bot              | 5/month           | 15/month          |
| Avg. owner response time on lead              | < 4 hours         | < 1 hour          |
| Inventory items kept current                  | ≥ 80% accuracy    | ≥ 95% accuracy    |
| Bot conversation completion rate              | ≥ 40%             | ≥ 60%             |
| Local search ranking ("computer shop Kalyan") | Top 20            | Top 5             |

### Qualitative

- Customers mention "I saw your site" or "I chatted with your assistant" in shop
- Owner reports the dashboard is "not annoying" to use
- At least one customer leaves a written review citing the AI assistant positively

---

## 6. Business Process Changes

### Before InfoTech-Next

1. Customer hears about shop from friend or sees it physically
2. Customer calls or visits to ask about products / repairs
3. Owner answers manually; loses inquiries when busy or after hours
4. Stock status is "whatever owner remembers"

### After InfoTech-Next

1. Customer searches "laptop shop Kalyan" or sees the shop's social media
2. Customer lands on website; browses or chats with bot
3. Bot qualifies the inquiry (intent, requirements, contact)
4. Owner gets a structured email/notification; calls back informed
5. Sale or repair closes in person, retaining relationship advantage

### Owner Workflow Change

- **New daily habit:** Open admin dashboard for 5–10 minutes morning and evening to update stock and review new leads
- **New skill needed:** None beyond using a smartphone app

---

## 7. Compliance and Legal Considerations

| Area           | Requirement                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| Personal data  | Customer name + phone collected with implicit consent during chat. Privacy notice required on site.     |
| Telecom (DLT)  | Future SMS/WhatsApp business communication will require DLT registration in India (out of scope for v1) |
| GST            | No e-commerce transactions in v1, so GST e-commerce rules don't apply                                   |
| Data residency | Supabase has Mumbai region available — choose it to keep data in India                                  |
| Accessibility  | WCAG 2.1 Level A as minimum target                                                                      |

---

## 8. Assumptions about the Business

- Shop's typical customer is a smartphone-using individual or small-office buyer in Kalyan or nearby areas
- Owner is willing to learn a simple mobile dashboard
- Owner is reachable by email and/or WhatsApp for lead notifications
- The shop will support the website with offline word-of-mouth ("visit our site")
- Pricing model stays "contact for price" — no plans to publish exact prices online
