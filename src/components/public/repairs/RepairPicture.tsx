"use client";

/**
 * The machine in 3D. A still picture of it stands there first and stays when
 * the browser has no WebGL; the text beside it says everything either way.
 */

import { useEffect, useRef, useState } from "react";
import { Box } from "lucide-react";
import type { DeviceType } from "@/core/domain/Ticket";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { use3d } from "@/components/public/shop3d/use-3d";
import type { RepairScene } from "@/components/public/shop3d/repair-scene";
import { cn } from "@/lib/utils";

export function RepairPicture({
  device,
  step,
  scene,
  onPick,
  onHover,
}: {
  device: DeviceType;
  /** -1 is the whole machine. */
  step: number;
  scene: React.RefObject<RepairScene | null>;
  onPick: (step: number) => void;
  onHover: (step: number | null) => void;
}) {
  const { t } = useI18n();
  const shop = useShop();
  const { loading, ask, load } = use3d();
  const [live, setLive] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const line = useRef<SVGSVGElement>(null);
  const now = useRef({ device, step, onPick, onHover });
  now.current = { device, step, onPick, onHover };

  useEffect(() => {
    if (!loading) return;
    let gone = false;
    let made: RepairScene | null = null;
    void (async () => {
      try {
        const { buildRepairs } = await import("@/components/public/shop3d/repair-scene");
        if (gone || !host.current) return;
        made = await buildRepairs(host.current, shop.short_name);
      } catch {
        // A blocked or broken download is the same to the visitor as no WebGL.
      }
      if (gone || !made) return made?.dispose();
      made.onPick = (at) => now.current.onPick(at);
      made.onHover = (at) => now.current.onHover(at);
      made.onAnchor = (point) => drawLine(line.current, point);
      made.show(now.current.device, now.current.step);
      await made.start();
      if (gone) return;
      // the visitor may have moved on in the meantime
      made.show(now.current.device, now.current.step);
      scene.current = made;
      setLive(true);
    })();
    return () => {
      gone = true;
      made?.dispose();
      scene.current = null;
    };
  }, [loading, scene, shop.short_name]);

  useEffect(() => scene.current?.show(device, step), [scene, device, step]);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small ready-made still */}
      <img
        src={`/walk/${device}.webp`}
        alt=""
        className={cn(
          "absolute inset-0 h-full w-full object-contain transition-opacity duration-300 wide:left-[38%] wide:w-[62%]",
          live && "opacity-0",
        )}
      />
      <div
        ref={host}
        aria-hidden="true"
        className={cn(
          "absolute inset-0 touch-pan-y transition-opacity duration-300 [&>canvas]:block",
          !live && "opacity-0",
        )}
      />
      <svg
        ref={line}
        aria-hidden="true"
        className="pointer-events-none invisible absolute inset-0 hidden h-full w-full fill-none stroke-current stroke-[2.5] wide:block"
      >
        <path />
        <circle r="7" className="fill-current" />
      </svg>
      {ask && !live && (
        <button
          type="button"
          onClick={load}
          className="btn btn-paper absolute bottom-3 left-1/2 -translate-x-1/2 wide:bottom-28 wide:left-2/3"
        >
          <Box aria-hidden="true" />
          {t.walk.seeRepair}
        </button>
      )}
    </>
  );
}

/** Draw the line from the step's title to the part it is about. */
function drawLine(svg: SVGSVGElement | null, to: { x: number; y: number } | null) {
  if (!svg) return;
  const title = to && document.querySelector<HTMLElement>('[data-panel][data-on="true"] h2');
  svg.style.visibility = title ? "visible" : "hidden";
  if (!title || !to) return;
  const box = svg.getBoundingClientRect();
  const from = title.getBoundingClientRect();
  const y = from.bottom - box.top + 14;
  const x = from.left - box.left;
  const turn = Math.max(x + 60, to.x - Math.abs(to.y - y));
  svg.querySelector("path")!.setAttribute("d", `M${x} ${y}H${turn}L${to.x} ${to.y}`);
  const dot = svg.querySelector("circle")!;
  dot.setAttribute("cx", String(to.x));
  dot.setAttribute("cy", String(to.y));
}
