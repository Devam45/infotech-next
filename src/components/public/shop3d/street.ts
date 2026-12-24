/** The lane outside, after the shop's own photos: wall, painted sign, folding gate, garland, plants. */

import {
  T,
  box,
  canvasOf,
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
  place,
  rod,
  weld,
  type Fonts,
  type Placed,
  type Vec3,
} from "./kit";

const BLUE = "#0a6fae";
const MAROON = "#6e1536";
const ENAMEL = "#f9fcfe";

/** Old lime wash: patches, rain streaks and a darker top under the canopy. */
function limewash(base: string, seed: number) {
  const roll = dice(seed);
  return (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      c.fillStyle =
        roll() > 0.5 ? `rgb(255 255 255/${0.05 * roll()})` : `rgb(20 60 60/${0.06 * roll()})`;
      c.beginPath();
      c.ellipse(roll() * w, roll() * h, 0.2 + roll() * 1.3, 0.1 + roll() * 0.7, roll() * 3, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 26; i++) {
      const x = roll() * w;
      const long = 0.6 + roll() * 2.4;
      const fade = c.createLinearGradient(0, 0, 0, long);
      fade.addColorStop(0, `rgb(30 50 50/${0.1 + roll() * 0.12})`);
      fade.addColorStop(1, "rgb(30 50 50/0)");
      c.fillStyle = fade;
      c.fillRect(x, 0, 0.03 + roll() * 0.14, long);
    }
    const shade = c.createLinearGradient(0, h, 0, h - 1.6);
    shade.addColorStop(0, "rgb(20 40 40/.35)");
    shade.addColorStop(1, "rgb(20 40 40/0)");
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
  };
}

/** Grey grain used to make a painted wall catch the light unevenly. */
function grain(seed: number, dots = 2600) {
  const roll = dice(seed);
  const texture = new T.CanvasTexture(
    canvasOf(
      4,
      4,
      (c) => {
        c.fillStyle = "#808080";
        c.fillRect(0, 0, 4, 4);
        for (let i = 0; i < dots; i++) {
          const v = Math.floor(90 + roll() * 90);
          c.fillStyle = `rgb(${v} ${v} ${v}/.55)`;
          c.beginPath();
          c.arc(roll() * 4, roll() * 4, 0.01 + roll() * 0.05, 0, 7);
          c.fill();
        }
      },
      128,
    ),
  );
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  return texture;
}

