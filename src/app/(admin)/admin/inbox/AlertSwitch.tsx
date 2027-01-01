"use client";

/**
 * Turns alerts on for the phone or computer it is opened on. The browser asks
 * for permission itself; the device then shows a first alert as proof.
 */

import { useEffect, useState } from "react";
import { BellRing, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { setAlertsAction } from "./reply-actions";

type State = "checking" | "unsupported" | "iphone" | "off" | "on";
type Trouble = "blocked" | "notNow";

const canPush = () =>
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export function AlertSwitch({ publicKey }: { publicKey: string }) {
  const { t } = useI18n();
  const a = t.admin.inbox.alerts;
  const [state, setState] = useState<State>("checking");
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [busy, setBusy] = useState(false);
  const worker = `/admin-sw.js?${new URLSearchParams({ title: a.general, body: a.generalBody })}`;

  useEffect(() => {
    // Safari on an iPhone offers push only to a site opened from the home screen.
    if (!canPush())
      return setState(/iPhone|iPad/.test(navigator.userAgent) ? "iphone" : "unsupported");
    void navigator.serviceWorker
      .getRegistration("/admin")
      .then((found) => found?.pushManager.getSubscription())
      .then((device) => setState(device ? "on" : "off"));
  }, []);

  async function turn(on: boolean) {
    setBusy(true);
    setTrouble(null);
    try {
      if (on && (await Notification.requestPermission()) !== "granted") {
        setTrouble("blocked");
        return;
      }
      const registration = await navigator.serviceWorker.register(worker, { scope: "/admin" });
      const device = on
        ? await subscribe(registration, publicKey)
        : await registration.pushManager.getSubscription();
      const done = !device || (await setAlertsAction(device.endpoint, on));
      if (!on || !done) await device?.unsubscribe();
      setState(on && done ? "on" : "off");
      if (!done) setTrouble("notNow");
    } catch {
      setTrouble("notNow");
    } finally {
      setBusy(false);
    }
  }

  if (state === "checking" || state === "unsupported") return null;
  return (
    <section className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-line/70 bg-card p-4 shadow-soft">
      <BellRing className="h-5 w-5 shrink-0 text-aqua" aria-hidden="true" />
      <div className="min-w-0 flex-1 basis-56">
        <h2 className="font-semibold">{a.title}</h2>
        <p className="text-sm text-muted-foreground">
          {state === "iphone" ? a.iphone : state === "on" ? a.on : a.off}
        </p>
        {trouble && (
          <p role="alert" className="mt-1 text-sm text-danger">
            {a[trouble]}
          </p>
        )}
      </div>
      {state !== "iphone" && (
        <Button
          variant={state === "on" ? "outline" : "default"}
          className="h-11"
          disabled={busy}
          onClick={() => void turn(state !== "on")}
        >
          {busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />}
          {state === "on" ? a.turnOff : a.turnOn}
        </Button>
      )}
    </section>
  );
}

/** Waits until the worker runs: a browser refuses to subscribe before that. */
async function subscribe(registration: ServiceWorkerRegistration, publicKey: string) {
  const starting = registration.installing ?? registration.waiting;
  if (starting && !registration.active)
    await new Promise<void>((done) =>
      starting.addEventListener("statechange", () => starting.state === "activated" && done()),
    );
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
}
