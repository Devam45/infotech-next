# Feature Branch: `feat/agent-orchestrator`

> **Phase:** 6 — Agent & Chatbot
> **Workstream:** AI
> **Owner:** You
> **Estimated Effort:** 6.0 hours (1 task)
> **Status:** Not Started

---

## 1. Scope

This branch delivers **1 task** related to ai work in Phase 6 (Agent & Chatbot).

LLM call -> tool dispatch -> LLM with max 4 hops; fallback.

---

## 2. Tasks in this branch

| Task ID | Title                    | Priority | Est. Hours | Depends On                      |
| ------- | ------------------------ | -------- | ---------- | ------------------------------- |
| INF-075 | AgentOrchestrator (loop) | Critical | 6          | INF-036,INF-038,INF-073,INF-074 |

---

## 3. Files expected to be added or modified

```
src/core/agent/AgentOrchestrator.ts
```

_Update this section during the PR if the actual files diverge._

---

## 4. Upstream dependencies

This branch requires the following tasks (from other branches) to be **Done** before work can begin:

INF-036, INF-038, INF-073, INF-074

---

## 5. Acceptance criteria

The branch is ready to merge only when **all** of the following pass:

- [ ] **INF-075**: Fallback triggers on 429

---

## 6. Tests

The following testing is required for this branch:

- Eval suite passes (INF-075)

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

- [Project Plan](../05-planning/project-plan.md) — Phase 6 section
- [Low-Level Design](../03-design/low-level-design.md) — module structure
- [Coding Standards](../excel/InfoTech-Next-Tracker.xlsx) — Coding Standards sheet
- [Git Practices](../excel/InfoTech-Next-Tracker.xlsx) — Git Practices sheet
