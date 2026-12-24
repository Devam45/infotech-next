/** Inside the shop, after its own photos: gold moulding, ribbed glass, shelves of boxes, the red clock. */

import {
  T,
  box,
  card,
  contact,
  dice,
  glass,
  group,
  lamp,
  many,
  matt,
  metal,
  paint,
  picture,
  pipe,
  rod,
  weld,
  type Draw,
  type Fonts,
  type Placed,
  type Vec3,
} from "./kit";
import { domeCamera } from "./things";

export const LEFT = -5.2;
export const RIGHT = 5.2;
export const BACK = -8.6;
const TOP = 6.2;

/** A wall of one colour, darker towards its edges where less light falls. */
function wall(w: number, h: number, color: string) {
  const draw: Draw = (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    for (const [x0, y0, x1, y1, a] of [
      [0, 0, 0, 1.1, 0.2],
      [0, h, 0, h - 1.5, 0.22],
      [0, 0, 1.2, 0, 0.2],
      [w, 0, w - 1.2, 0, 0.2],
    ] as const) {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, `rgb(43 50 140/${a})`);
      g.addColorStop(1, "rgb(43 50 140/0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }
  };
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    matt(0xffffff, { map: picture(w, h, draw, 48) }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

function shell() {
  const g = group();
  const deep = -BACK;
  for (const [w, x, z, turn, color] of [
    [deep, LEFT, -deep / 2, Math.PI / 2, "#7ce0ff"],
    [deep, RIGHT, -deep / 2, -Math.PI / 2, "#ffb3e2"],
    [RIGHT - LEFT, 0, BACK, 0, "#ffffff"],
  ] as const) {
    const p = wall(w, TOP, color);
    p.position.set(x, TOP / 2, z);
    p.rotation.y = turn;
    g.add(p);
  }
  // the back of the street wall, seen when you turn round
  for (const [w, h, x, y] of [
    [2.3, TOP, -4.05, TOP / 2],
    [2.3, TOP, 4.05, TOP / 2],
    [5.9, 0.9, 0, TOP - 0.45],
  ] as const) {
    const p = wall(w, h, "#ffffff");
    p.position.set(x, y, -0.42);
    p.rotation.y = Math.PI;
    g.add(p);
  }
  const floor = card(
    10.4,
    8.8,
    (c, w, h) => {
      const roll = dice(52);
      for (let y = 0; y < h; y += 1.04) {
        for (let x = 0; x < w; x += 1.04) {
          c.fillStyle = `hsl(232 ${18 + roll() * 8}% ${88 + roll() * 4}%)`;
          c.fillRect(x, y, 1.02, 1.02);
          c.strokeStyle = "rgb(90 95 160/.1)";
          c.lineWidth = 0.02;
          c.beginPath();
          c.moveTo(x + roll(), y);
          c.bezierCurveTo(x + roll(), y + 0.4, x + roll(), y + 0.7, x + roll(), y + 1);
          c.stroke();
        }
      }
      c.fillStyle = "#c3c7e2";
      for (let i = 0; i <= 10; i++) {
        c.fillRect(i * 1.04 - 0.012, 0, 0.024, h);
        c.fillRect(0, i * 1.04 - 0.012, w, 0.024);
      }
    },
    90,
    { roughness: 0.2, envMapIntensity: 0.7 },
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.14, -4.4);
  g.add(floor);
  const skirt = paint(0x2b3cff, { roughness: 0.4 });
  g.add(
    box([0.06, 0.26, deep], skirt, { r: 0.01, at: [LEFT + 0.03, 0.26, -deep / 2] }),
    box([0.06, 0.26, deep], skirt, { r: 0.01, at: [RIGHT - 0.03, 0.26, -deep / 2] }),
  );
  return g;
}

/** The plaster ceiling: a raised middle framed in lime moulding, with sunk lights. */
function ceiling(small: boolean) {
  const g = group();
  const trim = paint(0xc9ff3b, { roughness: 0.4 });
  const plain = matt(0xffffff);
  const middle = matt(0xe3e6ff);
  const flat = (w: number, d: number, x: number, y: number, z: number, m: T.Material) => {
    const p = new T.Mesh(new T.PlaneGeometry(w, d), m);
    p.rotation.x = Math.PI / 2;
    p.position.set(x, y, z);
    g.add(p);
  };
  flat(10.4, 8.6, 0, TOP + 0.22, -4.3, middle);
  flat(10.4, 1.7, 0, TOP, -0.85, plain);
  flat(10.4, 1.7, 0, TOP, -7.75, plain);
  flat(1.9, 5.2, -4.25, TOP, -4.3, plain);
  flat(1.9, 5.2, 4.25, TOP, -4.3, plain);
  const frame = (w: number, d: number, y: number, thick: number) => {
    for (const s of [-1, 1]) {
      g.add(
        box([w, thick, thick * 0.9], trim, { r: 0.05, steps: 3, at: [0, y, -4.3 + (s * d) / 2] }),
      );
      g.add(box([thick * 0.9, thick, d], trim, { r: 0.05, steps: 3, at: [(s * w) / 2, y, -4.3] }));
    }
  };
  frame(6.7, 5.3, TOP + 0.03, 0.2);
  frame(6.3, 4.9, TOP + 0.14, 0.1);
  frame(10.3, 8.4, TOP - 0.08, 0.2);
  for (const [x, z] of [
    [-4.2, -1],
    [4.2, -1],
    [-4.2, -7.4],
    [4.2, -7.4],
    [0, -1],
    [0, -7.5],
  ] as const) {
    g.add(rod(0.2, 0.2, 0.04, metal(0xb9bec4), { at: [x, TOP - 0.01, z], sides: 28 }));
    g.add(rod(0.14, 0.14, 0.05, lamp(0xfff2d2, 1.6), { at: [x, TOP - 0.015, z], sides: 24 }));
  }
  g.children.forEach((c) => (c.castShadow = false));
  weld(g);

  const wood = paint(0xff623e, { roughness: 0.28 });
  const fan = group(
    rod(0.34, 0.27, 0.24, wood, { sides: 36 }),
    rod(0.2, 0.12, 0.1, trim, { at: [0, -0.16, 0] }),
  );
  for (let i = 0; i < 3; i++) {
    const blade = box([1.75, 0.03, 0.38], wood, { r: 0.014, at: [1.2, 0, 0] });
    blade.rotation.x = 0.14;
    const arm = group(blade, box([0.5, 0.04, 0.12], trim, { r: 0.015, at: [0.42, 0, 0] }));
    arm.rotation.y = (i / 3) * Math.PI * 2;
    fan.add(arm);
  }
  weld(fan);
  fan.traverse((o) => (o.castShadow = false));
  fan.position.set(0.2, 5.35, -4.3);
  const rosette = group();
  for (let i = 0; i < 4; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(0.62 - i * 0.14, 0.07, 10, small ? 24 : 48), trim);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.2, TOP + 0.18 - i * 0.03, -4.3);
    rosette.add(ring);
  }
  rosette.add(rod(0.04, 0.04, 0.86, wood, { at: [0.2, 5.86, -4.3], sides: 14 }));
  const dome = domeCamera();
  dome.position.set(-2.4, TOP - 0.07, -7.4);
  return { root: group(g, weld(rosette), fan, dome), fan };
}

/** Printed cartons: a few designs, copied many times along the shelves. */
export function cartons(fonts: Fonts, words: string[]) {
  const looks: [string, string, string][] = [
    ["#2b3cff", "#fff", "#c9ff3b"],
    ["#12112b", "#fff", "#ff9edb"],
    ["#c9ff3b", "#12112b", "#2b3cff"],
    ["#ff623e", "#12112b", "#ffffff"],
    ["#ff9edb", "#12112b", "#ff2f3d"],
    ["#ffffff", "#12112b", "#2b3cff"],
    ["#5fd7ff", "#12112b", "#ffffff"],
    ["#ffd93b", "#12112b", "#ff623e"],
  ];
  return looks.map(([ground, ink, band], i) => {
    const word = words[i % words.length]!;
    const map = picture(
      1,
      0.8,
      (c, w, h) => {
        c.fillStyle = ground;
        c.fillRect(0, 0, w, h);
        c.fillStyle = band;
        if (i % 3 === 0) c.fillRect(0, h * 0.74, w, h * 0.26);
        else if (i % 3 === 1) c.fillRect(0, 0, w * 0.12, h);
        else {
          c.beginPath();
          c.arc(w * 0.84, h * 0.76, 0.2, 0, 7);
          c.fill();
        }
        c.fillStyle = ink;
        c.font = fonts.text(0.17);
        c.fillText(word, i % 3 === 1 ? 0.19 : 0.08, 0.27, w * 0.76);
        for (let k = 0; k < 3; k++)
          c.fillRect(i % 3 === 1 ? 0.19 : 0.08, 0.36 + k * 0.07, 0.4 - k * 0.08, 0.022);
      },
      190,
    );
    return matt(0xffffff, { map, roughness: 0.55 });
  });
}

/** Boxes set side by side along a shelf, some with a second one on top. */
function stack(
  from: Vec3,
  to: Vec3,
  sizes: { deep: number; min: number; max: number; tall: number },
  roll: () => number,
) {
  const out: { design: number; placed: Placed }[] = [];
  const along = to[0] !== from[0] ? 0 : 2;
  const dir = Math.sign(to[along]! - from[along]!);
  let at = from[along]!;
  while (dir * (to[along]! - at) > sizes.min) {
    const w = sizes.min + roll() * (sizes.max - sizes.min);
    const h = sizes.tall * (0.45 + roll() * 0.55);
    const put = (height: number, lift: number, wide: number) => {
      const p: Vec3 = [from[0], from[1] + lift + height / 2, from[2]];
      p[along] = at + (dir * w) / 2;
      out.push({
        design: Math.floor(roll() * 8),
        placed: {
          at: p,
          turn: [0, along === 2 ? Math.PI / 2 : 0, 0],
          size: [wide, height, sizes.deep],
        },
      });
    };
    put(h, 0, w);
    if (h < sizes.tall * 0.62 && roll() > 0.35) put(sizes.tall * 0.3, h, w * 0.9);
    at += dir * (w + 0.03 + (roll() > 0.82 ? 0.2 : 0));
  }
  return out;
}

function chair() {
  const black = matt(0x17191d);
  const chrome = metal(0xc9cfd6, { roughness: 0.18 });
  const g = group(
    box([1.05, 0.16, 1.0], black, { r: 0.07, at: [0, 1.12, 0] }),
    box([0.98, 1.05, 0.14], black, { r: 0.07, at: [0, 1.95, 0.5] }),
    rod(0.05, 0.05, 0.8, chrome, { at: [0, 0.75, 0], sides: 16 }),
    box([0.1, 0.6, 0.06], black, { at: [0, 1.4, 0.56] }),
  );
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = box([0.56, 0.06, 0.09], chrome, { r: 0.02, at: [0.28, 0, 0] });
    const arm = group(leg);
    arm.position.y = 0.36;
    arm.rotation.y = a;
    g.add(
      arm,
      rod(0.07, 0.07, 0.06, black, {
        at: [Math.cos(a) * 0.55, 0.24, -Math.sin(a) * 0.55],
        lying: true,
        sides: 14,
      }),
    );
  }
  g.children[1]!.rotation.x = 0.12;
  return weld(g);
}

