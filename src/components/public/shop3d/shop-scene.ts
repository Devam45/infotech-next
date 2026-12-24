/**
 * The shop as a place you can walk through: the lane, the gate, and four
 * stops inside. Every thing that can be opened has a hit area and a point
 * for its name tag; the page decides what opens.
 */

import {
  T,
  Spring,
  box,
  breathe,
  card,
  clamp,
  contact,
  createStage,
  glass,
  group,
  lamp,
  likePage,
  many,
  matt,
  metal,
  mix,
  pageFonts,
  paint,
  pipe,
  prefersStill,
  rod,
  span,
  weld,
  type Placed,
  type Vec3,
} from "./kit";
import { buildRoom, LEFT, RIGHT, type RoomTexts } from "./room";
import { buildStreet, type StreetTexts } from "./street";
import {
  bulletCamera,
  carton,
  laptop,
  monitor,
  openPc,
  printer,
  recorder,
  screwdriver,
  tower,
  type Thing,
} from "./things";
import { isWide } from "@/lib/wide";
import { fitLens } from "./framing";
import { puddles } from "./puddles";

/** What a thing looks like in the shop. */
export type ThingKind =
  | "laptop"
  | "tower"
  | "carton"
  | "openPc"
  | "printer"
  | "ink"
  | "camera"
  | "recorder"
  | "tv"
  | "cable";

export interface SceneItem {
  kind: ThingKind;
  /** Printed on its screen or box. */
  label: string;
}

export interface SceneTexts extends StreetTexts, RoomTexts {}

export interface Tag {
  x: number;
  y: number;
  show: boolean;
}

export interface ShopScene {
  /** 0 is the lane, 1 to 4 the stops inside; fractions are on the way. */
  goal: number;
  /** The thing in front of you at the current stop, if any. */
  focus: number | null;
  hover: number | null;
  gate: boolean;
  /** The light at an hour of the day (18.5 is half past six); `now` skips the fade. */
  setHour: (hour: number, now?: boolean) => void;
  onPick: (stop: number, item: number | null) => void;
  onHover: (stop: number | null, item: number | null) => void;
  /** Where the names of the things at the current stop belong, in pixels. */
  onTags: (stop: number, tags: Tag[]) => void;
  start: () => Promise<void>;
  dispose: () => void;
}

interface Light {
  sky: number;
  sun: number;
  power: number;
  fill: number;
  lamp: number;
  sign: number;
  bulb: number;
}

type Hour = { light: Light; from: Vec3 };
const GOLDEN: Hour = {
  light: { sky: 0xdcb492, sun: 0xffb877, power: 2.5, fill: 0.34, lamp: 40, sign: 5, bulb: 1 },
  from: [10, 6.5, 13],
};
const DUSK: Hour = {
  light: { sky: 0x1f3a70, sun: 0x7d9fe6, power: 0.8, fill: 0.2, lamp: 78, sign: 26, bulb: 3.2 },
  from: [-6, 13, 14],
};
const NIGHT: Hour = {
  light: { sky: 0x0b1220, sun: 0x4c68b4, power: 0.34, fill: 0.07, lamp: 84, sign: 30, bulb: 3.6 },
  from: [-6, 13, 14],
};

/** The light over the lane from midnight to midnight, and where it comes from. */
const HOURS: ({ hour: number } & Hour)[] = [
  { hour: 0, ...NIGHT },
  { hour: 5.5, ...NIGHT },
  { hour: 6.4, ...DUSK },
  { hour: 7.2, ...GOLDEN },
  {
    hour: 10,
    light: { sky: 0xb9cfe8, sun: 0xfff1de, power: 2.9, fill: 0.5, lamp: 20, sign: 0, bulb: 0.1 },
    from: [-9, 10, 13],
  },
  {
    hour: 14,
    light: { sky: 0xa9c5e6, sun: 0xffffff, power: 3.0, fill: 0.55, lamp: 20, sign: 0, bulb: 0 },
    from: [-3, 15, 11],
  },
  { hour: 17.4, ...GOLDEN },
  { hour: 18.5, ...DUSK },
  {
    hour: 20,
    light: { sky: 0x0f1c38, sun: 0x5674c4, power: 0.42, fill: 0.09, lamp: 84, sign: 32, bulb: 3.6 },
    from: [-6, 13, 14],
  },
  { hour: 24, ...NIGHT },
];

/** Just above the paving. */
const WET = -0.255;

/** Where the eye is at each stop, and what it looks at. */
const PATH: [Vec3, Vec3][] = [
  [
    [4.0, 2.0, 17.2],
    [-0.9, 3.95, 0],
  ],
  [
    [0.75, 3.95, 3.9],
    [0.75, 2.0, -4.6],
  ],
  [
    [2.2, 3.4, -2.6],
    [-4.4, 2.15, -3.5],
  ],
  [
    [-2.5, 3.4, -1.9],
    [4.3, 1.95, -2.3],
  ],
  [
    [0.5, 2.9, 0.5],
    [2.4, 4.15, -6.8],
  ],
];

