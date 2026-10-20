# ADR-013: Multi-Agent Architecture as a Measured Experiment

**Status:** Accepted (experiment)
**Date:** 2026-10

## Context

"Multi-agent" is often assumed to be better. For a small shop assistant it might only add latency and tokens. The honest way to decide is to build both and measure them on the same cases and the same KPIs.

## Decision

- Keep the single agent (`AgentOrchestrator`) as the default.
- Add `MultiAgentOrchestrator`: a small model routes each turn to one specialist (sales, repair, CCTV, general) with structured output; each specialist gets a focused prompt and only the tools its job needs; a specialist can hand the conversation to another once per turn, streamed to the customer as one reply.
- Both share turn preparation (language, shop context, prompt, tools), so the comparison isolates the architecture.
- Select with `AGENT_MODE=single | multi | ab`. In `ab`, each chat session is assigned one arm for its lifetime (hash of the session id); `chat_turns.agent_mode` and `agent_route` record which arm and specialist answered.
- Offline comparison: `pnpm experiment:agents` runs the quality cases through both modes, grades them with the AI judge and writes a report to `docs/05-planning/experiments/`. Online comparison: the Insights page shows success rate, latency, tokens and rating per mode.

## Consequences

- Multi-agent costs at least one extra (small) model call per turn for routing, plus a second specialist call on handoff. The reports show whether quality gains justify it.
- If the single agent wins on cost with equal quality, that result is published as is — the decision is driven by data, not by the label.
- First small run (2 scenario cases, 2026-10-20): multi passed 2/2 vs single 1/2, at ~1.3× latency and ~1.2× tokens. Far too small to conclude anything; rerun with the full set.
