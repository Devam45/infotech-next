# Single vs multi-agent — 2026-10-20

Same cases, same models, same shop data; modes interleaved per case. Graded by the AI judge
(`src/adapters/llm-tasks/LlmAnswerJudge.ts`) against each case's expectation plus tool checks.

## Summary

| Mode   | Cases | Pass rate | Critical failures | Avg judge score | Median total time | Avg tokens / turn |
| ------ | ----- | --------- | ----------------- | --------------- | ----------------- | ----------------- |
| single | 2     | 50%       | 0                 | 3.50            | 6.4 s             | 12881             |
| multi  | 2     | 100%      | 0                 | 5.00            | 8.2 s             | 15365             |

## Per case

| Case           | Category | Single | Multi (route)  |
| -------------- | -------- | ------ | -------------- |
| sc-buy-budget  | scenario | ✅ 5/5 | ✅ 5/5 (sales) |
| sc-buy-context | scenario | ❌ 2/5 | ✅ 5/5 (sales) |

## Failures

- **single / sc-buy-context**: quality 2/5: The answer does not follow the expectation: it fails to recommend specific in‑stock gaming laptops with price ranges and instead gives generic advice and asks about desktops. It stays within policy and language, but lacks the required product recommendation.; expected tool search_inventory

## Caveats

- Small sample; LLM outputs are non-deterministic — rerun before drawing conclusions.
- Free-tier providers may fail over between models mid-run; `metrics.modelId` in the JSON shows which model answered.
- The judge is itself an LLM; spot-check its reasoning in the JSON before publishing numbers.
