/**
 * Which agent architecture answers a chat (AGENT_MODE, ADR-013).
 *
 *   single | multi  — everyone gets that mode.
 *   ab              — each chat session is assigned one mode for its whole
 *                     life (deterministic hash of the session id), so the
 *                     two arms can be compared on the same KPIs.
 */

export type AgentModeSetting = "single" | "multi" | "ab";
export type AgentMode = "single" | "multi";

export function assignAgentMode(setting: AgentModeSetting, sessionId: string): AgentMode {
  if (setting !== "ab") return setting;
  let hash = 2166136261;
  for (let i = 0; i < sessionId.length; i++) {
    hash ^= sessionId.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash % 2 === 0 ? "single" : "multi";
}
