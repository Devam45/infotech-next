# ADR-010: Native Function Calling with Strict Tool Contracts

**Status:** Accepted
**Date:** 2026-05

## Context

The agent needs to invoke discrete capabilities: `search_inventory`, `query_knowledge`, `create_lead`, `create_ticket`. Three approaches exist:

1. Native function calling (Gemini, Groq, OpenAI all support this)
2. JSON-mode prompting (ask model to emit JSON describing actions)
3. ReAct-style prompting (model emits thought + action in plain text)

## Decision

Use **native function calling** with strict JSON Schema contracts per tool. The agent orchestrator dispatches tool calls server-side and feeds results back to the model.

## Alternatives Considered

1. **JSON-mode prompting**
   Pros: works on models without native function calling
   Cons: less reliable; model occasionally produces invalid JSON; no built-in schema validation; requires manual parsing
   Rejected: native is supported by both Gemini and Groq.

2. **ReAct prompting**
   Pros: more interpretable trace
   Cons: significantly more brittle; harder to validate; doesn't take advantage of provider-native features
   Rejected.

3. **Heavy framework (LangChain agents, etc.)**
   Pros: lots of community patterns
   Cons: opinionated, can be a maintenance burden, adds dependencies; for four tools, hand-rolled is simpler and clearer
   Rejected for v1; revisit if tool count grows past ~10.

## Consequences

**Positive**

- Reliable tool dispatch via provider's own typed function-call interface
- Server-side validation of arguments before execution
- Easy to add tools (add to declaration, add handler, add to dispatcher)
- Works identically across Gemini and Groq adapters (both support OpenAI-style function calling)

**Negative**

- Slightly different syntax per provider (Gemini uses `functionDeclarations`, OpenAI uses `tools`) — handled in adapters
- Locks the abstraction shape to JSON Schema tool definitions

**Mitigation**

- The `ILlmProvider` port defines its own neutral `ToolDefinition` type; each adapter translates to provider syntax.

## Notes

The orchestrator bounds tool calls to a maximum of 4 hops per user turn to prevent runaway loops.
