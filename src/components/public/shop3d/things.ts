/** The things that stand in the shop: laptops with their names on screen, PCs, printers, cameras. */

import {
  T,
  box,
  card,
  glass,
  group,
  lamp,
  matt,
  metal,
  paint,
  pipe,
  rod,
  screen,
  weld,
  type Draw,
  type Fonts,
  type Vec3,
} from "./kit";

/** Wallpapers, each one colour in three depths. The same name always gets the same one. */
const WALLPAPERS: [string, string, string][] = [
  ["#10141a", "#c3ccd6", "#3c4753"],
  ["#14110e", "#b99468", "#3f3122"],
  ["#0d1526", "#7c9ccb", "#22395f"],
];

export function pick(name: string, count: number) {
  let sum = 0;
  for (const ch of name) sum = (sum * 10 + (ch.codePointAt(0) ?? 0)) % 9973;
  return sum % count;
}

/** A desktop picture: folds of cloth in the light, with the maker's name on it. */
export function wallpaper(name: string, fonts: Fonts): Draw {
  const [dark, light, middle] = WALLPAPERS[pick(name, WALLPAPERS.length)]!;
  return (c, w, h) => {
    c.fillStyle = dark;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      const y = h * (0.16 + i * 0.115);
      const fold = c.createLinearGradient(0, y - h * 0.2, w, y + h * 0.35);
      fold.addColorStop(0, middle);
      fold.addColorStop(0.32 + i * 0.045, light);
      fold.addColorStop(0.62 + i * 0.03, middle);
      fold.addColorStop(1, dark);
      c.fillStyle = fold;
      c.beginPath();
      c.moveTo(0, y + h * 0.24);
      c.bezierCurveTo(w * 0.3, y - h * (0.34 - i * 0.03), w * 0.52, y + h * 0.3, w, y - h * 0.2);
      c.lineTo(w, h);
      c.lineTo(0, h);
      c.fill();
    }
    let size = h * 0.15;
    c.font = fonts.display(size);
    size *= Math.min(1, (w * 0.6) / c.measureText(name).width);
    c.font = fonts.display(size);
    c.fillStyle = "#fff";
    c.fillText(name, w * 0.06, h * 0.2);
    c.fillStyle = "rgb(12 16 24/.8)";
    c.fillRect(0, h * 0.93, w, h * 0.07);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i % 2 ? "#9aa7b5" : "#e9edf2";
      c.fillRect(w * 0.4 + i * w * 0.045, h * 0.948, w * 0.022, h * 0.034);
    }
  };
}

let keys: T.MeshStandardMaterial | null = null;
/** The keyboard as a picture: from the counter nobody sees the sides of the keys. */
function keyboard() {
  const plane = card(
    1.16,
    0.44,
    (c, w, h) => {
      c.fillStyle = "#14181d";
      c.fillRect(0, 0, w, h);
      for (let r = 0; r < 6; r++) {
        for (let k = 0; k < 15; k++) {
          if (r === 5 && k > 3 && k < 10) continue;
          c.fillStyle = r === 0 ? "#2b323b" : "#333b45";
          c.beginPath();
          c.roundRect(0.02 + k * 0.075, 0.02 + r * 0.069, 0.066, 0.058, 0.01);
          c.fill();
          c.fillStyle = "#c9d3dd";
          c.fillRect(0.045 + k * 0.075, 0.042 + r * 0.069, 0.014, 0.012);
        }
      }
      c.fillStyle = "#333b45";
      c.beginPath();
      c.roundRect(0.32, 0.365, 0.44, 0.058, 0.01);
      c.fill();
    },
    420,
  );
  keys ??= plane.material as T.MeshStandardMaterial;
  plane.material = keys;
  plane.rotation.x = -Math.PI / 2;
  return plane;
}

export interface Thing {
  root: T.Group;
  /** 0 shut, 1 open: only laptops have a lid. */
  open?: (k: number) => void;
}