function front() {
  const g = group();
  const rough = grain(77);
  rough.repeat.set(3, 2);
  const wall = (w: number, h: number, x: number, y: number, color: string, seed: number) => {
    const m = matt(0xffffff, {
      map: picture(w, h, limewash(color, seed), 90),
      bumpMap: rough,
      bumpScale: 1.4,
    });
    const b = box([w, h, 0.4], m, { r: 0.02, at: [x, y, -0.2] });
    b.castShadow = false;
    g.add(b);
  };
  wall(12, 8.2, -8.9, 5.5, "#4fa89c", 11);
  wall(12, 8.2, 8.9, 5.5, "#4fa89c", 12);
  wall(5.8, 4.4, 0, 7.4, "#4fa89c", 13);
  const band = matt(0xffffff, { map: picture(12, 2, limewash("#8f2d25", 14), 70), bumpMap: rough });
  for (const x of [-8.9, 8.9]) g.add(box([12, 2, 0.46], band, { r: 0.03, at: [x, 0.4, -0.16] }));
  const line = matt(0xf2ece0);
  for (const x of [-8.9, 8.9])
    g.add(box([12, 0.07, 0.48], line, { r: 0.01, at: [x, 1.43, -0.16] }));

  // door frame, steps with red oxide tops, concrete canopy
  const brown = paint(0x5a1c1c, { roughness: 0.38 });
  for (const x of [-1, 1]) {
    g.add(box([0.32, 5.3, 0.66], brown, { at: [x * 2.85, 2.6, 0] }));
    g.add(box([0.12, 5.1, 0.74], brown, { at: [x * 3.06, 2.55, 0] }));
  }
  g.add(
    box([6, 0.32, 0.66], brown, { at: [0, 5.3, 0] }),
    box([6.3, 0.12, 0.76], brown, { at: [0, 5.5, 0] }),
  );
  const slab = matt(0xffffff, {
    map: picture(7.6, 1.9, limewash("#d3d0c7", 21), 80),
    bumpMap: rough,
  });
  g.add(box([7.6, 0.34, 1.95], slab, { r: 0.04, at: [0, 5.87, 0.85] }));
  g.add(box([7.66, 0.1, 0.1], matt(0x9c988d), { r: 0.02, at: [0, 5.72, 1.8] }));
  const riser = matt(0xb7b1a4, { bumpMap: rough });
  const oxide = paint(0x9c3a2e, { roughness: 0.5 });
  g.add(
    box([7, 0.2, 1.6], riser, { at: [0, -0.18, 0.85] }),
    box([7, 0.06, 1.62], oxide, { at: [0, -0.06, 0.85] }),
  );
  g.add(
    box([6.2, 0.2, 0.8], riser, { at: [0, 0.0, 0.45] }),
    box([6.2, 0.05, 0.82], oxide, { at: [0, 0.11, 0.45] }),
  );
  g.add(
    card(1.9, 0.62, (c, w, h) => {
      c.fillStyle = "#5c4a2f";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#8a7148";
      c.lineWidth = 0.05;
      c.strokeRect(0.07, 0.07, w - 0.14, h - 0.14);
      c.fillStyle = "#c39b52";
      for (let i = 0; i < 9; i++) c.fillRect(0.2 + i * 0.17, 0.2, 0.08, 0.22);
    }),
  );
  const mat = g.children.at(-1)!;
  mat.rotation.x = -Math.PI / 2;
  mat.position.set(0, -0.022, 1.25);

  // rain pipe, power meter, cables, the air conditioner's outdoor unit
  const pvc = paint(0xf2f1ec);
  g.add(rod(0.17, 0.17, 9.4, pvc, { at: [-3.85, 4.5, 0.2] }));
  for (const y of [2.1, 4.9, 7.4]) g.add(rod(0.215, 0.215, 0.26, pvc, { at: [-3.85, y, 0.2] }));
  const steel = metal(0xaab0b6, { roughness: 0.5 });
  const meter = group(
    box([0.86, 1.15, 0.34], steel, { r: 0.04 }),
    box([0.5, 0.36, 0.03], paint(0x1c2228, { roughness: 0.15 }), { at: [0, 0.22, 0.18] }),
    box([0.36, 0.12, 0.02], lamp(0xb8d08a, 0.25), { at: [0, 0.24, 0.2] }),
    box([0.1, 0.16, 0.05], paint(0xd3202a), { at: [0.24, -0.3, 0.19] }),
  );
  meter.position.set(-4.75, 3.3, 0.16);
  g.add(meter, contact(0.95, 1.25, [-4.72, 3.22, 0.012], 0.45, "back"));
  const cable = matt(0x1e2126);
  g.add(
    pipe(
      [
        [-4.7, 3.9, 0.12],
        [-4.72, 5.1, 0.08],
        [-4.5, 6.4, 0.06],
        [-4.62, 9.4, 0.06],
      ],
      0.03,
      cable,
    ),
    pipe(
      [
        [-4.85, 3.9, 0.12],
        [-4.9, 5.4, 0.08],
        [-5.6, 6.1, 0.06],
        [-9, 6.4, 0.06],
      ],
      0.025,
      cable,
    ),
    pipe(
      [
        [-4.6, 3.9, 0.12],
        [-4.35, 4.9, 0.07],
        [-3.4, 5.35, 0.05],
        [-3, 5.4, 0.05],
      ],
      0.025,
      cable,
    ),
  );
  const unit = group(
    box([2.1, 1.45, 0.82], paint(0xe9ebe6, { roughness: 0.55 }), { r: 0.06 }),
    rod(0.58, 0.58, 0.05, paint(0x3b4148), { at: [-0.32, 0, 0.42], lying: true, sides: 40 }),
    box([0.42, 1.1, 0.02], paint(0xd6d9d3), { at: [0.76, 0, 0.42] }),
  );
  for (let i = 0; i < 5; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(0.13 + i * 0.11, 0.012, 6, 36), steel);
    ring.position.set(-0.32, 0, 0.46);
    unit.add(ring);
  }
  for (const x of [-0.8, 0.8]) unit.add(box([0.08, 0.08, 1], steel, { at: [x, -0.77, 0] }));
  unit.position.set(-6.7, 6.6, 0.55);
  g.add(unit, contact(2.4, 1.7, [-6.55, 6.35, 0.015], 0.5, "back"));

  // a grilled window with wooden shutters
  const wood = paint(0x74432a, { roughness: 0.6 });
  const pane = group(box([1.9, 2.3, 0.1], paint(0x18313a, { roughness: 0.12 })));
  for (const x of [-1.02, 1.02]) pane.add(box([0.16, 2.6, 0.26], wood, { at: [x, 0, 0.06] }));
  for (const y of [-1.22, 1.22]) pane.add(box([2.2, 0.16, 0.26], wood, { at: [0, y, 0.06] }));
  for (let i = -3; i <= 3; i++)
    pane.add(rod(0.022, 0.022, 2.3, cable, { at: [i * 0.27, 0, 0.14], sides: 8 }));
  for (const y of [-0.55, 0.15, 0.8]) pane.add(box([1.9, 0.05, 0.03], cable, { at: [0, y, 0.14] }));
  pane.add(
    box([2.6, 0.12, 0.6], slab, { at: [0, 1.5, 0.22] }),
    box([2.4, 0.12, 0.44], slab, { at: [0, -1.38, 0.18] }),
  );
  pane.position.set(-7.4, 3.6, 0.02);
  g.add(pane);
  return weld(g);
}

