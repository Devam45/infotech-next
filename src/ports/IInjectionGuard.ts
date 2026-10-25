/**
 * Prompt-injection detection for text the agent is about to read
 * (customer messages; later, untrusted tool text).
 */
export interface IInjectionGuard {
  /**
   * Probability in [0, 1] that the text tries to override the assistant's
   * instructions, or null when the guard is unavailable (callers proceed
   * without it; the system prompt's own rules still apply).
   */
  score(text: string): Promise<number | null>;
}