/** A laptop 1.3 wide. Its lid turns, so it is kept apart from the welded base. */
export function laptop(name: string, fonts: Fonts): Thing {
  const dark = pick(name, 2) === 1;
  const shell = metal(dark ? 0x4a5058 : 0xd3d9e0, { roughness: 0.3 });
  const black = paint(0x101317, { roughness: 0.5 });
  const base = group(
    box([1.32, 0.05, 0.9], shell, { r: 0.024 }),
    box([1.26, 0.02, 0.84], black, { r: 0.01, at: [0, -0.03, 0] }),
    box([0.42, 0.006, 0.24], metal(dark ? 0x5b626b : 0xbcc4cd, { roughness: 0.22 }), {
      r: 0.003,
      at: [0, 0.027, 0.28],
    }),
    rod(0.022, 0.022, 0.96, black, { at: [0, 0.028, -0.43], sides: 14 }),
  );
  base.children.at(-1)!.rotation.z = Math.PI / 2;
  const deck = keyboard();
  deck.position.set(0, 0.0265, -0.1);
  base.add(deck);
  for (const x of [-0.655, 0.655]) {
    for (let i = 0; i < 3; i++)
      base.add(box([0.02, 0.02, 0.07], black, { r: 0.004, at: [x, -0.002, -0.22 + i * 0.13] }));
  }
  weld(base);
  const lid = group(
    box([1.32, 0.88, 0.032], shell, { r: 0.016, at: [0, 0.44, 0] }),
    box([1.28, 0.84, 0.012], black, { r: 0.006, at: [0, 0.44, 0.016] }),
    rod(0.009, 0.009, 0.008, lamp(0x2f6fd0, 0.3), {
      at: [0, 0.846, 0.026],
      sides: 10,
      lying: true,
    }),
    box([0.2, 0.2, 0.006], metal(0xf0f3f6), { r: 0.05, at: [0, 0.46, -0.018] }),
  );
  weld(lid);
  const face = screen(1.22, 0.755, wallpaper(name, fonts), 330);
  face.position.set(0, 0.448, 0.0235);
  lid.add(face);
  lid.position.set(0, 0.03, -0.43);
  return {
    root: group(base, lid),
    open: (k) => {
      lid.rotation.x = 1.53 - k * 1.88;
    },
  };
}

export function monitor(draw: Draw) {
  const black = paint(0x17191d, { roughness: 0.4 });
  const face = screen(1.5, 0.88, draw, 260);
  face.position.z = 0.045;
  return group(
    weld(
      group(
        box([1.62, 1.0, 0.07], black),
        box([0.9, 0.55, 0.12], black, { r: 0.05, at: [0, 0, -0.06] }),
        box([0.14, 0.5, 0.07], black, { at: [0, -0.62, -0.09] }),
        box([0.62, 0.035, 0.42], black, { r: 0.015, at: [0, -0.86, -0.02] }),
      ),
    ),
    face,
  );
}