/** The lane itself: old pavers, a kerb, darker where things stand on it. */
function lane() {
  const roll = dice(311);
  const ground = card(
    30,
    15,
    (c, w, h) => {
      c.fillStyle = "#a89f8f";
      c.fillRect(0, 0, w, h);
      for (let y = 0, row = 0; y < h; y += 0.78, row++) {
        for (let x = -1; x < w; x += 1.3) {
          const light = 62 + roll() * 12;
          c.fillStyle = `hsl(${32 + roll() * 8} ${8 + roll() * 7}% ${light}%)`;
          c.beginPath();
          c.roundRect(x + (row % 2) * 0.65 + 0.03, y + 0.03, 1.24, 0.72, 0.06);
          c.fill();
        }
      }
      for (let i = 0; i < 90; i++) {
        c.fillStyle = `rgb(70 55 45/${roll() * 0.07})`;
        c.beginPath();
        c.ellipse(roll() * w, roll() * h, 0.3 + roll() * 2, 0.2 + roll() * 0.7, 0, 0, 7);
        c.fill();
      }
      const near = c.createLinearGradient(0, 0, 0, 2.2);
      near.addColorStop(0, "rgb(40 25 25/.5)");
      near.addColorStop(1, "rgb(40 25 25/0)");
      c.fillStyle = near;
      c.fillRect(0, 0, w, 2.2);
    },
    56,
    { roughness: 0.95 },
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.28, 7.5);
  return ground;
}

/** The sign over the door, painted with the shop's own name. */
function overDoor([main, sub]: [string, string], fonts: Fonts) {
  const sign = group(box([9.6, 2.5, 0.2], paint(0x0a6fae), { r: 0.05 }));
  const face = card(
    9.2,
    2.15,
    (c, w, h) => {
      c.fillStyle = ENAMEL;
      c.fillRect(0, 0, w, h);
      c.fillStyle = BLUE;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(2.1, 0);
      c.quadraticCurveTo(0.5, 0.7, 0, h);
      c.fill();
      c.beginPath();
      c.moveTo(w, h);
      c.lineTo(w - 2.1, h);
      c.quadraticCurveTo(w - 0.5, h - 0.7, w, 0);
      c.fill();
      c.strokeStyle = MAROON;
      c.lineWidth = 0.05;
      c.strokeRect(0.14, 0.14, w - 0.28, h - 0.28);
      c.textAlign = "center";
      let size = 1.32;
      c.font = fonts.display(size);
      size *= Math.min(1, 7.6 / c.measureText(main).width);
      c.font = fonts.display(size);
      for (let i = 9; i > 0; i--) {
        c.fillStyle = i > 7 ? "#0a4f7e" : "#8cc4e4";
        c.fillText(main, w / 2 + i * 0.011, 1.34 + i * 0.011);
      }
      c.fillStyle = "#d3202a";
      c.fillText(main, w / 2, 1.34);
      c.font = fonts.display(0.46);
      c.fillStyle = MAROON;
      c.fillText(sub, w / 2, 1.9, w - 1.4);
    },
    170,
    { roughness: 0.32 },
  );
  face.position.z = 0.13;
  sign.add(face);
  for (const x of [-3.6, 0, 3.6]) {
    sign.add(box([0.07, 0.07, 0.8], metal(0x6d747c), { at: [x, 1.0, -0.42] }));
  }
  const bulbs: T.MeshStandardMaterial[] = [];
  const cap = metal(0x7d6a3a, { roughness: 0.5 });
  for (let i = 0; i < 13; i++) {
    const glow = new T.MeshStandardMaterial({
      color: 0xfff1c4,
      emissive: 0xff9a2e,
      emissiveIntensity: 0,
      roughness: 0.2,
    });
    bulbs.push(glow);
    const x = -4.62 + i * 0.77;
    const bulb = new T.Mesh(new T.SphereGeometry(0.095, 16, 12), glow);
    bulb.position.set(x, 1.42, 0.12);
    sign.add(bulb, rod(0.05, 0.05, 0.1, cap, { at: [x, 1.31, 0.12], sides: 12 }));
  }
  sign.position.set(0, 7.42, 0.35);
  sign.rotation.x = 0.05;
  return { sign: weld(sign), bulbs };
}