function drawers(colors: number[], frame: T.Material, [w, h, d]: Vec3) {
  const g = group();
  const row = h / colors.length;
  for (const x of [-w / 2, w / 2])
    for (const z of [-d / 2, d / 2])
      g.add(box([0.09, h + 0.08, 0.09], frame, { at: [x, h / 2, z] }));
  for (let i = 0; i <= colors.length; i++)
    g.add(box([w + 0.08, 0.06, d + 0.08], frame, { at: [0, i * row, 0] }));
  colors.forEach((c, i) => {
    g.add(
      box([w * 0.9, row * 0.74, d * 0.92], paint(c, { roughness: 0.3 }), {
        r: 0.04,
        at: [0, h - (i + 0.5) * row, 0.03],
      }),
      box([w * 0.3, 0.05, 0.05], paint(0xffffff), {
        at: [0, h - (i + 0.44) * row, d * 0.5 + 0.02],
      }),
    );
  });
  return weld(g);
}

export interface RoomTexts {
  /** Short printed words for the cartons, in the visitor's language. */
  boxes: string[];
  poster: [string, string];
  certificate: string;
  brands: string[];
}

export function buildRoom(texts: RoomTexts, fonts: Fonts, small: boolean) {
  const roll = dice(4711);
  const root = group(shell());
  const top = ceiling(small);
  root.add(top.root);

  // ribbed glass partition with posters and certificates, cartons on its beam
  const dark = paint(0x1b1a1c, { roughness: 0.4 });
  const ribbed = card(
    6.6,
    4.5,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#cfd5ff");
      g.addColorStop(0.5, "#aab4f5");
      g.addColorStop(1, "#cfd5ff");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 0.075) {
        c.fillStyle = "rgb(255 255 255/.5)";
        c.fillRect(0, y, w, 0.03);
        c.fillStyle = "rgb(43 60 200/.22)";
        c.fillRect(0, y + 0.055, w, 0.014);
      }
    },
    130,
    { roughness: 0.16 },
  );
  ribbed.position.set(-0.9, 2.35, -7.2);
  root.add(ribbed);
  const frame = group();
  for (const [w, h, x, y] of [
    [6.9, 0.18, -0.9, 4.62],
    [0.18, 4.6, -4.2, 2.35],
    [0.18, 4.6, 2.4, 2.35],
    [0.14, 4.6, -1.9, 2.35],
    [6.8, 0.16, -0.9, 0.2],
  ] as const) {
    frame.add(box([w, h, 0.18], dark, { r: 0.02, at: [x, y, -7.14] }));
  }
  root.add(weld(frame));

  const paper = (w: number, h: number, at: Vec3, draw: Draw) => {
    const p = card(w, h, draw, 260);
    p.position.set(...at);
    root.add(p);
  };
  for (const [x, a, b] of [
    [-0.5, "#ff623e", "#ff9edb"],
    [0.86, "#2b3cff", "#c9ff3b"],
  ] as const) {
    paper(1.15, 0.82, [x, 3.95, -7.09], (c, w, h) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, w, h);
      c.fillStyle = a;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(w * 0.5, 0);
      c.lineTo(0, h * 0.55);
      c.fill();
      c.fillStyle = b;
      c.beginPath();
      c.moveTo(w, h);
      c.lineTo(w * 0.45, h);
      c.lineTo(w, h * 0.5);
      c.fill();
      c.fillStyle = "#22303c";
      c.textAlign = "center";
      c.font = fonts.display(0.14);
      c.fillText(texts.certificate, w / 2 + 0.06, 0.32, 0.8);
      for (let i = 0; i < 3; i++) c.fillRect(0.34, 0.44 + i * 0.09, 0.5, 0.024);
    });
  }
  paper(1.5, 2.05, [-3.05, 3.2, -7.09], (c, w, h) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#ff9edb";
    c.fillRect(0, 0, w, 0.86);
    c.fillStyle = "#c9ff3b";
    c.beginPath();
    c.arc(w * 0.72, 0.62, 0.3, 0, 7);
    c.fill();
    c.fillStyle = "#1a2129";
    c.fillRect(0.28, 0.42, 0.94, 0.56);
    c.fillStyle = "#2b3cff";
    c.fillRect(0.33, 0.47, 0.84, 0.46);
    c.fillStyle = "#c3cbd3";
    c.fillRect(0.18, 0.98, 1.14, 0.07);
    c.textAlign = "center";
    c.fillStyle = "#2b3cff";
    c.font = fonts.display(0.23);
    c.fillText(texts.poster[0], w / 2, 1.42, w - 0.16);
    c.fillStyle = "#12112b";
    c.font = fonts.text(0.115, 700);
    c.fillText(texts.poster[1], w / 2, 1.64, w - 0.16);
    c.font = fonts.text(0.1);
    c.fillText(texts.brands.join("  "), w / 2, 1.88, w - 0.14);
  });

  // glass shelves on the left wall, dark shelves on the right, all full
  const pane = glass(0xcfd8ff, 0.5);
  const bracket = metal(0x9aa2aa);
  const boxes: { design: number; placed: Placed }[] = [];
  for (let k = 0; k < 3; k++) {
    const y = 3.35 + k * 0.86;
    const shelf = box([0.95, 0.05, 5.2], pane, { r: 0.01, at: [LEFT + 0.5, y, -4.7] });
    shelf.castShadow = false;
    root.add(shelf);
    for (const z of [-2.4, -4.7, -7])
      root.add(box([0.8, 0.05, 0.05], bracket, { at: [LEFT + 0.42, y - 0.05, z] }));
    boxes.push(
      ...stack(
        [LEFT + 0.46, y + 0.03, -2.2],
        [LEFT + 0.46, y + 0.03, -7.2],
        { deep: 0.62, min: 0.36, max: 0.86, tall: 0.62 },
        roll,
      ),
    );
  }
  const rack = group();
  for (let k = 0; k < 4; k++)
    rack.add(box([2.3, 0.07, 0.9], dark, { r: 0.01, at: [3.85, 1.0 + k * 0.95, -8.1] }));
  for (const x of [2.72, 4.98])
    rack.add(box([0.07, 4.1, 0.9], dark, { r: 0.01, at: [x, 2.1, -8.1] }));
  root.add(weld(rack));
  for (let k = 0; k < 3; k++) {
    boxes.push(
      ...stack(
        [2.8, 1.04 + k * 0.95, -8.05],
        [4.9, 1.04 + k * 0.95, -8.05],
        { deep: 0.7, min: 0.36, max: 0.8, tall: 0.72 },
        roll,
      ),
    );
  }
  boxes.push(
    ...stack(
      [-4.0, 4.72, -7.25],
      [1.4, 4.72, -7.25],
      { deep: 0.8, min: 0.7, max: 1.3, tall: 0.8 },
      roll,
    ),
  );
  const cube = new T.BoxGeometry(1, 1, 1);
  const prints = cartons(fonts, texts.boxes);
  const shelfBoxes = prints.map((m, design) =>
    many(
      cube,
      m,
      boxes.filter((b) => b.design === design).map((b) => b.placed),
    ),
  );
  root.add(group(...shelfBoxes));

  // the big yellow cabinet of coloured drawers, the small one on the shelf
  const cabinet = drawers(
    [0x2b3cff, 0xff9edb, 0xff623e, 0xc9ff3b],
    paint(0xffffff, { roughness: 0.3 }),
    [1.1, 2.5, 1.15],
  );
  cabinet.position.set(LEFT + 0.9, 0.16, -7.35);
  cabinet.rotation.y = Math.PI / 2;
  root.add(
    cabinet,
    contact(1.5, 1.6, [LEFT + 0.95, 0.15, -7.3], 0.6),
    contact(2.4, 3, [LEFT + 0.02, 1.4, -7.35], 0.35, "left"),
  );

  const seats = [chair(), chair()];
  seats[0]!.position.set(0.1, -0.04, -6.35);
  seats[1]!.position.set(2.2, -0.04, -6.3);
  seats[1]!.rotation.y = 0.35;
  seats.forEach((s) => root.add(s, contact(1.3, 1.3, [s.position.x, 0.15, s.position.z], 0.5)));

  // tube light, switchboard and its wires
  root.add(box([0.1, 0.1, 3], lamp(0xffffff, 1.6), { at: [LEFT + 0.12, 5.75, -4.6] }));
  const plate = group(box([0.05, 0.36, 0.9], paint(0xf4f3ee), { at: [LEFT + 0.04, 2.75, -1.2] }));
  for (let i = 0; i < 4; i++)
    plate.add(
      box([0.03, 0.14, 0.09], paint(i === 1 ? 0xd3202a : 0xffffff), {
        at: [LEFT + 0.08, 2.78, -0.92 - i * 0.18],
      }),
    );
  plate.add(
    pipe(
      [
        [LEFT + 0.06, 2.6, -1.4],
        [LEFT + 0.12, 2.2, -1.5],
        [LEFT + 0.2, 1.95, -1.9],
      ],
      0.02,
      matt(0x15171a),
      20,
      6,
    ),
  );
  root.add(weld(plate));

  return { root, fan: top.fan, clock: wallClock(fonts), prints };
}

