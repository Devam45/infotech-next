import { T, box, card, glass, group, lamp, metal, paint, pipe, rod, weld } from "../kit";
import { black, circuit, during, gold, live, part, steel, type Machine } from "./part";

/** What the owner sees on the phone: four camera pictures, drawn. */
function fourViews(c: CanvasRenderingContext2D) {
  const fill = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  fill("#10161d", 0, 0, 1.1, 2.1);
  const views: [string, [string, number, number, number, number][]][] = [
    [
      "#8fc7e8",
      [
        ["#a08a6a", 0, 0.3, 1.02, 0.2],
        ["#7b1e3b", 0.6, 0.08, 0.3, 0.3],
        ["#f7c21a", 0.66, 0.16, 0.18, 0.22],
      ],
    ],
    [
      "#e7ddc9",
      [
        ["#3a2a24", 0.1, 0.2, 0.5, 0.2],
        ["#1257c9", 0.2, 0.1, 0.2, 0.12],
        ["#ffc21a", 0.75, 0.05, 0.12, 0.4],
      ],
    ],
    [
      "#5b7f58",
      [
        ["#8e9298", 0, 0.3, 1.02, 0.2],
        ["#c2310f", 0.3, 0.16, 0.4, 0.2],
      ],
    ],
    [
      "#28323e",
      [
        ["#ffd23e", 0.1, 0.1, 0.3, 0.24],
        ["#ff7a1a", 0.55, 0.1, 0.3, 0.24],
      ],
    ],
  ];
  views.forEach(([ground, shapes], i) => {
    c.save();
    c.translate(0.04, 0.1 + i * 0.5);
    c.beginPath();
    c.rect(0, 0, 1.02, 0.46);
    c.clip();
    fill(ground, 0, 0, 1.02, 0.46);
    shapes.forEach((s) => fill(...s));
    c.restore();
  });
}

