# chore/align-tool-names

**Status:** In Progress  
**Owner:** Devam  
**Scope:** Rename agent tool names from camelCase to snake_case to match the agent-design spec  
**Related tasks:** Pre-INF-073 cleanup (no tracker row — chore, not a feature)

## Why

The agent-design spec (`agent-design.md`) and the project tracker both specify four agent tool names in snake_case:

- `query_knowledge`
- `search_inventory`
- `create_lead`
- `create_ticket`

INF-071 and INF-072 shipped with these tools using camelCase identifiers (`searchKnowledge`, `searchProducts`, `captureLead`, `createTicket`). This was an oversight during initial implementation — the spec was not consulted at write-time.

INF-073 builds the tool dispatcher whose method names mirror the tool names. Renaming now (4 files, ~30 lines) is meaningfully cheaper than renaming after INF-073, INF-075, and INF-076 also encode the camelCase variants.

## Scope

Touches four files:

| File                                   | What changes                                                                            |
| -------------------------------------- | --------------------------------------------------------------------------------------- |
| `src/core/agent/system-prompt.ts`      | All tool name references in prompt body (17 occurrences)                                |
| `src/core/agent/system-prompt.test.ts` | The "documents all four expected tools" test array                                      |
| `src/core/agent/tool-schemas.ts`       | Tool registry keys, exported tool variable names, schema variable names, error messages |
| `src/core/agent/tool-schemas.test.ts`  | Per-tool `describe` blocks, registry-shape test                                         |

No new behavior. No new tests. Purely a rename + spec-alignment.

## Naming choice

Tool names (strings exposed to Gemini) are **snake_case** to match the spec:

- `query_knowledge`, `search_inventory`, `create_lead`, `create_ticket`

TypeScript identifiers (variable names) follow the codebase's standard **camelCase / PascalCase** rules:

- `queryKnowledgeTool`, `searchInventoryTool`, `createLeadTool`, `createTicketTool`
- `QueryKnowledgeParamsSchema`, `SearchInventoryParamsSchema`, etc.

This dual convention is intentional: spec compliance for the tool-name strings (which Gemini sees), JS-idiomatic naming for the variables (which the code sees).

## Acceptance

- [ ] `pnpm typecheck` clean
- [ ] `pnpm test src/core/agent/` shows 65 passing (22 system-prompt + 43 tool-schemas)
- [ ] `pnpm lint` clean
- [ ] No occurrences of `searchKnowledge`, `searchProducts`, `captureLead`, or `createTicket` remain in `src/core/agent/`
- [ ] `agentTools` registry has exactly the four snake_case keys

## Out of scope

- No dispatcher implementation (that's INF-073)
- No changes to other parts of the codebase (e.g., container, API routes)
- No new test cases
