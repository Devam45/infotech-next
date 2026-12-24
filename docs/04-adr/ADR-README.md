# Architecture Decision Records (ADRs)

> Each ADR captures a single significant architectural decision: the context, the choice, the alternatives considered, and the consequences. They are immutable once accepted — superseded by new ADRs if revised.

| ADR                                                     | Title                                                    | Status                |
| ------------------------------------------------------- | -------------------------------------------------------- | --------------------- |
| [ADR-001](./ADR-001-hexagonal-architecture.md)          | Use hexagonal architecture with port and adapter pattern | Accepted              |
| [ADR-002](./ADR-002-nextjs-monolith.md)                 | Single Next.js application (no separate backend)         | Accepted              |
| [ADR-003](./ADR-003-primary-llm-gemini.md)              | Use Gemini 2.0 Flash as primary LLM with Groq fallback   | Accepted              |
| [ADR-004](./ADR-004-supabase-data-platform.md)          | Use Supabase for Postgres + pgvector + Auth + Storage    | Accepted              |
| [ADR-005](./ADR-005-embedding-strategy.md)              | Use 768-dim embeddings with provider abstraction         | Accepted              |
| [ADR-006](./ADR-006-no-online-payments.md)              | No online payments / checkout in v1                      | Accepted              |
| [ADR-007](./ADR-007-no-exact-prices-public.md)          | Show price ranges, not exact prices, publicly            | Accepted              |
| [ADR-008](./ADR-008-rag-over-finetuning.md)             | Use RAG, not fine-tuning, for shop-specific knowledge    | Accepted              |
| [ADR-009](./ADR-009-multilingual-strategy.md)           | English + Hindi in v1; English-primary knowledge base    | Accepted              |
| [ADR-010](./ADR-010-function-calling-pattern.md)        | Use native function calling with strict tool contracts   | Accepted              |
| [ADR-011](./ADR-011-observability.md)                   | OpenTelemetry + Langfuse + first-party KPIs              | Accepted              |
| [ADR-012](./ADR-012-owner-copilot-human-in-the-loop.md) | Owner copilot: proposals, human approval, audit log      | Accepted              |
| [ADR-013](./ADR-013-multi-agent-experiment.md)          | Multi-agent as a measured experiment (A/B)               | Accepted (experiment) |
| [ADR-014](./ADR-014-data-protection.md)                 | Data protection in the database (DPDP Act 2023)          | Accepted              |
| [ADR-015](./ADR-015-ai-governance.md)                   | AI governance: versioned changes, gates, kill switch     | Accepted              |
| [ADR-016](./ADR-016-workshop-assistant.md)              | Workshop assistant: shop memory, evidence-cited answers  | Accepted              |
| [ADR-017](./ADR-017-public-mcp-server.md)               | A public, read-only MCP server                           | Accepted              |

## ADR Template

```markdown
# ADR-NNN: <Short Title>

**Status:** Proposed | Accepted | Superseded by ADR-XXX
**Date:** YYYY-MM-DD
**Deciders:** <names>

## Context

What is the situation? What constraints exist?

## Decision

What did we choose?

## Alternatives Considered

- Option A — pros / cons / why rejected
- Option B — pros / cons / why rejected

## Consequences

- Positive
- Negative
- Risks and mitigations

## Notes

Anything else worth recording.
```
