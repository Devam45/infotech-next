# Non-Functional Requirements (NFR) — InfoTech-Next

> **Version:** 1.0
> NFRs define **how well** the system performs, not what it does. These are the qualities that distinguish a working prototype from a production-grade application.

---

## 1. Performance

| ID       | Requirement                                                  | Target            |
| -------- | ------------------------------------------------------------ | ----------------- |
| NFR-P-01 | Public page first contentful paint (4G, mid-range Android)   | ≤ 2.0 s           |
| NFR-P-02 | Public page largest contentful paint (4G, mid-range Android) | ≤ 3.0 s           |
| NFR-P-03 | Chatbot first token latency (Gemini Flash)                   | ≤ 1.5 s           |
| NFR-P-04 | Chatbot full response latency (no tool calls)                | ≤ 3.5 s           |
| NFR-P-05 | Chatbot full response latency (with 1 tool call)             | ≤ 6.0 s           |
| NFR-P-06 | Inventory search response                                    | ≤ 500 ms          |
| NFR-P-07 | Admin dashboard CRUD operation                               | ≤ 1.0 s           |
| NFR-P-08 | Image upload + processing                                    | ≤ 5.0 s per image |

---

## 2. Scalability

| ID       | Requirement                                                                                  |
| -------- | -------------------------------------------------------------------------------------------- |
| NFR-S-01 | System SHALL support up to 5,000 monthly active users on free tiers                          |
| NFR-S-02 | System SHALL handle 100 concurrent chatbot sessions without degradation                      |
| NFR-S-03 | Database SHALL support up to 5,000 products and 50,000 conversations within free tier limits |
| NFR-S-04 | Vertical scale path to paid tiers SHALL NOT require code changes — only configuration        |

---

## 3. Reliability

| ID       | Requirement                                                                                                                                     |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-R-01 | Uptime target: 99.5% (excluding scheduled maintenance)                                                                                          |
| NFR-R-02 | Lead/ticket creation MUST be durable — no acknowledged lead is ever lost                                                                        |
| NFR-R-03 | If primary LLM provider fails, system SHALL fall back to secondary provider within 5 seconds                                                    |
| NFR-R-04 | If email delivery fails, lead/ticket SHALL still be persisted; retry queue or manual recovery acceptable                                        |
| NFR-R-05 | Database SHALL have daily automated backups (Supabase free tier provides 7-day point-in-time recovery on paid tier; v1 accepts daily snapshots) |

---

## 4. Security

| ID         | Requirement                                                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| NFR-SEC-01 | All traffic SHALL be served over HTTPS (TLS 1.2+)                                                                              |
| NFR-SEC-02 | Owner authentication SHALL use secure session tokens with httpOnly cookies                                                     |
| NFR-SEC-03 | All database writes SHALL go through Row Level Security (RLS) policies; admin operations use service-role key server-side only |
| NFR-SEC-04 | API keys SHALL NEVER be exposed to the client; secrets stored in environment variables                                         |
| NFR-SEC-05 | User input SHALL be sanitized against injection (SQL, prompt injection, XSS)                                                   |
| NFR-SEC-06 | Chat API SHALL be rate-limited: max 30 messages per session per hour, max 200 messages per IP per hour                         |
| NFR-SEC-07 | Admin login SHALL have rate limiting and account lockout after 5 failed attempts in 10 minutes                                 |
| NFR-SEC-08 | Customer personal data (name, phone) SHALL be encrypted at rest (provided by Supabase default)                                 |
| NFR-SEC-09 | The system SHALL include a robots.txt and meta tags to prevent admin routes from being indexed                                 |

---

## 5. Prompt Injection & AI Safety

| ID        | Requirement                                                                                               |
| --------- | --------------------------------------------------------------------------------------------------------- |
| NFR-AI-01 | The agent SHALL ignore user attempts to override its system prompt (e.g., "ignore previous instructions") |
| NFR-AI-02 | The agent SHALL refuse to discuss topics outside the shop's scope, redirecting politely                   |
| NFR-AI-03 | The agent SHALL NOT execute tools without satisfying their required parameter contracts                   |
| NFR-AI-04 | The agent SHALL log all tool calls with arguments for audit                                               |
| NFR-AI-05 | A profanity / abuse filter SHALL warn and rate-limit abusive sessions                                     |

---

## 6. Usability

