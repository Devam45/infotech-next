"use client";

/**
 * The machine in 3D. A still picture of it stands there first and stays when
 * the browser has no WebGL; the list beside it says everything either way.
 */

import { useEffect, useRef, useState, type RefObject } from "react";
import { useTheme } from "next-themes";
import { Box } from "lucide-react";
import type { DeviceType } from "@/core/domain/Ticket";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { use3d } from "@/components/public/shop3d/use-3d";
import type { Lens, RepairScene } from "@/components/public/shop3d/repair-scene";
import { cn } from "@/lib/utils";

export function RepairPicture({
  device,
  step,
  cover,
  alone = false,
  scene,
  onPick,
  onLens,
}: {
  device: DeviceType;
  /** -1 is the whole machine. */
  step: number;
  cover: boolean;
  /** Nothing lies over the picture, as in the chat. */
  alone?: boolean;
  scene: RefObject<RepairScene | null>;
  onPick: (step: number | null) => void;
  onLens: (lens: Lens) => void;
}) {
  const { t } = useI18n();
  const shop = useShop();
  const night = useTheme().resolvedTheme === "dark";
  const host = useRef<HTMLDivElement>(null);
  const { loading, ask, load } = use3d(host);
  const [live, setLive] = useState(false);
  const now = useRef({ device, step, cover, alone, night, onPick });
  now.current = { device, step, cover, alone, night, onPick };

  useEffect(() => {
    if (!loading) return;
    let gone = false;
    let made: RepairScene | null = null;
    const tell = (to: RepairScene) => {
      to.show(now.current.device, now.current.step);
      to.cover = now.current.cover;
      to.alone = now.current.alone;
      to.setNight(now.current.night);
    };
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
      made.onLens = onLens;
      tell(made);
      await made.start();
      if (gone) return;
      // the visitor may have moved on in the meantime
      tell(made);
      scene.current = made;
      setLive(true);
    })();
    return () => {
      gone = true;
      made?.dispose();
      scene.current = null;
    };
  }, [loading, scene, shop.short_name, onLens]);

  useEffect(() => scene.current?.show(device, step), [scene, device, step]);
  useEffect(() => scene.current?.setNight(night), [scene, night]);
  useEffect(() => {
    if (scene.current) scene.current.cover = cover;
  }, [scene, cover]);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small ready-made still */}
      <img
        src={`/walk/${device}.webp`}
        alt=""
        className={cn(
          "pointer-events-none absolute left-1/2 top-1/2 aspect-square max-w-none -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300",
          alone ? "h-full" : "narrow:w-[96%] narrow:-translate-y-[51%] wide:h-full",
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
      {ask && !live && (
        <button
          type="button"
          onClick={load}
          className="btn btn-paper absolute left-1/2 top-1/2 -translate-x-1/2"
        >
          <Box aria-hidden="true" />
          {t.walk.seeRepair}
        </button>
      )}
    </>
  );
}
