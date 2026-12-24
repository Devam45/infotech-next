"use client";

import { useCallback, useEffect, useState } from "react";

interface Connection {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * When to load a 3D picture. Text first: the code starts to load only when
 * the page is done and idle. On a 2G or data-saving connection it waits
 * for the visitor to ask.
 */
export function use3d() {
  const [state, setState] = useState<"wait" | "ask" | "load">("wait");
  const load = useCallback(() => setState("load"), []);

  useEffect(() => {
    const link = (navigator as Navigator & { connection?: Connection }).connection;
    // not "3g": browsers report it on good connections too when a page takes a moment
    if (link?.saveData || /2g/.test(link?.effectiveType ?? "")) return setState("ask");
    let idle = 0;
    let timer: ReturnType<typeof setTimeout>;
    const soon = () => {
      timer = setTimeout(
        () => {
          if ("requestIdleCallback" in window) idle = requestIdleCallback(load, { timeout: 2500 });
          else load();
        },
        window.innerWidth < 768 ? 900 : 200,
      );
    };
    if (document.readyState === "complete") soon();
    else window.addEventListener("load", soon, { once: true });
    return () => {
      window.removeEventListener("load", soon);
      clearTimeout(timer);
      if (idle) cancelIdleCallback(idle);
    };
  }, [load]);

  return { loading: state === "load", ask: state === "ask", load };
}
