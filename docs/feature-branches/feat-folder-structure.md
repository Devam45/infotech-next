# Feature Branch: `feat/folder-structure`

> **Phase:** 1 — Foundation & Infrastructure
> **Workstream:** Infra
> **Owner:** You
> **Estimated Effort:** 2.0 hours (3 tasks)
> **Status:** Not Started

---

## 1. Scope

This branch delivers **3 tasks** related to infra work in Phase 1 (Foundation & Infrastructure).

See the task list below for the full breakdown (3 tasks under this branch).

---

## 2. Tasks in this branch

| Task ID | Title                                       | Priority | Est. Hours | Depends On |
| ------- | ------------------------------------------- | -------- | ---------- | ---------- |
| INF-016 | Create folder structure per LLD             | Critical | 0.5        | INF-014    |
| INF-017 | Configure ESLint with import boundary rules | High     | 1          | INF-016    |
| INF-018 | Setup Prettier and Husky pre-commit         | Medium   | 0.5        | INF-017    |

---

## 3. Files expected to be added or modified

```
src/core/, src/ports/, src/adapters/, src/infrastructure/, .eslintrc.json (no-restricted-imports rule)
```

_Update this section during the PR if the actual files diverge._

---

## 4. Upstream dependencies

This branch requires the following tasks (from other branches) to be **Done** before work can begin:

INF-014

---

## 5. Acceptance criteria

The branch is ready to merge only when **all** of the following pass:

- [ ] **INF-016**: Structure matches LLD §1
- [ ] **INF-017**: Boundary rule active
- [ ] **INF-018**: Hooks installed

---

## 6. Tests

The following testing is required for this branch:

- Folders exist (INF-016)
- Lint fails on bad import (INF-017)
- Pre-commit blocks bad code (INF-018)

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
