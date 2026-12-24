/**
 * The four machines, opened and repaired. One machine stands on the stage;
 * a step brings its faulty part forward, fades the others into the page's
 * colour and plays the repair once. The page decides machine and step.
 */

import type { DeviceType } from "@/core/domain/Ticket";
import { INTRO_GROUND, REPAIR_STEPS, type RepairStep } from "../repairs/repair-steps";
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
} from "./kit";
import { buildCamera } from "./machines/camera";
import { buildDesktop } from "./machines/desktop";
import { buildLaptop } from "./machines/laptop";
import type { Machine } from "./machines/part";
import { buildPrinter } from "./machines/printer";
import { isWide } from "@/lib/wide";

export interface RepairScene {
  /** -1 is the whole machine before the first step. */
  show: (device: DeviceType, step: number) => void;
  /** How far the machine opens while you scroll towards the first step. */
  opening: number;
  /** Repeat the repair of the current step. */
  replay: () => void;
  onPick: (step: number) => void;
  onHover: (step: number | null) => void;
  /** Where the current part is, in pixels, or null when no line is needed. */
  onAnchor: (point: { x: number; y: number } | null) => void;
  start: () => Promise<void>;
  dispose: () => void;
}

const BUILD: Record<DeviceType, (name: string, fonts: Fonts) => Machine> = {
  laptop: buildLaptop,
  desktop: buildDesktop,
  printer: buildPrinter,
  cctv: buildCamera,
};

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
  parts: { name: string; root: T.Group; lift: Spring; fade: Spring; tints: Tinted[] }[];
}

const REPAIR_SECONDS = 2.3;
const REPAIR_DELAY = 0.65;

