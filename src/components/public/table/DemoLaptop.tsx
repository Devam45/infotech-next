/**
 * One demo laptop from the shop's table, in CSS 3D: a black glass screen
 * in a brushed-aluminium rim with a hinge, and an aluminium deck with its
 * keyboard well, trackpad, dealer sticker and power light. Every unit is
 * switched on; the one in focus (`awake`) is at full brightness with its
 * light on the table, the rest idle dimmed. The screen's content is real
 * HTML: pass `children` for a custom screen, or a title and description.
 */

import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Hue = "coral" | "violet" | "mint" | "sunset";

export const HUE_VARS: Record<Hue, CSSProperties> = {
  coral: { "--hue-a": "var(--scr-coral-a)", "--hue-b": "var(--scr-coral-b)" } as CSSProperties,
  violet: { "--hue-a": "var(--scr-violet-a)", "--hue-b": "var(--scr-violet-b)" } as CSSProperties,
  mint: { "--hue-a": "var(--scr-mint-a)", "--hue-b": "var(--scr-mint-b)" } as CSSProperties,
  sunset: { "--hue-a": "var(--scr-sunset-a)", "--hue-b": "var(--scr-sunset-b)" } as CSSProperties,
};

// Written out in full so Tailwind keeps these globals.css classes.
export const WALL: Record<Hue, string> = {
  coral: "wall-coral",
  violet: "wall-violet",
  mint: "wall-mint",
  sunset: "wall-sunset",
};

type Props = {
  hue: Hue;
  awake: boolean;
  title?: string;
  description?: string;
  /** The dealer sticker on the palm rest (a brand the shop is authorized for). */
  sticker?: string;
  children?: ReactNode;
  className?: string;
};

export function DemoLaptop({ hue, awake, title, description, sticker, children, className }: Props) {
  return (
    <div className={cn("laptop block", className)} data-awake={awake} style={HUE_VARS[hue]}>
      <div aria-hidden="true" className="laptop-spill" />
      <div className="laptop-lid block">
        <div className="laptop-screen block">
          <div className="screen-on wallpaper flex flex-col justify-end p-[6%] text-left text-white">
            {children ?? (
              // Sized to the screen (cqw), not the window, so the text fits a small unit in a row as well as a big one.
              <div className="block rounded-xl bg-black/45 p-[5%]">
                <div className="line-clamp-2 font-display text-[clamp(1rem,8cqw,2rem)] font-bold leading-tight">
                  {title}
                </div>
                {description && (
                  <div className="screen-note mt-1 line-clamp-2 text-[clamp(0.75rem,4.6cqw,0.95rem)] leading-snug text-white/90">
                    {description}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="laptop-deck block">
        <div className="laptop-keys" />
        <div className="laptop-pad" />
        {sticker && <div className="laptop-sticker">{sticker}</div>}
        <div className="laptop-led" />
      </div>
    </div>
  );
}
