import {
  T,
  box,
  card,
  dice,
  group,
  lamp,
  matt,
  metal,
  mix,
  paint,
  pipe,
  rod,
  weld,
  type Fonts,
  type Vec3,
} from "../kit";
import { wallpaper } from "../things";
import {
  black,
  booting,
  circuit,
  copper,
  during,
  dusting,
  fan,
  gold,
  lit,
  live,
  pane,
  part,
  steel,
  type Machine,
} from "./part";

/** Thick, high, deep. The open side looks towards +x. */
const W = 2;
const H = 4.3;
const D = 4;

/** A tower PC that opens sideways: glass, cards, cooler, board, power supply, disk, and its monitor. */
export function buildDesktop(name: string, fonts: Fonts): Machine {
  const shell = part([0, 0, 0], [-1.5, 0, 0], [0, 0, 0]);
  const glow = lamp(0x8fd6ff, 0.1);
  {
    const skin = paint(0x262c34, { roughness: 0.34 });
    const dark = black();
    shell.root.add(
      box([0.08, H, D], skin, { at: [-W / 2, 0, 0] }),
      box([W, 0.1, D], skin, { at: [0, H / 2, 0] }),
      box([W, 0.1, D], skin, { at: [0, -H / 2, 0] }),
      box([W, H, 0.08], skin, { at: [0, 0, -D / 2] }),
      box([W, H, 0.12], skin, { r: 0.05, at: [0, 0, D / 2] }),
      box([W - 0.5, H - 0.7, 0.03], dark, { at: [0, -0.1, D / 2 + 0.06] }),
      box([W - 0.1, 0.06, D - 1.5], dark, { at: [0, -1.02, 0.3] }),
      rod(0.12, 0.12, 0.05, glow, { at: [0.62, H / 2 - 0.24, D / 2 + 0.06], lying: true }),
    );
    for (let i = 0; i < 26; i++)
      shell.root.add(
        box([W - 0.6, 0.03, 0.03], skin, { r: 0.01, at: [0, -1.75 + i * 0.13, D / 2 + 0.085] }),
      );
    for (let i = 0; i < 12; i++)
      shell.root.add(
        box([0.09, 0.02, 1.4], dark, { r: 0.008, at: [-0.75 + i * 0.136, H / 2 + 0.05, 0.1] }),
      );
    for (const z of [-1.5, 1.5])
      for (const x of [-0.7, 0.7])
        shell.root.add(rod(0.16, 0.2, 0.16, dark, { at: [x, -H / 2 - 0.1, z] }));
    weld(shell.root);
  }

  const side = part([W / 2, 0, 0], [3.5, 0, 0], [0, 0, 0]);
  {
    const screws = steel();
    side.root.add(pane(0.06, H - 0.1, D - 0.1, 0.2));
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) {
        const s = rod(0.09, 0.09, 0.06, screws, {
          at: [0.05, y * (H / 2 - 0.25), z * (D / 2 - 0.25)],
          sides: 20,
        });
        s.rotation.z = Math.PI / 2;
        side.root.add(s);
      }
    }
    weld(side.root);
  }

  const main = part([-0.84, 0.55, -0.35], [-0.75, 0.62, -0.35], [0.6, 0, 0]);
  {
    const dark = black();
    const can = steel();
    const face = circuit(2.7, 2.8, 41);
    face.rotation.y = Math.PI / 2;
    face.position.x = 0.036;
    main.root.add(box([0.06, 2.8, 2.7], paint(0x0c5f47), { r: 0.02 }), face);
    const chip = (h: number, d: number, y: number, z: number, out = 0.08, m: T.Material = dark) =>
      box([out, h, d], m, { r: 0.015, at: [0.03 + out / 2, y, z] });
    main.root.add(
      chip(0.72, 0.72, 0.42, -0.1, 0.1, can),
      chip(1.3, 0.34, 0.5, -1.12, 0.36, can),
      chip(0.5, 0.5, -0.85, 0.75, 0.14, metal(0x59616b)),
      chip(0.1, 1.9, -0.72, -0.2, 0.12),
      chip(0.1, 1.9, -1.12, -0.2, 0.12, paint(0xe9edf2)),
      chip(1.3, 0.07, 0.42, 0.72, 0.1),
      chip(1.3, 0.07, 0.42, 0.9, 0.1),
      chip(0.62, 0.16, 0.2, 1.24, 0.16),
    );
    const cap = metal(0x9fb8d8);
    for (let i = 0; i < 10; i++) {
      const c = rod(0.055, 0.055, 0.14, cap, {
        at: [0.1, 1.18 - (i % 5) * 0.17, -0.62 - Math.floor(i / 5) * 0.16],
        sides: 14,
      });
      c.rotation.z = Math.PI / 2;
      main.root.add(c);
    }
    weld(main.root);
  }

  const memory = part([-0.72, 0.97, 0.37], [0.35, 1.1, 0.42], [1.3, 0, 0]);
  const sticks = [0, 1].map((i) => {
    const pins = gold();
    const stick = group(
      box([0.42, 1.24, 0.07], paint(i ? 0x1b5fbf : 0xe0452b, { roughness: 0.3 }), { r: 0.02 }),
      box([0.08, 1.24, 0.08], lamp(i ? 0x6fc0ff : 0xff9a7a, 0.7), { r: 0.02, at: [0.2, 0, 0] }),
    );
    for (let k = 0; k < 18; k++)
      stick.add(box([0.06, 0.045, 0.075], pins, { r: 0.004, at: [-0.22, -0.55 + k * 0.064, 0] }));
    stick.position.z = i * 0.2;
    memory.root.add(live(weld(stick)));
    return stick;
  });

  // cooler: copper pipes, a stack of fins, a fan, dust
  const cooler = part([-0.15, 0.97, -0.45], [1.5, 1.05, -0.5], [1.2, 0, 0.3]);
  const rotor = fan(0.56, 9, 0xdfe7ee);
  const dust = dusting([0.44, 0, 0], 0.55, "x", 70);
  {
    const fin = metal(0xc4ccd4, { roughness: 0.3 });
    const tube = copper();
    const dark = black();
    for (let i = 0; i < 16; i++)
      cooler.root.add(box([0.6, 0.025, 1.2], fin, { r: 0.006, at: [0.02, -0.56 + i * 0.075, 0] }));
    for (const z of [-0.36, -0.12, 0.12, 0.36]) {
      cooler.root.add(
        pipe(
          [
            [-0.5, -0.1, z],
            [-0.34, -0.5, z],
            [-0.05, -0.62, z],
            [0, 0, z],
            [0, 0.68, z],
          ],
          0.045,
          tube,
          40,
          12,
        ),
      );
    }
    cooler.root.add(box([0.12, 0.62, 0.62], tube, { at: [-0.52, 0, 0] }));
    const ring = new T.Mesh(new T.TorusGeometry(0.6, 0.045, 12, 48), dark);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = 0.4;
    cooler.root.add(ring);
    for (const y of [-0.52, 0.52])
      for (const z of [-0.52, 0.52])
        cooler.root.add(box([0.14, 0.16, 0.16], dark, { at: [0.4, y, z] }));
    const spin = group(rotor);
    spin.rotation.z = -Math.PI / 2;
    spin.position.x = 0.4;
    cooler.root.add(live(spin), dust.mesh);
    weld(cooler.root);
  }

  const card3d = part([-0.05, -0.3, -0.35], [1.75, -0.4, -0.35], [1.2, 0, 0]);
  const cardFans = [0, 1].map(() => fan(0.36, 9, 0x3a424c, 0xc9ff3b));
  {
    const skin = paint(0x1d2229, { roughness: 0.32 });
    card3d.root.add(
      box([1.15, 0.34, 2.5], skin, { r: 0.05 }),
      box([0.04, 0.3, 2.3], paint(0x2b3cff, { roughness: 0.3 }), { at: [0.58, 0, 0] }),
      box([1.0, 0.05, 2.56], paint(0x0c5f47), { r: 0.01, at: [0, 0.2, 0] }),
      box([0.9, 0.5, 0.04], steel(), { r: 0.01, at: [0, 0.08, -1.29] }),
    );
    cardFans.forEach((f, i) => {
      const z = -0.6 + i * 1.2;
      const well = rod(0.42, 0.42, 0.03, black(), { at: [0, -0.17, z], sides: 40 });
      f.position.set(0, -0.2, z);
      card3d.root.add(well, f);
    });
    weld(card3d.root);
  }

  // power supply with its cables; the plug goes in and the light comes on
  const power = part([0, -1.55, -1.05], [0.5, -1.75, -1.05], [1.6, 0.35, 1]);
  const plug = live(new T.Group());
  const ready = lamp(0x2fe07a, 0);
  {
    const skin = metal(0x646c76, { roughness: 0.45 });
    const dark = black();
    power.root.add(box([1.5, 0.95, 1.6], skin, { r: 0.04 }));
    for (let i = 0; i < 5; i++) {
      const ring = new T.Mesh(new T.TorusGeometry(0.1 + i * 0.085, 0.014, 8, 40), dark);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(0.76, 0, -0.16);
      power.root.add(ring);
    }
    power.root.add(
      box([0.03, 0.26, 0.26], dark, { at: [0.755, 0.18, 0.56] }),
      box([0.03, 0.09, 0.16], ready, { r: 0.01, at: [0.76, -0.24, 0.56] }),
    );
    [0xff7a1a, 0xffd21a, 0xd3202a, 0x15181c].forEach((color, i) => {
      power.root.add(
        pipe(
          [
            [-0.2 + i * 0.13, 0.2, 0.8],
            [-0.2 + i * 0.13, 0.36, 1.25],
            [-0.1 + i * 0.1, 0.9, 1.45],
            [-0.1 + i * 0.08, 1.45, 1.3],
          ],
          0.035,
          paint(color),
          30,
          8,
        ),
      );
    });
    plug.add(
      box([0.44, 0.3, 0.3], dark, { r: 0.05 }),
      pipe(
        [
          [0.2, 0, 0],
          [0.7, -0.05, 0.05],
          [1.0, -0.5, 0.2],
          [1.1, -1.1, 0.4],
        ],
        0.055,
        dark,
        26,
        10,
      ),
    );
    for (const z of [-0.07, 0.07])
      plug.add(box([0.16, 0.05, 0.03], steel(), { r: 0.006, at: [-0.28, 0, z] }));
    weld(plug);
    power.root.add(plug);
    weld(power.root);
  }

  // hard disk with its lid off; files come back out of it
  const disk = part([0.05, -1.55, 1.15], [0.7, -1.75, 1.3], [2.2, 1.35, 0.9]);
  const platter = live(new T.Group());
  const arm = live(new T.Group());
  const files: T.Object3D[] = [];
  {
    const roll = dice(63);
    const body = metal(0x8b949e, { roughness: 0.42 });
    disk.root.add(
      box([1.5, 0.22, 1.1], body, { r: 0.05 }),
      box([1.36, 0.03, 0.98], black(), { r: 0.05, at: [0, 0.105, 0] }),
    );
    platter.add(
      rod(0.42, 0.42, 0.03, metal(0xeef2f5, { roughness: 0.08 }), { sides: 64 }),
      rod(0.11, 0.11, 0.05, steel(), { at: [0, 0.02, 0], sides: 32 }),
      box([0.24, 0.036, 0.02], metal(0xffffff, { roughness: 0.05 }), {
        r: 0.004,
        at: [0.24, 0, 0],
      }),
    );
    platter.position.set(-0.2, 0.16, 0);
    arm.add(
      box([0.62, 0.025, 0.07], steel(), { r: 0.01, at: [-0.3, 0, 0] }),
      rod(0.1, 0.1, 0.09, gold(), { sides: 24 }),
    );
    arm.position.set(0.5, 0.2, 0.32);
    disk.root.add(platter, arm);
    const colors = ["#c9ff3b", "#2b3cff", "#ff623e", "#ff9edb", "#5fd7ff"];
    for (let i = 0; i < 5; i++) {
      const file = card(
        0.5,
        0.62,
        (c, w, h) => {
          c.fillStyle = "#fff";
          c.fillRect(0, 0, w, h);
          c.fillStyle = colors[i]!;
          c.fillRect(0.05, 0.05, w - 0.1, 0.24);
          c.fillStyle = "#5b6670";
          for (let k = 0; k < 4; k++)
            c.fillRect(0.05, 0.35 + k * 0.06, 0.24 + roll() * 0.15, 0.025);
        },
        160,
        { side: T.DoubleSide },
      );
      file.rotation.y = 0.72;
      files.push(live(file));
      disk.root.add(file);
    }
    weld(disk.root);
  }

  // the monitor is only needed for one step: it waits below the picture
  const display = part([0, -11, 0], [0, -11, 0], [2.4, 11.3, 2.4]);
  const [w, h] = [4.1, 2.4];
  const desktop = wallpaper(name, fonts);
  const picture = booting(w, h, 220, (c) => desktop(c, w, h), fonts.display(0.26));
  {
    const dark = black();
    const face = lit(picture.texture, w, h);
    face.position.z = 0.075;
    display.root.add(
      box([4.36, 2.68, 0.13], dark, { r: 0.05, at: [0, -0.03, 0] }),
      face,
      box([0.5, 1.1, 0.12], steel(), { at: [0, -1.7, -0.1] }),
      box([1.7, 0.07, 1.0], steel(), { at: [0, -2.25, 0] }),
    );
    display.root.rotation.y = 0.55;
    weld(display.root);
  }

  let speed = 1;
  let reading = 0;
  const seat = ([from, to]: [number, number], k: number, sticksIn: T.Group, i: number) => {
    const off = 1 - during(k, from, to);
    sticksIn.position.x = off * 1.1;
    sticksIn.rotation.z = off * 0.28;
    sticksIn.position.y = off * 0.12 * (i ? 1 : -1);
  };
  return {
    parts: { shell, main, memory, cooler, card: card3d, power, disk, side, display },
    scale: 0.92,
    yaw: -0.78,
    repairs: {
      power: (k) => {
        const away = 1 - during(k, 0.15, 0.5);
        plug.position.set(1.04 + away * 1.1, 0.18 - away * 0.25, 0.56);
        plug.rotation.z = -away * 0.5;
        const on = during(k, 0.5, 0.6);
        ready.emissiveIntensity = on * 1.6;
        glow.emissiveIntensity = 0.1 + on * 1.4;
        speed = during(k, 0.55, 0.95);
      },
      memory: (k) => sticks.forEach((s, i) => seat([0.12 + i * 0.32, 0.46 + i * 0.32], k, s, i)),
      dust: (k) => {
        dust.blow(during(k, 0.15, 0.8));
        speed = mix(0.2, 1, during(k, 0.2, 0.7));
      },
      boot: picture.draw,
      files: (k) => {
        reading = k;
        files.forEach((file, i) => {
          const up = during(k, 0.12 + i * 0.13, 0.5 + i * 0.13);
          const at: Vec3 = [
            -0.2 + (i - 2) * 0.5 * up,
            0.25 + up * (1.15 + (i % 2) * 0.3),
            up * 0.35,
          ];
          file.position.set(...at);
          file.scale.setScalar(Math.max(0.001, up));
        });
      },
      build: () => {},
    },
    tidy: () => {
      reading = 0;
      files.forEach((file) => file.scale.setScalar(0.001));
    },
    idle: (dt, now, still) => {
      if (still) return;
      rotor.rotation.y -= dt * 10 * speed;
      cardFans.forEach((f) => (f.rotation.y -= dt * 7 * speed));
      platter.rotation.y -= dt * 9 * speed;
      arm.rotation.y = 0.25 + (reading > 0 && reading < 1 ? Math.sin(now * 11) * 0.22 : 0);
    },
  };
}
