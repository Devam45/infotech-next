# ADR-001: Use Hexagonal Architecture with Port and Adapter Pattern

**Status:** Accepted
**Date:** 2026-05
**Deciders:** Engineering Lead

## Context

The project requires **zero vendor lock-in** as an explicit constraint. Multiple external services are needed: an LLM (free-tier sensitive), a database, vector store, email delivery, file storage, auth, and hosting. Free tier terms and quality of these services change frequently. A naïve implementation that imports vendor SDKs directly into business logic would couple the application tightly to whoever was selected on day one.

This is also a portfolio project intended to demonstrate senior-level engineering thinking.

## Decision

We will use **hexagonal architecture** (a.k.a. ports and adapters):

- Business logic lives in a `core/` layer that depends only on **interface definitions** (ports) in `ports/`.
- Concrete vendor implementations live in `adapters/<concern>/<vendor>/`.
- A `container.ts` factory wires adapters at startup based on environment variables.
- Tests inject mock adapters; no real vendor calls in CI.

## Alternatives Considered

1. **Direct vendor SDK usage throughout the codebase**
   Pros: less initial code, faster prototyping
   Cons: any swap (e.g., Gemini → Anthropic) becomes a project-wide refactor; tests require real API keys or heavy mocking; portfolio value diminished
   Rejected: directly violates the no-lock-in constraint.

2. **Service wrappers without strict interfaces** (e.g., a `geminiService.ts` file that exports functions, used directly)
   Pros: lighter than full hexagonal
   Cons: the abstraction is implicit and easy to violate over time; harder to test
   Rejected: insufficient for the stated goal.

3. **Strict clean architecture with use-cases, entities, and DTOs everywhere**
   Pros: textbook-correct
   Cons: significantly more boilerplate for a project of this scope; ROI doesn't justify it
   Rejected: too heavyweight; hexagonal gets us 80% of the benefit with 30% of the cost.

## Consequences

**Positive**

- Provider swaps are local changes (one file + env var)
- Business logic is independently testable
- Architecture clearly demonstrates senior-level pattern knowledge
- Forces clean separation of concerns

**Negative**

- ~15% more files and interfaces upfront
- Some indirection when reading code (must follow interface → adapter)
- Risk of leaky abstractions if interfaces are designed poorly

**Mitigation**

- Each port interface is reviewed against at least two potential adapter implementations to ensure it doesn't accidentally leak vendor specifics
- A linter rule (or code review checklist) bans vendor SDK imports outside `adapters/`

## Notes

See `docs/03-design/provider-abstraction.md` for the full set of port interfaces and adapter mapping.
