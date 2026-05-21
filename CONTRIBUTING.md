# Contributing to InfoTech-Next

This guide gets a fresh developer from zero to a running dev server, and documents the conventions used throughout the project.

> **Goal:** a new developer should be able to bootstrap the project in under 30 minutes.

---

## 1. Prerequisites

| Tool    | Version    | Install               |
| ------- | ---------- | --------------------- |
| Node.js | ≥ 20       | https://nodejs.org    |
| pnpm    | ≥ 9        | `npm install -g pnpm` |
| Git     | any recent | https://git-scm.com   |

Verify:

```bash
node --version   # v20+
pnpm --version   # 9+
git --version
```

---

## 2. Clone & install

```bash
git clone https://github.com/Devam45/infotech-next.git
cd infotech-next
pnpm install
```

`pnpm install` also sets up Husky git hooks automatically (via the `prepare` script).

> **pnpm build-script prompt:** pnpm 10+ asks whether to run dependencies' install scripts (a supply-chain safety feature). For this project, decline — press Enter with nothing selected, then `N`.

---

## 3. Environment variables

Copy the template and fill in real values:

```bash
cp .env.example .env.local
```

`.env.local` is gitignored — **never commit it.**

### Required variables

| Variable                        | Public?   | Where to get it                                                                                                                                                                   |
| ------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | ✅ public | Supabase → Project Settings → API → Project URL                                                                                                                                   |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ public | Supabase → Project Settings → API → anon/public key                                                                                                                               |
| `SUPABASE_SERVICE_ROLE_KEY`     | ❌ secret | Supabase → Project Settings → API → service_role key                                                                                                                              |
| `GEMINI_API_KEY`                | ❌ secret | https://aistudio.google.com/apikey                                                                                                                                                |
| `GROQ_API_KEY`                  | ❌ secret | https://console.groq.com/keys                                                                                                                                                     |
| `RESEND_API_KEY`                | ❌ secret | https://resend.com/api-keys                                                                                                                                                       |
| `OWNER_EMAIL`                   | ❌ secret | The email that receives lead/ticket notifications. **In dev, use the email you registered with Resend** — its free tier only delivers to that address until a domain is verified. |
| `LLM_PROVIDER`                  | optional  | `gemini` or `groq`. Defaults to `groq` in dev, `gemini` in prod.                                                                                                                  |

> **The `NEXT_PUBLIC_` rule (security-critical):** Any variable prefixed `NEXT_PUBLIC_` is bundled into the browser JavaScript and is publicly visible. Only genuinely public values may use it. Secrets (API keys, service-role key) must **never** have that prefix.

The app validates all env vars at startup via `src/infrastructure/env.ts`. If anything is missing or malformed, it fails fast with a clear message listing what's wrong.

---

## 4. Run it

```bash
pnpm dev          # http://localhost:3000
```

You should see the InfoTech-Next homepage with styled buttons.

---

## 5. Quality checks (run before every PR)

```bash
pnpm lint         # architecture boundaries + code quality
pnpm typecheck    # TypeScript
pnpm test         # unit tests
pnpm build        # production build
```

All four must pass.

---

## 6. Architecture rules (enforced by ESLint)

The codebase is **hexagonal** (ports & adapters). These import boundaries are enforced by `no-restricted-imports` in `.eslintrc.json` — violations fail `pnpm lint` and the pre-commit hook:

| Layer             | May import                    | May NOT import                           |
| ----------------- | ----------------------------- | ---------------------------------------- |
| `core/`           | `ports/`, `lib/`, `core/`     | vendor SDKs, `adapters/`, Next.js, React |
| `ports/`          | `lib/`, `ports/`              | everything else (pure interfaces)        |
| `adapters/`       | `ports/`, `lib/`, vendor SDKs | `core/`                                  |
| `infrastructure/` | everything                    | —                                        |
| `lib/`            | `lib/` only                   | every other layer (it's a leaf)          |

**Practical rule:** if you're integrating a vendor (Gemini, Supabase, etc.), the SDK import belongs in `adapters/` only. Business logic talks to the matching `ports/` interface.

---

## 7. Git workflow

We use **one feature branch per task group**, tracked in `docs/excel/InfoTech-Next-Tracker.xlsx`.

```bash
# 1. Branch from up-to-date main (branch name comes from the tracker)
git checkout main
git pull
git checkout -b feat/<task-name>

# 2. Work, committing in logical chunks (Conventional Commits)
git add .
git commit -m "feat(scope): what changed"

# 3. Push and open a PR
git push -u origin feat/<task-name>

# 4. After review: Squash and merge on GitHub, delete the branch

# 5. Sync local
git checkout main
git pull
git branch -d feat/<task-name>
```

### Commit message convention (Conventional Commits)

```
<type>(<scope>): <summary>

<body — what & why>

Closes: INF-XXX
```

Types: `feat`, `fix`, `docs`, `chore`, `test`, `refactor`, `style`, `perf`.

### Pre-commit hook

Husky runs `lint-staged` on commit: ESLint + Prettier on staged `.ts/.tsx`, Prettier on other files. A commit that violates architecture boundaries is **rejected**. Tests are _not_ in the hook (kept fast) — run `pnpm test` manually and rely on CI.

---

## 8. Project conventions

- **Validation:** every entity has a Zod schema in `src/core/domain/`. Validate untrusted input (API bodies, form data, LLM tool args) with `Schema.parse()`.
- **Errors:** throw `DomainError` subclasses (`NotFoundError`, `ValidationError`, …) from `src/core/errors/`. Each carries an HTTP `statusCode`.
- **Logging:** use `logger` from `src/lib/logger.ts` — structured, with secret redaction. Never `console.log` directly in app code.
- **Dependencies:** access ports via the container (`src/infrastructure/container.ts`), never by constructing adapters directly.
- **Formatting:** Prettier (100-char width, double quotes, trailing commas). Format-on-save is configured in `.vscode/settings.json`.

---

## 9. Troubleshooting

| Symptom                              | Fix                                                                        |
| ------------------------------------ | -------------------------------------------------------------------------- |
| `pnpm dev` fails with env error      | Fill missing keys in `.env.local` (the error lists them)                   |
| Lint error "import is restricted"    | You imported across a forbidden boundary — use the matching port interface |
| Pre-commit blocks a commit           | Fix the reported lint/format issue; don't bypass with `--no-verify`        |
| Prettier wants to reformat lockfiles | They're in `.prettierignore` — pull latest if you still see this           |
| Vitest can't resolve `@/...`         | Ensure `vitest.config.ts` has the `@` → `src` alias                        |

---

Thanks for contributing! 🚀