/** The tall board beside the door; its lines are the real one's. */
function tallBoard([main, sub]: [string, string], lines: string[], brands: string[], fonts: Fonts) {
  const g = group(box([1.72, 4.4, 0.12], metal(0x8a5a34, { roughness: 0.6, metalness: 0.4 })));
  const face = card(
    1.6,
    4.28,
    (c, w, h) => {
      c.fillStyle = "#f2f5f4";
      c.fillRect(0, 0, w, h);
      const edge = c.createLinearGradient(w * 0.55, 0, w, 0.6);
      edge.addColorStop(0, "rgb(10 111 174/0)");
      edge.addColorStop(1, "rgb(10 111 174/.95)");
      c.fillStyle = edge;
      c.fillRect(0, 0, w, 0.75);
      c.textAlign = "center";
      c.fillStyle = "#c9222d";
      c.font = fonts.display(0.36);
      c.fillText(main, w / 2, 0.47, w - 0.16);
      c.font = fonts.text(0.115);
      c.fillText(sub, w / 2, 0.67, w - 0.2);
      c.fillStyle = MAROON;
      c.font = fonts.display(0.26);
      lines.forEach((line, i) => c.fillText(line, w / 2, 1.06 + i * 0.3, w - 0.18));
      const top = 0.96 + lines.length * 0.3;
      c.fillStyle = BLUE;
      c.fillRect(0.07, top, w - 0.14, 0.05);
      c.fillRect(0.07, h - 0.2, w - 0.14, 0.05);
      c.fillStyle = "#1c2a38";
      const step = Math.min(0.34, (h - 0.35 - top) / Math.max(1, brands.length));
      c.font = fonts.text(step * 0.8);
      brands.forEach((brand, i) =>
        c.fillText(brand, w / 2, top + 0.02 + (i + 0.92) * step, w - 0.2),
      );
    },
    230,
    { roughness: 0.5 },
  );
  face.position.z = 0.065;
  g.add(face);
  for (const y of [-1.4, 1.2])
    g.add(box([0.16, 0.1, 0.3], metal(0x6b4a2b), { at: [0.86, y, -0.1] }));
  g.position.set(4.35, 2.75, 0.24);
  return g;
}

const LINKS = 9;
const ROWS = 4;
const TALL = 5.02;

