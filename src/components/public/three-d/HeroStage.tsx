"use client";

/**
 * The hero's 3D stage. The isometric SVG laptop paints first (no script,
 * no download); when the browser has WebGL and isn't saving data, the real
 * three.js laptop loads after the page settles and fades in over it.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";
import { IsoLaptop } from "./IsoDevices";

const Laptop3D = dynamic(() => import("./Laptop3D"), { ssr: false });

function canRender3D() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return false;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

type Props = { title: string; tiles: string[]; label: string; className?: string };

export function HeroStage({ title, tiles, label, className }: Props) {
  const [load3d, setLoad3d] = useState(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  // Stable by content, so a parent re-render never rebuilds the 3D scene.
  const tileKey = tiles.join("\n");
  const stableTiles = useMemo(() => tileKey.split("\n"), [tileKey]);

  useEffect(() => {
    if (!canRender3D()) return;
    // After the page has painted and settled, so the 3D never delays it.
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 600));
    const id = idle(() => setLoad3d(true));
    return () => (window.cancelIdleCallback ?? window.clearTimeout)(id);
  }, []);

  return (
    <div className={cn("relative", className)} role="img" aria-label={label}>
      <IsoLaptop
        title=""
        className={cn(
          "absolute inset-0 m-auto h-[78%] w-[78%] transition-opacity duration-700",
          ready && "opacity-0",
        )}
      />
      {load3d && (
        <div className={cn("absolute inset-0 transition-opacity duration-700", !ready && "opacity-0")}>
          <Laptop3D title={title} tiles={stableTiles} onReady={onReady} />
        </div>
      )}
    </div>
  );
}
