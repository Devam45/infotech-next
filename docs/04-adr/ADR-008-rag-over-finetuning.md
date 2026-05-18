# ADR-008: Use RAG, Not Fine-Tuning, for Shop-Specific Knowledge

**Status:** Accepted
**Date:** 2026-05

## Context

The bot needs shop-specific knowledge: policies, buying guides, repair diagnoses, CCTV explainers. Two main paths:

1. Fine-tune a model on this content
2. Use Retrieval-Augmented Generation (RAG)

## Decision

Use **RAG** over Gemini 2.0 Flash with a curated knowledge base of 20+ markdown documents, chunked and embedded into pgvector.

## Alternatives Considered

1. **Fine-tuning Gemini or another model**
   Pros: knowledge baked into model; faster inference (no retrieval step)
   Cons: free tier doesn't support custom fine-tunes; expensive; updates require re-training; harder to audit; risk of catastrophic forgetting
   Rejected: cost and operational burden are unjustified at this scale.

2. **Stuff entire knowledge base into system prompt every call**
   Pros: simple
   Cons: blows token budget; degrades latency and quality; ignores most context
   Rejected: doesn't scale past a few docs.

3. **No knowledge base — let the model answer from training**
   Pros: simplest
   Cons: model hallucinates shop policies; cannot give accurate warranty/turnaround/service-area answers
   Rejected: unacceptable hallucination risk.

## Consequences

**Positive**

- Knowledge updates are simple Markdown edits + re-ingest
- Owner (or you) can author content in plain language
- Auditable: every answer is traceable to a source chunk
- Multilingual: separate docs per language

**Negative**

- Adds vector store dependency (already needed for product search anyway)
- Retrieval quality depends on chunk and query embedding quality
- Authoring 20+ docs is real work

**Mitigation**

- Standardize on a chunking strategy (~500 tokens, paragraph-aware, 50-char overlap)
- Eval suite tests retrieval relevance for common questions
- Start with a small KB (10 docs) and expand based on bot transcripts showing knowledge gaps
