# InfoTech-Next

**A full-stack agentic AI website for Infotech Systems and Solutions, a family-run computer shop in Dombivli East, Maharashtra.**

Live at: **[https://infotech-next.vercel.app](https://infotech-next.vercel.app)**

---

## Table of contents

1. [What is this project?](#1-what-is-this-project)
2. [Tech stack at a glance](#2-tech-stack-at-a-glance)
3. [Architecture (in plain English)](#3-architecture-in-plain-english)
4. [Phase 1 — Foundation](#4-phase-1--foundation)
5. [Phase 2 — Continuous Integration](#5-phase-2--continuous-integration)
6. [Phase 3 — Admin Dashboard](#6-phase-3--admin-dashboard)
7. [Phase 4 — Public Website](#7-phase-4--public-website)
8. [Phase 4.5 — Bridge: Dynamic FAQ Admin](#8-phase-45--bridge-dynamic-faq-admin)
9. [Metrics, lessons, and what comes next](#9-metrics-lessons-and-what-comes-next)

---

## 1. What is this project?

### The non-technical version

InfoTech Systems and Solutions is a small family-run computer shop in Dombivli East. Like most local shops, it ran on word-of-mouth, WhatsApp messages, and a board outside the door. **This project gives it a proper website** — one that lets customers browse products, see real before/after photos of repairs, find shop hours and contact info from their phone, and (in a future phase) chat with an AI assistant trained on the shop's actual inventory.

But the goal isn't just "make a website." It's to build something that genuinely helps a small business compete with bigger online retailers — without losing the personal touch that makes local shops worth visiting.

### The technical version

InfoTech-Next is a modern full-stack web application built with **Next.js 14**, **TypeScript**, **Supabase Postgres + pgvector**, and a **hexagonal architecture** (ports and adapters) enforced by ESLint. It's deployed on **Vercel** with zero-downtime CI/CD via **GitHub Actions** and runs entirely on **free tiers** of every service it uses.

The codebase emphasizes:

- **Strict type safety** (TypeScript strict mode, Zod runtime validation)
- **Architectural discipline** (every external dependency abstracted behind a port, no business logic in adapters)
- **Test coverage** (91 integration tests + 31 unit tests, all passing)
- **Production-grade DX** (live in staging since Phase 1, every PR auto-deployed to a preview URL)
- **SEO-first delivery** (Server Components, JSON-LD structured data, sitemap, robots, OG tags)

The site is structured in five planned phases, plus one explicit bridge task between Phase 4 and Phase 5:

| Phase | Focus                                               | Status      |
| ----- | --------------------------------------------------- | ----------- |
| 1     | Foundation + architecture + database schema         | ✅ Complete |
| 2     | CI/CD pipelines + test infrastructure               | ✅ Complete |
| 3     | Admin dashboard (owner-facing CRUD)                 | ✅ Complete |
| 4     | Public website (customer-facing UX)                 | ✅ Complete |
| 4.5   | Bridge: dynamic FAQ admin (database-driven content) | ✅ Complete |
| 5     | Agentic AI assistant + vector search                | 🔜 Next     |

This document covers everything shipped through the Phase 4.5 bridge task.

---

## 2. Tech stack at a glance

A summary of every technology choice and why it was made.

### Frontend

- **Next.js 14 (App Router)** — Industry-standard React framework. Server Components reduce JavaScript shipped to the browser; the App Router enables nested layouts and parallel data fetching.
- **TypeScript (strict mode)** — Catches an entire class of bugs at compile time. Every function signature, prop, and return type is checked.
- **Tailwind CSS v3** — Utility-first styling. No external CSS files, no naming bikeshedding; design tokens enforced through `tailwind.config.ts`.
- **shadcn/ui** — Headless component library. Components are copied into the codebase (not installed as a dependency), so they can be customized without forking a library.
- **react-hook-form + Zod** — Form validation. Zod schemas define the shape; react-hook-form handles state; the resolver bridges them.
- **framer-motion** — Animation library for the public site (kinetic typography, hero reveals, viewport-triggered fades).
- **lucide-react** — Icon library.

### Backend

- **Supabase** (Postgres + pgvector + Storage + Auth)
  - Postgres for all relational data (products, categories, reviews, gallery, FAQ, inbox messages)
  - pgvector extension for storing AI embeddings (used in Phase 5 for semantic search)
  - Storage buckets for product images and repair gallery photos
  - Row-Level Security policies enforce who can read/write what
- **Resend** — Transactional email (contact form replies, future notifications)
- **Gemini 2.5 Flash** — Production LLM for the upcoming agentic features
- **Groq Llama 3.3 70B** — Development LLM (faster, cheaper, used for local testing)

### Tooling

- **pnpm** — Faster, disk-efficient package manager
- **Vitest** — Fast test runner that works well with TypeScript
- **ESLint with `eslint-plugin-boundaries`** — Architecture enforcement (no UI imports from infrastructure layer, etc.)
- **GitHub Actions** — CI pipelines (every PR runs lint + typecheck + tests)
- **Vercel** — Hosting + preview deployments per PR
- **Husky + lint-staged** — Pre-commit hooks (no broken code reaches main branch)

### Why "free tier only"?

Every service used has a generous free tier sufficient for a small business. Annual cost: **₹0**. The architecture is also designed so any paid component (e.g., a different LLM provider) could be swapped in by changing one adapter file — no business logic depends on the specific provider.

---

## 3. Architecture (in plain English)

### The core idea

Most websites mix three things together in the same files: **the UI** (what the user sees), **the business rules** (how things work), and **the infrastructure** (where the data lives, which services it calls). When those are tangled, every small change risks breaking unrelated parts of the system.

InfoTech-Next uses an architecture called **Hexagonal Architecture** (also known as Ports and Adapters). The idea is borrowed from a 2005 essay by Alistair Cockburn, and it's now standard practice in serious software engineering.

In plain English:

- **The "core"** is the part of the codebase that knows business rules — what a product is, what a customer is, what an order does. It doesn't know about databases, files, or web pages.
- **A "port"** is a description of what the core needs from the outside world. For example, the core needs to be able to ask "give me the products," but doesn't care whether the answer comes from Postgres, a JSON file, or a fake list for testing.
- **An "adapter"** is the actual implementation of a port. The Supabase adapter fulfills the "give me the products" port by querying Postgres. A test adapter fulfills the same port by returning a fixed list. They're interchangeable.

The benefit: you can swap the database, the storage provider, the email service, or anything else **without touching the business logic.** This makes the system both easier to test and easier to evolve.

### How this looks in code

```
src/
├── core/            ← Business logic (doesn't know about Next, Supabase, etc.)
│   └── services/
├── ports/           ← Interfaces describing what core needs from outside
│   ├── IProductRepository.ts
│   ├── IGalleryRepository.ts
│   ├── IFaqRepository.ts
│   └── ...
├── adapters/        ← Concrete implementations of ports
│   ├── repository/
│   │   └── supabase/
│   │       ├── SupabaseProductRepository.ts
│   │       ├── SupabaseFaqRepository.ts
│   │       └── ...
│   └── llm/
├── infrastructure/  ← Wiring (which adapter implements which port)
│   └── container.ts
└── app/             ← Next.js routes (the UI)
    ├── (admin)/     ← Owner-facing dashboard
    └── (public)/    ← Customer-facing site
```

ESLint rules enforce that:

- `app/` can import from `core/` and `ports/` but never directly from `adapters/`
- `core/` can only import from `ports/`
- `adapters/` can import from `ports/` but never from `app/`

If anyone tries to violate these rules — even by accident — the build fails. The architecture is enforced by the tooling itself, not just by team agreement.

---

## 4. Phase 1 — Foundation

**Goal:** Stand up the project skeleton, database, and architectural conventions.

### What got built

- **Next.js 14 App Router project** scaffolded with TypeScript strict mode
- **Supabase project** created (Mumbai region for low latency to Indian users), with database schema covering products, categories, reviews, gallery, inbox messages, and AI transcripts
- **Hexagonal architecture** set up with the `core / ports / adapters / app` folder structure
- **ESLint boundaries plugin** configured to enforce the layering
- **Tailwind CSS** with custom brand color tokens (deep blue for trust, coral accent for energy)
- **shadcn/ui** components base installed
- **Vitest** unit-test framework configured

### What this means for non-technical readers

Phase 1 is "before any user can see anything, but a lot of the invisible work that makes everything else easier."

Compare it to a building: Phase 1 is laying the foundation, putting in the plumbing and wiring, and pouring concrete for the ground floor. None of it is visible to people walking past. But every later phase relies on this work being done correctly.

### Notable decisions

- **Database hosted in Mumbai region** — closer to customers, faster page loads in India
- **pgvector extension enabled day-one** — even though it's not used until Phase 5, enabling it later requires a database restart, so we did it upfront
- **TypeScript strict mode from the start** — many teams add strict mode later and regret it. Easier to write strict code from line 1 than to retrofit it across thousands of lines.

---

## 5. Phase 2 — Continuous Integration

**Goal:** Make sure broken code can never reach the main branch, and that the testing story is solid before adding more features.

### What got built

- **GitHub Actions CI workflow** (`ci.yml`) that runs on every pull request:
  - ESLint with `--max-warnings=0` (zero tolerance for warnings)
  - TypeScript type checking
  - Vitest unit tests
  - Architecture boundary checks
  - Build verification (production build must succeed)
- **Integration test workflow** (`integration.yml`) that runs against a real Supabase preview database, on a manual trigger or weekly schedule
- **Pre-commit hooks** via Husky + lint-staged so issues are caught before code is even committed
- **91 integration tests + 31 unit tests** covering the data layer, services, and validation
- **pnpm workspace configuration** for fast, deterministic installs

### What this means for non-technical readers

Phase 2 is the equivalent of a quality-control checkpoint at a factory. Every time someone proposes a change to the code (a "pull request"), an automated system runs every test, checks every type, verifies every architectural rule, and builds the whole site to make sure it works in production conditions. **If anything fails, the change can't be merged.**

This sounds like overhead, but it pays back enormously over time: you can refactor confidently, your code never has stale bugs that "used to work," and onboarding a new developer (or coming back to your own code 6 months later) is much smoother.

### Notable decisions

- **Free-tier GitHub Actions** is sufficient for a project this size (~2000 minutes/month limit; we use a fraction)
- **Integration tests on a separate workflow** so they don't slow down per-PR feedback (they take ~2 minutes vs ~30 seconds for unit tests)
- **Architecture enforced in CI**, not just locally — even if a developer disables their local linter, the cloud build will fail

### Lesson hard-won

A pnpm v11 upgrade broke CI with `ERR_PNPM_IGNORED_BUILDS`. The fix required migrating settings from `package.json` to a new `pnpm-workspace.yaml` file, and renaming `onlyBuiltDependencies` to `allowBuilds`. Recorded for the next time a tool's major version bumps under us.

---

## 6. Phase 3 — Admin Dashboard

**Goal:** Build the entire owner-facing side of the application — login, product CRUD, gallery uploads, review moderation, customer message inbox.

### What got built

This is the biggest phase by volume. Sixteen separate features, all gated behind authentication.

- **INF-046** Login page — Supabase Auth with `@supabase/ssr` cookie-backed sessions
- **INF-047** Admin shell — Desktop sidebar + mobile bottom-nav layout, route groups, sign-out flow
- **INF-048** Product list — Search, filter, paginate via URL state (shareable links to filtered views)
- **INF-049** Add/edit product form — react-hook-form + Zod validation, dynamic specs field array, auto-embedding via the LLM port (ready for Phase 5 semantic search)
- **INF-050 to INF-055** — Product image upload (with browser-side compression), product image management, category management, review moderation, contact-form inbox, and AI transcript viewer
- **INF-054** Gallery upload — Before/after photo pairs for repairs, with publish/unpublish toggle and category tagging

### What this means for non-technical readers

The admin dashboard is the equivalent of the back office: where the shop owner can add new products to the website, upload photos of repairs, moderate customer reviews, and read messages that came in via the contact form. It's password-protected and lives at `/admin` — customers never see it.

The key design goal was: **the owner should never have to ask a developer to change anything routine.** Adding a new laptop to the inventory takes 60 seconds. Marking a repair photo as "publish-worthy" takes one click. Editing the price of an item never requires a code change or a deploy.

### Architecture in action

Every admin form follows the same pattern, which is the payoff of the architecture from Phase 1:

1. **Form (client component)** — react-hook-form + Zod schema validates input
2. **Server Action** — Next.js function that runs on the server, called by the form
3. **Service** (`core/services/`) — orchestrates the business logic (e.g., "save product, then generate embedding, then update vector index")
4. **Repository port** — `IProductRepository.create()`
5. **Repository adapter** — `SupabaseProductRepository.create()` runs the actual SQL

If we ever swap Supabase for, say, MongoDB, only step 5 changes. Everything else is untouched.

### Lesson hard-won

Next.js's App Router has a known caching issue where `revalidatePath()` updates server-side data but doesn't invalidate the client-side Router Cache. We hit this when adding new products — the admin list wouldn't refresh after creation. Fix: added `experimental.staleTimes.dynamic: 0` to `next.config.mjs`, which disables that aggressive client cache for dynamic routes.

---

## 7. Phase 4 — Public Website

**Goal:** Build the customer-facing site — every page anyone might land on from Google, a WhatsApp link, or a printed flyer.

### Ten tasks, all shipped

| ID        | Task                                                  | Estimated  | Notes                                                                |
| --------- | ----------------------------------------------------- | ---------- | -------------------------------------------------------------------- |
| INF-056   | Public layout + atmosphere + theme toggle + FABs      | 3h         | Mesh-gradient background, light/dark theme with View Transitions API |
| INF-057   | Home page with 6 sections                             | 3h         | Kinetic typography, featured products from DB, real reviews carousel |
| INF-058   | Inventory page (filter, sort, paginate)               | 2h         | URL-driven state — shareable filtered links                          |
| INF-059   | Product detail page (image gallery + lightbox)        | 2h         | Pointer-event-based gallery, keyboard navigation                     |
| INF-060   | About page (story, values, stats, owner sign-off)     | 1.5h       | One file, seven sections, strong brand voice                         |
| INF-061   | Contact page (WhatsApp-first, map, hours, FAQ teaser) | 1.5h       | No contact form — deliberate UX choice                               |
| INF-062   | Gallery page with before/after slider                 | 2h         | Pointer events unify mouse + touch, CSS clip-path for the reveal     |
| INF-063   | FAQ page with search + 19 authored Q&As               | 1h         | `useDeferredValue` for instant filtering at scale                    |
| INF-064   | SEO metadata + 4 JSON-LD schemas + robots + sitemap   | 1.5h       | LocalBusiness + Product + Breadcrumb + FAQPage rich results          |
| INF-065   | Privacy policy page                                   | 1h         | DPDP-compliant statements, plain English                             |
| **Total** |                                                       | **~18.5h** | **10 PRs, all merged**                                               |

### What this means for non-technical readers

Phase 4 is what most people see and judge a project by — the actual website. A customer's first impression of Infotech Systems and Solutions is now: a beautiful homepage with the shop's products front and center, an inventory browser that works as well on a phone as on a laptop, a gallery showing real before/after photos of repairs we've done, a FAQ that answers their question instantly, and a contact page that gets them to WhatsApp in one tap.

Every page is **discoverable by Google** (search-engine-optimized), **works on every device** (responsive design), **respects user preferences** (light/dark mode), and **opens fast** even on slow connections (Server Components mean less JavaScript shipped).

### Notable features in detail

**Live "Open Now" badge.** Every page shows whether the shop is open right now, based on Indian Standard Time. It checks: is today Monday (half day)? Is it during the 2-5 PM lunch break? The badge updates every 60 seconds so it stays accurate as the day progresses.

**Before/after repair slider.** The gallery's centerpiece — a drag-to-compare image slider. Drag a handle left-to-right and the "after" image is revealed over the "before." Works identically with mouse, touch, and stylus thanks to the Pointer Events API. Keyboard-accessible too (arrow keys move the slider, Home/End jump to extremes).

**WhatsApp pre-filled messages.** Every product page has a "Ask about this product" button. Tap it, and WhatsApp opens with a draft message like "Hi! I'm interested in the Acer Nitro V 15 Gaming Laptop." The customer just adds their question. No friction.

**Featured product carousel.** The home page pulls 3-4 hand-selected products from the database in real time. The owner picks which products are "featured" from the admin panel; the home page updates within seconds.

**Live FAQ search.** Type "warranty" in the FAQ search box and the answer appears instantly with every matching question auto-expanded. Powered by `useDeferredValue` (a React 18 feature) so the input stays buttery smooth even with hundreds of items.

**Rich Google results.** When customers search "computer repair Dombivli," Google can now show a rich result card with the shop's name, address, hours ("Open · Closes 9 PM"), phone number, and a star rating. This is achieved through structured data (JSON-LD) embedded in every page, telling Google exactly what kind of business this is.

### Architectural wins in this phase

- **Server vs Client components** carefully delineated — pages with no interactive elements (Privacy, sitemap) ship 0 KB of JavaScript
- **CSS-first interactivity** chosen over JS libraries wherever possible:
  - `<details>`/`<summary>` for FAQ accordion (no JS dependency)
  - `clip-path: inset()` for the before/after slider (GPU-accelerated)
  - CSS scroll-snap for the reviews carousel (native browser support)
- **URL-driven state** for filters and pagination — sharing a link to "all refurbished laptops under ₹40,000" just works
- **`force-dynamic` rendering** for every public page that reads from the database — guarantees fresh content, prevents Next.js's static optimization from causing build-time failures when the DB is unreachable

### Lessons hard-won in Phase 4

1. **JSX paste-mangling** in conversational AI assistance — multi-line `<a>` opening tags can lose characters in transit. Mitigation: collapse anchor opening tags onto single lines.
2. **Next.js Client Components cannot export `metadata`** — must split client pages into thin server `page.tsx` (metadata) + client content component.
3. **Lucide v1+ removed brand icons** (Instagram, Facebook, etc.) for licensing reasons — fall back to inline SVG paths.
4. **`next/image` requires hostname allowlisting** — external image hosts (e.g., picsum.photos for placeholder demo data) must be added to `next.config.mjs` `images.remotePatterns`.
5. **Stale HMR overlays** can persist after fixes — hard reload (`Ctrl+Shift+R`) cures phantom errors.
6. **Real type definitions beat assumed ones** — every time we tried to write code referencing types from memory, we wasted a paste cycle. The fix is to always read `src/ports/types.ts` first.

---

## 8. Phase 4.5 — Bridge: Dynamic FAQ Admin

**Goal:** Convert the hardcoded FAQ from Phase 4 into owner-editable, database-driven content — and use the work to validate that the architecture scales to a new entity end-to-end.

### What this means for non-technical readers

In Phase 4 we shipped the FAQ page with 19 questions and answers written directly into the code. That worked for launch, but it meant every time the shop wanted to add a question — say, when a customer asked something new at the counter — a developer would have to edit the code and redeploy the site.

This task fixes that. **The shop owner can now log into the admin dashboard, click "FAQ," and add, edit, or delete questions himself.** The change appears on the public website about one second after he hits save. No developer needed. No deploy required.

This was scoped as a "bridge" task between Phase 4 (where everything customer-facing was built) and Phase 5 (where the AI assistant gets built). The bridge matters because the AI assistant in Phase 5 will draw on the FAQ as one of its knowledge sources — so the FAQ needed to be queryable from the same database the AI will read from, not buried in a TypeScript file.

### The single task in detail

| ID      | Task                                                                                                 | Estimated | Actual                      |
| ------- | ---------------------------------------------------------------------------------------------------- | --------- | --------------------------- |
| INF-066 | Dynamic FAQ admin — database table, port, adapter, container wiring, admin CRUD UI, public-page swap | 4h        | ~4.5h across three sessions |

### How it was built — three sub-parts

The task was big enough that it was tackled in three distinct phases, each ending at a clean verification point:

**Part 1 — Data layer.** Created the `faqs` table in Postgres with a CHECK constraint that pins category values to one of five fixed ids (so typos can't get into the database). Added Row-Level Security policies so the public anon role can only read published items, while the authenticated admin role can do anything. Wrote `IFaqRepository` port (the interface), `SupabaseFaqRepository` adapter (the real implementation), and `PlaceholderFaqRepository` (the no-op version that satisfies the type system during CI builds when the database isn't reachable). Wired the new repository into the dependency-injection container alongside products, gallery, reviews, etc. Seeded the table with the 19 existing Q&As so nothing broke during the swap.

**Part 2 — Admin UI.** Built `/admin/faq` as a list view grouped by category, with inline publish-toggle and delete buttons per row. Built `/admin/faq/new` and `/admin/faq/[id]` as separate-page forms (full-page text editing is much better than a cramped dialog for the multi-line "answer" field). Wrote four server actions — create, update, delete, and toggle-publish — each using the same JSON-payload-via-FormData pattern as the existing review and gallery admin actions. Added a "FAQ" link to the admin sidebar nav with a help-circle icon.

**Part 3 — Public swap.** Replaced the hardcoded `FAQ` constant in `faq-data.ts` with a small `CATEGORY_META` lookup (just the label + icon per category — that's stable presentation data that doesn't belong in the database). Changed the public `/faq` page from importing the constant to fetching live data via `container.faqRepository.findAllPublished()`. Updated the FAQPage JSON-LD structured data to build from real database content (and to not emit at all if zero FAQs are published — emitting an empty schema is worse for SEO than emitting none). Added a graceful "FAQ coming soon" empty state for the edge case where the owner unpublishes everything.

### The end-to-end test that proved it worked

The most satisfying moment of the task: open `/admin/faq` in one browser tab, click the edit pencil on "What are your shop hours?", change the answer, hit save. Switch to the public `/faq` tab and reload. The edit is live. The whole loop — database → adapter → server fetch → React render → DOM update — takes about one second. The same path the future AI assistant will use to look up answers for customers, except invoked manually for this test.

### Architectural payoff

This task was a stress test of the hexagonal architecture from Phase 1. The question being asked: **how much code does it take to add a new entity end-to-end?** The answer:

- 1 database migration
- 3 new types (FaqEntry, FaqEntryInput, FaqCategoryId) in `ports/types.ts`
- 1 port interface (`IFaqRepository`) extending the base `IRepository<T>`
- 1 real adapter, 1 placeholder adapter
- 1 line added to the container
- 4 server actions (create, update, delete, toggle-publish)
- 3 admin pages (list, new, edit) + 1 shared form component + 1 list component
- 3 public-side files updated (page, content, metadata lookup)
- 1 admin nav entry

Roughly 1,500 lines of new code total, spread across the right architectural layers. No existing code modified beyond adding the FAQ entry to the container and nav. No business logic refactored. No tests broken.

The reason this works: **the hexagonal architecture treats every new entity as a parallel composition of the same layers.** Products were the first entity through this pipeline. Reviews followed. Gallery followed. FAQ followed. Each one took less time than the last because the patterns are now well-trodden.

### Lessons hard-won in this task

1. **Always read existing adapter patterns before writing new ones.** The first version of `SupabaseFaqRepository` had the wrong constructor signature (took a Supabase client argument; the real pattern is no args + internal client lookup) and used `throw new Error(...)` instead of the centralized `translateSupabaseError`. Both were caught only after pasting the file. Lesson logged: when adding a new entity to an established codebase, ask for one existing analog file before writing anything.

2. **The placeholder pattern is "satisfy the type system," not "graceful fallback."** Early in the task the placeholder was written to return empty arrays for reads and throw on writes. That was overthinking — the existing placeholders just throw on every method. They exist purely so the container compiles in CI; they never actually run in production. Matching the established convention is more important than inventing a better one.

3. **Adding a new category to a database CHECK constraint requires coordinated changes in four places.** The category id needs to appear in: the TypeScript union type, the CHECK constraint, the icon/label lookup, and the schema validation. This is intentional — three places will throw clear type errors if the fourth is missed, so the wrong category never slips through. A nice example of types as a safety net.

### Why "Phase 4.5" instead of part of Phase 4 or part of Phase 5

This task was deliberately scoped between the two phases because:

- **It depends on Phase 4 being done.** The FAQ page already existed; we were swapping its data source, not building a new page.
- **It unblocks Phase 5 elegantly.** The AI assistant in Phase 5 needs to query FAQ content via the same repository pattern as products and gallery. Having FAQ in the database from day one means the AI integration is one more adapter call, not a special case.
- **It was big enough to deserve its own task.** Cramming it into either neighbor would have inflated their scope and made tracking and review harder.

Naming it "Phase 4.5" rather than INF-066-of-Phase-5 makes the architectural intent visible at a glance: this is bridgework, not new feature work.

---

## 9. Metrics, lessons, and what comes next

### By the numbers (end of Phase 4.5)

- **4 phases + 1 bridge** shipped end-to-end
- **66+ tasks** from the project tracker
- **122 tests** passing (91 integration + 31 unit)
- **Zero production bugs** known at end of Phase 4.5
- **₹0 / month** infrastructure cost
- **5 entity types** now flowing through the hexagonal repository pattern: products, categories, reviews, gallery, FAQ — each one a structurally identical slice
- **Live URL:** [https://infotech-next.vercel.app](https://infotech-next.vercel.app)

### Engineering principles that paid off

1. **Strict types from day one.** TypeScript strict mode caught dozens of would-be runtime bugs at compile time. Worth every minute spent on type-narrowing.
2. **Architecture enforced by tooling, not by trust.** ESLint boundary rules mean even an exhausted developer at midnight can't violate the layering. The tool catches it.
3. **One feature branch per task, every task has a tracker entry.** Slow + deliberate beats fast + chaotic. Every PR has clear scope, clear acceptance criteria, and clear interview-gold engineering insights documented in the commit body.
4. **Free-tier-first.** Designed for a real small business that genuinely can't afford a $50/month tech stack. Forced creative architectural decisions (e.g., choosing pgvector over a dedicated vector DB).
5. **CSS-first when possible.** Native browser features (Pointer Events, View Transitions, `<details>`, scroll-snap) outperform their JS library equivalents and ship zero bytes.
6. **Database holds mutable content; code holds stable presentation.** The Phase 4.5 split — keeping `CATEGORY_META` (icon + label) in code while putting FAQ Q&As in the database — generalized into a clean principle. Apply this any time the question is "should this be in the database?" If a developer needs to change the code anyway when this thing changes, it doesn't belong in the database.

### What didn't go well

1. **Field-name hallucination.** Trying to write database-touching code from memory wasted multiple iteration cycles. Lesson: always read the type definition first.
2. **Adapter-pattern hallucination.** Same lesson at a different layer. The first version of `SupabaseFaqRepository` got the constructor signature, error-handling pattern, and client-lookup pattern all wrong because it was written from "I remember how Supabase adapters usually look" instead of from one of your actual existing adapters. Three corrections later, the final version matched the real codebase pattern. Reusable rule: **when adding a new entity to an established codebase, ask for one existing analog file before writing anything.** This is now non-negotiable.
3. **Brand identity correction mid-Phase-4.** The shop's name and address had been incorrectly captured in early Phase 1 and propagated through many components. Fixed everywhere in Phase 4 but should have been caught earlier with a proper brand-identity document at project start.

### What's next: Phase 5

Phase 5 is the most ambitious phase — building the **agentic AI assistant**:

- A chat interface customers can open from any page
- The assistant has access (via tools) to the full inventory, the gallery, FAQ, and shop hours
- It can recommend products based on customer needs (semantic search via pgvector embeddings)
- It can answer questions in a conversational way, in English or Hindi
- It logs every conversation to the admin transcript viewer (already built in Phase 3) so the owner can review and improve common answers
- It explicitly **never** makes false claims (e.g., it won't invent a product or hours that don't exist)

The Phase 4.5 bridge was the last prerequisite. Every piece of knowledge the AI needs — products, gallery, FAQ — now lives in the database and is queryable through the same repository ports. The AI's "tools" in Phase 5 will be thin wrappers over methods that already exist.

If successful, Phase 5 turns a static brochure-style website into a 24/7 sales associate for a small shop that previously had no online presence at all.

### A note on the journey

This project is being built by a solo developer for a real family business. Every architectural decision balances three competing priorities: **production quality** (this is real code serving real customers), **learning depth** (deep understanding of each layer, not surface-level glue code), and **shipping velocity** (the shop benefits today, not in two years).

The hexagonal architecture, the test coverage, the SEO-first delivery, the bridge-task discipline — none of these were chosen because a tutorial said so. They were chosen because each one pays back over months. And documentation like this one is how that payback becomes visible.

---

## Project links

- **Live site:** [https://infotech-next.vercel.app](https://infotech-next.vercel.app)
- **GitHub:** [github.com/Devam45/infotech-next](https://github.com/Devam45/infotech-next)
- **Developer:** Devam Dixit ([github.com/Devam45](https://github.com/Devam45))
- **Business:** Infotech Systems and Solutions, Dombivli East, Maharashtra

---

_Last updated: end of Phase 4.5 bridge task (June 2026)_
