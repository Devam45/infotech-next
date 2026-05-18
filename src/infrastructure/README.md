# Infrastructure

This folder contains **cross-cutting concerns** that wire the application together.

## Files

- `container.ts` — Dependency injection container. Constructs the right adapters based on environment variables.
- `env.ts` — Validates `process.env` using Zod. Fails fast on startup if any required variable is missing.
- `logger.ts` — Structured logging utility (info/warn/error with structured context).
- `factories/` — Per-port factory functions consumed by the container.

## Rules

- Allowed imports: `@/core/*`, `@/ports/*`, `@/adapters/*`, `@/lib/*`, vendor SDKs.
- This is the **only** layer outside `adapters/` allowed to read `process.env`.