/** The folding gate: its links keep their length, so it steepens as it folds. */
function foldingGate() {
  const upright = new T.InstancedMesh(
    box([0.07, TALL, 0.1], metal(0x59606a), { r: 0.015 }).geometry,
    metal(0x565d67, { roughness: 0.5 }),
    LINKS * 2,
  );
  const link = new T.InstancedMesh(
    new T.BoxGeometry(1, 0.05, 0.03),
    metal(0x747c87, { roughness: 0.5 }),
    (LINKS - 1) * 2 * ROWS * 2,
  );
  upright.castShadow = link.castShadow = true;
  upright.frustumCulled = link.frustumCulled = false;
  const gate = group(upright, link);
  const rail = metal(0x3f454d, { roughness: 0.6 });
  gate.add(
    box([5.5, 0.09, 0.2], rail, { at: [0, TALL + 0.02, 0] }),
    box([5.5, 0.05, 0.16], rail, { at: [0, 0.01, 0] }),
  );
  gate.position.set(0, 0.12, 0.02);
  let was = -1;
  /** 0 is shut, 1 is folded away. Returns whether anything moved. */
  const set = (open: number) => {
    if (Math.abs(open - was) < 0.0004) return false;
    was = open;
    const half = 2.7;
    const full = half / (LINKS - 1);
    const gap = full + (0.075 - full) * open;
    const long = full * 1.75;
    const angle = Math.atan2(Math.sqrt(long * long - gap * gap), gap);
    let a = 0;
    let b = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < LINKS; i++) {
        const x = side * (half - i * gap);
        place(upright, a++, { at: [x, TALL / 2, 0] });
        if (i === LINKS - 1) continue;
        for (let r = 0; r < ROWS; r++) {
          for (const lean of [-1, 1]) {
            place(link, b++, {
              at: [x - (side * gap) / 2, (TALL * (r + 0.5)) / ROWS, lean * 0.06],
              turn: [0, 0, lean * angle],
              size: [long, 1, 1],
            });
          }
        }
      }
    }
    upright.instanceMatrix.needsUpdate = link.instanceMatrix.needsUpdate = true;
    return true;
  };
  return { gate, set };
}

function leafShape(w: number, h: number) {
  const s = new T.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(w, -h * 0.24, w * 0.92, -h * 0.68, 0, -h);
  s.bezierCurveTo(-w * 0.92, -h * 0.68, -w, -h * 0.24, 0, 0);
  const g = new T.ShapeGeometry(s, 8);
  // a leaf is folded along its middle and curls at the tip
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    p.setZ(i, Math.abs(x) * 0.55 - (y / h) ** 2 * h * 0.18);
  }
  g.computeVertexNormals();
  return g;
}

/** Marigold: a ball of ruffled petals, flattened a little. */
function marigold() {
  const g = new T.IcosahedronGeometry(0.17, 4);
  const p = g.attributes.position!;
  const v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const around = Math.atan2(v.y, v.x);
    const down = Math.acos(v.z / v.length());
    v.multiplyScalar(1 + 0.15 * Math.sin(around * 11 + down * 3) * Math.sin(down * 9));
    p.setXYZ(i, v.x, v.y, v.z * 0.72);
  }
  g.computeVertexNormals();
  return g;
}

interface Hung {
  x: number;
  y: number;
  z: number;
  /** How far down its string it hangs: lower things swing wider. */
  low: number;
  from: number;
  size: number;
  color: number;
}

/** The garland on the canopy; `sway` moves it in the breeze or a gust. */
function garland(small: boolean) {
  const flowers: Hung[] = [];
  const leaves: Hung[] = [];
  const colors = [0xffa200, 0xff6a00];
  const knots = [-2.9, -1.45, 0, 1.45, 2.9];
  knots.forEach((x, j) => {
    const long = j % 4 ? 5 : 8;
    for (let k = 0; k < long; k++) {
      flowers.push({
        x,
        y: 5.92 - k * 0.27,
        z: 1.9,
        low: k,
        from: x,
        size: 1,
        color: colors[k % 2]!,
      });
    }
    for (const side of [-0.12, 0.12]) {
      leaves.push({
        x: x + side,
        y: 6.02 - long * 0.27,
        z: 1.88,
        low: long,
        from: x,
        size: 1.05,
        color: j % 2 ? 0x3c8a2e : 0x2f6b2a,
      });
    }
    if (j === knots.length - 1) return;
    for (let k = 1; k < 8; k++) {
      const u = k / 8;
      const X = x + u * 1.45;
      const Y = 5.92 - Math.sin(u * Math.PI) * 0.46;
      flowers.push({
        x: X,
        y: Y,
        z: 1.92,
        low: 0,
        from: X,
        size: 0.94,
        color: colors[(k + j) % 2]!,
      });
      if (k % 2 === 0)
        leaves.push({ x: X, y: Y - 0.12, z: 1.88, low: 1, from: X, size: 0.95, color: 0x357d2b });
    }
  });
  const at = (h: Hung): Placed => ({ at: [h.x, h.y, h.z], color: h.color });
  const petals = many(marigold(), matt(0xffffff, { roughness: 0.75 }), flowers.map(at));
  const greens = many(
    leafShape(0.13, 0.66),
    matt(0xffffff, { side: T.DoubleSide, roughness: 0.55 }),
    leaves.map(at),
  );
  petals.frustumCulled = greens.frustumCulled = false;
  petals.castShadow = !small;
  const sway = (now: number, gust: number) => {
    flowers.forEach((f, i) => {
      const a = (Math.sin(now * 1.1 + f.from * 1.7) * 0.035 + gust) * (f.low + 0.6);
      place(petals, i, {
        at: [f.x + a * 0.27, f.y + Math.abs(a) * 0.02, f.z],
        turn: [i, a * 0.6, i * 2.4],
        size: [f.size, f.size, f.size],
      });
    });
    leaves.forEach((l, i) => {
      const a = (Math.sin(now * 1.1 + l.from * 1.7) * 0.035 + gust) * (l.low + 0.6);
      place(greens, i, {
        at: [l.x + a * 0.27, l.y, l.z],
        turn: [0.1, Math.sin(now + i) * 0.5, a * 0.5],
        size: [l.size, l.size, l.size],
      });
    });
    petals.instanceMatrix.needsUpdate = greens.instanceMatrix.needsUpdate = true;
  };
  return { petals, greens, sway };
}

