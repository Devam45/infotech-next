/**
 * Screens a finished assistant answer against the shop's safety policy
 * (ports/assistant-policy.ts SAFETY_RULES).
 */
export interface SafeguardVerdict {
  violation: boolean;
  /** Short name of the broken rule, e.g. "competitor recommendation". */
  category: string;
  rationale: string;
}

export interface IAnswerSafeguard {
  /** Null when the safeguard is unavailable; callers decide how to fail. */
  check(input: { question: string; answer: string }): Promise<SafeguardVerdict | null>;
}