/** The red wall clock; `set` turns its hands to a time of day. */
function wallClock(fonts: Fonts) {
  const red = paint(0xd8232f, { roughness: 0.25 });
  const rim = new T.Mesh(new T.TorusGeometry(0.52, 0.08, 18, 60), red);
  const face = card(
    1.02,
    1.02,
    (c, w) => {
      c.fillStyle = "#fff";
      c.beginPath();
      c.arc(w / 2, w / 2, w / 2, 0, 7);
      c.fill();
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = fonts.text(0.12);
      for (let i = 0; i < 60; i++) {
        const a = (i / 30) * Math.PI;
        c.fillStyle = "#22303c";
        const long = i % 5 ? 0.02 : 0.045;
        c.save();
        c.translate(w / 2 + Math.sin(a) * 0.465, w / 2 - Math.cos(a) * 0.465);
        c.rotate(a);
        c.fillRect(-0.005, 0, 0.01, long);
        c.restore();
        if (i % 5 === 0)
          c.fillText(
            String(i / 5 || 12),
            w / 2 + Math.sin(a) * 0.35,
            w / 2 + 0.01 - Math.cos(a) * 0.35,
          );
      }
    },
    320,
    { transparent: true, roughness: 0.25 },
  );
  const hand = (long: number, wide: number, color: number, z: number) => {
    const g = group(
      box([wide, long, 0.015], paint(color), { r: 0.006, at: [0, long / 2 - 0.05, 0] }),
    );
    g.position.z = z;
    return g;
  };
  const hour = hand(0.27, 0.05, 0x22303c, 0.03);
  const minute = hand(0.4, 0.034, 0x22303c, 0.045);
  const second = hand(0.44, 0.013, 0xd8232f, 0.06);
  const root = group(rim, face, hour, minute, second);
  root.position.set(LEFT + 0.1, 5.05, -1.15);
  root.rotation.y = Math.PI / 2;
  const set = (h: number, m: number, s: number) => {
    hour.rotation.z = (-((h % 12) + m / 60) / 6) * Math.PI;
    minute.rotation.z = (-(m + s / 60) / 30) * Math.PI;
    second.rotation.z = (-s / 30) * Math.PI;
  };
  return { root, set };
}
