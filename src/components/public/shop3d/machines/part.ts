/** What the four repair machines share: parts that come apart, circuit boards, pictures that change. */

import {
  T,
  box,
  canvasOf,
  card,
  dice,
  glass,
  group,
  matt,
  metal,
  paint,
  rod,
  smooth,
  span,
  type Vec3,
} from "../kit";

export interface Part {
  root: T.Group;
  /** Its place in the closed machine, in the opened one, and how far it steps forward when shown. */
  rest: Vec3;
  apart: Vec3;
  lift: Vec3;
}

export interface Machine {
  parts: Record<string, Part>;
  /** What each repair does, from 0 (faulty) to 1 (repaired). */
  repairs: Record<string, (k: number) => void>;
  /** Put away what only belongs to one repair. */
  tidy?: () => void;
  /** Everything that moves by itself. `still` asks for no movement. */
  idle: (dt: number, now: number, still: boolean) => void;
  scale: number;
  /** How the closed machine is turned towards you. */
  yaw: number;
}

export const part = (rest: Vec3, apart: Vec3, lift: Vec3, ...children: T.Object3D[]): Part => ({
  root: group(...children),
  rest,
  apart,
  lift,
});

/** Mark something that keeps moving, so it is not welded to its neighbours. */
export function live<O extends T.Object3D>(o: O): O {
  o.userData.live = true;
  return o;
}

/** Eased progress of one piece of a repair. */
export const during = (k: number, from: number, to: number) => smooth(span(k, from, to));

export const black = () => paint(0x14181e, { roughness: 0.52 });
export const gold = () => metal(0xe6b13c, { roughness: 0.28 });
export const steel = () => metal(0xb4bcc5, { roughness: 0.32 });
export const copper = () => metal(0xd9814a, { roughness: 0.25 });

export function circuit(w: number, h: number, seed = 7) {
  const roll = dice(seed);
  const plane = card(
    w,
    h,
    (c) => {
      c.fillStyle = "#0c5f47";
      c.fillRect(0, 0, w, h);
      c.lineWidth = 0.012;
      for (let y = 0.05; y < h; y += 0.05) {
        c.strokeStyle = roll() > 0.4 ? "#1f8a67" : "#2fa67f";
        const a = roll() * w * 0.5;
        const drop = (roll() - 0.5) * 0.4;
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(a, y);
        c.lineTo(a + Math.abs(drop), y + drop);
        c.lineTo(w * (0.6 + roll() * 0.4), y + drop);
        c.stroke();
      }
      for (let i = 0; i < 46 * w * h; i++) {
        c.fillStyle = "#e6b13c";
        c.beginPath();
        c.arc(roll() * w, roll() * h, 0.013, 0, 7);
        c.fill();
      }
      c.fillStyle = "#dff3ea";
      for (let i = 0; i < 16 * w; i++) c.fillRect(roll() * w, roll() * h, 0.07, 0.014);
    },
    200,
    { roughness: 0.45 },
  );
  return plane;
}

/** A flat board lying down with its picture on top. */
export function board(w: number, d: number, seed = 7) {
  const face = circuit(w, d, seed);
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.032;
  return group(box([w, 0.06, d], paint(0x0c5f47), { r: 0.02 }), face);
}

/** A picture that is painted again as the repair goes on. */
export function changing(
  w: number,
  h: number,
  px: number,
  draw: (c: CanvasRenderingContext2D, k: number) => void,
) {
  const canvas = canvasOf(w, h, (c) => draw(c, 1), px);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  const c = canvas.getContext("2d")!;
  let shown = 50;
  return {
    texture,
    draw: (k: number) => {
      const step = Math.round(k * 50);
      if (step === shown) return;
      shown = step;
      c.clearRect(0, 0, w, h);
      draw(c, step / 50);
      texture.needsUpdate = true;
    },
  };
}

