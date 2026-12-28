"use client";

/**
 * Day / night switch. Uses the View Transitions API where available so the
 * page morphs between palettes instead of flashing.
 */

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { useI18n } from "@/i18n/client";
import { SquashSwitch } from "./ui/SquashSwitch";

export function ThemeToggle() {
  const { t } = useI18n();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  function change(night: boolean) {
    const next = night ? "dark" : "light";
    const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
    if (doc.startViewTransition) doc.startViewTransition(() => setTheme(next));
    else setTheme(next);
  }

  return (
    <SquashSwitch
      checked={mounted && resolvedTheme === "dark"}
      onChange={change}
      label={t.theme.night}
    />
  );
}