/** A PC with its side off, as it stands on the bench: board, cooler, cards, cables. */
export function openPc() {
  const steel = paint(0x23262c, { roughness: 0.45 });
  const pcb = paint(0x1c3a5e, { roughness: 0.55 });
  const chip = metal(0xaab2bb);
  const black = paint(0x15181c);
  const body = group(
    box([0.05, 1.5, 1.34], steel, { at: [-0.6, 0, 0] }),
    box([1.25, 1.5, 0.05], steel, { at: [0, 0, -0.66] }),
    box([1.25, 1.5, 0.05], steel, { at: [0, 0, 0.66] }),
    box([1.25, 0.05, 1.34], steel, { at: [0, 0.74, 0] }),
    box([1.25, 0.05, 1.34], steel, { at: [0, -0.74, 0] }),
    box([0.04, 1.12, 0.98], pcb, { r: 0.01, at: [-0.55, 0.08, -0.06] }),
    box([0.52, 0.34, 0.92], metal(0x8f98a2, { roughness: 0.5 }), { at: [-0.28, -0.53, 0.05] }),
    box([0.55, 0.26, 0.52], metal(0x6d757e, { roughness: 0.5 }), { at: [-0.25, 0.5, 0.36] }),
    box([0.42, 0.06, 0.86], black, { at: [-0.32, -0.18, -0.08] }),
    box([0.4, 0.04, 0.8], paint(0x2a3038), { at: [-0.31, -0.13, -0.08] }),
  );
  for (let i = 0; i < 4; i++) {
    body.add(
      box([0.2, 0.42, 0.035], paint(i % 2 ? 0x14171b : 0x2b3546), {
        r: 0.006,
        at: [-0.44, 0.33, 0.14 + i * 0.055],
      }),
    );
  }
  for (const [y, z] of [
    [0.46, -0.42],
    [0.46, -0.3],
    [0.1, -0.46],
    [-0.02, 0.3],
  ] as const) {
    body.add(box([0.09, 0.1, 0.1], chip, { r: 0.01, at: [-0.5, y, z] }));
  }
  for (let i = 0; i < 8; i++) {
    body.add(
      rod(0.022, 0.022, 0.08, metal(0x9fb8d8), {
        at: [-0.5, 0.02 + (i % 4) * 0.07, -0.36 + Math.floor(i / 4) * 0.07],
        sides: 10,
      }),
    );
    body.children.at(-1)!.rotation.z = Math.PI / 2;
  }
  const colors = [0x3a4148, 0x8a6238, 0x2b3546, 0x15181c];
  colors.forEach((color, i) => {
    const z = 0.2 + i * 0.05;
    body.add(
      pipe(
        [
          [-0.2, -0.38, z],
          [0.16, -0.2, z + 0.05],
          [0.02, 0.14, z],
          [-0.46, 0.22, z - 0.26],
        ],
        0.017,
        paint(color),
        26,
        6,
      ),
    );
  });
  weld(body);
  const fan = group(rod(0.05, 0.05, 0.1, black, { sides: 16 }));
  const blade = lamp(0x8fb0dc, 0.7);
  for (let i = 0; i < 9; i++) {
    const wing = box([0.17, 0.09, 0.02], blade, { r: 0.006, at: [0.13, 0, 0] });
    wing.rotation.x = 0.6;
    const arm = group(wing);
    arm.rotation.y = (i / 9) * Math.PI * 2;
    fan.add(arm);
  }
  weld(fan);
  const hood = new T.Mesh(new T.TorusGeometry(0.25, 0.03, 10, 34), black);
  const cooler = group(fan, hood);
  hood.rotation.x = Math.PI / 2;
  cooler.position.set(-0.4, 0.2, -0.2);
  cooler.rotation.z = -Math.PI / 2;
  return { root: group(body, cooler), fan };
}

/** A shut tower PC for sale, with a lit front. */
export function tower(name: string, fonts: Fonts): Thing {
  const black = paint(0x1b1f25, { roughness: 0.35 });
  const front = card(
    0.44,
    1.02,
    (c, w, h) => {
      c.fillStyle = "#14171c";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#23282f";
      for (let i = 0; i < 16; i++) c.fillRect(0.05, 0.34 + i * 0.038, w - 0.1, 0.02);
      c.fillStyle = "#fff";
      c.font = fonts.display(0.1);
      c.fillText(name, 0.05, 0.2, w - 0.1);
    },
    420,
  );
  front.position.set(0, 0.55, 0.482);
  return {
    root: weld(
      group(
        box([0.48, 1.08, 0.95], black, { r: 0.03, at: [0, 0.55, 0] }),
        front,
        rod(0.03, 0.03, 0.012, lamp(0x8fd6ff, 1), {
          at: [0.16, 1.0, 0.485],
          lying: true,
          sides: 18,
        }),
      ),
    ),
  };
}