/** The screen while a system is being put back, then the finished desktop. */
export function booting(
  w: number,
  h: number,
  px: number,
  desktop: (c: CanvasRenderingContext2D) => void,
  font: string,
) {
  return changing(w, h, px, (c, k) => {
    if (k >= 1) return desktop(c);
    c.fillStyle = "#0b57d0";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#fff";
    const q = h * 0.11;
    for (const [x, y] of [
      [-1, 0],
      [0, 0],
      [-1, 1],
      [0, 1],
    ] as const) {
      c.fillRect(w / 2 + x * q * 1.1 + q * 0.05, h * 0.2 + y * q * 1.1, q, q);
    }
    c.fillStyle = "rgb(255 255 255/.34)";
    c.fillRect(w * 0.26, h * 0.62, w * 0.48, h * 0.028);
    c.fillStyle = "#fff";
    c.fillRect(w * 0.26, h * 0.62, w * 0.48 * k, h * 0.028);
    c.font = font;
    c.textAlign = "center";
    c.fillText(`${Math.round(k * 100)}%`, w / 2, h * 0.8);
    c.textAlign = "left";
  });
}

export function lit(texture: T.Texture, w: number, h: number, transparent = false) {
  return new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: texture, toneMapped: false, transparent }),
  );
}

/** Dust that sits on a fan and flies off when it is cleaned. */
export function dusting(center: Vec3, radius: number, axis: "x" | "y", count = 60) {
  const roll = dice(97);
  const seeds = Array.from(
    { length: count },
    () => [roll() * 6.283, Math.sqrt(roll()), roll()] as const,
  );
  const mesh = live(
    new T.InstancedMesh(
      new T.IcosahedronGeometry(0.05, 0),
      matt(0xb9b2a6, { roughness: 1 }),
      count,
    ),
  );
  mesh.frustumCulled = false;
  const m = new T.Matrix4();
  const at = new T.Vector3();
  const turn = new T.Quaternion();
  const size = new T.Vector3();
  const blow = (k: number) => {
    seeds.forEach(([angle, out, s], i) => {
      const d = radius * (0.25 + out * 0.8) + k * (1.2 + s * 1.7);
      const a = angle + k * 1.2;
      const up = 0.1 + k * (0.3 + s * 1.2);
      if (axis === "y") at.set(Math.cos(a) * d, up, Math.sin(a) * d);
      else at.set(up, Math.cos(a) * d, Math.sin(a) * d);
      at.x += center[0];
      at.y += center[1];
      at.z += center[2];
      size.setScalar(Math.max(0.001, (0.6 + s) * (1 - k)));
      mesh.setMatrixAt(i, m.compose(at, turn, size));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  blow(0);
  return { mesh, blow };
}

/** A fan with curved blades, turning about y. */
export function fan(radius: number, blades: number, color: number, hub = 0xff7a1a) {
  const wing = paint(color, { roughness: 0.4 });
  const g = live(group(rod(radius * 0.32, radius * 0.32, 0.14, paint(hub), { sides: 24 })));
  for (let i = 0; i < blades; i++) {
    const shape = new T.Shape();
    shape.moveTo(radius * 0.28, -0.06);
    shape.quadraticCurveTo(radius * 0.7, -radius * 0.34, radius * 0.96, -radius * 0.1);
    shape.lineTo(radius * 0.9, radius * 0.2);
    shape.quadraticCurveTo(radius * 0.6, radius * 0.02, radius * 0.28, 0.1);
    const blade = new T.Mesh(
      new T.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false }),
      wing,
    );
    blade.rotation.x = -Math.PI / 2 + 0.34;
    blade.castShadow = true;
    const arm = group(blade);
    arm.rotation.y = (i / blades) * Math.PI * 2;
    g.add(arm);
  }
  return g;
}

export const pane = (w: number, h: number, d: number, opacity = 0.24) =>
  box([w, h, d], glass(0xcfe6f7, opacity), { r: 0.02 });
