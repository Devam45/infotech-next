# Feature Branch: `feat/<short-name>`

> **Phase:** _N_ — _Phase Name_
> **Workstream:** _Infra / Backend / Frontend / AI / Content / QA / Ops / Docs_
> **Owner:** _Name_
> **Estimated Effort:** _N_ hours (_N_ tasks)
> **Status:** Not Started

---

## 1. Scope

_What does this branch deliver? 1-3 sentences in plain language. Anyone non-technical should understand the goal._

---

## 2. Tasks in this branch

| Task ID | Title | Priority | Est. Hours | Depends On |
| ------- | ----- | -------- | ---------- | ---------- |
| INF-XXX | ...   | ...      | ...        | ...        |

---

## 3. Files expected to be added or modified

```
path/to/file1.ts
path/to/file2.ts
```

_Update this section during the PR if the actual files diverge._

---

## 4. Upstream dependencies

_List task IDs from other branches that must be Done before work starts here. Write "None" if independent._

---

## 5. Acceptance criteria

- [ ] **INF-XXX**: _specific, testable criterion_
- [ ] **INF-XXX**: _specific, testable criterion_

---

## 6. Tests

- _Unit / integration / E2E / manual / eval — be specific_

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

- _None recorded yet._

---

## 9. Related documentation

- [Project Plan](../05-planning/project-plan.md)
- [Low-Level Design](../03-design/low-level-design.md)
- [Task Tracker](../excel/InfoTech-Next-Tracker.xlsx)