/** A sealed carton with the product's name, for everything without its own model. */
export function carton(name: string, fonts: Fonts): Thing {
  const [ground, , dark] = WALLPAPERS[pick(name, WALLPAPERS.length)]!;
  const label: Draw = (c, w, h) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, w, h);
    c.fillStyle = dark;
    c.fillRect(0, h * 0.72, w, h * 0.28);
    c.fillStyle = "#fff";
    c.font = fonts.display(0.17);
    c.fillText(name, 0.08, h * 0.4, w - 0.16);
  };
  const face = card(1, 0.62, label, 260);
  face.position.set(0, 0.32, 0.302);
  return {
    root: weld(group(box([1, 0.62, 0.6], matt(ground), { r: 0.01, at: [0, 0.32, 0] }), face)),
  };
}

const INKS = [0x1c84ad, 0xa8336c, 0xcfa734, 0x1a1d22];

/** An ink-tank printer; the sheet on top of the tray is moved by the scene. */
export function printer(color: number) {
  const shell = paint(color, { roughness: 0.32 });
  const dark = paint(0x22262d, { roughness: 0.4 });
  const body = group(
    box([1.5, 0.42, 1.12], shell, { r: 0.07, at: [0, 0.27, 0] }),
    box([1.52, 0.06, 1.14], dark, { r: 0.02, at: [0, 0.07, 0] }),
    box([1.46, 0.09, 1.06], dark, { r: 0.04, at: [0, 0.53, -0.01] }),
    box([1.02, 0.12, 0.08], paint(0x0e1013), { r: 0.02, at: [-0.12, 0.2, 0.55] }),
    box([1.0, 0.025, 0.46], dark, { r: 0.01, at: [-0.12, 0.1, 0.74] }),
    box([0.46, 0.025, 0.2], paint(0x0d1420, { roughness: 0.12 }), {
      r: 0.02,
      at: [-0.44, 0.58, 0.38],
    }),
    box([1.02, 0.5, 0.03], dark, { r: 0.01, at: [-0.05, 0.72, -0.56] }),
    box([0.9, 0.52, 0.02], paint(0xffffff, { roughness: 0.9 }), {
      r: 0.004,
      at: [-0.05, 0.78, -0.53],
    }),
  );
  body.children.at(-1)!.rotation.x = body.children.at(-2)!.rotation.x = -0.24;
  for (let i = 0; i < 3; i++) {
    body.add(
      rod(0.035, 0.035, 0.02, i ? paint(0x8b96a3) : lamp(0x3fae74, 0.8), {
        at: [0.02 + i * 0.13, 0.58, 0.4],
        sides: 18,
      }),
    );
  }
  INKS.forEach((ink, i) => {
    body.add(
      box([0.075, 0.2 - (i % 2) * 0.05, 0.02], paint(ink, { roughness: 0.2 }), {
        r: 0.006,
        at: [0.44 + i * 0.085, 0.22 - (i % 2) * 0.025, 0.565],
      }),
    );
  });
  body.add(box([0.4, 0.26, 0.01], glass(0xe8f4fb, 0.3), { r: 0.004, at: [0.57, 0.24, 0.575] }));
  weld(body);
  const sheet = card(
    0.86,
    0.92,
    (c, w, h) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, w, h);
      ["#1c84ad", "#a8336c", "#cfa734", "#1a1d22"].forEach((q, i) => {
        c.fillStyle = q;
        c.fillRect(0.1 + i * 0.17, 0.62, 0.15, 0.2);
      });
      c.fillStyle = "#3b4650";
      for (let i = 0; i < 6; i++) c.fillRect(0.1, 0.12 + i * 0.075, 0.66 - (i % 2) * 0.2, 0.024);
    },
    260,
    { side: T.DoubleSide, roughness: 0.85 },
  );
  sheet.rotation.x = -Math.PI / 2 + 0.12;
  sheet.castShadow = true;
  /** 0 to 1: the sheet comes out of the slot and lands in the tray. */
  const print = (k: number) => {
    sheet.position.set(-0.12, 0.165 - k * 0.03, 0.18 + k * 0.62);
  };
  print(1);
  return { root: group(body, sheet), print };
}

