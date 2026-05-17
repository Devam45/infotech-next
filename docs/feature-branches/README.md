# Feature Branch Documentation

This folder contains a documentation file for every feature branch in the project (68 total).

## Purpose

Each feature branch has a single Markdown file that defines:

1. **Scope** — what the branch delivers, in plain language
2. **Tasks** — the specific task IDs from the tracker that this branch implements
3. **Files touched** — what code is expected to be added or modified
4. **Upstream dependencies** — tasks from other branches that must be Done first
5. **Acceptance criteria** — what defines "done" for this branch
6. **Tests required** — what verification is needed before merging
7. **Merge checklist** — the gate before, during, and after PR review

## How to use this

1. **Before starting a branch:** read its doc. Confirm upstream dependencies are Done.
2. **During work:** if scope changes or files diverge, update the doc in the same PR.
3. **Before opening the PR:** verify every checklist item in §7.
4. **After merge:** mark task statuses Done in the tracker.

## Index by phase


### Phase 1 — Foundation & Infrastructure

- [`feat/container`](./feat-container.md) — Backend · 1 task · ~2.0h
- [`feat/docs-readme`](./feat-docs-readme.md) — Docs · 1 task · ~1.0h
- [`feat/domain-types`](./feat-domain-types.md) — Backend · 2 tasks · ~2.5h
- [`feat/env-validation`](./feat-env-validation.md) — Backend · 1 task · ~1.0h
- [`feat/folder-structure`](./feat-folder-structure.md) — Infra · 3 tasks · ~2.0h
- [`feat/logger`](./feat-logger.md) — Backend · 1 task · ~1.0h
- [`feat/ports`](./feat-ports.md) — Backend · 1 task · ~3.0h
- [`feat/setup-next`](./feat-setup-next.md) — Infra · 2 tasks · ~1.5h
- [`feat/test-setup`](./feat-test-setup.md) — QA · 1 task · ~1.0h

### Phase 2 — Core Backend (Adapters)

- [`feat/adapter-tests`](./feat-adapter-tests.md) — QA · 1 task · ~3.0h
- [`feat/api-health`](./feat-api-health.md) — Backend · 1 task · ~1.0h
- [`feat/auth-supabase`](./feat-auth-supabase.md) — Backend · 1 task · ~2.0h
- [`feat/email-console`](./feat-email-console.md) — Backend · 1 task · ~0.5h
- [`feat/email-resend`](./feat-email-resend.md) — Backend · 1 task · ~1.0h
- [`feat/embedding-gemini`](./feat-embedding-gemini.md) — Backend · 1 task · ~1.0h
- [`feat/llm-gemini`](./feat-llm-gemini.md) — Backend · 1 task · ~4.0h
- [`feat/llm-groq`](./feat-llm-groq.md) — Backend · 1 task · ~3.0h
- [`feat/llm-mock`](./feat-llm-mock.md) — Backend · 1 task · ~1.0h
- [`feat/repo-conversations`](./feat-repo-conversations.md) — Backend · 1 task · ~2.0h
- [`feat/repo-knowledge`](./feat-repo-knowledge.md) — Backend · 1 task · ~2.0h
- [`feat/repo-leads`](./feat-repo-leads.md) — Backend · 1 task · ~2.0h
- [`feat/repo-misc`](./feat-repo-misc.md) — Backend · 1 task · ~2.0h
- [`feat/repo-products`](./feat-repo-products.md) — Backend · 1 task · ~3.0h
- [`feat/repo-tickets`](./feat-repo-tickets.md) — Backend · 1 task · ~2.0h
- [`feat/storage-supabase`](./feat-storage-supabase.md) — Backend · 1 task · ~1.5h
- [`feat/vector-adapter`](./feat-vector-adapter.md) — Backend · 1 task · ~2.0h

### Phase 3 — Admin Dashboard

