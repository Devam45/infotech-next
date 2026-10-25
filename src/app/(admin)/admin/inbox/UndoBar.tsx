"use client";

/**
 * "Ravi: Won · Undo" after an inbox status change. It lives at page level
 * because the changed card usually leaves the list (open ↔ closed) as soon
 * as the page refreshes, taking any card-level message with it.
 */

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Loader2, Undo2 } from "lucide-react";
import { useI18n } from "@/i18n/client";
import type { UpdateState } from "./actions";

interface Change {
  text: string;
  /** Puts the previous status back. */
  undo: () => Promise<UpdateState>;
}

const Announce = createContext<(change: Change) => void>(() => {});
export const useAnnounceChange = () => useContext(Announce);

const VISIBLE_MS = 8000;

export function UndoProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const ib = t.admin.inbox;
  const [change, setChange] = useState<Change | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!change || busy) return;
    const timer = setTimeout(() => setChange(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [change, busy]);

  async function undo() {
    if (!change) return;
    setBusy(true);
    const result = await change.undo().catch(() => ({ error: "failed", message: null }));
    setBusy(false);
    if (result.error) setFailed(true);
    else setChange(null);
  }

  return (
    <Announce.Provider
      value={(next) => {
        setFailed(false);
        setChange(next);
      }}
    >
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-24 z-40 flex justify-center md:bottom-6"
      >
        {change && (
          <div className="pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink px-4 py-2 text-sm text-paper shadow-soft">
            <span className="min-w-0 flex-1">{failed ? ib.undoFailed : change.text}</span>
            {!failed && (
              <button
                type="button"
                onClick={undo}
                disabled={busy}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 font-semibold text-paper underline-offset-2 hover:underline"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Undo2 className="h-4 w-4" aria-hidden="true" />
                )}
                {ib.undo}
              </button>
            )}
          </div>
        )}
      </div>
    </Announce.Provider>
  );
}
