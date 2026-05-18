# ADR-003: Gemini 2.0 Flash as Primary LLM, Groq as Fallback

**Status:** Accepted
**Date:** 2026-05

## Context

The agentic chatbot requires an LLM that:

- Has a viable free tier supporting low traffic (target ~5,000 visits/month)
- Supports **function calling** natively (critical for tool-using agents)
- Handles **English + Hindi** with reasonable quality (Hindi is a stated v1 requirement)
- Provides text embeddings (for RAG and product search)
- Has acceptable latency (target full reply < 3.5s without tool calls)

## Decision

- **Primary LLM:** Google Gemini 2.0 Flash via the Gemini API
- **Fallback LLM:** Groq running Llama 3.3 70B
- **Embeddings:** Gemini text-embedding-004 (768 dimensions)
- The agent orchestrator automatically falls back to Groq on rate-limit or 5xx errors from Gemini

Both providers are wired through the `ILlmProvider` port (per ADR-001), so this decision can be revisited without code changes.

## Alternatives Considered

1. **OpenAI GPT-4o-mini**
   Pros: best-in-class function calling, strong multilingual
   Cons: no meaningful free tier; project constraint is zero cost
   Rejected: violates cost constraint.

2. **Anthropic Claude (Haiku)**
   Pros: excellent reasoning, strong safety
   Cons: limited free credits, then paid; no embedding API on Anthropic itself
   Rejected: cost constraint; embedding gap would force mixing providers anyway.

3. **Local Ollama (Llama 3.1 8B on user's GPU)**
   Pros: truly free, private, no rate limits
   Cons: requires user's PC to be always-on as a server; latency on 6GB VRAM is slow; Hindi quality is markedly worse than cloud frontier models
   Rejected for primary; retained as a dev-time adapter.

4. **OpenRouter free models**
   Pros: access to multiple models through one API
   Cons: free model availability fluctuates; less reliable for production
   Rejected as primary; usable as an additional adapter later.

5. **Groq alone (no Gemini)**
   Pros: very fast inference, generous free tier
   Cons: Llama 3.3's Hindi handling is good but Gemini's is noticeably more natural; function calling quality slightly lower than Gemini's
   Rejected as primary; perfect for fallback.

## Consequences

**Positive**

- Free tier sufficient for v1 scale
- Both providers have native function calling
- Gemini's multilingual quality is strong for Indic languages
- Fallback gives meaningful resilience: rate limits don't break the user experience
- Embeddings come from the same provider as primary LLM (one less moving piece)

**Negative**

- Two providers means two API keys, two SDK adapters
- Gemini's free tier rate limits (15 RPM, 1,500 RPD) are tight if the shop becomes unexpectedly popular — fallback handles this gracefully
- Gemini's safety filters occasionally flag benign Hindi queries; will need testing

**Mitigation**

- Hexagonal architecture (ADR-001) allows pivoting to any new provider with minimal effort
- Telemetry on tokens used per day; alerts before hitting free tier limits
- Eval suite (covered in testing plan) tests both English and Hindi conversations against gold answers

## Notes

If Gemini's free tier is discontinued or substantially reduced, the migration path is: switch primary to Groq, find a replacement embedding provider (OpenAI ada-002 paid tier ~₹100/month, or local SentenceTransformers).
