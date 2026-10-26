"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { verifyMfaAction, type VerifyFormState } from "./actions";

const initialState: VerifyFormState = { error: null };

function SubmitButton({ idle, busy }: { idle: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending && <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />}
      {pending ? busy : idle}
    </Button>
  );
}

export function VerifyForm() {
  const { t } = useI18n();
  const v = t.admin.login.verify;
  const [state, formAction] = useActionState(verifyMfaAction, initialState);

  const error =
    state.error === "throttled"
      ? interpolate(v.errors.throttled, {
          minutes: Math.max(1, Math.ceil((state.retryAfterSeconds ?? 60) / 60)),
        })
      : state.error
        ? v.errors[state.error]
        : null;

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="code">{v.code}</Label>
        <Input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}"
          maxLength={7}
          required
          autoFocus
          aria-invalid={Boolean(error)}
          className="text-center font-display text-2xl tabular-nums tracking-[0.4em]"
        />
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </p>
      )}
      <SubmitButton idle={v.submit} busy={v.submitting} />
    </form>
  );
}
