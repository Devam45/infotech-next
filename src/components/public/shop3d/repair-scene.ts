/**
 * The four machines, inside out. With the cover on, a machine stands closed
 * and a round lens shows what is under its skin. With the cover off, it opens
 * up part by part; a step brings its faulty part forward, fades the others
 * and plays the repair once. The page decides machine, cover and step.
 */

import type { DeviceType } from "@/core/domain/Ticket";
import { REPAIR_STEPS, type RepairStep } from "../repairs/repair-steps";
import {
  T,
  Spring,
  breathe,
  clamp,
  createStage,
  mix,
  pageFonts,
  prefersStill,
  weld,
  type Fonts,
  type Vec3,
} from "./kit";
import { createLens } from "./lens";
import { buildCamera } from "./machines/camera";
import { buildDesktop } from "./machines/desktop";
import { buildLaptop } from "./machines/laptop";
import type { Machine } from "./machines/part";
import { buildPrinter } from "./machines/printer";
import { isWide } from "@/lib/wide";

export interface Lens {
  x: number;
  y: number;
  /** 0: no lens. */
  r: number;
  /** The repair whose part is under the lens. */
  step: number | null;
}

export interface RepairScene {
  /** -1 is the whole machine. */
  show: (device: DeviceType, step: number) => void;
  /** Whether the machine is closed. */
  cover: boolean;
  /** The picture has no list over it: the machine stands in the middle. */
  alone: boolean;
  setNight: (night: boolean) => void;
  /** Hold the lens at a point of the picture, in pixels; null lets it wander. */
  aim: (at: { x: number; y: number } | null) => void;
  /** Repeat the repair of the current step. */
  replay: () => void;
  /** Where the lens is, with every picture. */
  onLens: (lens: Lens) => void;
  /** A part was clicked: its step, or null for one without a repair. */
  onPick: (step: number | null) => void;
  start: () => Promise<void>;
  dispose: () => void;
}

const BUILD: Record<DeviceType, (name: string, fonts: Fonts) => Machine> = {
  laptop: buildLaptop,
  desktop: buildDesktop,
  printer: buildPrinter,
  cctv: buildCamera,
};

/** The parts the lens looks through. */
const SKIN: Record<DeviceType, string[]> = {
  laptop: ["deck"],
  desktop: ["side"],
  printer: ["lid", "body", "paper"],
  cctv: ["barrel", "hood", "front"],
};

/** `--c-glow` by day and by night: the ground once the cover is off. */
const INSIDE = { day: 0xf3d9b1, night: 0xdbb888 } as const;

const REPAIR_SECONDS = 2.3;
const REPAIR_DELAY = 0.55;

interface Tinted {
  material: T.MeshStandardMaterial;
  color: T.Color;
  /** How much light it had before it was faded. */
  shine: number;
}

interface Standing {
  machine: Machine;
  hold: T.Group;
  /** Machines drop in from above and leave downwards. */
  drop: Spring;
  /** The lowest point of the closed machine: where its floor is. */
  low: number;
  parts: { name: string; root: T.Group; lift: Spring; fade: Spring; tints: Tinted[] }[];
}

/** A photographer's room: one big soft light above, two long ones at the sides. */
function photoStudio() {
  const room = new T.Scene();
  room.background = new T.Color(0x24262a);
  const light = (w: number, h: number, at: Vec3, power: number) => {
    const panel = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        color: new T.Color(0xffffff).multiplyScalar(power),
        side: T.DoubleSide,
      }),
    );
    panel.position.set(...at);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  };
  light(9, 5, [0, 9, 1], 7);
  light(1.4, 9, [-9, 3, 3], 11);
  light(1, 9, [9, 2, -2], 9);
  light(7, 2, [2, 2, 10], 1.6);
  light(18, 18, [0, -9, 0], 0.5);
  return room;
}

