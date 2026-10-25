"use client";

/**
 * − [count] + on the product list: "sold one" / "two came in" without
 * opening the product. Taps update the number at once; the count is saved
 * as an absolute value shortly after the last tap, so quick taps and
 * out-of-order replies cannot miscount. A pending count is still sent if
 * the page is left before the pause ends.
 */

import { useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { setQuantityAction } from "./actions";

const SAVE_AFTER_MS = 700;

export function StockStepper({
  id,
  name,
  quantity,
}: {
  id: string;
  name: string;
  quantity: number;
}) {
  const { t } = useI18n();
  const p = t.admin.products;
  const [value, setValue] = useState(quantity);
  const [failed, setFailed] = useState(false);
  const saved = useRef(quantity);
  const current = useRef(value);
  current.current = value;

  // A server refresh (bulk action, another device) wins unless a tap is still pending.
  useEffect(() => {
    const clean = current.current === saved.current;
    saved.current = quantity;
    if (clean) setValue(quantity);
  }, [quantity]);

  useEffect(() => {
    if (value === saved.current) return;
    const timer = setTimeout(async () => {
      const { ok } = await setQuantityAction(id, value).catch(() => ({ ok: false }));
      setFailed(!ok);
      if (ok) saved.current = value;
      else setValue(saved.current);
    }, SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [id, value]);

  useEffect(
    () => () => {
      if (current.current !== saved.current) void setQuantityAction(id, current.current);
    },
    [id],
  );

  const step =
    "inline-flex h-11 w-11 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted disabled:opacity-40";
  return (
    <div className="inline-flex flex-col items-end">
      <div
        role="group"
        aria-label={interpolate(p.stockFor, { name })}
        className="inline-flex items-center rounded-xl border border-border bg-card"
      >
        <button
          type="button"
          className={step}
          onClick={() => setValue((v) => Math.max(0, v - 1))}
          disabled={value === 0}
          aria-label={p.stockLess}
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <output
          aria-live="polite"
          className={cn(
            "min-w-8 text-center font-semibold tabular-nums",
            value === 0 && "text-red-600",
          )}
        >
          {value}
        </output>
        <button
          type="button"
          className={step}
          onClick={() => setValue((v) => v + 1)}
          aria-label={p.stockMore}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      {failed && (
        <p role="alert" className="mt-1 text-[13px] text-red-700 dark:text-red-400">
          {p.stockFailed}
        </p>
      )}
    </div>
  );
}
