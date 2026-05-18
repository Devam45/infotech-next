# Feature Branch: `feat/setup-next`

> **Phase:** 1 — Foundation & Infrastructure
> **Workstream:** Infra
> **Owner:** You
> **Estimated Effort:** 1.5 hours (2 tasks)
> **Status:** Not Started

---

## 1. Scope

This branch delivers **2 tasks** related to infra work in Phase 1 (Foundation & Infrastructure).

See the task list below for the full breakdown (2 tasks under this branch).

---

## 2. Tasks in this branch

| Task ID | Title                                    | Priority | Est. Hours | Depends On |
| ------- | ---------------------------------------- | -------- | ---------- | ---------- |
| INF-014 | Init Next.js 14 project with TS+Tailwind | Critical | 1          | INF-011    |
| INF-015 | Install shadcn/ui and configure          | High     | 0.5        | INF-014    |

---

## 3. Files expected to be added or modified

```
package.json, tsconfig.json, next.config.js, tailwind.config.ts, app/layout.tsx, app/page.tsx
```

_Update this section during the PR if the actual files diverge._

---

## 4. Upstream dependencies

This branch requires the following tasks (from other branches) to be **Done** before work can begin:

INF-011

---

## 5. Acceptance criteria

The branch is ready to merge only when **all** of the following pass:

- [ ] **INF-014**: Hello world renders locally
- [ ] **INF-015**: shadcn working

---

## 6. Tests

The following testing is required for this branch:

- pnpm dev shows page (INF-014)
- Button component renders (INF-015)

---

## 7. Merge checklist

Before opening the PR:

- [ ] All tasks in this branch are marked **Done** in the task tracker
- [ ] `pnpm lint` passes
- [ ] `pnpm typecheck` passes
- [ ] `pnpm test` passes (relevant suites)
- [ ] Code follows the boundary rules in `docs/03-design/low-level-design.md` §1
- [ ] No vendor SDK imports outside `src/adapters/`
- [ ] No secrets, API keys, or PII in committed code or logs
- [ ] Manual smoke test on local dev server
- [ ] PR description references all task IDs from this branch

Before merging the PR:

- [ ] CI green (lint, typecheck, tests, build)
- [ ] At least one self-review pass on the diff
- [ ] No unresolved review comments
- [ ] Branch is up-to-date with `main` (rebased, not merged)

After merging:

- [ ] Task tracker statuses updated to **Done**
- [ ] **Actual End Date** and **Actual Hours** filled in for each task
- [ ] Local feature branch deleted
- [ ] Vercel deployment verified (if user-facing)

---

## 8. Risks and notes

_Add any risks, blockers, or notes specific to this branch here._

- _None recorded yet._

---

## 9. Related documentation

- [Project Plan](../05-planning/project-plan.md) — Phase 1 section
- [Low-Level Design](../03-design/low-level-design.md) — module structure
- [Coding Standards](../excel/InfoTech-Next-Tracker.xlsx) — Coding Standards sheet
- [Git Practices](../excel/InfoTech-Next-Tracker.xlsx) — Git Practices sheet
