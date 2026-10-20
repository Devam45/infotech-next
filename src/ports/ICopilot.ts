/**
 * Ports for the owner copilot (human-in-the-loop agent) and the audit log
 * (migration 0006). See ADR-012.
 *
 * The copilot never changes data directly: write tools create a
 * `copilot_actions` proposal; only the owner's approval executes it, and
 * every executed change is written to `audit_log` with before/after.
 */

export const COPILOT_ACTION_KINDS = [
  "product_create",
  "product_update",
  "lead_status",
  "ticket_status",
  "faq_create",
] as const;
export type CopilotActionKind = (typeof COPILOT_ACTION_KINDS)[number];

export type CopilotActionStatus = "proposed" | "approved" | "rejected" | "failed" | "expired";

export interface CopilotAction {
  id: string;
  created_at: string;
  actor: string;
  kind: CopilotActionKind;
  summary: string;
  payload: Record<string, unknown>;
  status: CopilotActionStatus;
  decided_at: string | null;
  decided_by: string | null;
  result: Record<string, unknown> | null;
  error: string | null;
}

export interface CopilotActionInput {
  actor: string;
  kind: CopilotActionKind;
  summary: string;
  payload: Record<string, unknown>;
}

export interface ICopilotActionRepository {
  create(input: CopilotActionInput): Promise<CopilotAction>;
  findById(id: string): Promise<CopilotAction | null>;
  listRecent(limit: number, status?: CopilotActionStatus): Promise<CopilotAction[]>;
  /**
   * Atomically move a proposal to "approved" (only if still "proposed").
   * Returns null when it was already decided — prevents double execution.
   */
  claimForApproval(id: string, decidedBy: string): Promise<CopilotAction | null>;
  /** Atomically reject (only if still "proposed"). */
  reject(id: string, decidedBy: string): Promise<CopilotAction | null>;
  /** Record the execution outcome of an approved proposal. */
  complete(
    id: string,
    outcome: { status: "approved" | "failed"; result?: Record<string, unknown>; error?: string },
  ): Promise<void>;
  /** Expire proposals nobody decided on before `beforeIso`. */
  expireStale(beforeIso: string): Promise<number>;
}

export type AuditSource = "admin_ui" | "copilot" | "agent" | "system";

export interface AuditEntryInput {
  actor: string;
  source: AuditSource;
  /** e.g. "product.update", "lead.status", "copilot.reject". */
  action: string;
  entity_type: string;
  entity_id: string | null;
  before?: unknown;
  after?: unknown;
  copilot_action_id?: string | null;
}

export interface AuditEntry extends AuditEntryInput {
  id: string;
  created_at: string;
}

export interface IAuditLog {
  /** Best effort — never throws (an audit write must not undo a change). */
  record(entry: AuditEntryInput): Promise<void>;
  list(params: { limit: number; offset: number; source?: AuditSource }): Promise<AuditEntry[]>;
}