export async function buildRepairs(host: HTMLElement, name: string): Promise<RepairScene | null> {
  const fonts = await pageFonts(name);
  const stage = createStage(host, { fov: 24, light: [-4, 11, 6], shadowBox: [-7, 7, 7, -6] });
  if (!stage) return null;
  await breathe();
  const { scene, camera, renderer } = stage;
  renderer.shadowMap.autoUpdate = true;
  scene.environmentIntensity = 0.62;
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: 0.26 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.9;
  floor.receiveShadow = true;
  const pivot = new T.Group();
  scene.add(floor, pivot);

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
    const parts = Object.entries(machine.parts).map(([part, { root }]) => {
      inner.add(weld(root));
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
    const s: Standing = { machine, hold, drop: new Spring(built.size ? 7 : 0, 46, 10), parts };
    finish(s);
    built.set(device, s);
    return s;
  };
  const finish = ({ machine }: Standing) => {
    Object.values(machine.repairs).forEach((run) => run(1));
    machine.tidy?.();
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

  const apart = new Spring(0, 40, 11);
  const turn = new Spring(-0.9, 30, 10);
  const spin = new Spring(0, 30, 9);
  const px = new Spring(0, 24, 9);
  const ground = new T.Color(INTRO_GROUND);
  const goal = new T.Color(INTRO_GROUND);
  const ghost = new T.Color();
  const hsl = { h: 0, s: 0, l: 0 };
  const point = new T.Vector3();

  let far = 23;
  /** Close to the whole machine; far enough to see all the parts once it is open. */
  const stepBack = (e: number) => {
    const at = far * (phone ? 0.96 + 0.13 * e : 0.84 + 0.16 * e);
    camera.position.set(0, at * 0.4, at * 0.89);
    camera.lookAt(0, 0.25, 0);
  };

  stage.onFit = (w, h) => {
    phone = !isWide();
    const shape = w / h;
    far = phone ? 17.5 / Math.min(shape, 1) : shape < 1.4 ? 26 : 23;
    stepBack(apart.v);
    // on wide screens the text stands on the left, so the machine moves right
    camera.setViewOffset(w, h, phone ? 0 : -w * 0.19, 0, w, h);
  };

  const api: RepairScene = {
    show: (to, at) => {
      if (to !== device) turned = 0;
      if (to === device && at === step) return;
      built.forEach(finish);
      device = to;
      step = at;
      since = time;
      goal.set(at < 0 ? INTRO_GROUND : REPAIR_STEPS[to][at]!.ground);
    },
    opening: 0,
    replay: () => {
      since = time - REPAIR_DELAY + 0.1;
    },
    onPick: () => {},
    onHover: () => {},
    onAnchor: () => {},
    start: async () => {
      stand(device);
      await breathe();
      await stage.start();
    },
    dispose: stage.dispose,
  };

  stage.onTick = (dt, now) => {
    time = now;
    const still = prefersStill();
    const s = stand(device);
    const steps = REPAIR_STEPS[device];
    const current: RepairStep | undefined = steps[step];

    built.forEach((other) => {
      const mine = other === s;
      if (mine && other.drop.v < -6) other.drop.jump(7);
      other.drop.to = mine ? 0 : -8;
      const y = other.drop.step(dt);
      other.hold.position.y = y;
      other.hold.visible = Math.abs(y) < 7.6;
    });

    ground.lerp(goal, still ? 1 : Math.min(1, dt * 5));
    ground.getHSL(hsl);
    ghost.copy(ground).multiplyScalar(hsl.l > 0.45 ? 0.78 : 1.55);

    apart.to = current
      ? current.closed
        ? 0
        : (current.open ?? 1)
      : api.opening * (steps[0]!.open ?? 1);
    const e = apart.step(dt);
    stepBack(e);
    px.to = stage.pointer.x;
    turn.to = s.machine.yaw + (step < 0 ? 0 : 0.1 + (step % 5) * 0.1) + px.step(dt) * 0.1;
    spin.to = turned;
    pivot.rotation.y = turn.step(dt) + spin.step(dt);
    pivot.position.y = (phone ? -0.35 : -0.5) + e * (phone ? -0.35 : 0);

    // the repair starts a moment after you arrive
    if (current) {
      const k = still ? 1 : clamp((now - since - REPAIR_DELAY) / REPAIR_SECONDS);
      s.machine.repairs[current.repair]?.(k);
    }

    for (const p of s.parts) {
      const { rest, apart: away, lift } = s.machine.parts[p.name]!;
      const front = !current || current.parts.length === 0 || current.parts.includes(p.name);
      const waiting = rest[1] < -5;
      p.fade.to = front || (current?.closed && !waiting) ? 0 : hovered === p.name ? 0.35 : 0.82;
      p.lift.to = current && current.parts.includes(p.name) ? 1 : 0;
      const l = p.lift.step(dt);
      p.root.position.set(
        mix(rest[0], away[0], e) + lift[0] * l,
        mix(rest[1], away[1], e) + lift[1] * l,
        mix(rest[2], away[2], e) + lift[2] * l,
      );
      p.root.visible = !waiting || l > 0.02;
      const f = p.fade.step(dt);
      for (const t of p.tints) {
        t.material.color.lerpColors(t.color, ghost, clamp(f));
        if ("envMapIntensity" in t.material) t.material.envMapIntensity = t.shine * (1 - f * 0.75);
      }
    }
    s.machine.idle(dt, now, still);

    const target = current?.parts[0];
    if (current && target && !current.closed) {
      point.set(...current.anchor);
      s.machine.parts[target]!.root.localToWorld(point).project(camera);
      api.onAnchor({
        x: ((point.x + 1) / 2) * host.clientWidth,
        y: ((1 - point.y) / 2) * host.clientHeight,
      });
    } else api.onAnchor(null);
  };

  // ---- drag turns the machine, a click on a part opens its repair ------------------
  const canvas = renderer.domElement;
  const ray = new T.Raycaster();
  const at = new T.Vector2();
  const under = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    at.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(at, camera);
    const s = built.get(device);
    const hit = s && ray.intersectObject(s.hold, true).find(({ object }) => object.visible);
    const part = hit ? (hit.object.userData.part as string) : null;
    if (part === null) return null;
    const found = REPAIR_STEPS[device].findIndex((one) => one.parts.includes(part));
    return { part, step: found < 0 ? null : found };
  };
  canvas.addEventListener("pointerdown", (e) => {
    dragging = { x: e.clientX, from: turned };
    dragged = false;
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
    if (e.pointerType !== "mouse") return;
    const found = under(e);
    hovered = found?.step == null ? null : found.part;
    canvas.style.cursor = found?.step == null ? "grab" : "pointer";
    api.onHover(found?.step ?? null);
  });
  const release = () => (dragging = null);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("pointerleave", () => {
    hovered = null;
    api.onHover(null);
  });
  canvas.addEventListener("click", (e) => {
    if (dragged) return;
    const found = under(e);
    if (found?.step != null) api.onPick(found.step);
  });

  return api;
}
