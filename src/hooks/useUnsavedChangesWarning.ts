"use client";

/**
 * Asks before leaving a form with unsaved changes: on reload/close
 * (beforeunload) and on in-app link clicks, which are client navigations
 * that never fire beforeunload. Runs in the capture phase so a cancelled
 * click never reaches Next's <Link>.
 *
 * shortcut: the browser Back button is not intercepted (the App Router has
 * no blocking API); add one if owners report losing edits that way.
 */

import { useEffect } from "react";

export function useUnsavedChangesWarning(dirty: boolean, message: string): void {
  useEffect(() => {
    if (!dirty) return;

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank" || link.hasAttribute("download"))
        return;
      const to = new URL(link.getAttribute("href") ?? "", window.location.href);
      const here = window.location;
      if (to.origin === here.origin && to.pathname === here.pathname && to.search === here.search) {
        return; // same page (e.g. a #hash link)
      }
      if (!window.confirm(message)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, message]);
}