function plants(small: boolean) {
  const roll = dice(4711);
  const greens = [0x2f6b2a, 0x3f8a35, 0x5aa845, 0x24561f, 0x6fb552];
  const list: Placed[] = [];
  const bush = ([x, y, z]: Vec3, wide: number, tall: number, count: number, size: number) => {
    for (let i = 0; i < count; i++) {
      const angle = roll() * Math.PI * 2;
      const up = roll();
      const out = wide * (1 - up * 0.35) * Math.sqrt(roll());
      const s = size * (0.7 + roll() * 0.7);
      list.push({
        at: [x + Math.cos(angle) * out, y + up * tall, z + Math.sin(angle) * out * 0.7],
        turn: [-0.5 + roll() * 0.9, angle, (roll() - 0.5) * 1.6],
        size: [s, s, s],
        color: greens[Math.floor(roll() * greens.length)]!,
      });
    }
  };
  const share = small ? 0.55 : 1;
  bush([7.15, 1.2, 0.9], 1.45, 4.3, Math.round(620 * share), 1.15);
  bush([-3.9, 0.85, 1.15], 0.5, 1.0, Math.round(120 * share), 0.75);
  bush([5.75, 0.6, 1.9], 0.42, 0.7, Math.round(80 * share), 0.62);
  const leaves = many(
    leafShape(0.17, 0.62),
    matt(0xffffff, { side: T.DoubleSide, roughness: 0.6 }),
    list,
  );
  const clay = matt(0xb5532c);
  const stem = matt(0x5c4030);
  const pot = (x: number, z: number, r: number, h: number) =>
    group(
      rod(r, r * 0.72, h, clay, { at: [x, h / 2 - 0.27, z] }),
      rod(r * 1.12, r * 1.08, h * 0.2, clay, { at: [x, h - 0.27, z] }),
      rod(r * 0.95, r * 0.95, 0.03, matt(0x3a2418), { at: [x, h - 0.24, z] }),
      contact(r * 2.6, r * 2.2, [x, -0.268, z + 0.05], 0.6),
    );
  return group(
    leaves,
    weld(
      group(
        pot(7.15, 0.9, 0.62, 1.0),
        pot(-3.9, 1.15, 0.38, 0.72),
        pot(5.75, 1.9, 0.3, 0.55),
        pipe(
          [
            [7.15, 0.6, 0.9],
            [7, 2, 0.9],
            [7.3, 3.4, 0.8],
            [7.1, 4.8, 0.9],
          ],
          0.06,
          stem,
        ),
        pipe(
          [
            [7.15, 0.6, 0.9],
            [7.6, 1.9, 1],
            [8, 3.1, 1.1],
          ],
          0.045,
          stem,
        ),
      ),
    ),
  );
}

/** A side view as a list of curves: the first pair starts, pairs draw lines, sixes draw curves. */
type Outline = [[number, number], ...number[][]];

