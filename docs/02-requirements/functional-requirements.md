# Functional Requirements Document (FRD) — InfoTech-Next

> **Version:** 1.0
> **Audience:** Engineers, QA, designers

Every requirement is tagged `FR-<area>-<number>` for traceability into tasks, code, and test cases.

---

## 1. Module Overview

| Module               | Code | Owner-facing? | Customer-facing? |
| -------------------- | ---- | ------------- | ---------------- |
| Public Site          | PUB  | No            | Yes              |
| Inventory Catalog    | INV  | Read          | Yes              |
| Agentic Chatbot      | BOT  | No            | Yes              |
| Admin Dashboard      | ADM  | Yes           | No               |
| Lead & Ticket Inbox  | LDT  | Yes           | No               |
| Knowledge Base (RAG) | KB   | Maintain      | Indirect         |
| Notifications        | NTF  | Receive       | No               |
| Repair Gallery       | GAL  | Maintain      | Yes              |
| Reviews              | REV  | Moderate      | Yes              |

---

## 2. Public Site (PUB)

**FR-PUB-01** The site SHALL display a homepage with: shop name, hero tagline, services summary, owner name and photo, primary call-to-action (chat / WhatsApp), location, hours, featured products.

**FR-PUB-02** The site SHALL have an About page describing the shop's history, services, and owner's background.

**FR-PUB-03** The site SHALL have a Contact page with: phone (click-to-call), WhatsApp (click-to-chat with prefilled message), email, embedded Google Map, hours.

**FR-PUB-04** The site SHALL have a FAQ page covering: services offered, repair turnaround, warranty, payment methods, service area for CCTV.

**FR-PUB-05** The site SHALL display approved customer reviews on the homepage (rotating or grid).

**FR-PUB-06** The site SHALL be fully responsive: mobile (≤ 480px), tablet (≤ 1024px), desktop.

**FR-PUB-07** The site SHALL load in ≤ 3 seconds on a 4G connection from a mid-range Android device.

**FR-PUB-08** A floating WhatsApp button SHALL be persistent on every page.

**FR-PUB-09** A floating chatbot button SHALL be persistent on every page, opening the chat panel on click.

**FR-PUB-10** The site SHALL be available in English with a language toggle to Hindi for the chatbot (v1) and full Hindi site (v1.5).

---

## 3. Inventory Catalog (INV)

**FR-INV-01** Customers SHALL be able to browse all in-stock products on a single inventory page.

**FR-INV-02** Customers SHALL be able to filter products by category (laptops, desktops, printers, CCTV, etc.).

**FR-INV-03** Customers SHALL be able to filter products by brand.

**FR-INV-04** Customers SHALL be able to search products by free-text query.

**FR-INV-05** Each product card SHALL show: name, brand, primary image, key specs (max 3), price range, stock status badge.

**FR-INV-06** Exact prices SHALL NOT be shown publicly — only price ranges.

**FR-INV-07** Out-of-stock products MAY be displayed but clearly marked as out of stock (configurable).

**FR-INV-08** A "Contact for this item" button on each product SHALL open the chatbot pre-seeded with the product context, OR open WhatsApp with a prefilled message.

---

## 4. Agentic Chatbot (BOT)

### Intent Handling

**FR-BOT-01** The bot SHALL detect customer language (English or Hindi) from the first message and respond in the same language.

**FR-BOT-02** The bot SHALL classify each conversation into one of: `buy`, `repair`, `cctv_install`, `general_info`, `unknown`.

**FR-BOT-03** For ambiguous messages, the bot SHALL ask a clarifying question rather than guess.

### Buying Flow

**FR-BOT-04** For `buy` intent, the bot SHALL gather at minimum: purpose, budget range, brand preference (optional), urgency (optional) — through natural conversation, not a rigid form.

**FR-BOT-05** The bot SHALL call `search_inventory` once it has at least a category and one other qualifier (purpose or budget).

**FR-BOT-06** The bot SHALL present matching products with: name, brand, key specs, price range, stock status.

