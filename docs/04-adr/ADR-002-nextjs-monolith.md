# ADR-002: Single Next.js Application (No Separate Backend)

**Status:** Accepted
**Date:** 2026-05

## Context

The system needs a frontend (public site + admin dashboard) and a backend (API routes, agent orchestration, DB access). Two main paths exist:

1. **Monolithic Next.js app** — frontend and API routes in one codebase, one deployment
2. **Separate frontend (React/Next/Vite) + backend (FastAPI/Express/NestJS)** — two codebases, two deployments

## Decision

Build as a **single Next.js 14 application using the App Router**, with API routes co-located. Deploy as one unit.

## Alternatives Considered

1. **Next.js + separate FastAPI backend**
   Pros: clean separation, backend can use Python's mature AI/ML ecosystem
   Cons: two deploys, two repos to maintain, CORS configuration, more infra surface area, two free tier limits to manage
   Rejected: for a single-developer project at this scale, the operational overhead outweighs the benefits.

2. **Next.js + separate Express backend on Railway/Render**
   Pros: traditional separation, slightly easier to migrate backend later
   Cons: same downsides as #1 with less of the AI/ML upside
   Rejected: no advantage over monolith for this use case.

3. **Astro + serverless functions**
   Pros: faster public site
   Cons: less mature for interactive admin apps; smaller ecosystem
   Rejected: marginal benefits, ecosystem cost.

## Consequences

**Positive**

- Single deployment target; faster iteration
- Shared types between frontend and API (TypeScript end-to-end)
- One CI pipeline, one env config
- Next.js Edge runtime supports streaming responses for the chat endpoint
- Free hosting tiers (Vercel, Cloudflare Pages) handle this exact shape natively

**Negative**

- If the backend ever needs Python-specific libraries (e.g., heavy LangChain/LlamaIndex use), we'd need to extract it
- Single point of failure for both frontend and API

**Mitigation**

- All business logic is in `src/core/` and contains no Next.js imports, so extraction to a standalone Node service is straightforward if needed.
- The hexagonal architecture (ADR-001) keeps this future option open.

## Notes

The project remains deployable to any Node 20+ host (Vercel, Cloudflare Pages, Railway, Render, Fly.io, self-hosted) because Next.js standalone builds are portable.
