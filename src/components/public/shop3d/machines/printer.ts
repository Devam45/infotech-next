import { T, box, card, group, lamp, matt, metal, paint, rod, weld, type Vec3 } from "../kit";
import { black, board, changing, during, live, part, steel, type Machine } from "./part";

const W = 4.2;
const D = 2.9;
const INKS = [0x1c84ad, 0xa8336c, 0xcfa734, 0x16191d];
const css = (color: number) => `#${color.toString(16).padStart(6, "0")}`;

/** The test page: colour blocks, three overlapping discs, lines of text. */
function testPage(c: CanvasRenderingContext2D) {
  c.fillStyle = "#fff";
  c.fillRect(0, 0, 2.6, 3.2);
  INKS.forEach((ink, i) => {
    c.fillStyle = css(ink);
    c.fillRect(0.25 + i * 0.54, 0.3, 0.46, 0.46);
  });
  c.globalCompositeOperation = "multiply";
  for (const [ink, x, y] of [
    [INKS[1]!, 0.9, 1.55],
    [INKS[0]!, 1.45, 1.55],
    [INKS[2]!, 1.18, 1.95],
  ] as const) {
    c.fillStyle = css(ink);
    c.beginPath();
    c.arc(x, y, 0.5, 0, 7);
    c.fill();
  }
  c.globalCompositeOperation = "source-over";
  c.fillStyle = "#16191d";
  for (let i = 0; i < 4; i++) c.fillRect(0.25, 2.62 + i * 0.12, 2.1 - (i % 2) * 0.4, 0.05);
}

