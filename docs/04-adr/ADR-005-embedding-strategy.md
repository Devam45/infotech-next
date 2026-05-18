# ADR-005: 768-Dim Embeddings with Provider Abstraction (and Migration Plan)

**Status:** Accepted
**Date:** 2026-05

## Context

Embedding vector dimensions are a hardcoded schema decision. Different providers produce different dimensions:

| Provider / Model                               | Dimensions |
| ---------------------------------------------- | ---------- |
| Gemini text-embedding-004                      | 768        |
| OpenAI text-embedding-ada-002                  | 1536       |
| OpenAI text-embedding-3-small                  | 1536       |
| Cohere embed-multilingual-v3                   | 1024       |
| BGE-small (local)                              | 384        |
| sentence-transformers/all-MiniLM-L6-v2 (local) | 384        |

Postgres `vector` columns require a fixed dimension at table creation time. Mismatched dimensions cannot be inserted.

## Decision

- Use **768 dimensions** as the v1 standard (Gemini text-embedding-004 is the default embedding provider).
- The schema column is declared `vector(768)`.
- The embedding provider is behind `IEmbeddingProvider` with a `dimensions` property that is verified at startup against the configured schema.
- A future migration to a different dimension is supported via a documented playbook (see Notes).

## Alternatives Considered

1. **Use OpenAI's 1536-dim embeddings**
   Pros: industry standard, strong quality
   Cons: not free; locks dimension to 1536 from day one
   Rejected: cost constraint.

2. **Pad/truncate all embeddings to a maximum dimension**
   Pros: schema flexibility
   Cons: padding/truncating embeddings degrades retrieval quality; not standard practice
   Rejected: technically unsound.

3. **Use a vector store outside Postgres (Qdrant, Pinecone) where dimension changes are easier**
   Pros: easier provider switching
   Cons: extra service to manage; loses join-with-relational-data benefits of pgvector
   Rejected for v1; reconsider if scale demands.

4. **Multiple embedding columns for different providers**
   Pros: support multiple providers simultaneously
   Cons: doubles storage and complexity; not needed
   Rejected: over-engineering.

## Consequences

**Positive**

- 768 dim is supported by Gemini (free), is small enough for fast HNSW search, and works well for semantic similarity in retail product search
- Storage cost is modest (~3 KB per product embedding)
- pgvector with HNSW provides sub-100ms search at expected scales

**Negative**

- Switching to a 1536-dim provider requires a schema migration
- Cannot mix providers without changes

**Mitigation — Migration Playbook**

If a future ADR mandates switching to e.g. 1536-dim embeddings, the migration is:

```
1. Add new column: ALTER TABLE products ADD COLUMN embedding_v2 vector(1536);
2. Add new HNSW index on embedding_v2
3. Deploy code that writes BOTH columns on update (dual-write)
4. Run background job to backfill embedding_v2 for all rows
5. Switch read path to embedding_v2 in code
6. Drop old embedding column after verification period
```

This playbook is documented to avoid panic if migration becomes necessary.

## Notes

The dimension is hard-coded at exactly **one** place in the schema (`vector(768)`) and verified at runtime by comparing `IEmbeddingProvider.dimensions` to the configured dimension. Any mismatch fails fast at startup rather than producing silent corruption.
