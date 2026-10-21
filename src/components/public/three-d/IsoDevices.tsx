/**
 * 3D device illustrations drawn as isometric SVG: each device is a list of
 * boxes, flat panels and discs in (x, y, z) units, projected and shaded
 * here — top face lightest, front faces darker — so every device shares
 * one light source and one palette. They are drawings of kinds of device,
 * never presented as the shop's own stock.
 */

import { useId, type CSSProperties } from "react";

type P3 = readonly [number, number, number];
type Shape = { pts: P3[]; fill: string; opacity?: number };
type Tone = { top: string; front: string; side: string };

const TONES = {
  metal: { top: "#f1f5fb", front: "#c3cee3", side: "#d9e1f0" },
  white: { top: "#ffffff", front: "#dbe3f0", side: "#eef2f9" },
  dark: { top: "#334155", front: "#0f172a", side: "#1e293b" },
  blue: { top: "#93c5fd", front: "#1d4ed8", side: "#3b82f6" },
  violet: { top: "#c4b5fd", front: "#6d28d9", side: "#8b5cf6" },
  cyan: { top: "#a5f3fc", front: "#0891b2", side: "#22d3ee" },
} satisfies Record<string, Tone>;
type ToneName = keyof typeof TONES;
type DeviceProps = { title: string; className?: string; style?: CSSProperties };

const COS = Math.cos(Math.PI / 6);
const project = ([x, y, z]: P3) => [(x - y) * COS, (x + y) * 0.5 - z] as const;

/** A box from (x, y, z) with width w (x), depth d (y), height h (z): its three visible faces. */
function box(x: number, y: number, z: number, w: number, d: number, h: number, tone: ToneName): Shape[] {
  const t = TONES[tone];
  return [
    { fill: t.top, pts: [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]] },
    { fill: t.front, pts: [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]] },
    { fill: t.side, pts: [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]] },
  ];
}

/** A flat rectangle lying on the plane z = const (a top surface). */
const onTop = (z: number, x0: number, y0: number, x1: number, y1: number, fill: string, opacity?: number): Shape => ({
  fill,
  opacity,
  pts: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]],
});

/** A flat rectangle on the plane y = const (a front surface, e.g. a screen). */
const onFront = (y: number, x0: number, z0: number, x1: number, z1: number, fill: string, opacity?: number): Shape => ({
  fill,
  opacity,
  pts: [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]],
});

/** A disc on the plane x = const (a lens facing right) or y = const (a light facing front). */
function disc(plane: "x" | "y", at: number, u: number, z: number, r: number, fill: string): Shape {
  const pts: P3[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const du = Math.cos(a) * r;
    const dz = Math.sin(a) * r;
    pts.push(plane === "x" ? [at, u + du, z + dz] : [u + du, at, z + dz]);
  }
  return { fill, pts };
}

