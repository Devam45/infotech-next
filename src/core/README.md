# Core (Business Logic)

This folder contains the **business logic** of InfoTech-Next.

## Strict rules

1. **NO vendor SDK imports.** Never import `@google/generative-ai`, `@supabase/supabase-js`, `resend`, etc. here. Use the interfaces in `src/ports/` instead.
2. **NO Next.js or React imports.** This code must run in any Node.js context — including unit tests without a browser.
3. **NO imports from `src/adapters/`.** That dependency direction would defeat hexagonal architecture.

## Allowed imports

- `@/ports/*` — interface definitions
- `@/lib/*` — generic utilities (cn, formatters)
- `@/core/*` — sibling business logic

## Subfolders

- `agent/` — AgentOrchestrator, system prompts, tool definitions
- `domain/` — Domain types (Product, Lead, Ticket), domain rules
- `services/` — Application services (InventoryService, LeadService)
- `errors/` — the DomainError hierarchy (shared vocabulary for all layers)
