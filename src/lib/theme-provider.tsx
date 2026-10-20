"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ReactNode } from "react";

/**
 * next-themes injects a blocking script that applies the saved theme class
 * before first paint, so no mounted-guard is needed (and hiding the page
 * until hydration would delay LCP). Theme-dependent widgets such as
 * ThemeToggle guard themselves.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
