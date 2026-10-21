"use client";

/**
 * Find, export or delete a customer's data by phone number. The download
 * is built in the browser from the action's result (no URL carries the
 * phone), and deletion needs an explicit confirmation.
 */

import { useState, useTransition, type FormEvent } from "react";
import { Download, Loader2, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import type { PersonalDataSummary } from "@/core/services/PrivacyRequestService";
import {
  deletePersonalDataAction,
  exportPersonalDataAction,
  findPersonalDataAction,
} from "./actions";

export function PrivacyRequests() {
  const { t } = useI18n();
  const p = t.admin.privacy;
  const c = t.admin.common;
  const [phone, setPhone] = useState("");
  const [summary, setSummary] = useState<PersonalDataSummary | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, startTransition] = useTransition();

  const fail = (reason: "invalid_phone" | "failed") =>
    setError(reason === "invalid_phone" ? p.invalidPhone : c.failed);

  const onFind = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSummary(null);
    startTransition(async () => {
      const result = await findPersonalDataAction(phone);
      if (result.ok) setSummary(result.summary);
      else fail(result.error);
    });
  };

  const onExport = () =>
    startTransition(async () => {
      setError(null);
      const result = await exportPersonalDataAction(phone);
      if (!result.ok) return fail(result.error);
      const url = URL.createObjectURL(new Blob([result.json], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `personal-data-${phone.replace(/\D/g, "").slice(-4)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setMessage(p.exported);
    });

  const onDelete = () =>
    startTransition(async () => {
      setError(null);
      const result = await deletePersonalDataAction(phone);
      if (!result.ok) return fail(result.error);
      const d = result.deleted;
      setSummary(null);
      setMessage(
        interpolate(p.deleted, {
          leads: d.leads,
          tickets: d.tickets,
          conversations: d.conversations,
          usage: d.chat_turns + d.feedback + d.events,
        }),
      );
    });

  const nothing = summary !== null && summary.leads + summary.tickets + summary.conversations === 0;

  return (
    <section className="space-y-4 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <form onSubmit={onFind} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="privacy-phone">{p.phoneLabel}</Label>
          <Input
            id="privacy-phone"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={p.phonePlaceholder}
          />
        </div>
        <Button type="submit" disabled={busy || !phone.trim()}>
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="h-4 w-4" aria-hidden="true" />
          )}
          {p.find}
        </Button>
      </form>

      <div aria-live="polite" className="space-y-3">
        {error && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
        {message && <p className="text-sm text-emerald-700 dark:text-emerald-400">{message}</p>}
        {nothing && <p className="text-sm text-muted-foreground">{p.nothingFound}</p>}
        {summary && !nothing && (
          <div className="space-y-3 rounded-2xl border border-border bg-background p-4">
            <p className="text-sm">
              {interpolate(p.found, {
                leads: summary.leads,
                tickets: summary.tickets,
                conversations: summary.conversations,
              })}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={onExport} disabled={busy}>
                <Download className="h-4 w-4" aria-hidden="true" />
                {p.download}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirming(true)}
                disabled={busy}
                className="border-red-300 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                {p.delete}
              </Button>
            </div>
          </div>
        )}
      </div>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{p.confirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>{p.confirmBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{c.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={onDelete}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {p.confirmAction}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
