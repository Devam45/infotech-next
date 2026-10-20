"use client";

/**
 * One copilot proposal: what would change (field by field), with Approve /
 * Reject. Nothing is applied until Approve succeeds on the server.
 */

import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ProposalView } from "@/core/copilot/CopilotService";
import { approveCopilotAction, rejectCopilotAction } from "./actions";

type Status = "pending" | "approved" | "rejected" | "failed" | "decided" | "missing";

function show(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "number") return value.toLocaleString("en-IN");
  if (typeof value === "boolean") return value ? "✓" : "✗";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function ProposalCard({ view }: { view: ProposalView }) {
  const { t } = useI18n();
  const c = t.admin.copilot;
  const [status, setStatus] = useState<Status>("pending");
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  const decide = (approve: boolean) =>
    startTransition(async () => {
      const outcome = approve
        ? await approveCopilotAction(view.actionId)
        : await rejectCopilotAction(view.actionId);
      if (outcome.ok) setStatus(outcome.status);
      else if (outcome.reason === "already_decided") setStatus("decided");
      else if (outcome.reason === "not_found") setStatus("missing");
      else {
        setStatus("failed");
        setError(outcome.error ?? "");
      }
    });

  const statusText: Record<Exclude<Status, "pending">, string> = {
    approved: c.proposal.approved,
    rejected: c.proposal.rejected,
    failed: interpolate(c.proposal.failed, { error: error ?? "" }),
    decided: c.proposal.alreadyDecided,
    missing: c.proposal.notFound,
  };

  return (
    <div
      className={cn(
        "w-full rounded-2xl border bg-card p-4 shadow-sm",
        status === "approved" && "border-emerald-500/50",
        status === "rejected" && "opacity-70",
        status === "failed" && "border-rose-500/50",
      )}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-accent">
        {c.kinds[view.kind]}
      </p>
      <p className="mt-1 text-sm font-semibold">{view.summary}</p>
      {view.changes.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-medium">{c.proposal.field}</th>
                <th className="py-1 pr-3 font-medium">{c.proposal.from}</th>
                <th className="py-1 font-medium">{c.proposal.to}</th>
              </tr>
            </thead>
            <tbody>
              {view.changes.map((ch) => (
                <tr key={ch.field} className="border-t border-border align-top">
                  <td className="py-1.5 pr-3 font-mono text-[11px]">{ch.field}</td>
                  <td className="max-w-[12rem] break-words py-1.5 pr-3 text-muted-foreground line-through decoration-rose-400/60">
                    {show(ch.from)}
                  </td>
                  <td className="max-w-[14rem] break-words py-1.5 font-medium">{show(ch.to)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {status === "pending" ? (
          <>
            <Button size="sm" onClick={() => decide(true)} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              {c.proposal.approve}
            </Button>
            <Button size="sm" variant="outline" onClick={() => decide(false)} disabled={busy}>
              <X className="h-4 w-4" />
              {c.proposal.reject}
            </Button>
          </>
        ) : (
          <p
            role="status"
            className={cn(
              "text-xs font-medium",
              status === "approved"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-muted-foreground",
              status === "failed" && "text-rose-600 dark:text-rose-400",
            )}
          >
            {statusText[status]}
          </p>
        )}
      </div>
    </div>
  );
}