export function buildPrinter(): Machine {
  const white = () => paint(0xf5f7f9, { roughness: 0.3 });
  const dark = () => paint(0x262e38, { roughness: 0.45 });

  const tray = part([0, -0.42, 0.05], [0, -2.2, 0.05], [0, 0, 1.5]);
  {
    const sheets = [matt(0xffffff), matt(0xe3e8ee)];
    tray.root.add(
      box([3.3, 0.12, 2.4], dark(), { r: 0.04 }),
      box([3.3, 0.34, 0.12], white(), { r: 0.05, at: [0, 0.1, 1.2] }),
      box([0.9, 0.08, 0.06], black(), { at: [0, 0.1, 1.28] }),
    );
    for (let i = 0; i < 7; i++)
      tray.root.add(
        box([2.6, 0.022, 2.1], sheets[i % 2]!, {
          r: 0.004,
          at: [(i % 2) * 0.02, 0.08 + i * 0.026, 0],
        }),
      );
    weld(tray.root);
  }

  const body = part([0, 0, 0], [0, -1.05, 0], [0, 0, 0]);
  {
    const skin = white();
    const slot = black();
    body.root.add(
      box([W, 0.14, D], skin, { r: 0.06, at: [0, -0.5, 0] }),
      box([0.22, 1.2, D], skin, { r: 0.09, steps: 4, at: [-W / 2 + 0.11, 0.05, 0] }),
      box([0.22, 1.2, D], skin, { r: 0.09, steps: 4, at: [W / 2 - 0.11, 0.05, 0] }),
      box([W, 1.2, 0.2], skin, { r: 0.08, at: [0, 0.05, -D / 2 + 0.1] }),
      box([W, 0.42, 0.2], skin, { r: 0.08, at: [0, 0.42, D / 2 - 0.1] }),
      box([W - 0.5, 0.06, 0.24], slot, { r: 0.02, at: [0, 0.17, D / 2 - 0.09] }),
    );
    INKS.forEach((ink, i) =>
      body.root.add(
        box([0.13, 0.26, 0.02], paint(ink, { roughness: 0.2 }), {
          r: 0.02,
          at: [1.2 + i * 0.18, 0.43, D / 2 + 0.005],
        }),
      ),
    );
    weld(body.root);
  }

  // rollers and the crushed sheet
  const rollers = part([0, -0.1, 0.1], [0, 0.1, 0.1], [0, 0, 1.5]);
  const turning = (
    [
      [0, 0.35],
      [0, -0.35],
    ] as const
  ).map(([y, z]) => {
    const rubber = matt(0x2a2f36);
    const mark = matt(0x4c6a9c);
    const axle = live(group(rod(0.05, 0.05, 3.7, steel(), { sides: 18 })));
    for (let i = 0; i < 5; i++) {
      axle.add(rod(0.17, 0.17, 0.42, rubber, { at: [0, -1.35 + i * 0.68, 0], sides: 30 }));
      axle.add(box([0.05, 0.43, 0.05], mark, { r: 0.01, at: [0.155, -1.35 + i * 0.68, 0] }));
    }
    weld(axle);
    const holder = group(axle);
    holder.rotation.z = Math.PI / 2;
    holder.position.set(0, y, z);
    rollers.root.add(holder);
    return axle;
  });
  const jam = live(
    new T.Mesh(crushed(), matt(0xffffff, { side: T.DoubleSide, flatShading: true })),
  );
  jam.castShadow = true;
  rollers.root.add(jam);

  // print head on its rail
  const head = part([0, 0.22, 0.35], [0, 0.72, 0.2], [0, 0.1, 1.3]);
  const carriage = live(
    weld(
      group(
        box([0.95, 0.4, 0.62], dark(), { r: 0.06, at: [0, 0.02, 0.06] }),
        box([0.7, 0.06, 0.3], paint(0x4c6a9c), { r: 0.02, at: [0, 0.26, 0.06] }),
        box([0.5, 0.05, 0.4], steel(), { r: 0.01, at: [0, -0.2, 0.06] }),
      ),
    ),
  );
  {
    const rail = rod(0.05, 0.05, 3.8, steel(), { sides: 20 });
    rail.rotation.z = Math.PI / 2;
    head.root.add(
      rail,
      box([3.7, 0.05, 0.05], black(), { r: 0.01, at: [0, 0.12, -0.16] }),
      carriage,
    );
  }

  const inks = part([0, 0.18, -0.25], [0, 1.5, -0.25], [0, 0.15, 1.1]);
  const tanks = INKS.map((ink, i) => {
    const label = card(
      0.44,
      0.54,
      (c, w, h) => {
        c.fillStyle = "#fff";
        c.fillRect(0, 0, w, h);
        c.fillStyle = css(ink);
        c.beginPath();
        c.moveTo(w / 2, 0.07);
        c.bezierCurveTo(w * 0.92, 0.3, w * 0.84, 0.48, w / 2, 0.48);
        c.bezierCurveTo(w * 0.16, 0.48, w * 0.08, 0.3, w / 2, 0.07);
        c.fill();
      },
      220,
    );
    label.position.set(0, -0.02, 0.532);
    const tank = weld(
      group(
        box([0.62, 0.78, 1.05], paint(ink, { roughness: 0.18 }), { r: 0.06, steps: 3 }),
        box([0.5, 0.1, 0.3], black(), { at: [0, 0.43, -0.2] }),
        label,
      ),
    );
    tank.position.x = -1.14 + i * 0.76;
    inks.root.add(live(tank));
    return tank;
  });

  // control board with a wireless mark that lights up arc by arc
  const control = part([0, -0.3, -0.3], [0, -0.62, -1.1], [1.6, 0.5, 2.8]);
  const arcs: T.MeshStandardMaterial[] = [];
  {
    control.root.add(
      board(1.7, 1.3, 23),
      box([0.5, 0.08, 0.5], steel(), { r: 0.02, at: [-0.3, 0.06, 0.1] }),
      box([0.3, 0.08, 0.26], black(), { r: 0.02, at: [0.35, 0.06, -0.3] }),
    );
    for (let i = 0; i < 4; i++) {
      const m = new T.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0,
        roughness: 0.4,
      });
      const arc = new T.Mesh(
        i
          ? new T.TorusGeometry(0.26 * i, 0.055, 14, 44, Math.PI / 2)
          : new T.SphereGeometry(0.09, 22, 16),
        m,
      );
      arc.rotation.z = Math.PI / 4;
      arc.position.set(0.05, 0.45, 0);
      arc.castShadow = true;
      arcs.push(m);
      control.root.add(live(arc));
    }
    weld(control.root);
  }

  const lid = part([0, 0.82, 0], [0, 2.6, -0.2], [0, 0, 0]);
  {
    const buttons = paint(0x8b96a3);
    lid.root.add(
      box([W, 0.34, D], white(), { r: 0.12, steps: 4 }),
      box([W - 0.5, 0.03, D - 0.5], paint(0xdfe5eb), { r: 0.02, at: [0, 0.17, -0.05] }),
      box([1.5, 0.05, 0.34], paint(0x10161d, { roughness: 0.14 }), {
        at: [-1.1, 0.18, D / 2 - 0.27],
      }),
      rod(0.05, 0.05, 0.04, lamp(0x3fae74, 1.2), { at: [-0.2, 0.19, D / 2 - 0.27], sides: 18 }),
      rod(0.09, 0.09, 0.05, paint(0x4c6a9c), { at: [0.35, 0.19, D / 2 - 0.27], sides: 24 }),
      rod(0.09, 0.09, 0.05, buttons, { at: [0.67, 0.19, D / 2 - 0.27], sides: 24 }),
      rod(0.09, 0.09, 0.05, buttons, { at: [0.99, 0.19, D / 2 - 0.27], sides: 24 }),
    );
    weld(lid.root);
  }

  // the printed sheet: streaky first, then clean
  const page = changing(2.6, 3.2, 200, (c, k) => {
    testPage(c);
    if (k >= 1) return;
    const y = 0.2 + k * 2.95;
    c.fillStyle = "rgb(255 255 255/.7)";
    c.fillRect(0, y, 2.6, 3.2);
    c.fillStyle = "#fff";
    for (let i = 0; i < 22; i++)
      c.fillRect(0, y + 0.06 + i * 0.15 + Math.sin(i * 7) * 0.03, 2.6, 0.05 + (i % 3) * 0.018);
  });
  const paper = part([0, 0, 0], [0, 0, 0], [0, 0, 0]);
  const sheet = new T.Mesh(
    new T.PlaneGeometry(2.6, 3.2),
    new T.MeshStandardMaterial({ map: page.texture, side: T.DoubleSide, roughness: 0.8 }),
  );
  sheet.castShadow = true;
  paper.root.add(sheet);
  const showSheet = (at: Vec3 | null, tilt = 0) => {
    sheet.visible = at !== null;
    if (!at) return;
    sheet.position.set(...at);
    sheet.rotation.x = tilt;
  };
  showSheet(null);

  let speed = 0;
  return {
    parts: { tray, body, rollers, head, inks, control, lid, paper },
    scale: 0.92,
    yaw: -0.62,
    repairs: {
      jam: (k) => {
        const out = during(k, 0.2, 0.8);
        jam.visible = k < 0.95;
        jam.position.set(out * 0.4, 0.2 + out * 2.3, 0.25 + out * 2.1);
        jam.rotation.set(-1.1 - out * 1.2, out * 1.6, out * 0.7);
        jam.scale.setScalar(Math.max(0.001, 1 - during(k, 0.7, 0.95)));
        speed = k > 0.75 ? 1 : 0.1;
        if (k >= 1) showSheet(null);
      },
      streaks: (k) => {
        showSheet([0.55, -0.75, 3.3], -0.62);
        page.draw(during(k, 0.1, 0.9));
        carriage.position.x = k < 0.92 ? Math.sin(k * 28) * 1.3 : 0;
      },
      ink: (k) =>
        tanks.forEach((tank, i) => {
          const up = Math.sin(during(k, 0.08 + i * 0.2, 0.3 + i * 0.2) * Math.PI);
          tank.position.y = up * 1.05;
          tank.rotation.x = -up * 0.25;
        }),
      link: (k) =>
        arcs.forEach((m, i) => {
          const on = during(k, 0.1 + i * 0.2, 0.25 + i * 0.2);
          m.emissiveIntensity = on * 0.9;
          m.color.set(on > 0.5 ? 0xffffff : 0x5d6b7a);
        }),
      service: (k) => {
        page.draw(1);
        const out = during(k, 0.15, 1);
        showSheet([0, -0.43 - out * 0.32, D / 2 - 1.4 + out * 2.35], -Math.PI / 2 + 0.16);
        speed = k < 0.98 ? 1 : 0;
      },
    },
    tidy: () => showSheet(null),
    idle: (dt, _now, still) => {
      if (still) return;
      turning.forEach((axle, i) => (axle.rotation.y += (i ? -1 : 1) * dt * 7 * speed));
    },
  };
}

function crushed() {
  const g = new T.PlaneGeometry(2.3, 1.8, 24, 20);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    p.setXYZ(
      i,
      x * (0.72 + 0.1 * Math.sin(y * 6)),
      y * (0.66 + 0.12 * Math.cos(x * 5)),
      Math.sin(x * 9 + y * 4) * 0.09 + Math.sin(y * 13 - x * 5) * 0.08 + Math.cos(x * 17) * 0.04,
    );
  }
  g.computeVertexNormals();
  return g;
}
