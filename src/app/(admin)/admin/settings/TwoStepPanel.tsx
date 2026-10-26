"use client";

/**
 * Settings → Two-step sign-in: shows whether it is on, and walks the owner
 * through scanning a QR code into an authenticator app and confirming the
 * first 6-digit code. A second phone can be added as a backup.
 */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/i18n/client";
import { formatDateTime, interpolate } from "@/i18n/format";
import {
  confirmTotpEnrollAction,
  removeTotpFactorAction,
  startTotpEnrollAction,
} from "./security-actions";

interface Enrollment {
  factorId: string;
  qrCode: string;
  secret: string;
}

export function TwoStepPanel({ factors }: { factors: Array<{ id: string; createdAt: string }> }) {
  const { t, locale } = useI18n();
  const s = t.admin.security;
  const router = useRouter();
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const on = factors.length > 0;

  const start = () =>
    startTransition(async () => {
      setMessage(null);
      const result = await startTotpEnrollAction();
      if (result.ok) setEnrollment(result);
      else setMessage({ tone: "error", text: s.failed });
    });

  const confirm = () =>
    startTransition(async () => {
      if (!enrollment) return;
      const result = await confirmTotpEnrollAction(enrollment.factorId, code);
      if (result.ok) {
        setEnrollment(null);
        setCode("");
        setMessage({ tone: "ok", text: s.enabled });
        router.refresh();
      } else {
        setMessage({ tone: "error", text: result.wrongCode ? s.wrongCode : s.failed });
      }
    });

  const remove = (factorId: string) => {
    if (!window.confirm(s.removeConfirm)) return;
    startTransition(async () => {
      const result = await removeTotpFactorAction(factorId);
      setMessage(result.ok ? null : { tone: "error", text: s.failed });
      router.refresh();
    });
  };

  return (
    <section
      id="security"
      className="scroll-mt-24 rounded-2xl border border-line/70 bg-card p-5 shadow-soft"
    >
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
        {on ? (
          <ShieldCheck className="h-5 w-5 text-ok" aria-hidden="true" />
        ) : (
          <ShieldAlert className="h-5 w-5 text-danger" aria-hidden="true" />
        )}
        {s.title}
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{on ? s.onBody : s.offBody}</p>

      {on && (
        <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
          {factors.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-2">
              <span className="text-sm">
                {interpolate(s.added, { date: formatDateTime(f.createdAt, locale) })}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => remove(f.id)}
                disabled={pending}
                className="min-h-11 text-danger"
              >
                <Trash2 className="mr-1 h-4 w-4" aria-hidden="true" />
                {s.remove}
              </Button>
            </li>
          ))}
        </ul>
      )}

      {enrollment ? (
        <div className="mt-5 space-y-4">
          <p className="text-sm">{s.step1}</p>
          <p className="text-sm">{s.step2}</p>
          {/* Supabase returns the QR as an SVG data URL. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={enrollment.qrCode}
            alt=""
            width={192}
            height={192}
            className="rounded-xl bg-white p-2"
          />
          <p className="text-[13px] text-muted-foreground">
            {s.cantScan}{" "}
            <code className="select-all break-all rounded bg-muted px-1.5 py-0.5 text-foreground">
              {enrollment.secret}
            </code>
          </p>
          <div className="max-w-xs space-y-2">
            <Label htmlFor="totp-code">{s.step3}</Label>
            <Input
              id="totp-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="text-center font-display text-xl tabular-nums tracking-[0.3em]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={confirm} disabled={pending || code.replace(/\s/g, "").length !== 6}>
              {pending && <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />}
              {s.confirm}
            </Button>
            <Button variant="outline" onClick={() => setEnrollment(null)} disabled={pending}>
              {s.cancel}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          className="mt-4"
          variant={on ? "outline" : "default"}
          onClick={start}
          disabled={pending}
        >
          {pending && <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />}
          {on ? s.addAnother : s.setUp}
        </Button>
      )}

      {message && (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={
            message.tone === "error"
              ? "mt-3 text-sm text-danger"
              : "mt-3 flex items-center gap-1.5 text-sm text-ok"
          }
        >
          {message.tone === "ok" && <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          {message.text}
        </p>
      )}
    </section>
  );
}