- [`feat/admin-bulk-stock`](./feat-admin-bulk-stock.md) — Frontend · 1 task · ~2.0h
- [`feat/admin-gallery`](./feat-admin-gallery.md) — Frontend · 1 task · ~2.0h
- [`feat/admin-inbox`](./feat-admin-inbox.md) — Frontend · 1 task · ~4.0h
- [`feat/admin-layout`](./feat-admin-layout.md) — Frontend · 1 task · ~3.0h
- [`feat/admin-login`](./feat-admin-login.md) — Frontend · 1 task · ~2.0h
- [`feat/admin-product-form`](./feat-admin-product-form.md) — Frontend · 1 task · ~4.0h
- [`feat/admin-products-list`](./feat-admin-products-list.md) — Frontend · 1 task · ~3.0h
- [`feat/admin-reviews`](./feat-admin-reviews.md) — Frontend · 1 task · ~1.5h
- [`feat/admin-transcript`](./feat-admin-transcript.md) — Frontend · 1 task · ~1.5h
- [`feat/image-upload`](./feat-image-upload.md) — Frontend · 1 task · ~2.0h

### Phase 4 — Public Site

- [`feat/about-page`](./feat-about-page.md) — Frontend · 1 task · ~1.0h
- [`feat/contact-page`](./feat-contact-page.md) — Frontend · 1 task · ~2.0h
- [`feat/faq-page`](./feat-faq-page.md) — Frontend · 1 task · ~1.0h
- [`feat/gallery-page`](./feat-gallery-page.md) — Frontend · 1 task · ~2.0h
- [`feat/home-page`](./feat-home-page.md) — Frontend · 1 task · ~4.0h
- [`feat/inventory-page`](./feat-inventory-page.md) — Frontend · 1 task · ~4.0h
- [`feat/privacy-page`](./feat-privacy-page.md) — Frontend · 1 task · ~1.0h
- [`feat/product-detail`](./feat-product-detail.md) — Frontend · 1 task · ~2.5h
- [`feat/public-layout`](./feat-public-layout.md) — Frontend · 1 task · ~2.0h
- [`feat/seo`](./feat-seo.md) — Frontend · 1 task · ~1.5h

### Phase 5 — RAG & Knowledge Base

- [`feat/kb-content-en`](./feat-kb-content-en.md) — Content · 1 task · ~6.0h
- [`feat/kb-content-hi`](./feat-kb-content-hi.md) — Content · 1 task · ~4.0h
- [`feat/kb-eval`](./feat-kb-eval.md) — QA · 1 task · ~2.0h
- [`feat/kb-ingestion`](./feat-kb-ingestion.md) — AI · 1 task · ~3.0h

### Phase 6 — Agent & Chatbot

- [`feat/agent-dispatcher`](./feat-agent-dispatcher.md) — AI · 1 task · ~2.0h
- [`feat/agent-evals`](./feat-agent-evals.md) — QA · 1 task · ~4.0h
- [`feat/agent-language`](./feat-agent-language.md) — AI · 1 task · ~0.5h
- [`feat/agent-orchestrator`](./feat-agent-orchestrator.md) — AI · 1 task · ~6.0h
- [`feat/agent-prompt`](./feat-agent-prompt.md) — AI · 1 task · ~3.0h
- [`feat/agent-tools`](./feat-agent-tools.md) — AI · 1 task · ~1.5h
- [`feat/api-chat`](./feat-api-chat.md) — Backend · 1 task · ~3.0h
- [`feat/chat-session`](./feat-chat-session.md) — Frontend · 1 task · ~1.0h
- [`feat/chat-widget`](./feat-chat-widget.md) — Frontend · 1 task · ~4.0h
- [`feat/rate-limit`](./feat-rate-limit.md) — Backend · 1 task · ~1.5h

### Phase 7 — Polish & Multilingual

- [`feat/a11y-audit`](./feat-a11y-audit.md) — QA · 1 task · ~2.0h
- [`feat/error-pages`](./feat-error-pages.md) — Frontend · 1 task · ~0.5h
- [`feat/i18n-extract`](./feat-i18n-extract.md) — Frontend · 1 task · ~3.0h
- [`feat/i18n-hindi`](./feat-i18n-hindi.md) — Content · 1 task · ~2.0h
- [`feat/lighthouse-pass`](./feat-lighthouse-pass.md) — QA · 1 task · ~2.0h
- [`feat/skeletons`](./feat-skeletons.md) — Frontend · 1 task · ~2.0h
- [`feat/whatsapp-deeplinks`](./feat-whatsapp-deeplinks.md) — Frontend · 1 task · ~1.0h

### Phase 8 — Testing & Handover

- [`feat/handover-doc`](./feat-handover-doc.md) — Docs · 1 task · ~1.0h

## Template

Every doc follows the same structure. See [TEMPLATE.md](./TEMPLATE.md) for the blank version.