/** A bullet camera on its bracket. `eye` turns; the bracket stays on the wall. */
export function bulletCamera() {
  const white = paint(0xf6f8fa, { roughness: 0.3 });
  const eye = group(
    rod(0.24, 0.24, 0.9, white, { lying: true, sides: 36 }),
    rod(0.21, 0.21, 0.04, paint(0x10151b, { roughness: 0.1 }), {
      at: [0, 0, 0.46],
      lying: true,
      sides: 36,
    }),
    box([0.56, 0.035, 1.15], white, { at: [0, 0.27, 0.08] }),
    box([0.035, 0.12, 1.05], white, { at: [-0.265, 0.21, 0.08] }),
    box([0.035, 0.12, 1.05], white, { at: [0.265, 0.21, 0.08] }),
  );
  const lens = new T.Mesh(
    new T.SphereGeometry(0.1, 24, 16),
    paint(0x2457c9, { roughness: 0.04, metalness: 0.2 }),
  );
  lens.position.z = 0.46;
  eye.add(lens);
  const red = lamp(0xff4b35, 1);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const led = new T.Mesh(new T.SphereGeometry(0.018, 8, 6), red);
    led.position.set(Math.cos(a) * 0.155, Math.sin(a) * 0.155, 0.485);
    eye.add(led);
  }
  weld(eye);
  const bracket = weld(
    group(
      rod(0.06, 0.06, 0.42, white, { at: [0, 0.34, -0.1], sides: 18 }),
      rod(0.25, 0.25, 0.07, white, { at: [0, 0.58, -0.1], sides: 32 }),
      new T.Mesh(new T.SphereGeometry(0.1, 18, 14), white).translateY(0.2).translateZ(-0.1),
    ),
  );
  return { root: group(eye, bracket), eye };
}

export function domeCamera() {
  const white = paint(0xf6f8fa, { roughness: 0.3 });
  const bowl = new T.Mesh(
    new T.SphereGeometry(0.24, 28, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    glass(0x20303c, 0.72),
  );
  bowl.position.y = -0.1;
  const eye = new T.Mesh(new T.SphereGeometry(0.09, 18, 14), paint(0x0f1722, { roughness: 0.05 }));
  eye.position.set(-0.05, -0.17, 0.07);
  return group(rod(0.31, 0.31, 0.12, white, { sides: 36 }), eye, bowl);
}

/** The recorder under the TV: four channels, four lights. */
export function recorder() {
  const body = group(
    box([1.5, 0.24, 0.8], paint(0x20262d, { roughness: 0.4 }), { r: 0.03 }),
    box([1.44, 0.17, 0.02], paint(0x0c0f13, { roughness: 0.14 }), { r: 0.01, at: [0, 0, 0.4] }),
  );
  const green = lamp(0x3fae74, 1.2);
  for (let i = 0; i < 4; i++)
    body.add(box([0.09, 0.03, 0.02], green, { r: 0.004, at: [0.12 + i * 0.14, 0.02, 0.412] }));
  body.add(
    rod(0.045, 0.045, 0.02, metal(0xaab2bb), { at: [-0.58, 0, 0.415], lying: true, sides: 22 }),
  );
  return weld(body);
}

export function screwdriver(color: number, at: Vec3, turn: number) {
  const g = group(
    rod(0.055, 0.07, 0.34, paint(color, { roughness: 0.18 }), { at: [0, 0.2, 0], sides: 8 }),
    rod(0.018, 0.018, 0.42, metal(0xd8dee4), { at: [0, -0.15, 0], sides: 10 }),
  );
  g.rotation.set(Math.PI / 2, 0, turn);
  g.position.set(...at);
  return g;
}