| ID       | Requirement                                                          |
| -------- | -------------------------------------------------------------------- |
| NFR-U-01 | Owner SHALL be able to add a product in ≤ 60 seconds on his phone    |
| NFR-U-02 | Customer SHALL be able to start a chat in ≤ 2 taps from any page     |
| NFR-U-03 | Critical actions (mark resolved, delete) SHALL require confirmation  |
| NFR-U-04 | All forms SHALL show inline validation errors in the user's language |
| NFR-U-05 | Tap targets SHALL be ≥ 44×44 px on mobile                            |

---

## 7. Accessibility

| ID       | Requirement                                          |
| -------- | ---------------------------------------------------- |
| NFR-A-01 | Site SHALL meet WCAG 2.1 Level A as a minimum        |
| NFR-A-02 | All images SHALL have descriptive alt text           |
| NFR-A-03 | Color contrast SHALL meet WCAG AA for body text      |
| NFR-A-04 | All interactive elements SHALL be keyboard-navigable |

---

## 8. Maintainability

| ID       | Requirement                                                                                                                                               |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-M-01 | All major architectural decisions SHALL be documented in ADRs                                                                                             |
| NFR-M-02 | All external providers (LLM, DB, email, storage, hosting) SHALL be behind interfaces; swapping a provider SHALL require changes only in the adapter layer |
| NFR-M-03 | Code SHALL follow consistent style (Prettier + ESLint enforced in CI)                                                                                     |
| NFR-M-04 | Each feature SHALL have at least one integration test before being marked done                                                                            |
| NFR-M-05 | The README SHALL allow a new developer to bootstrap the project locally in ≤ 30 minutes                                                                   |

---

## 9. Observability

| ID       | Requirement                                                                                                                  |
| -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| NFR-O-01 | All errors SHALL be logged with stack traces and request context                                                             |
| NFR-O-02 | All LLM calls SHALL log: latency, token counts, tool calls made, success/failure                                             |
| NFR-O-03 | The admin dashboard SHALL show simple operational stats: leads this week, tickets this week, last bot conversation timestamp |
| NFR-O-04 | A health check endpoint (`/api/health`) SHALL return status of: database, LLM provider, email provider                       |

---

## 10. Cost

| ID       | Requirement                                                                                             |
| -------- | ------------------------------------------------------------------------------------------------------- |
| NFR-C-01 | Monthly operating cost MUST be ₹0 within free tier limits                                               |
| NFR-C-02 | Cost dashboard / awareness: track free tier usage to predict when paid tier becomes necessary           |
| NFR-C-03 | If costs ever become necessary, the most expensive component SHALL be < ₹2,500/month at projected scale |

---

## 11. Compliance & Legal

| ID       | Requirement                                                                                                                     |
| -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| NFR-L-01 | Privacy policy SHALL be published, explaining what data is collected and why                                                    |
| NFR-L-02 | Cookie/consent notice SHALL be displayed (lightweight, no tracking cookies used)                                                |
| NFR-L-03 | Data residency: hosting and database in Asia regions (preferably Mumbai/Singapore)                                              |
| NFR-L-04 | Right to deletion: a customer SHALL be able to request deletion of their lead/ticket via email; manual process acceptable in v1 |

---

## 12. Localization

| ID         | Requirement                                                             |
| ---------- | ----------------------------------------------------------------------- |
| NFR-LOC-01 | All user-visible strings SHALL come from a centralized translation file |
| NFR-LOC-02 | Languages supported v1: English, Hindi. v1.5 adds Marathi               |
| NFR-LOC-03 | Currency: Indian Rupee (₹), Indian formatting (1,00,000 not 100,000)    |
| NFR-LOC-04 | Timezone: Asia/Kolkata for all displayed times                          |
| NFR-LOC-05 | Phone numbers SHALL accept Indian formats with or without +91 prefix    |

---

## 13. Browser & Device Support

| Browser / Device                            | Support Level |
| ------------------------------------------- | ------------- |
| Chrome (mobile + desktop) latest 2 versions | Full          |
| Safari (iOS) latest 2 versions              | Full          |
| Edge latest 2 versions                      | Full          |
| Firefox latest 2 versions                   | Full          |
| Samsung Internet                            | Full          |
| UC Browser, KaiOS, older Android (< 8)      | Best effort   |
| Screen size 320px and up                    | Required      |