**FR-BOT-07** If no matches are found, the bot SHALL offer to forward the requirements to the owner for sourcing.

**FR-BOT-08** Before calling `create_lead`, the bot SHALL collect the customer's name and phone number with explicit consent ("Can I take your name and number so the owner can call?").

**FR-BOT-09** The bot SHALL NEVER quote exact prices, only ranges from inventory data.

**FR-BOT-10** The bot SHALL NEVER include external e-commerce links (Amazon, Flipkart, etc.).

**FR-BOT-11** The bot MAY suggest product categories or specifications to look for, framed as guidance.

### Repair Flow

**FR-BOT-12** For `repair` intent, the bot SHALL confirm device type is one of: laptop, desktop, printer, CCTV. Any other device (phone, AC, TV, etc.) SHALL result in a polite decline.

**FR-BOT-13** The bot SHALL gather: device brand/model (if known), problem description, urgency, customer contact.

**FR-BOT-14** The bot SHALL ask clarifying follow-up questions appropriate to the device type (e.g., laptop: "does it turn on?"; printer: "paper jam, no power, or print quality?").

**FR-BOT-15** The bot MAY query the knowledge base for likely diagnosis and price range, presenting it as an estimate that the owner will confirm.

**FR-BOT-16** Before calling `create_ticket`, the bot SHALL have customer name, phone, device type, and a problem description of at least 20 characters.

### CCTV Installation Flow

**FR-BOT-17** For `cctv_install` intent, the bot SHALL gather: property type, approximate camera count or rooms to cover, indoor/outdoor, location/area in Kalyan, customer contact.

**FR-BOT-18** The bot SHALL create a ticket with `device_type=cctv` and `is_installation=true`.

### General Info

**FR-BOT-19** For `general_info` intent, the bot SHALL query the knowledge base and synthesize an answer.

**FR-BOT-20** If the knowledge base has no relevant content, the bot SHALL direct the customer to WhatsApp/phone.

### Hallucination Prevention

**FR-BOT-21** The bot SHALL only mention products returned by `search_inventory`. Inventing inventory is a critical defect.

**FR-BOT-22** The bot SHALL only quote prices found in tool results. No invented prices.

**FR-BOT-23** Knowledge base answers SHALL cite the source document (internal only, for debugging).

### Session Management

**FR-BOT-24** Each customer SHALL have a `session_id` kept in `sessionStorage` to maintain conversation context across page reloads within a session. The conversation SHALL stay while the tab is open, also when the chat window is closed. Closing the tab, or loading the page more than 12 hours after the last message, SHALL start a new conversation, so a different browser, tab or person never continues someone else's chat.

**FR-BOT-25** Conversations SHALL be persisted server-side for owner review and debugging.

**FR-BOT-26** The bot SHALL maintain context within a session: if the customer mentioned a budget earlier, the bot doesn't ask again.

---

## 5. Admin Dashboard (ADM)

**FR-ADM-01** The dashboard SHALL require email/password authentication.

**FR-ADM-02** The dashboard SHALL be mobile-first — every action usable on a 5-inch phone screen with one hand.

**FR-ADM-03** Owner SHALL be able to list all products with category filter and search.

**FR-ADM-04** Owner SHALL be able to add a new product with: name, category, brand, model, specs (key-value pairs), description, price range (min, max), quantity, condition, primary image.

**FR-ADM-05** Owner SHALL be able to edit any field of an existing product.

**FR-ADM-06** Owner SHALL be able to toggle product active/inactive (soft delete) and mark as featured.

**FR-ADM-07** Adding a product SHALL automatically trigger embedding generation for vector search.

**FR-ADM-08** Updating specs/description/category SHALL re-embed the product.

**FR-ADM-09** Image upload SHALL accept common formats (JPEG, PNG, WebP) and compress server-side to ≤ 500KB.

**FR-ADM-10** Owner SHALL be able to bulk-update quantity for multiple products at once (e.g., quick "out of stock" toggles).

