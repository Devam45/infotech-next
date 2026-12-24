"use client";

/**
 * Site-wide analytics, installed once: page views (with the other site a visit
 * came from) and the delegated click tracker (lib/analytics/click-tracking).
 * Admin and login pages are excluded by path.
 */

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { classifyClick, isTrackedPath, pageSurface } from "@/components/analytics/click-tracking";
import { track } from "@/components/analytics/track";

/** Host name of the other site that linked here: never its full address or search words. */
function visitSource(): string | null {
  try {
    const { hostname } = new URL(document.referrer);
    return hostname === window.location.hostname ? null : hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function AnalyticsListener() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (pathname === lastPath.current || !isTrackedPath(pathname)) return;
    const source = lastPath.current === null ? visitSource() : null;
    lastPath.current = pathname;
    track("page_viewed", {
      surface: pageSurface(pathname),
      properties: { path: pathname.slice(0, 200), ...(source ? { source } : {}) },
    });
  }, [pathname]);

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
