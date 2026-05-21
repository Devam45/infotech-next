# Phase 1 Build Summary

A complete record of everything built in Phase 1 (the foundation): tasks, installs, commands, and lessons learned. Use this to understand what exists and why.

---

## Tasks completed (16 of 16) ✅

| ID      | Task                              | Branch                | PR  |
| ------- | --------------------------------- | --------------------- | --- |
| INF-012 | Supabase project (Mumbai, RLS on) | —                     | —   |
| INF-013 | API keys (Gemini, Groq, Resend)   | —                     | —   |
| INF-014 | Next.js 14 + TS + Tailwind        | feat/setup-next       | #1  |
| INF-015 | shadcn/ui + Button                | feat/setup-next       | #1  |
| INF-016 | Hexagonal folder structure        | feat/folder-structure | #2  |
| INF-017 | ESLint boundary rules             | feat/folder-structure | #2  |
| INF-018 | Prettier + Husky pre-commit       | feat/folder-structure | #2  |
| INF-019 | Vercel deploy + auto-deploy       | (direct)              | —   |
| INF-020 | 7 port interfaces                 | feat/ports            | #3  |
| INF-021 | Domain types + Zod schemas        | feat/domain-types     | #4  |
| INF-022 | DomainError hierarchy             | feat/domain-types     | #4  |
| INF-023 | env.ts with Zod validation        | feat/env-validation   | #5  |
| INF-024 | DI container + placeholders       | feat/container        | #6  |
| INF-025 | Structured logger                 | feat/logger           | #7  |
| INF-026 | Vitest + first tests              | feat/test-setup       | #8  |
| INF-027 | README + CONTRIBUTING             | feat/docs-readme      | #9  |

---

## Everything installed (in order)

```bash
# INF-014/015 — scaffolding (via create-next-app + shadcn)
pnpm dlx create-next-app@14    # Next.js, TS, Tailwind, ESLint, App Router, src/
pnpm dlx shadcn@latest init    # shadcn/ui
pnpm dlx shadcn@latest add button

# INF-015 — Tailwind v3 fix (shadcn@4 emitted v4 syntax)
pnpm add -D tailwindcss-animate
pnpm remove tw-animate-css

# INF-018 — formatting & hooks
pnpm add -D prettier prettier-plugin-tailwindcss
pnpm add -D husky lint-staged
pnpm exec husky init

# INF-021 — validation
pnpm add zod

# INF-026 — testing
pnpm add -D vitest
```

> Throughout: when pnpm prompts to approve dependency build scripts, decline (Enter, then `N`).

---

## Key files created in Phase 1

```
.env.example                              # env var template (INF-023)
.eslintrc.json                            # boundary rules (INF-017)
.prettierrc.json / .prettierignore        # formatting (INF-018)
.husky/pre-commit                         # lint-staged hook (INF-018)
.vscode/settings.json                     # format-on-save (INF-018)
vitest.config.ts                          # test config (INF-026)
tailwind.config.ts                        # shadcn tokens + Inter font (INF-015)

src/ports/                                # 7 interfaces + types.ts (INF-020)
  IEmailProvider, IStorageProvider, IAuthProvider,
  IEmbeddingProvider, IVectorStore, ILlmProvider, IRepository
src/core/domain/                          # 9 Zod entity schemas (INF-021)
src/core/errors/                          # DomainError hierarchy (INF-022)
src/infrastructure/env.ts                 # env validation (INF-023)
src/infrastructure/container.ts           # DI composition root (INF-024)
src/infrastructure/factories/placeholders.ts  # stub adapters (INF-024)
src/lib/logger.ts                         # structured logger (INF-025)
*.test.ts                                 # Vitest tests (INF-026)
```

---

## Daily-driver commands

```bash
pnpm dev            # dev server
pnpm build          # production build
pnpm lint           # boundary + quality lint
pnpm typecheck      # tsc --noEmit
pnpm test           # run tests once
pnpm test:watch     # tests in watch mode
pnpm format         # prettier write
```

---

## Architecture in one paragraph

Hexagonal (ports & adapters). `core/` business logic depends only on `ports/` interfaces. `adapters/` implement those interfaces with vendor SDKs. `infrastructure/container.ts` is the single composition root that wires adapters to ports. ESLint enforces the boundaries so violations can't compile/commit. Currently adapters are placeholders (throw "not implemented"); Phase 2 replaces them with real Gemini/Supabase/Resend implementations — with zero changes to business logic.

---

## Lessons learned (war stories)

1. **Windows folder-nesting** — a case-only rename created infinite `InfoTech-Next\InfoTech-Next\...`. Fixed by re-cloning. Use two-step renames through an intermediate name on Windows.
2. **shadcn@4 vs Tailwind v3** — the CLI emitted Tailwind v4 syntax (`@import "tw-animate-css"`). Manually rewrote `globals.css` with HSL tokens in `@layer base`.
3. **Geist font** — shadcn injected `Geist` (Next 15+ only); swapped to `Inter` for Next 14.
4. **ESLint legacy config** — multiple `overrides` matching the same files REPLACE rather than merge. Consolidated to one override per layer; used `paths` for exact vendor names, `patterns` for alias globs. Switched from `next lint` to direct `eslint`.
5. **`git reset --hard`** — wiped uncommitted Prettier reformat. Always `git status` before `--hard`; commit checkpoints first.
6. **Windows clipboard mangling** — large pastes corrupted a `.ts` file (parsing error). Fixed with PowerShell here-string `@'…'@ | Set-Content -Encoding utf8`.
7. **Ports importing core** — ESLint caught a real boundary violation when `IRepository` imported entity types from `core/`. Moved types to `ports/types.ts` (types are part of the port contract).
8. **Extending Error in TS** — needed `Object.setPrototypeOf(this, new.target.prototype)` for `instanceof` to work after downleveling.
9. **Office lock files** — `~$*.xlsx` snuck into git; added to `.gitignore`, removed with `git rm --cached`.

---

## What's next: Phase 2

Replace the placeholder adapters with real implementations, one port at a time:

- GeminiLlmAdapter / GroqLlmAdapter → `ILlmProvider`
- GeminiEmbeddingAdapter → `IEmbeddingProvider`
- SupabaseVectorAdapter → `IVectorStore`
- Supabase repositories → `IRepository` (×9)
- ResendEmailAdapter / ConsoleEmailAdapter → `IEmailProvider`
- SupabaseStorageAdapter → `IStorageProvider`
- SupabaseAuthAdapter → `IAuthProvider`

Each is a drop-in: implement the interface, swap the factory in `container.ts`, done.