function IsoScene({ shapes, title, className, style }: DeviceProps & { shapes: Shape[] }) {
  const id = useId().replace(/:/g, "");
  const flat = shapes.map((s) => ({ ...s, pts2: s.pts.map(project) }));
  const xs = flat.flatMap((s) => s.pts2.map((p) => p[0]));
  const ys = flat.flatMap((s) => s.pts2.map((p) => p[1]));
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pad = 14;
  const fill = (f: string) =>
    f === "screen" ? `url(#${id}-screen)` : f === "glow" ? `url(#${id}-glow)` : f;

  return (
    <svg
      viewBox={`${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2 + 10}`}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      className={className}
      style={style}
    >
      <defs>
        <linearGradient id={`${id}-screen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2563eb" />
          <stop offset="0.55" stopColor="#7c3aed" />
          <stop offset="1" stopColor="#06b6d4" />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#a5f3fc" />
          <stop offset="1" stopColor="#06b6d4" />
        </radialGradient>
        <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <ellipse
        cx={(minX + maxX) / 2}
        cy={maxY + 2}
        rx={(maxX - minX) * 0.4}
        ry={9}
        fill="#1e3a8a"
        opacity={0.22}
        filter={`url(#${id}-blur)`}
      />
      {flat.map((s, i) => (
        <polygon
          key={i}
          points={s.pts2.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")}
          fill={fill(s.fill)}
          opacity={s.opacity}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}



/** Lines of an app on a screen: a header bar and two rows of cards. */
function screenUi(y: number, x0: number, z0: number, x1: number, z1: number): Shape[] {
  const w = x1 - x0;
  const h = z1 - z0;
  return [
    onFront(y, x0 + w * 0.06, z1 - h * 0.16, x1 - w * 0.06, z1 - h * 0.08, "#ffffff", 0.85),
    onFront(y, x0 + w * 0.06, z0 + h * 0.42, x0 + w * 0.46, z1 - h * 0.26, "#ffffff", 0.35),
    onFront(y, x0 + w * 0.52, z0 + h * 0.42, x1 - w * 0.06, z1 - h * 0.26, "#ffffff", 0.35),
    onFront(y, x0 + w * 0.06, z0 + h * 0.12, x1 - w * 0.3, z0 + h * 0.3, "#ffffff", 0.22),
  ];
}

export function IsoLaptop(props: DeviceProps) {
  const keys: Shape[] = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 11; c++) {
      const x = 14 + c * 9.4;
      const y = 22 + r * 8.6;
      keys.push(onTop(6.01, x, y, x + 7.4, y + 6.6, "#cbd5e1"));
    }
  return (
    <IsoScene
      {...props}
      shapes={[
        ...box(0, 0, 0, 130, 86, 6, "metal"),
        onTop(6, 10, 18, 120, 58, "#e2e8f0"),
        ...keys,
        onTop(6.01, 48, 64, 82, 80, "#e2e8f0"),
        ...box(0, 0, 6, 130, 5, 86, "metal"),
        onFront(5.01, 6, 12, 124, 88, "screen"),
        ...screenUi(5.02, 6, 12, 124, 88),
      ]}
    />
  );
}

export function IsoDesktop(props: DeviceProps) {
  return (
    <IsoScene
      {...props}
      shapes={[
        ...box(40, 26, 0, 40, 22, 3, "metal"),
        ...box(55, 30, 3, 10, 6, 28, "metal"),
        ...box(0, 30, 26, 120, 6, 74, "dark"),
        onFront(36.01, 5, 31, 115, 96, "screen"),
        ...screenUi(36.02, 5, 31, 115, 96),
        ...box(140, 6, 0, 38, 74, 92, "white"),
        onFront(80.01, 146, 72, 172, 84, "#cbd5e1"),
        disc("y", 80.02, 159, 58, 4, "glow"),
        ...[0, 1, 2, 3, 4].map((i) => onFront(80.02, 148, 14 + i * 7, 170, 17 + i * 7, "#cbd5e1")),
        ...box(8, 62, 0, 104, 30, 4, "white"),
        onTop(4.01, 14, 66, 106, 88, "#e2e8f0"),
      ]}
    />
  );
}

export function IsoPrinter(props: DeviceProps) {
  return (
    <IsoScene
      {...props}
      shapes={[
        ...box(22, -12, 40, 76, 4, 46, "white"),
        ...[0, 1, 2, 3].map((i) => onFront(-7.99, 30, 74 - i * 8, 86 - i * 9, 77 - i * 8, "#93c5fd")),
        ...box(0, 0, 0, 120, 82, 40, "white"),
        onTop(40.01, 14, 10, 106, 52, "#334155"),
        onFront(82.01, 0, 4, 120, 9, "#2563eb"),
        onFront(82.01, 78, 22, 112, 34, "screen"),
        disc("y", 82.02, 14, 28, 3.5, "glow"),
        disc("y", 82.02, 26, 28, 3.5, "#cbd5e1"),
        ...box(24, 82, 14, 72, 30, 2, "white"),
        ...[0, 1, 2].map((i) => onTop(16.01, 32, 88 + i * 7, 84 - i * 10, 91 + i * 7, "#94a3b8")),
      ]}
    />
  );
}

export function IsoCctv(props: DeviceProps) {
  return (
    <IsoScene
      {...props}
      shapes={[
        ...box(28, 28, 0, 44, 44, 6, "white"),
        ...box(45, 45, 6, 10, 10, 40, "metal"),
        ...box(0, 34, 46, 100, 32, 32, "white"),
        disc("x", 100.01, 50, 62, 12, "#0f172a"),
        disc("x", 100.02, 50, 62, 7, "screen"),
        disc("x", 100.03, 47, 65, 2.4, "#ffffff"),
        ...box(-4, 30, 78, 112, 40, 4, "blue"),
        disc("y", 66.01, 82, 70, 2.6, "#ef4444"),
      ]}
    />
  );
}

export function IsoRouter(props: DeviceProps) {
  return (
    <IsoScene
      {...props}
      shapes={[
        ...box(0, 0, 0, 132, 72, 18, "white"),
        onTop(18.01, 10, 14, 122, 60, "screen", 0.9),
        ...box(14, 4, 18, 6, 6, 62, "dark"),
        ...box(62, 4, 18, 6, 6, 74, "dark"),
        ...box(110, 4, 18, 6, 6, 62, "dark"),
        ...[0, 1, 2, 3, 4].map((i) => disc("y", 72.01, 20 + i * 12, 9, 2.6, i < 3 ? "glow" : "#cbd5e1")),
      ]}
    />
  );
}

export function IsoChip(props: DeviceProps) {
  // Pins behind the chip are drawn before it, pins in front after it.
  const backPins: Shape[] = [];
  const frontPins: Shape[] = [];
  for (let i = 0; i < 6; i++) {
    const p = 36 + i * 9.6;
    backPins.push(...box(p, 24, 4, 4, 6, 2, "metal"), ...box(24, p, 4, 6, 4, 2, "metal"));
    frontPins.push(...box(p, 90, 4, 4, 6, 2, "metal"), ...box(90, p, 4, 6, 4, 2, "metal"));
  }
  const traces = [0, 1, 2, 3].map((i) => onTop(4.01, 6, 10 + i * 7, 22 + i * 4, 12 + i * 7, "#22d3ee", 0.7));
  return (
    <IsoScene
      {...props}
      shapes={[
        ...box(0, 0, 0, 120, 120, 4, "blue"),
        ...traces,
        onTop(4.01, 100, 70, 114, 72, "#22d3ee", 0.7),
        onTop(4.01, 100, 80, 110, 82, "#22d3ee", 0.7),
        ...backPins,
        ...box(30, 30, 4, 60, 60, 8, "dark"),
        ...box(44, 44, 12, 32, 32, 3, "metal"),
        onTop(15.01, 50, 50, 70, 70, "screen"),
        ...frontPins,
      ]}
    />
  );
}