**FR-ADM-11** Owner SHALL be able to manage categories: add, rename, reorder.

---

## 6. Lead & Ticket Inbox (LDT)

**FR-LDT-01** Owner SHALL see a unified inbox with two tabs: Leads and Tickets.

**FR-LDT-02** Each entry SHALL show: customer name, phone (tap-to-call, tap-to-WhatsApp), summary, urgency badge, age (e.g., "2h ago"), status.

**FR-LDT-03** Owner SHALL be able to update status: New → Contacted → Resolved/Converted/Lost.

**FR-LDT-04** Owner SHALL be able to add private notes per entry.

**FR-LDT-05** New leads/tickets SHALL be visually highlighted until viewed.

**FR-LDT-06** Owner SHALL be able to view the full conversation history that led to each lead/ticket.

**FR-LDT-07** Owner SHALL be able to filter by status, device type (tickets), or date range.

---

## 7. Knowledge Base & RAG (KB)

**FR-KB-01** Knowledge documents SHALL be authored as markdown files with front-matter (title, category, language).

**FR-KB-02** An ingestion script SHALL chunk each document, generate embeddings, and store them in the vector database.

**FR-KB-03** Re-ingestion SHALL be idempotent — running it multiple times produces consistent state.

**FR-KB-04** The bot SHALL retrieve top-K chunks (default 5) by cosine similarity.

**FR-KB-05** Retrieved chunks SHALL be filtered by language matching the customer's language.

**FR-KB-06** The KB SHALL cover at minimum: shop policies (warranty, payment, returns), buying guides per category, repair diagnosis guides, CCTV guides, specs explainers — 20+ documents at launch.

---

## 8. Notifications (NTF)

**FR-NTF-01** When a lead is created, the owner SHALL receive an email within 30 seconds with the structured lead data.

**FR-NTF-02** When a ticket is created, the owner SHALL receive an email within 30 seconds with the structured ticket data.

**FR-NTF-03** Notification emails SHALL include: customer details, phone (tap-to-call and tap-to-WhatsApp links), summary of the conversation, timestamp.

**FR-NTF-04** Email delivery failures SHALL be logged but SHALL NOT block lead/ticket creation.

**FR-NTF-05** (v1.5) Owner SHALL receive WhatsApp notifications via WhatsApp Business API.

---

## 9. Repair Gallery (GAL)

**FR-GAL-01** Owner SHALL be able to upload before/after image pairs with title, description, device type.

**FR-GAL-02** Gallery items SHALL be unpublished by default; owner explicitly publishes.

**FR-GAL-03** Public gallery page SHALL display published items in a grid with before/after slider/toggle.

**FR-GAL-04** Gallery SHALL be filterable by device type.

---

## 10. Reviews (REV)

**FR-REV-01** Reviews SHALL be entered via the admin dashboard (not customer self-service in v1).

**FR-REV-02** Owner SHALL be able to add a review with customer name, rating (1-5), comment, and toggle approved/featured.

**FR-REV-03** Approved reviews SHALL be displayed publicly; unapproved ones remain hidden.

**FR-REV-04** Featured reviews SHALL appear on the homepage; all approved reviews on a dedicated reviews section.

---

## 11. Cross-Cutting Behaviors

**FR-X-01** All user input SHALL be validated server-side; client-side validation is convenience only.

**FR-X-02** All errors visible to the user SHALL be in their language.

**FR-X-03** All API responses SHALL follow a consistent envelope: `{ success: boolean, data?, error? }`.

**FR-X-04** All timestamps SHALL be stored in UTC and displayed in IST (Asia/Kolkata).

**FR-X-05** All phone numbers SHALL be normalized to E.164 format internally (+91XXXXXXXXXX).

**FR-X-06** All currency values SHALL be stored as integers (paise or rupees — decide consistently) to avoid floating point issues.

**FR-X-07** All write operations SHALL be idempotent where possible (e.g., creating a lead with the same conversation_id within 5 minutes is deduplicated).