/** A scooter parked in the lane: its panels are cut from curved side views. */
function scooter() {
  const g = group();
  const body = paint(0xf4f6f7, { roughness: 0.16 });
  const trim = paint(0x20242a, { roughness: 0.55 });
  const chrome = metal(0xdfe4e8, { roughness: 0.14 });
  const rubber = matt(0x17181b);
  const panel = ([start, ...rest]: Outline, wide: number, m: T.Material, bevel = 0.09) => {
    const s = new T.Shape();
    s.moveTo(...start);
    for (const p of rest) {
      if (p.length === 2) s.lineTo(p[0]!, p[1]!);
      else s.bezierCurveTo(p[0]!, p[1]!, p[2]!, p[3]!, p[4]!, p[5]!);
    }
    const depth = Math.max(0.01, wide - bevel * 2);
    const geometry = new T.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 6,
      curveSegments: 20,
    });
    geometry.translate(0, 0, -depth / 2);
    const mesh = new T.Mesh(geometry, m);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  g.add(
    // tail
    panel(
      [
        [-0.42, 0.52],
        [-0.3, 0.8, -0.22, 1.0, -0.3, 1.14],
        [-0.7, 1.2, -1.2, 1.24, -1.62, 1.16],
        [-1.74, 1.02, -1.66, 0.84, -1.44, 0.78],
        [-1.36, 0.98, -0.86, 1.0, -0.74, 0.5],
        [-0.62, 0.46, -0.5, 0.46, -0.42, 0.52],
      ],
      0.56,
      body,
      0.12,
    ),
    // footboard
    panel(
      [
        [-0.6, 0.42],
        [-0.2, 0.36, 0.4, 0.36, 0.72, 0.42],
        [0.72, 0.5],
        [0.4, 0.46, -0.2, 0.46, -0.6, 0.52],
      ],
      0.52,
      trim,
      0.05,
    ),
    // front shield
    panel(
      [
        [0.66, 0.44],
        [0.86, 0.5, 0.92, 0.8, 0.98, 1.5],
        [1.0, 1.62, 1.06, 1.68, 1.14, 1.66],
        [1.18, 1.3, 1.1, 0.7, 0.86, 0.4],
        [0.78, 0.38, 0.7, 0.38, 0.66, 0.44],
      ],
      0.62,
      body,
      0.05,
    ),
    // front mudguard
    panel(
      [
        [0.98, 0.56],
        [1.1, 0.76, 1.5, 0.8, 1.74, 0.5],
        [1.8, 0.4, 1.74, 0.36, 1.68, 0.42],
        [1.5, 0.62, 1.2, 0.62, 1.04, 0.46],
        [0.98, 0.44, 0.94, 0.5, 0.98, 0.56],
      ],
      0.22,
      body,
      0.05,
    ),
    // seat
    panel(
      [
        [-1.5, 1.26],
        [-1.42, 1.42, -1.1, 1.44, -0.86, 1.38],
        [-0.66, 1.34, -0.42, 1.36, -0.26, 1.3],
        [-0.18, 1.22, -0.3, 1.2, -0.42, 1.2],
        [-0.8, 1.22, -1.2, 1.24, -1.5, 1.26],
      ],
      0.46,
      trim,
      0.07,
    ),
    // headlamp housing
    panel(
      [
        [0.9, 1.62],
        [0.86, 1.86, 1.0, 1.96, 1.16, 1.9],
        [1.3, 1.84, 1.28, 1.66, 1.18, 1.6],
        [1.08, 1.56, 0.96, 1.56, 0.9, 1.62],
      ],
      0.34,
      body,
      0.09,
    ),
  );
  const hub = paint(0x9aa2aa, { roughness: 0.4 });
  for (const x of [-1.08, 1.38]) {
    const tyre = new T.Mesh(new T.TorusGeometry(0.33, 0.105, 18, 48), rubber);
    tyre.position.set(x, 0.17, 0);
    tyre.castShadow = true;
    const rim = new T.Mesh(new T.TorusGeometry(0.22, 0.03, 10, 36), chrome);
    rim.position.set(x, 0.17, 0.05);
    g.add(
      tyre,
      rim,
      rod(0.21, 0.21, 0.08, hub, { at: [x, 0.17, 0], lying: true }),
      rod(0.07, 0.07, 0.16, chrome, { at: [x, 0.17, 0], lying: true }),
    );
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spoke = box([0.055, 0.2, 0.03], chrome, {
        r: 0.01,
        at: [x + Math.cos(a) * 0.13, 0.17 + Math.sin(a) * 0.13, 0.05],
      });
      spoke.rotation.z = a - Math.PI / 2;
      g.add(spoke);
    }
  }
  const tilted = (mesh: T.Mesh, x: number, z: number) => {
    mesh.rotation.x = x;
    mesh.rotation.z = z;
    return mesh;
  };
  g.add(
    tilted(rod(0.035, 0.035, 0.62, chrome, { at: [1.22, 0.48, 0.13], sides: 12 }), 0, 0.5),
    rod(0.03, 0.03, 1.0, chrome, { at: [1.0, 1.84, 0], lying: true, sides: 14 }),
    tilted(rod(0.075, 0.06, 0.78, chrome, { at: [-1.22, 0.3, 0.31], sides: 20 }), 0, 1.45),
    tilted(rod(0.02, 0.02, 0.44, trim, { at: [-0.3, 0.12, 0.34], sides: 8 }), -0.4, 0),
    box([0.08, 0.13, 0.36], paint(0xd3202a, { roughness: 0.12 }), {
      r: 0.035,
      at: [-1.76, 1.03, 0],
    }),
    box([0.05, 0.3, 0.2], trim, { r: 0.02, at: [-1.62, 0.62, 0] }),
  );
  for (const z of [-0.5, 0.5]) {
    g.add(
      rod(0.05, 0.05, 0.26, rubber, { at: [0.98, 1.84, z], lying: true, sides: 16 }),
      tilted(
        rod(0.014, 0.014, 0.36, chrome, { at: [1.02, 2.02, z * 0.8], sides: 8 }),
        z > 0 ? 0.35 : -0.35,
        0,
      ),
      tilted(rod(0.13, 0.13, 0.04, trim, { at: [1.02, 2.24, z * 0.96] }), 0, 1.37),
    );
  }
  const light = new T.Mesh(new T.SphereGeometry(0.16, 26, 18), glass(0xf8fcff, 0.92));
  light.scale.set(0.5, 1, 1);
  light.position.set(1.24, 1.77, 0);
  g.add(light);
  return weld(g);
}

