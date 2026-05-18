# ADR-004: Use Supabase for Postgres + pgvector + Auth + Storage

**Status:** Accepted
**Date:** 2026-05

## Context

The project needs:

- Relational database (products, leads, tickets, etc.)
- Vector store for semantic search and RAG
- Authentication (single owner login for admin)
- File storage (product images, repair gallery)

These can be acquired as four separate services or consolidated into one platform.

## Decision

Use **Supabase** for all four needs in v1:

- Postgres (managed, free tier: 500 MB database, 50K monthly active users)
- pgvector extension (already supported on Supabase) for embeddings
- Supabase Auth for owner login
- Supabase Storage for images (1 GB free)

All access goes through `IRepository`, `IVectorStore`, `IAuthProvider`, and `IStorageProvider` ports per ADR-001 — Supabase is the v1 adapter, not a dependency.

## Alternatives Considered

1. **Neon (Postgres) + Pinecone (vectors) + Clerk (auth) + Cloudflare R2 (storage)**
   Pros: best-of-breed each; each has good free tier
   Cons: four separate accounts, four SDKs, four sets of credentials, more network hops, harder local dev
   Rejected: complexity not justified at this scale.

2. **MongoDB Atlas with vector search**
   Pros: vector search built in, one platform
   Cons: document model is awkward for the relational shape of this domain (foreign keys, joins); Indian developers more familiar with Postgres
   Rejected: relational fit is better.

3. **Firebase (Firestore + Auth + Storage)**
   Pros: integrated, generous free tier
   Cons: NoSQL doesn't fit relational data well; vector search support weaker than pgvector; Google lock-in is stronger than Supabase's
   Rejected: data model mismatch.

4. **Self-hosted Postgres on a VPS**
   Pros: full control, predictable costs
   Cons: violates zero-cost constraint (VPS costs money); requires backup/security/upgrade work
   Rejected: cost and ops overhead.

## Consequences

**Positive**

- One platform, one dashboard, one set of credentials for v1
- pgvector is performant and well-understood
- Postgres skills transfer to any future hosting choice
- Free tier comfortably covers the project's scale
- Mumbai region available for data residency
- Open source — can self-host the entire Supabase stack if needed

**Negative**

- Free tier database pauses after 7 days of no API calls (mitigated by keepalive ping)
- Free tier has limits on edge function invocations, bandwidth
- Migrating off Supabase requires four adapter swaps (offset by the abstraction itself)
- Storage in Supabase has egress limits that could matter if traffic grows

**Mitigation**

- Cron-job.org ping every 6 days to keep DB warm (free)
- Monitor free tier usage monthly
- Architecture allows migrating storage and auth independently if those become bottlenecks first
- Use Cloudflare in front of Supabase Storage for cached image delivery (future optimization)

## Notes

The Supabase service-role key is used server-side only (never sent to client) and bypasses RLS — this is required for inserting leads/tickets from anonymous sessions while keeping public data otherwise read-only. The `anon` key is used for public reads.