export function buildCamera(): Machine {
  const white = () => paint(0xf6f8fa, { roughness: 0.26 });
  const ring = (inner: number, outer: number, m: T.Material, z: number) => {
    const mesh = new T.Mesh(
      new T.TorusGeometry((inner + outer) / 2, (outer - inner) / 2, 16, 64),
      m,
    );
    mesh.position.z = z;
    mesh.castShadow = true;
    return mesh;
  };

  const mount = part([0, 0, -1.75], [0, 0, -3.1], [0, 0, 0]);
  const screws: T.Group[] = [];
  {
    const skin = white();
    mount.root.add(
      rod(0.72, 0.72, 0.14, skin, { at: [0, 0, -0.5], lying: true, sides: 48 }),
      box([0.26, 0.26, 1.1], skin, { r: 0.1 }),
      rod(0.2, 0.2, 0.42, skin, { at: [0, 0.12, 0.55], sides: 32 }),
    );
    const brass = metal(0xd9a93c);
    const iron = steel();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.78;
      const screw = live(
        weld(
          group(
            rod(0.085, 0.085, 0.07, brass, { at: [0, 0, 0.03], lying: true, sides: 6 }),
            rod(0.035, 0.03, 0.36, iron, { at: [0, 0, -0.16], lying: true, sides: 12 }),
          ),
        ),
      );
      screw.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, -0.43);
      screws.push(screw);
      mount.root.add(screw);
    }
    weld(mount.root);
  }

  const barrel = part([0, 0, 0], [0, 0, -1.35], [0, 0, 0]);
  {
    const skin = white();
    const inside = paint(0xf6f8fa, { roughness: 0.3, side: T.DoubleSide });
    const tube = new T.Mesh(new T.CylinderGeometry(0.7, 0.7, 1.9, 64, 1, true), inside);
    tube.rotation.x = Math.PI / 2;
    tube.castShadow = tube.receiveShadow = true;
    barrel.root.add(
      tube,
      rod(0.62, 0.7, 0.16, skin, { at: [0, 0, -1.02], lying: true, sides: 64 }),
      ring(0.66, 0.74, skin, 0.95),
      box([0.7, 0.04, 0.9], paint(0xff7a1a), { r: 0.02, at: [0, -0.71, 0] }),
    );
    weld(barrel.root);
  }

  const chip = part([0, 0, 0.1], [0, 0, 0.35], [0, 0, 0]);
  {
    const dark = black();
    const brass = gold();
    const face = circuit(0.76, 0.76, 13);
    face.position.z = 0.03;
    chip.root.add(
      rod(0.56, 0.56, 0.05, paint(0x0c5f47), { lying: true, sides: 52 }),
      face,
      box([0.42, 0.42, 0.07], dark, { r: 0.02, at: [0, 0, 0.05] }),
      box([0.26, 0.26, 0.03], paint(0x4a6bd8, { roughness: 0.05 }), { r: 0.01, at: [0, 0, 0.1] }),
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      chip.root.add(
        box([0.1, 0.1, 0.06], i % 2 ? brass : dark, {
          r: 0.01,
          at: [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.05],
        }),
      );
    }
    weld(chip.root);
  }

  const lens = part([0, 0, 0.5], [0, 0, 1.35], [0, 0, 0]);
  {
    const eye = new T.Mesh(
      new T.SphereGeometry(0.4, 44, 26, 0, Math.PI * 2, 0, 0.9),
      paint(0x1c3f9a, { roughness: 0.02, metalness: 0.3 }),
    );
    eye.rotation.x = Math.PI / 2;
    eye.position.z = 0.08;
    lens.root.add(
      rod(0.36, 0.42, 0.7, paint(0x14181e, { roughness: 0.3 }), { lying: true, sides: 52 }),
      ring(0.32, 0.4, metal(0x8d97a2), 0.36),
      ring(0.36, 0.44, paint(0xff7a1a), 0.05),
      ring(0.38, 0.43, metal(0x59616b), -0.16),
      eye,
    );
    weld(lens.root);
  }

  const lights = part([0, 0, 0.86], [0, 0, 2.25], [0, 0, 0]);
  const led = new T.MeshStandardMaterial({
    color: 0xffe3dc,
    emissive: 0xff2f1a,
    emissiveIntensity: 0.1,
    roughness: 0.3,
  });
  lights.root.add(ring(0.5, 0.64, black(), 0));
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    lights.root.add(
      rod(0.043, 0.043, 0.1, led, {
        at: [Math.cos(a) * 0.57, Math.sin(a) * 0.57, 0.04],
        lying: true,
        sides: 14,
      }),
    );
  }
  weld(lights.root);

  const front = part([0, 0, 0.96], [0, 0, 3.05], [0, 0, 0]);
  front.root.add(
    ring(0.6, 0.74, white(), 0),
    rod(0.6, 0.6, 0.03, glass(0xbfe2ff, 0.3), { lying: true, sides: 52 }),
  );

  const hood = part([0, 0.04, 0.12], [0, 1.35, -1.35], [0, 0, 0]);
  {
    const roof = new T.Mesh(
      new T.CylinderGeometry(0.82, 0.82, 2.7, 52, 1, true, -1.25 + Math.PI, 2.5),
      paint(0xf6f8fa, { roughness: 0.26, side: T.DoubleSide }),
    );
    roof.rotation.x = Math.PI / 2;
    roof.castShadow = true;
    hood.root.add(roof);
  }

  const cable = part([0, -0.3, -1.12], [0, -0.55, -1.8], [0, 0, 0]);
  const lead = live(
    weld(
      group(
        pipe(
          [
            [0, 0, 0],
            [0, -0.05, -0.7],
            [0.2, -0.7, -1.3],
            [-0.4, -1.35, -0.7],
            [-1.2, -1.5, 0.1],
          ],
          0.07,
          black(),
          60,
          14,
        ),
        rod(0.15, 0.15, 0.34, metal(0xc8ced6), { at: [0, 0, 0.05], lying: true, sides: 22 }),
        rod(0.18, 0.18, 0.16, paint(0xff7a1a), { at: [0, 0, -0.16], lying: true, sides: 6 }),
      ),
    ),
  );
  cable.root.add(lead);

  // recorder and phone wait below the picture until their step
  const recorder = part([0, -11, 0], [0, -11, 0], [0, 9.1, 1.2]);
  const channels: T.MeshStandardMaterial[] = [];
  {
    recorder.root.add(
      box([2.7, 0.46, 1.7], paint(0x2a323c, { roughness: 0.36 }), { r: 0.06, steps: 3 }),
      box([2.6, 0.3, 0.04], paint(0x0c0f13, { roughness: 0.12 }), { r: 0.02, at: [0, 0, 0.86] }),
      box([1.15, 0.2, 0.9], metal(0xc9d0d8), { r: 0.04, at: [-0.55, 0.34, -0.05] }),
      rod(0.36, 0.36, 0.03, metal(0xf2f5f7, { roughness: 0.08 }), {
        at: [-0.55, 0.46, -0.05],
        sides: 48,
      }),
      rod(0.09, 0.09, 0.05, steel(), { at: [-0.55, 0.47, -0.05], sides: 24 }),
      rod(0.08, 0.08, 0.04, metal(0xaab2bb), { at: [-1.05, 0, 0.88], lying: true, sides: 24 }),
    );
    for (let i = 0; i < 4; i++) {
      const m = new T.MeshStandardMaterial({
        color: 0x33404d,
        emissive: 0x2fe07a,
        emissiveIntensity: 0,
      });
      channels.push(m);
      recorder.root.add(box([0.16, 0.07, 0.03], m, { r: 0.02, at: [0.35 + i * 0.24, 0, 0.885] }));
    }
    recorder.root.rotation.y = -0.72;
    weld(recorder.root);
  }
  const phone = part([0, -11, 0], [0, -11, 0], [-2.4, 10.5, 1.9]);
  {
    const face = card(1.1, 2.1, fourViews, 240);
    const m = face.material as T.MeshStandardMaterial;
    m.emissive.set(0xffffff);
    m.emissiveMap = m.map;
    m.emissiveIntensity = 0.5;
    face.position.z = 0.054;
    phone.root.add(
      box([1.2, 2.3, 0.1], paint(0x14181e, { roughness: 0.18 }), { r: 0.05, steps: 4 }),
      face,
      box([0.03, 0.3, 0.05], steel(), { r: 0.01, at: [0.605, 0.4, 0] }),
    );
    phone.root.rotation.y = -1.2;
    phone.root.scale.setScalar(1.3);
  }

  const spark = lamp(0x2fe07a, 0);
  barrel.root.add(rod(0.05, 0.05, 0.03, spark, { at: [0, 0.52, 0.98], lying: true, sides: 16 }));
  return {
    parts: { mount, barrel, chip, lens, lights, front, hood, cable, recorder, phone },
    scale: 1.16,
    yaw: 0.95,
    repairs: {
      mount: (k) =>
        screws.forEach((screw, i) => {
          const out = 1 - during(k, 0.08 + i * 0.2, 0.3 + i * 0.2);
          screw.position.z = -0.43 + out;
          screw.rotation.z = out * 14;
        }),
      recorder: (k) =>
        channels.forEach(
          (m, i) => (m.emissiveIntensity = during(k, 0.15 + i * 0.2, 0.24 + i * 0.2) * 1.5),
        ),
      cable: (k) => {
        lead.position.z = -(1 - during(k, 0.2, 0.6)) * 0.95;
        const on = during(k, 0.6, 0.8);
        led.emissiveIntensity = 0.1 + on * 1.4;
        spark.emissiveIntensity = on * 1.5;
      },
      phone: (k) => {
        led.emissiveIntensity = 0.6 + during(k, 0, 0.5) * 0.7;
      },
    },
    idle: () => {},
  };
}
