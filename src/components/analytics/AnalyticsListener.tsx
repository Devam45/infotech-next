"use client";

/**
 * Installs the delegated click tracker (lib/analytics/click-tracking) once
 * for the whole site. Admin and login pages are excluded by path.
 */

import { useEffect } from "react";
import { classifyClick } from "@/components/analytics/click-tracking";
import { track } from "@/components/analytics/track";

export function AnalyticsListener() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!(e.target instanceof Element)) return;
      const event = classifyClick(e.target, window.location.pathname);
      if (event) track(event.name, { surface: event.surface, properties: event.properties });
    };
    // Capture phase: runs even if a component stops propagation.
    // auxclick covers middle-click "open in new tab".
    document.addEventListener("click", onClick, true);
    document.addEventListener("auxclick", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("auxclick", onClick, true);
    };
  }, []);
  return null;
}
