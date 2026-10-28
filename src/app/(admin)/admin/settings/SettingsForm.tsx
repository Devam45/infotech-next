"use client";

import { useEffect, useState, useTransition, type ReactNode, useActionState } from "react";
import { CheckCircle2, Copy, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/i18n/client";
import { formatDateTime, interpolate } from "@/i18n/format";
import { validateWeeklyHours } from "@/core/domain/opening-hours";
import type { ShopSettings, WeeklyHours, Weekday } from "@/ports/types";
import { WEEKDAYS } from "@/ports/types";
import { cn } from "@/lib/utils";
import { useUnsavedChangesWarning } from "@/hooks/useUnsavedChangesWarning";
import { saveSettingsAction, type SettingsActionState } from "./actions";
import { countryOptions, timeZoneOptions, type Option } from "./region-options";

type TextField =
  | "shop_name"
  | "short_name"
  | "tagline"
  | "owner_name"
  | "phone_mobile"
  | "phone_landline"
  | "email"
  | "address_street"
  | "address_locality"
  | "address_region"
  | "postal_code"
  | "service_area"
  | "instagram_url"
  | "facebook_url";

const INITIAL: SettingsActionState = { status: "idle", message: null };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line/70 bg-card p-5 shadow-soft">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function SettingsForm({ initial }: { initial: ShopSettings }) {
  const { t, locale } = useI18n();
  const s = t.admin.settings;
  const [state, formAction] = useActionState(saveSettingsAction, INITIAL);
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState(initial);
  const [brands, setBrands] = useState(initial.brand_partners.join(", "));
  const [savedAt, setSavedAt] = useState(initial.updated_at);
  // What the server has: the form is dirty when it differs from this.
  const [baseline, setBaseline] = useState({ values: initial, brands });
  // Full lists load after mount: server and browser Intl data can differ (hydration).
  const [regions, setRegions] = useState<{ zones: Option[]; countries: Option[] } | null>(null);

  useEffect(() => {
    if (state.status === "saved") {
      setSavedAt(new Date().toISOString());
      setBaseline({ values, brands });
    }
    // Only a new save result moves the baseline, not later edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  useEffect(() => {
    setRegions({
      zones: timeZoneOptions(initial.time_zone),
      countries: countryOptions(initial.country, locale),
    });
  }, [initial.time_zone, initial.country, locale]);

  const dirty =
    brands !== baseline.brands || JSON.stringify(values) !== JSON.stringify(baseline.values);
  useUnsavedChangesWarning(dirty, t.admin.common.unsavedChanges);

  const hourErrors = validateWeeklyHours(values.weekly_hours);

  function set<K extends keyof ShopSettings>(key: K, value: ShopSettings[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  function setHours(day: Weekday, windows: WeeklyHours[Weekday]) {
    set("weekly_hours", { ...values.weekly_hours, [day]: windows });
  }

  function numberOrNull(raw: string): number | null {
    const trimmed = raw.trim();
    return trimmed === "" || Number.isNaN(Number(trimmed)) ? null : Number(trimmed);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const { updated_at: _ignored, ...rest } = values;
    const payload = {
      ...rest,
      phone_landline: rest.phone_landline?.trim() || null,
      email: rest.email?.trim() || null,
      instagram_url: rest.instagram_url?.trim() || null,
      facebook_url: rest.facebook_url?.trim() || null,
      brand_partners: brands
        .split(",")
        .map((b) => b.trim())
        .filter(Boolean),
    };
    const fd = new FormData();
    fd.set("payload", JSON.stringify(payload));
    startTransition(() => formAction(fd));
  }

  const fieldError = (name: string) =>
    state.status === "error" && state.field === name ? state.code : undefined;

  const text = (
    name: TextField,
    label: string,
    opts: { hint?: string; type?: string; required?: boolean } = {},
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        type={opts.type ?? "text"}
        value={(values[name] as string | null) ?? ""}
        required={opts.required}
        onChange={(e) => set(name, e.target.value as never)}
        aria-invalid={Boolean(fieldError(name))}
      />
      {opts.hint && <p className="text-[13px] text-muted-foreground">{opts.hint}</p>}
      {fieldError(name) && <p className="text-[13px] text-danger">{fieldError(name)}</p>}
    </div>
  );

  const choice = (name: "country" | "time_zone", label: string, options: Option[] | undefined) => (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <select
        id={name}
        value={values[name]}
        required
        onChange={(e) => set(name, e.target.value)}
        aria-invalid={Boolean(fieldError(name))}
        className="flex h-11 w-full rounded-md border border-input bg-card px-3 text-base"
      >
        {(options ?? [{ value: values[name], label: values[name] }]).map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {fieldError(name) && <p className="text-[13px] text-danger">{fieldError(name)}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-5">
      <Section title={s.assistant}>
        <div className="flex items-center justify-between gap-4 rounded-md border border-border p-3 sm:col-span-2">
          <div>
            <Label htmlFor="assistant_enabled" className="font-medium">
              {s.assistantLabel}
            </Label>
            <p className="text-[13px] text-muted-foreground">
              {values.assistant_enabled ? s.assistantOnHint : s.assistantOffHint}
            </p>
          </div>
          <Switch
            id="assistant_enabled"
            checked={values.assistant_enabled}
            onCheckedChange={(on) => set("assistant_enabled", on)}
          />
        </div>
      </Section>
      <Section title={s.identity}>
        {text("shop_name", s.shopName, { required: true })}
        {text("short_name", s.shortName, { required: true })}
        {text("tagline", s.tagline)}
        {text("owner_name", s.ownerName, { required: true })}
        <div className="space-y-1.5">
          <Label htmlFor="founded_year">{s.foundedYear}</Label>
          <Input
            id="founded_year"
            type="number"
            min={1900}
            max={2100}
            value={values.founded_year}
            onChange={(e) => set("founded_year", Number(e.target.value) || values.founded_year)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="quality_policy">{s.qualityPolicy}</Label>
          <Textarea
            id="quality_policy"
            rows={2}
            value={values.quality_policy}
            onChange={(e) => set("quality_policy", e.target.value)}
          />
        </div>
      </Section>

      <Section title={s.contact}>
        {text("phone_mobile", s.phoneMobile, {
          hint: s.phoneMobileHint,
          type: "tel",
          required: true,
        })}
        {text("phone_landline", s.phoneLandline, { type: "tel" })}
        {text("email", s.email, { type: "email" })}
        {text("instagram_url", s.instagram, { type: "url" })}
        {text("facebook_url", s.facebook, { type: "url" })}
      </Section>

      <Section title={s.address}>
        <div className="sm:col-span-2">{text("address_street", s.street, { required: true })}</div>
        {text("address_locality", s.locality, { required: true })}
        {text("address_region", s.region, { required: true })}
        {text("postal_code", s.postalCode, { required: true })}
        {choice("country", s.country, regions?.countries)}
        <div className="space-y-1.5">
          <Label htmlFor="latitude">{s.latitude}</Label>
          <Input
            id="latitude"
            inputMode="decimal"
            value={values.latitude ?? ""}
            onChange={(e) => set("latitude", numberOrNull(e.target.value))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="longitude">{s.longitude}</Label>
          <Input
            id="longitude"
            inputMode="decimal"
            value={values.longitude ?? ""}
            onChange={(e) => set("longitude", numberOrNull(e.target.value))}
          />
        </div>
        <p className="text-[13px] text-muted-foreground sm:col-span-2">{s.coordsHint}</p>
      </Section>

      <Section title={s.business}>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="brands">{s.brands}</Label>
          <Input id="brands" value={brands} onChange={(e) => setBrands(e.target.value)} />
          <p className="text-[13px] text-muted-foreground">{s.brandsHint}</p>
        </div>
        {text("service_area", s.serviceArea)}
        {choice("time_zone", s.timeZone, regions?.zones)}
      </Section>

      <section className="rounded-2xl border border-line/70 bg-card p-5 shadow-soft">
        <h2 className="font-display text-lg font-semibold">{s.hours}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{s.hoursHint}</p>
        <ul className="mt-4 divide-y divide-border">
          {WEEKDAYS.map((day) => {
            const windows = values.weekly_hours[day] ?? [];
            const error = hourErrors[day];
            return (
              <li key={day} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start">
                <div className="w-32 shrink-0 pt-2 text-sm font-medium">{t.days[day]}</div>
                <div className="flex-1 space-y-2">
                  {windows.length === 0 && (
                    <p className="pt-2 text-sm text-muted-foreground">{s.closed}</p>
                  )}
                  {windows.map((w, i) => (
                    <div key={i} className="flex flex-wrap items-center gap-2">
                      <label className="sr-only" htmlFor={`${day}-${i}-open`}>
                        {s.open}
                      </label>
                      <Input
                        id={`${day}-${i}-open`}
                        type="time"
                        value={w.open}
                        className="w-32"
                        onChange={(e) =>
                          setHours(
                            day,
                            windows.map((x, j) => (j === i ? { ...x, open: e.target.value } : x)),
                          )
                        }
                      />
                      <span className="text-muted-foreground">–</span>
                      <label className="sr-only" htmlFor={`${day}-${i}-close`}>
                        {s.close}
                      </label>
                      <Input
                        id={`${day}-${i}-close`}
                        type="time"
                        value={w.close}
                        className="w-32"
                        onChange={(e) =>
                          setHours(
                            day,
                            windows.map((x, j) => (j === i ? { ...x, close: e.target.value } : x)),
                          )
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={s.removeRange}
                        onClick={() =>
                          setHours(
                            day,
                            windows.filter((_, j) => j !== i),
                          )
                        }
                      >
                        <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setHours(day, [...windows, { open: "10:00", close: "20:00" }])}
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                      {s.addRange}
                    </Button>
                    {day === "tue" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const next = { ...values.weekly_hours };
                          for (const d of ["wed", "thu", "fri", "sat", "sun"] as const)
                            next[d] = windows.map((x) => ({ ...x }));
                          set("weekly_hours", next);
                        }}
                      >
                        <Copy className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        {s.copyToAll}
                      </Button>
                    )}
                  </div>
                  {error && (
                    <p className="text-[13px] text-danger">{s.hourErrors[error] ?? error}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="shadow-soft/95 sticky bottom-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/70 bg-card p-4 md:bottom-4">
        <div className="min-w-0 text-sm" aria-live="polite">
          {state.status === "saved" && (
            <span className="inline-flex items-center gap-1.5 text-ok">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {state.message}
            </span>
          )}
          {state.status === "error" && <span className="text-danger">{state.message}</span>}
          {state.status === "idle" && (
            <span className="text-muted-foreground">
              {interpolate(s.lastSaved, {
                time: formatDateTime(savedAt, locale, { withTime: true }),
              })}
            </span>
          )}
        </div>
        <Button
          type="submit"
          disabled={pending || Object.keys(hourErrors).length > 0}
          className={cn(pending && "opacity-80")}
        >
          {pending && <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />}
          {pending ? t.admin.common.saving : s.submit}
        </Button>
      </div>
    </form>
  );
}
