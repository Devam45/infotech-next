"use client";

import { LazyMotion, MotionConfig } from "framer-motion";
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
 * LazyMotion loads the animation engine after first paint; `strict` makes
 * a stray `motion.*` (which would bundle it eagerly) throw, so use `m.*`.
 */
const loadMotionFeatures = () => import("./motion-features").then((mod) => mod.default);

export function ThemeProvider({ children, nonce }: { children: ReactNode; nonce?: string }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      nonce={nonce}
    >
      <LazyMotion features={loadMotionFeatures} strict>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </LazyMotion>
    </NextThemesProvider>
  );
}
