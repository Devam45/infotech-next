"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { useEffect, useState, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

/**
 * Wraps next-themes' provider with a mounted-flag guard so we don't
 * render the (theme-dependent) UI on the server, where we can't know
 * what theme the client will end up on. This prevents hydration
 * mismatches and the brief "wrong theme" flash.
 */
export function ThemeProvider({ children }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
    >
      {mounted ? children : <div style={{ visibility: "hidden" }}>{children}</div>}
    </NextThemesProvider>
  );
}