export async function buildRepairs(host: HTMLElement, name: string): Promise<RepairScene | null> {
  const fonts = await pageFonts(name);
  const stage = createStage(host, {
    fov: 22,
    light: [-5, 13, 5],
    shadowBox: [-7, 7, 7, -7],
    studio: photoStudio(),
  });
  if (!stage) return null;
  await breathe();
  const { scene, camera, renderer, sun } = stage;
  renderer.shadowMap.autoUpdate = true;
  scene.environmentIntensity = 0.95;
  sun.intensity = 2.1;
  const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const pivot = new T.Group();
  scene.add(floor, pivot);
  const lens = createLens(renderer);

  const built = new Map<DeviceType, Standing>();
  /** A machine is only built when somebody asks for it. */
  const stand = (device: DeviceType) => {
    const have = built.get(device);
    if (have) return have;
    const machine = BUILD[device](name, fonts);
    const hold = new T.Group();
    const inner = new T.Group();
    inner.scale.setScalar(machine.scale);
    hold.add(inner);
    const closed = new T.Box3();
    const parts = Object.entries(machine.parts).map(([part, { root, rest }]) => {
      inner.add(weld(root));
      root.position.set(...rest);
      if (rest[1] > -5) closed.expandByObject(root);
      const tints: Tinted[] = [];
      root.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        o.userData.part = part;
        const material = o.material as T.MeshStandardMaterial;
        if (tints.some((t) => t.material === material)) return;
        tints.push({
          material,
          color: material.color.clone(),
          shine: material.envMapIntensity ?? 1,
        });
      });
      return { name: part, root, lift: new Spring(0, 64, 13), fade: new Spring(0, 60, 14), tints };
    });
    pivot.add(hold);
    const drop = new Spring(built.size ? 9 : 0, 60, 13);
    const s: Standing = { machine, hold, drop, low: closed.min.y, parts };
    finish(s);
    built.set(device, s);
    return s;
  };
  const finish = ({ machine }: Standing) => {
    Object.values(machine.repairs).forEach((run) => run(1));
    machine.tidy?.();
  };
  const stepOf = (part: string | undefined) => {
    const found = REPAIR_STEPS[device].findIndex((one) => one.parts.includes(part ?? ""));
    return found < 0 ? null : found;
  };

  let device: DeviceType = "laptop";
  let step = -1;
  let since = -10;
  let time = 0;
  let turned = 0;
  let dragging: { x: number; from: number } | null = null;
  let dragged = false;
  let hovered: string | null = null;
  let phone = false;
  let size: [number, number] = [1, 1];
  let far = 19;
  let aimed: { x: number; y: number } | null = null;
  let frame = 0;
  const glass: Lens = { x: 0, y: 0, r: 0, step: null };

  const apart = new Spring(0, 46, 12);
  const turn = new Spring(-0.9, 30, 10);
  const px = new Spring(0, 24, 9);
  const py = new Spring(0, 24, 9);
  const zoom = new Spring(0.9, 40, 12);
  const aside = new Spring(0, 40, 12);
  const rise = new Spring(0, 40, 12);
  const low = new Spring(-1, 40, 12);
  /** The skin comes down from above once the lens has opened the whole machine. */
  const landing = new Spring(0, 34, 10);
  const ground = new T.Color(INSIDE.day);
  const ghost = new T.Color().copy(ground).multiplyScalar(0.78);

  stage.onFit = (w, h) => {
    size = [w, h];
    phone = !isWide();
    far = phone ? 19 / Math.min(w / h, 1) : Math.max(19, 27 / Math.min(w / h, 1.5));
    lens.fit(w, h);
  };

  const api: RepairScene = {
    show: (to, at) => {
      if (to !== device) turned = 0;
      if (to === device && at === step) return;
      built.forEach(finish);
      device = to;
      step = at;
      since = time;
    },
    cover: true,
    alone: false,
    setNight: (night) => {
      ground.set(INSIDE[night ? "night" : "day"]);
      ghost.copy(ground).multiplyScalar(0.78);
    },
    aim: (at) => {
      aimed = at;
    },
    replay: () => {
      since = time - REPAIR_DELAY + 0.1;
    },
    onLens: () => {},
    onPick: () => {},
    start: async () => {
      stand(device);
      await breathe();
      await stage.start();
    },
    dispose: () => {
      lens.dispose();
      stage.dispose();
    },
  };

  /** The lens glides to where it is wanted and grows over everything when the cover comes off. */
  const moveLens = (dt: number, now: number, still: boolean) => {
    const [w, h] = size;
    const x = aimed?.x ?? w * (0.5 + (still ? 0.05 : Math.sin(now * 0.42) * (phone ? 0.2 : 0.13)));
    const y = aimed?.y ?? h * ((phone ? 0.46 : 0.5) + (still ? 0.02 : Math.cos(now * 0.55) * 0.06));
    if (!frame) Object.assign(glass, { x, y });
    const follow = still ? 1 : 1 - Math.exp(-dt * (aimed ? 16 : 3));
    glass.x += (x - glass.x) * follow;
    glass.y += (y - glass.y) * follow;
    const whole = Math.hypot(w, h) * 1.05;
    const to = api.cover ? Math.min(w, h) * (phone ? 0.27 : 0.235) : whole;
    glass.r += (to - glass.r) * (still ? 1 : 1 - Math.exp(-dt * (api.cover ? 7 : 5)));
    if (!api.cover && glass.r > whole * 0.93) glass.r = whole;
    return glass.r >= whole;
  };

  let opened = false;
  stage.onTick = (dt, now) => {
    time = now;
    const still = prefersStill();
    const s = stand(device);
    const { machine } = s;
    const steps = REPAIR_STEPS[device];
    const current: RepairStep | undefined = api.cover ? undefined : steps[step];

    built.forEach((other) => {
      const mine = other === s;
      if (mine && other.drop.v < -7) other.drop.jump(9);
      other.drop.to = mine ? 0 : -11;
      const y = other.drop.step(dt);
      other.hold.position.y = y;
      other.hold.visible = Math.abs(y) < 8.8;
    });

    const all = moveLens(dt, now, still);
    if (all && !opened) landing.jump(5);
    opened = all;

    apart.to = api.cover || current?.closed ? 0 : (current?.open ?? steps[0]!.open ?? 0.85);
    const e = apart.step(dt);
    px.to = stage.pointer.x;
    py.to = stage.pointer.y;
    const sway = still ? 0 : Math.sin(now * 0.35) * 0.05;
    turn.to = machine.yaw + turned + px.step(dt) * 0.12 + sway + Math.max(0, step) * 0.05;
    pivot.rotation.y = turn.step(dt);
    low.to = s.low - 0.02 - e * 2.1;
    floor.position.y = low.step(dt);

    // the repair starts a moment after you arrive
    if (current) {
      const k = still ? 1 : clamp((now - since - REPAIR_DELAY) / REPAIR_SECONDS);
      machine.repairs[current.repair]?.(k);
    }

    const skins = SKIN[device];
    const down = opened ? landing.step(dt) : 0;
    for (const p of s.parts) {
      const { rest, apart: away, lift } = machine.parts[p.name]!;
      const front = !current || current.parts.length === 0 || current.parts.includes(p.name);
      const waiting = rest[1] < -5;
      p.fade.to = front || (current?.closed && !waiting) ? 0 : hovered === p.name ? 0.35 : 0.82;
      p.lift.to = current && current.parts.includes(p.name) ? 1 : 0;
      const l = p.lift.step(dt);
      p.root.position.set(
        mix(rest[0], away[0], e) + lift[0] * l,
        mix(rest[1], away[1], e) + lift[1] * l + (skins.includes(p.name) ? down : 0),
        mix(rest[2], away[2], e) + lift[2] * l,
      );
      p.root.visible = !waiting || l > 0.02;
      const f = p.fade.step(dt);
      for (const t of p.tints) {
        t.material.color.lerpColors(t.color, ghost, clamp(f));
        if ("envMapIntensity" in t.material) t.material.envMapIntensity = t.shine * (1 - f * 0.75);
      }
    }
    machine.idle(dt, now, still);

    // On wide screens the list stands at the right, on phones at the bottom.
    const [w, h] = size;
    zoom.to = api.cover ? (phone ? 0.86 : 0.9) : api.alone ? 0.76 : 0.7;
    aside.to = api.cover || phone || api.alone ? 0 : 0.15;
    rise.to = !api.cover ? (api.alone ? -0.05 : 0) : phone ? 0.045 : 0.03;
    if (phone && !api.cover && !api.alone) {
      // between the machine buttons (64 px) and the list or the one repair (330 px)
      const room = Math.max(120, (step < 0 ? h * 0.38 : h - 330) - 64);
      zoom.to = Math.min(0.62, (0.9 * room) / w);
      rise.to = 0.5 - (64 + room / 2 + 0.09 * w * zoom.to) / h;
    }
    const distance = far / zoom.step(dt);
    const pitch = clamp(0.42 + py.step(dt) * 0.05, 0.05, 1.3);
    camera.setViewOffset(w, h, w * aside.step(dt), h * rise.step(dt), w, h);
    camera.position.set(0, Math.sin(pitch) * distance, Math.cos(pitch) * distance);
    camera.lookAt(0, 0.35, 0);

    if (api.cover && frame % 8 === 0) {
      camera.updateMatrixWorld();
      glass.step = stepOf(partAt(glass.x, glass.y, skins));
    }
    if (!api.cover) glass.step = null;
    frame++;
    api.onLens(glass);
  };

  const render = () => renderer.render(scene, camera);
  stage.draw = () => {
    if (opened) return render();
    const s = built.get(device)!;
    const { parts } = s.machine;
    lens.draw(glass, render, () => {
      // the board would lie hidden in its tray once the skin is gone: lower the tray
      const tray = parts.cover?.root;
      for (const skin of SKIN[device]) parts[skin]!.root.visible = false;
      if (tray) tray.position.y -= 0.17;
      renderer.shadowMap.autoUpdate = false;
      render();
      renderer.shadowMap.autoUpdate = true;
    });
  };

  // ---- the lens follows the pointer; with the cover off, drag turns the machine ----
  const canvas = renderer.domElement;
  const ray = new T.Raycaster();
  const at = new T.Vector2();
  const partAt = (x: number, y: number, without: string[] = []) => {
    at.set((x / size[0]) * 2 - 1, 1 - (y / size[1]) * 2);
    ray.setFromCamera(at, camera);
    const s = built.get(device);
    const hit =
      s &&
      ray
        .intersectObject(s.hold, true)
        .find((one) => one.object.visible && !without.includes(one.object.userData.part as string));
    return hit?.object.userData.part as string | undefined;
  };
  const place = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  canvas.addEventListener("pointerdown", (e) => {
    dragged = false;
    if (!api.cover) dragging = { x: e.clientX, from: turned };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (dragging) {
      const dx = e.clientX - dragging.x;
      if (Math.abs(dx) > 8 && !dragged) {
        dragged = true;
        canvas.setPointerCapture(e.pointerId);
      }
      if (dragged) turned = dragging.from + dx * 0.009;
      return;
    }
    if (e.pointerType !== "mouse" || api.cover) return;
    const part = partAt(...place(e));
    hovered = part && stepOf(part) !== null ? part : null;
    canvas.style.cursor = hovered ? "pointer" : "grab";
  });
  const release = () => (dragging = null);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("pointerleave", () => (hovered = null));
  canvas.addEventListener("click", (e) => {
    if (dragged) return;
    const part = partAt(...place(e), api.cover ? SKIN[device] : []);
    if (part || api.cover) api.onPick(stepOf(part));
  });

  return api;
}