/** What the first look must show: the sign with its bulbs, down to the doorstep. */
const FRONT: Vec3[] = [
  [-4.85, 6.1, 0.45],
  [4.85, 6.1, 0.45],
  [-4.85, 8.95, 0.45],
  [4.85, 8.95, 0.45],
  [0, WET, 2.4],
];

interface Slot {
  root: T.Object3D;
  thing: Thing;
  hit: T.Mesh;
  tag: T.Vector3;
  eye: T.Vector3;
  look: T.Vector3;
  lift: Spring;
  turn: Spring;
  rest: { y: number; yaw: number };
}

export async function buildShop(
  host: HTMLElement,
  { stops, texts, timeZone }: { stops: SceneItem[][]; texts: SceneTexts; timeZone: string },
): Promise<ShopScene | null> {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const fonts = await pageFonts(texts.boxes.join(""));
  const stage = createStage(host, { fov: 30, light: [-7, 13, 15], shadowBox: [-11, 11, 11, -10] });
  if (!stage) return null;
  const { scene, camera, renderer, sun } = stage;
  sun.target.position.set(0, 2, -2);

  await breathe();
  const street = buildStreet(texts, fonts, small);
  await breathe();
  const room = buildRoom(texts, fonts, small);
  await breathe();
  scene.add(street.root, room.root, room.clock.root);

  const hits: T.Mesh[] = [];
  const hidden = new T.MeshBasicMaterial();
  const hitBox = (size: Vec3, at: Vec3, stop: number, item: number | null) => {
    const mesh = new T.Mesh(new T.BoxGeometry(...size), hidden);
    mesh.position.set(...at);
    mesh.visible = false;
    mesh.userData.go = { stop, item };
    mesh.updateMatrixWorld();
    hits.push(mesh);
    return mesh;
  };

  const slots: Slot[][] = stops.map(() => []);
  /** Stand a thing at its place and say how it is looked at from close by. */
  const stand = (
    stop: number,
    item: number,
    thing: Thing,
    at: Vec3,
    size: Vec3,
    from: Vec3,
    { yaw = 0, scale = 1 }: { yaw?: number; scale?: number } = {},
  ) => {
    thing.root.position.set(...at);
    thing.root.rotation.y = yaw;
    thing.root.scale.setScalar(scale);
    const middle: Vec3 = [at[0], at[1] + size[1] / 2, at[2]];
    slots[stop]![item] = {
      root: thing.root,
      thing,
      hit: hitBox(size, middle, stop + 1, item),
      tag: new T.Vector3(at[0], at[1] + size[1] + 0.12, at[2]),
      eye: new T.Vector3(middle[0] + from[0], middle[1] + from[1], middle[2] + from[2]),
      look: new T.Vector3(...middle),
      lift: new Spring(0, 90, 13),
      turn: new Spring(0, 60, 13),
      rest: { y: at[1], yaw },
    };
    scene.add(thing.root);
  };

  // ---- the glass counter with what is for sale ----------------------------
  const counterAt: Vec3 = [0.75, 0.12, -4.7];
  {
    const wood = paint(0x46352a, { roughness: 0.42 });
    const long = 5;
    const g = group(
      box([long, 0.12, 1.7], wood, { at: [0, 0.1, 0] }),
      box([long, 1.72, 0.1], wood, { at: [0, 0.92, -0.78] }),
      box([0.1, 1.72, 1.62], wood, { at: [-long / 2 + 0.05, 0.92, 0] }),
      box([0.1, 1.72, 1.62], wood, { at: [long / 2 - 0.05, 0.92, 0] }),
      box([long - 0.2, 0.04, 1.5], glass(0xdfe8ea, 0.45), { r: 0.01, at: [0, 0.95, 0] }),
      box([long + 0.04, 0.06, 0.06], metal(0xb9bfc6), { at: [0, 1.79, 0.84] }),
    );
    for (const x of [-long / 6, long / 6])
      g.add(box([0.05, 1.6, 0.05], metal(0xb9bfc6), { at: [x, 0.95, 0.82] }));
    weld(g);
    const front = box([long - 0.1, 1.6, 0.03], glass(0xdfe8ea, 0.16), {
      r: 0.01,
      at: [0, 0.98, 0.8],
    });
    const top = box([long + 0.1, 0.06, 1.8], glass(0xdfe8ea, 0.24), { r: 0.02, at: [0, 1.83, 0] });
    front.castShadow = top.castShadow = false;
    // the flame mouse mat that really lies on this counter
    const mat = card(
      1.5,
      0.62,
      (c, w, h) => {
        c.fillStyle = "#14100f";
        c.fillRect(0, 0, w, h);
        for (const [color, size] of [
          ["#8f1d10", 1],
          ["#e2571b", 0.72],
          ["#ffc13b", 0.42],
        ] as const) {
          c.fillStyle = color;
          c.beginPath();
          c.moveTo(0.06, h);
          for (let i = 0; i < 9; i++) {
            const x = 0.06 + i * 0.155;
            const tip = h * (1 - size * (0.55 + 0.4 * (((i * 5) % 4) / 3)));
            c.quadraticCurveTo(x + 0.02, h * 0.7, x + 0.11, tip);
            c.quadraticCurveTo(x + 0.1, h * (1 - size * 0.3), x + 0.155, h * (1 - size * 0.16));
          }
          c.lineTo(w - 0.04, h);
          c.fill();
        }
      },
      260,
      { roughness: 0.95 },
    );
    mat.rotation.x = -Math.PI / 2;
    mat.position.set(-1.7, 1.866, 0.5);
    const spray = group(
      rod(0.09, 0.09, 0.36, glass(0xa9c4d6, 0.6), { at: [2.25, 2.05, 0.52], sides: 20 }),
      rod(0.035, 0.05, 0.12, paint(0x2b3546), { at: [2.25, 2.29, 0.52], sides: 14 }),
      box([0.05, 0.05, 0.16], paint(0xffffff), { at: [2.25, 2.36, 0.56] }),
    );
    const shown = room.prints.map((): Placed[] => []);
    for (const y of [0.18, 0.99]) {
      let i = y > 0.5 ? 3 : 0;
      for (let x = -2.35; x < 2.0; i++) {
        const w = 0.4 + ((i * 7) % 5) * 0.08;
        const h = 0.3 + ((i * 11) % 4) * 0.08;
        shown[(i * 3) % 8]!.push({ at: [x + w / 2, y + h / 2, 0.1], size: [w, h, 0.8] });
        x += w + 0.07;
      }
    }
    const cube = new T.BoxGeometry(1, 1, 1);
    g.add(front, top, mat, spray, ...shown.map((list, i) => many(cube, room.prints[i]!, list)));
    g.position.set(...counterAt);
    scene.add(g, contact(5.5, 2.3, [0.75, 0.152, -4.7], 0.6));
  }
  {
    const list = stops[0] ?? [];
    const gap = Math.min(1.5, 4.9 / Math.max(1, list.length));
    const scale = Math.min(1, gap / 1.42);
    list.forEach(({ kind, label }, i) => {
      const x = counterAt[0] + (i - (list.length - 1) / 2) * gap;
      const make = kind === "tower" ? tower : kind === "laptop" ? laptop : carton;
      const lean = (list.length - 1) / 2 - i;
      stand(
        0,
        i,
        make(label, fonts),
        [x, 2.0, -4.75],
        [gap * 0.96, 1.05 * scale, 1.1],
        [0.35, 0.62, 2.5],
        { yaw: lean * 0.055, scale },
      );
    });
  }

  await breathe();
  // ---- the repair bench: one of each machine we repair ----------------------
  const benchX = LEFT + 0.98;
  const top = 1.86;
  let pcFan: T.Object3D | null = null;
  {
    const white = matt(0xf5f6f4, { roughness: 0.4 });
    const wood = matt(0xffffff);
    const g = group(
      box([1.75, 0.1, 5.7], white, { at: [0, 1.79, 0] }),
      box([0.1, 1.7, 5.5], wood, { at: [-0.7, 0.95, 0] }),
    );
    for (const z of [-2.75, -0.92, 0.92, 2.75])
      g.add(box([1.55, 1.62, 0.09], wood, { at: [0, 0.95, z] }));
    g.add(box([1.5, 0.05, 5.4], wood, { at: [0, 0.95, 0] }));
    g.add(box([1.1, 0.02, 1.2], matt(0x2f4a63), { r: 0.008, at: [0.18, 1.85, 1.55] }));
    g.position.set(benchX, 0.04, -3.7);
    const tools = group(
      screwdriver(0x2a2f35, [benchX + 0.62, 1.95, -1.4], 0.5),
      screwdriver(0x59616b, [benchX + 0.66, 1.95, -2.72], -0.35),
      screwdriver(0x1f3a68, [benchX + 0.7, 1.95, -4.45], -0.7),
      rod(0.16, 0.13, 0.3, paint(0x3a4148), { at: [benchX - 0.45, top + 0.16, -5.95], sides: 24 }),
    );
    for (let i = 0; i < 6; i++) {
      const pen = rod(
        0.018,
        0.018,
        0.5,
        paint([0x1f3a68, 0x1b1f26, 0x4c6a9c, 0x1b1f26, 0x8a6238, 0x1b1f26][i]!),
        {
          at: [benchX - 0.45 + Math.cos(i) * 0.07, top + 0.42, -5.95 + Math.sin(i) * 0.07],
          sides: 8,
        },
      );
      pen.rotation.set(Math.sin(i * 2) * 0.2, 0, Math.cos(i * 3) * 0.2);
      tools.add(pen);
    }
    // desk lamp, with its own small light
    const arm = metal(0x2b3036, { roughness: 0.4 });
    tools.add(
      rod(0.2, 0.22, 0.05, arm, { at: [benchX - 0.55, top + 0.04, -4.52], sides: 28 }),
      pipe(
        [
          [benchX - 0.55, top, -4.52],
          [benchX - 0.62, top + 0.7, -4.54],
          [benchX - 0.3, top + 1.2, -4.52],
        ],
        0.025,
        arm,
        18,
        8,
      ),
      rod(0.05, 0.19, 0.24, paint(0x1f3a68, { roughness: 0.3 }), {
        at: [benchX - 0.22, top + 1.15, -4.52],
        sides: 26,
      }),
      rod(0.12, 0.12, 0.02, lamp(0xffe6b0, 2), {
        at: [benchX - 0.22, top + 1.04, -4.52],
        sides: 20,
      }),
    );
    const stored = room.prints.map((): Placed[] => []);
    for (let i = 0; i < 9; i++) {
      const turn: Vec3 = [0, Math.PI / 2, 0];
      stored[i % 3 ? 7 : (i * 5 + 1) % 7]!.push({
        at: [benchX - 0.1, 1.17, -1.3 - i * 0.58],
        turn,
        size: [0.5, 0.36, 0.9],
      });
      stored[i % 2 ? 7 : (i * 3) % 7]!.push({
        at: [benchX - 0.1, 0.36, -1.4 - i * 0.56],
        turn,
        size: [0.46, 0.42, 0.9],
      });
    }
    const cube = new T.BoxGeometry(1, 1, 1);
    scene.add(g, weld(tools), ...stored.map((list, i) => many(cube, room.prints[i]!, list)));
    scene.add(contact(2.1, 6.2, [benchX + 0.1, 0.152, -3.7], 0.55));

    const screenOf = monitor((c, w, h) => {
      c.fillStyle = "#1f3a68";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#fff";
      for (const [x, y] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ] as const)
        c.fillRect(0.62 + x * 0.14, 0.2 + y * 0.14, 0.12, 0.12);
      c.fillStyle = "rgb(255 255 255/.4)";
      c.fillRect(0.4, 0.62, 0.7, 0.05);
      c.fillStyle = "#fff";
      c.fillRect(0.4, 0.62, 0.46, 0.05);
    });
    screenOf.position.set(benchX - 0.45, 3.05, -0.75);
    screenOf.rotation.y = Math.PI / 2 + 0.5;
    screenOf.scale.setScalar(0.82);
    scene.add(screenOf);
  }
  (stops[1] ?? []).forEach(({ kind, label }, i, list) => {
    const z = -1.95 - i * (4.1 / Math.max(1, list.length));
    const from: Vec3 = [2.7, 0.8, 0.35];
    const face = Math.PI / 2;
    if (kind === "openPc") {
      const pc = openPc();
      pcFan = pc.fan;
      stand(1, i, { root: pc.root }, [benchX, top + 0.67, z], [1.3, 1.4, 1.1], from, {
        scale: 0.84,
      });
      const slot = slots[1]![i]!;
      slot.hit.position.y = slot.look.y = top + 0.72;
      slot.hit.updateMatrixWorld();
      slot.tag.y = top + 1.62;
      slot.eye.y = top + 1.4;
      return;
    }
    if (kind === "printer") {
      stand(1, i, { root: printer(0xe9edf0).root }, [benchX, top, z], [1.1, 0.85, 1.05], from, {
        yaw: face,
        scale: 0.7,
      });
      return;
    }
    if (kind === "camera") {
      const c = bulletCamera();
      c.eye.position.y = 0;
      const g = group(c.root);
      c.root.rotation.z = Math.PI;
      c.root.position.y = 0.62;
      c.eye.rotation.z = Math.PI;
      stand(1, i, { root: g }, [benchX, top, z], [1.0, 0.95, 0.8], from, {
        yaw: face - 0.5,
        scale: 0.8,
      });
      return;
    }
    stand(1, i, laptop(label, fonts), [benchX + 0.05, top + 0.05, z], [1.1, 1.0, 1.2], from, {
      yaw: face,
      scale: 0.92,
    });
  });

  await breathe();
  // ---- printers on the wooden cabinet ---------------------------------------
  const sheets: ((k: number) => void)[] = [];
  const cabinetX = RIGHT - 0.98;
  {
    const wood = paint(0x5a4433, { roughness: 0.45 });
    const g = group(
      box([1.75, 1.42, 3.9], wood, { r: 0.03, at: [0, 0.87, 0] }),
      box([1.85, 0.08, 4], paint(0x2a2520), { at: [0, 1.6, 0] }),
    );
    const knob = metal(0xc9cfd6);
    for (let i = 0; i < 3; i++) {
      const z = -1.27 + i * 1.27;
      g.add(
        box([0.03, 1.2, 1.16], wood, { r: 0.01, at: [-0.89, 0.86, z] }),
        box([0.05, 0.3, 0.05], knob, { at: [-0.93, 1.0, z + 0.5] }),
      );
    }
    g.position.set(cabinetX, 0, -2.45);
    scene.add(weld(g), contact(2.2, 5, [cabinetX - 0.1, 0.152, -2.45], 0.55));
  }
  (stops[2] ?? []).forEach(({ kind, label }, i, list) => {
    const step = 3.75 / Math.max(2, list.length);
    const z = -2.3 + (i - (list.length - 1) / 2) * step;
    const at: Vec3 = [cabinetX - 0.05, 1.64, z];
    const from: Vec3 = [-2.7, 0.85, 0.3];
    const size: Vec3 = [1.2, 1.05, Math.min(1.45, step * 0.94)];
    const yaw = -Math.PI / 2;
    if (kind === "ink") {
      const g = group();
      [0x1c84ad, 0xa8336c, 0xcfa734, 0x1a1d22].forEach((ink, k) => {
        const x = -0.42 + k * 0.28;
        g.add(
          rod(0.1, 0.1, 0.42, paint(ink, { roughness: 0.2 }), { at: [x, 0.21, 0.28], sides: 22 }),
          rod(0.05, 0.07, 0.1, paint(0xffffff), { at: [x, 0.47, 0.28], sides: 16 }),
        );
      });
      const pack = carton(label, fonts).root;
      pack.position.set(0, 0, -0.22);
      pack.scale.y = 1.4;
      g.add(pack);
      stand(2, i, { root: weld(g) }, at, size, from, { yaw, scale: 0.95 });
      return;
    }
    if (kind === "carton") {
      stand(2, i, carton(label, fonts), at, size, from, { yaw });
      return;
    }
    const p = printer(i ? 0x3d4652 : 0xf2f5f7);
    sheets.push(p.print);
    stand(2, i, { root: p.root }, at, size, from, { yaw, scale: 0.8 });
  });

  await breathe();
  // ---- CCTV: camera in the corner, recorder, and a TV that shows its picture --
  const feed = likePage(new T.WebGLRenderTarget(small ? 320 : 640, small ? 200 : 400));
  const lens = new T.PerspectiveCamera(66, 1.6, 0.3, 40);
  let eye: T.Object3D | null = null;
  let corner: T.Object3D | null = null;
  const live = new T.Mesh(
    new T.PlaneGeometry(2.34, 1.44),
    new T.ShaderMaterial({
      uniforms: { feed: { value: feed.texture } },
      vertexShader:
        "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader:
        "uniform sampler2D feed; varying vec2 at; void main() { gl_FragColor = texture2D(feed, at); }",
    }),
  );
  const tv = group(
    weld(
      group(
        box([2.5, 1.6, 0.12], paint(0x17191d, { roughness: 0.25 }), { r: 0.04 }),
        box([0.5, 0.5, 0.3], paint(0x2a2f36), { at: [0, 0, -0.16] }),
        rod(0.03, 0.03, 0.03, lamp(0xff3b2f, 1.2), {
          at: [1.08, -0.745, 0.06],
          lying: true,
          sides: 14,
        }),
      ),
    ),
    live,
  );
  live.position.z = 0.066;
  {
    const shelf = group(
      box([3.0, 0.07, 1.0], paint(0x2a2520), { at: [1.55, 2.92, -6.7] }),
      box([0.07, 0.4, 0.8], paint(0x2a2520), { at: [0.3, 2.72, -6.75] }),
      box([0.07, 0.4, 0.8], paint(0x2a2520), { at: [2.8, 2.72, -6.75] }),
    );
    const wire = matt(0x15171a);
    shelf.add(
      pipe(
        [
          [1.2, 3.2, -6.98],
          [1.1, 3.6, -7.0],
          [1.5, 4.0, -7.02],
          [1.7, 4.2, -7.02],
        ],
        0.025,
        wire,
      ),
      pipe(
        [
          [1.7, 3.2, -6.98],
          [2.9, 3.5, -7.02],
          [3.5, 4.8, -7.02],
          [4.1, 5.9, -6.7],
        ],
        0.025,
        wire,
      ),
    );
    scene.add(weld(shelf));
  }
  (stops[3] ?? []).forEach(({ kind, label }, i) => {
    if (kind === "camera") {
      const c = bulletCamera();
      eye = c.eye;
      corner = c.root;
      stand(3, i, { root: c.root }, [4.0, 5.15, -6.4], [1.3, 1.1, 1.5], [-1.5, -0.85, 2.9], {
        scale: 1.4,
      });
      const slot = slots[3]![i]!;
      slot.hit.position.y = slot.look.y = 5.2;
      slot.eye.set(2.5, 4.4, -3.4);
      slot.tag.set(4.0, 4.55, -6.0);
      slot.hit.updateMatrixWorld();
    } else if (kind === "tv") {
      tv.rotation.x = 0.1;
      stand(3, i, { root: tv }, [1.55, 4.75, -6.92], [2.5, 1.6, 0.6], [-0.1, -0.35, 3.5]);
      const slot = slots[3]![i]!;
      slot.hit.position.y = slot.look.y = 4.75;
      slot.eye.y = 4.4;
      slot.tag.y = 5.72;
      slot.hit.updateMatrixWorld();
    } else if (kind === "recorder") {
      const g = group(recorder());
      g.children[0]!.position.y = 0.13;
      stand(3, i, { root: g }, [1.0, 2.96, -6.62], [1.5, 0.5, 0.9], [0.1, 0.5, 2.4], { yaw: 0.08 });
    } else if (kind === "cable") {
      const white = paint(0xf1f3f4, { roughness: 0.4 });
      const g = group(
        box([0.62, 0.42, 0.34], white, { r: 0.03, at: [0, 0.21, 0] }),
        box([0.05, 0.05, 0.02], lamp(0x3fae74, 1.4), { at: [0.2, 0.33, 0.175] }),
      );
      for (let k = 0; k < 4; k++) {
        const ring = new T.Mesh(
          new T.TorusGeometry(0.2 - k * 0.012, 0.022, 8, 30),
          paint(0x15171a, { roughness: 0.6 }),
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0.02, 0.45 + k * 0.035, 0);
        g.add(ring);
      }
      const plug = rod(0.05, 0.05, 0.14, metal(0xd9a93c), { at: [0.36, 0.05, 0.3], sides: 14 });
      plug.rotation.z = Math.PI / 2;
      g.add(
        plug,
        pipe(
          [
            [0.18, 0.46, 0.06],
            [0.3, 0.4, 0.26],
            [0.2, 0.06, 0.32],
            [0.3, 0.05, 0.3],
          ],
          0.02,
          paint(0x15171a),
          20,
          6,
        ),
      );
      stand(3, i, { root: weld(g) }, [2.25, 2.96, -6.6], [0.9, 0.62, 0.8], [0.1, 0.5, 2.2]);
    } else {
      stand(
        3,
        i,
        carton(label, fonts),
        [0.7 + i * 0.3, 2.96, -6.6],
        [0.9, 0.62, 0.8],
        [0.1, 0.5, 2.4],
        { scale: 0.7 },
      );
    }
  });

  // Clicking near a stop, but on nothing in particular, walks to that stop.
  hitBox([5.4, 5.2, 0.3], [0, 2.6, 0.2], 1, null).userData.outside = true;
  hitBox([9.6, 2.5, 0.5], [0, 7.4, 0.35], 1, null).userData.outside = true;
  hitBox([1.7, 1.6, 5.7], [benchX, 1.0, -3.7], 2, null);
  hitBox([1.8, 1.5, 4.4], [cabinetX, 0.8, -2.45], 3, null);
  hitBox([5.4, 1.8, 1.7], [counterAt[0], 0.95, counterAt[2]], 1, null);

  // ---- the lane after rain -------------------------------------------------------
  const wet = puddles(small ? 512 : 1100);
  wet.position.set(0, WET, 10.4);
  scene.add(wet);

  await breathe();
  // ---- light ------------------------------------------------------------------
  const inside = new T.PointLight(0xffe3c4, 26, 17, 1.65);
  inside.position.set(0.1, 4.9, -3.4);
  const second = new T.PointLight(0xffdcb6, 9, 10, 1.7);
  second.position.set(0.6, 4.6, -6.4);
  const onSign = new T.PointLight(0xffe6cb, 0, 14, 1.6);
  onSign.position.set(0, 7.3, 3.2);
  scene.add(inside, second, onSign);
  const sky = (scene.background = new T.Color());
  const now = { sun: new T.Color(0xffffff), power: 2.7, fill: 0.55, lamp: 24, sign: 0, bulb: 0 };
  let to = HOURS[0]!.light;
  const target = new T.Color();
  let jump = true;

  // ---- walking ------------------------------------------------------------------
  const points = (k: 0 | 1) =>
    new T.CatmullRomCurve3(
      PATH.map((p) => new T.Vector3(...p[k])),
      false,
      "centripetal",
    );
  const eyes = points(0);
  const looks = points(1);
  const walk = new Spring(0, 26, 10.2);
  const door = new Spring(0, 15, 6.2);
  const near = new Spring(0, 34, 11.5);
  const px = new Spring(0, 24, 9);
  const py = new Spring(0, 24, 9);
  const pan = new Spring(0, 40, 12);
  const look = new T.Vector3();
  const closeEye = new T.Vector3();
  const closeLook = new T.Vector3();
  const spot = new T.Vector3();
  const toEye = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  let phone = false;
  let lane = { fov: 31, x: 0, y: 0 };
  let lens1 = 35;
  let size: [number, number] = [1, 1];
  let frame = 0;
  let had: Slot | null = null;

  stage.onFit = (w, h) => {
    size = [w, h];
    phone = !isWide();
    const shape = w / h;
    lens1 = phone
      ? shape < 0.75
        ? 54
        : shape < 1.1
          ? 47
          : 40
      : shape < 1.15
        ? 48
        : shape < 1.6
          ? 44
          : 35;
    // The whole sign shows on every screen: beside the words, or above them on phones.
    const [[ex, ey, ez], at] = PATH[0]!;
    lane = fitLens(
      [ex, ey, phone ? ez - 2.6 : ez],
      at,
      FRONT,
      size,
      phone
        ? { left: 6, right: w - 6, top: 54, bottom: h * 0.74 }
        : { left: w * 0.3, right: w * 0.985, top: h * 0.035, bottom: h * 0.97 },
      phone ? [0.5, 0.35] : [1, 0],
    );
  };

  const clockParts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const api: ShopScene = {
    goal: 0,
    focus: null,
    hover: null,
    gate: false,
    setHour: (hour, atOnce = false) => {
      const next = HOURS.findIndex((h) => h.hour >= hour);
      const i = next < 0 ? HOURS.length - 1 : Math.max(1, next);
      const a = HOURS[i - 1]!;
      const b = HOURS[i]!;
      const k = clamp((hour - a.hour) / (b.hour - a.hour));
      const between = (key: Exclude<keyof Light, "sun" | "sky">) =>
        mix(a.light[key], b.light[key], k);
      const blend = (key: "sun" | "sky") =>
        new T.Color(a.light[key]).lerp(target.set(b.light[key]), k).getHex();
      to = {
        sky: blend("sky"),
        sun: blend("sun"),
        power: between("power"),
        fill: between("fill"),
        lamp: between("lamp"),
        sign: between("sign"),
        bulb: between("bulb"),
      };
      sun.position.set(
        mix(a.from[0], b.from[0], k),
        mix(a.from[1], b.from[1], k),
        mix(a.from[2], b.from[2], k),
      );
      stage.shadow();
      jump ||= atOnce;
    },
    onPick: () => {},
    onHover: () => {},
    onTags: () => {},
    start: () => {
      street.setGate(0);
      return stage.start();
    },
    dispose: () => {
      feed.dispose();
      stage.dispose();
    },
  };

  stage.onTick = (dt, time) => {
    const still = prefersStill();
    walk.to = api.goal;
    const u = clamp(walk.step(dt), 0, 4);
    door.to = api.gate ? 1 : 0;
    if (street.setGate(clamp(door.step(dt)))) stage.shadow();

    // the way through the shop, and a step closer to the thing you chose
    eyes.getPoint(u / 4, camera.position);
    looks.getPoint(u / 4, look);
    const outside = 1 - Math.min(1, u);
    const stop = Math.round(u);
    const chosen =
      api.focus !== null ? (slots[Math.round(api.goal) - 1]?.[api.focus] ?? null) : null;
    if (chosen && chosen !== had) {
      if (!had || near.v < 0.05) {
        closeEye.copy(chosen.eye);
        closeLook.copy(chosen.look);
      }
      had = chosen;
    }
    near.to = chosen ? 1 : 0;
    const k = clamp(near.step(dt), 0, 1.02);
    if (had) {
      const glide = still ? 1 : Math.min(1, dt * 6);
      toEye.copy(had.eye).sub(had.look);
      if (phone) toEye.multiplyScalar(size[0] / size[1] < 0.75 ? 1.35 : 1.12);
      closeEye.lerp(toEye.add(had.look), glide);
      closeLook.lerp(had.look, glide);
      camera.position.lerp(closeEye, k);
      look.lerp(closeLook, k);
    }
    px.to = stage.pointer.x;
    py.to = stage.pointer.y;
    const mx = px.step(dt);
    const my = py.step(dt);
    camera.position.x += mx * (0.2 + outside * 0.9) * (1 - k * 0.6);
    camera.position.y -= my * (0.12 + outside * 0.3) * (1 - k * 0.6);
    if (phone) camera.position.z -= outside * 2.6;
    const swing = pan.step(dt) * (1 - k);
    if (Math.abs(swing) > 0.0005)
      look.sub(camera.position).applyAxisAngle(up, swing).add(camera.position);
    camera.lookAt(look);
    camera.fov = mix(lens1, lane.fov, outside);
    const [w, h] = size;
    const walked = Math.min(1, u);
    // beside the board; the board takes more of a squarer screen
    const aside = phone ? 0 : w * (0.19 + (w / h < 1.6 ? 0.045 : 0));
    // on a phone the words stand over the lower half, so the shop moves up
    const rise = phone ? -h * (0.17 + Math.min(1, k) * 0.05) : 0;
    camera.setViewOffset(w, h, -mix(lane.x, aside, walked), -mix(lane.y, rise, walked), w, h);

    // what moves by itself
    street.shade.visible = u < 1 && now.power > 1.6;
    wet.visible = u < 0.95;
    if (!still) {
      room.fan.rotation.y -= dt * 7;
      if (pcFan) pcFan.rotation.y = time * 8;
      sheets.forEach((print, i) => print(clamp(((time * 0.2 + i * 0.45) % 1) * 1.6)));
    }

    slots.forEach((row, s) =>
      row.forEach((slot, i) => {
        const here = stop === s + 1;
        const mine = here && chosen === slot;
        slot.lift.to = mine ? 0.16 : here && api.hover === i ? 0.07 : 0;
        const lift = slot.lift.step(dt);
        if (!mine) slot.turn.to = 0;
        slot.root.position.y = slot.rest.y + lift;
        slot.root.rotation.y = slot.rest.yaw + slot.turn.step(dt);
        slot.thing.open?.(s === 0 ? span(u, 0.3 + i * 0.07, 0.8 + i * 0.07) : 1);
      }),
    );
    if (eye && corner && api.focus === null) {
      spot.set(Math.sin(still ? 0 : time * 0.5) * 2.4 - 1, 1.5, -1);
      (eye as T.Object3D).lookAt(spot);
    }

    if (frame % 30 === 0) {
      const [hh, mm, ss] = clockParts.format(new Date()).split(":").map(Number);
      room.clock.set(hh!, mm!, ss!);
    }

    // day, evening and night
    const fade = jump || still ? 1 : Math.min(1, dt * 2.6);
    jump = false;
    now.sun.lerp(target.set(to.sun), fade);
    sky.lerp(target.set(to.sky), fade);
    for (const q of ["power", "fill", "lamp", "sign", "bulb"] as const)
      now[q] += (to[q] - now[q]) * fade;
    sun.color.copy(now.sun);
    sun.intensity = now.power * mix(1, 0.5, 1 - outside);
    scene.environmentIntensity = now.fill;
    inside.intensity = now.lamp;
    second.intensity = now.lamp * 0.36;
    onSign.intensity = now.sign;
    street.bulbs.forEach((b) => (b.emissiveIntensity = now.bulb));
    (street.shade.material as T.MeshBasicMaterial).opacity = 0.32 * clamp(now.power / 2.7 - 0.2);

    // the camera's own picture, on the TV
    if (eye && corner && ((u > 2.6 && frame % (small ? 6 : 3) === 0) || frame === 2)) {
      (eye as T.Object3D).getWorldPosition(lens.position);
      lens.position.add(spot.set(-0.5, -0.15, 0.8));
      lens.lookAt(-1.4 + Math.sin(still ? 0 : time * 0.5) * 0.8, 1.3, -2.2);
      live.visible = (corner as T.Object3D).visible = false;
      renderer.setRenderTarget(feed);
      renderer.render(scene, lens);
      renderer.setRenderTarget(null);
      live.visible = (corner as T.Object3D).visible = true;
    }
    if (frame === 1) stage.shadow();
    frame++;

    // name tags follow the things they belong to
    camera.updateMatrixWorld();
    const row = stop > 0 && Math.abs(u - stop) < 0.32 ? slots[stop - 1]! : [];
    api.onTags(
      stop,
      row.map((slot) => {
        spot.copy(slot.tag).project(camera);
        return {
          x: ((spot.x + 1) / 2) * w,
          y: ((1 - spot.y) / 2) * h,
          show: k < 0.4 && spot.z < 1,
        };
      }),
    );
  };

  // ---- pointer: click a thing, or drag to look around and to turn it -------------
  const canvas = renderer.domElement;
  const ray = new T.Raycaster();
  const at = new T.Vector2();
  const under = (e: PointerEvent | MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    at.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(at, camera);
    const outside = walk.v < 0.5;
    const stop = Math.round(walk.v);
    const found = ray
      .intersectObjects(hits, false)
      .map(
        (hit) =>
          hit.object.userData as { go: { stop: number; item: number | null }; outside?: boolean },
      )
      .filter((data) => Boolean(data.outside) === outside);
    // a thing at this stop wins over the furniture it stands on
    return (found.find((d) => d.go.item !== null && d.go.stop === stop) ?? found[0])?.go ?? null;
  };
  let from: { x: number; turn: number; pan: number } | null = null;
  let dragged = false;
  canvas.addEventListener("pointerdown", (e) => {
    const slot = api.focus !== null ? slots[Math.round(api.goal) - 1]?.[api.focus] : null;
    from = { x: e.clientX, turn: slot?.turn.to ?? 0, pan: pan.to };
    dragged = false;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (from) {
      const dx = e.clientX - from.x;
      if (Math.abs(dx) > 8 && !dragged) {
        dragged = true;
        canvas.setPointerCapture(e.pointerId);
      }
      if (!dragged) return;
      const slot = api.focus !== null ? slots[Math.round(api.goal) - 1]?.[api.focus] : null;
      if (slot) slot.turn.to = from.turn + dx * 0.011;
      else pan.to = clamp(from.pan + dx * 0.0016, -0.42, 0.42);
      return;
    }
    if (e.pointerType !== "mouse") return;
    const go = under(e);
    canvas.style.cursor = go ? "pointer" : "grab";
    api.onHover(go?.stop ?? null, go?.item ?? null);
  });
  const release = () => {
    from = null;
    if (walk.v < 0.5) pan.to = 0;
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("pointerleave", () => api.onHover(null, null));
  canvas.addEventListener("click", (e) => {
    if (dragged) return;
    const go = under(e);
    if (go) {
      pan.to = 0;
      api.onPick(go.stop, go.item);
    }
  });

  return api;
}