/** Leaf shadows that move slowly over the wall by day. */
function dapple() {
  const roll = dice(99);
  const texture = new T.CanvasTexture(
    canvasOf(
      8,
      8,
      (c) => {
        c.filter = "blur(7px)";
        c.fillStyle = "#0c2a2a";
        for (let i = 0; i < 130; i++) {
          const x = 8 - Math.abs(roll() + roll() - 1) * 9;
          const y = Math.abs(roll() + roll() - 1) * 9;
          c.beginPath();
          c.ellipse(x, y, 0.16 + roll() * 0.3, 0.06 + roll() * 0.14, roll() * 6, 0, 7);
          c.fill();
        }
      },
      64,
    ),
  );
  const mesh = new T.Mesh(
    new T.PlaneGeometry(8, 8),
    new T.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.32, depthWrite: false }),
  );
  mesh.position.set(6.2, 5.4, 0.06);
  mesh.renderOrder = 2;
  return mesh;
}

export interface StreetTexts {
  /** The shop's name in two lines: large and small. */
  name: [string, string];
  boardLines: string[];
  brands: string[];
}

export function buildStreet(texts: StreetTexts, fonts: Fonts, small: boolean) {
  const { sign, bulbs } = overDoor(texts.name, fonts);
  const board = tallBoard(texts.name, texts.boardLines, texts.brands, fonts);
  const { gate, set } = foldingGate();
  const { petals, greens, sway } = garland(small);
  const shade = dapple();
  const root = group(front(), lane(), sign, board, gate, petals, greens, plants(small), shade);
  root.add(
    contact(1.9, 4.6, [4.45, 2.6, 0.012], 0.45, "back"),
    contact(9.9, 2.8, [0.1, 7.2, 0.014], 0.5, "back"),
  );
  if (!small) {
    const bike = scooter();
    bike.position.set(-6.1, -0.02, 2.5);
    bike.rotation.y = 0.16;
    root.add(bike, contact(3.4, 0.9, [-6.1, -0.266, 2.5], 0.6));
  }
  return { root, sign, board, gate, bulbs, garland: [petals, greens], shade, setGate: set, sway };
}
