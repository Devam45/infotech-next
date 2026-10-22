"use client";

import { MotionConfig } from "framer-motion";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ReactNode } from "react";

/**
 * next-themes injects a blocking script that applies the saved theme class
 * before first paint, so no mounted-guard is needed (and hiding the page
 * until hydration would delay LCP). Theme-dependent widgets such as
 * ThemeToggle guard themselves.
 *
 * MotionConfig makes every framer-motion animation honour the visitor's
 * "reduce motion" setting (CSS media queries can't stop JS animations).
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </NextThemesProvider>
  );
}
