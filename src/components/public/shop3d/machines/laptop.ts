import {
  T,
  box,
  card,
  dice,
  group,
  matt,
  metal,
  mix,
  paint,
  pipe,
  rod,
  weld,
  type Fonts,
} from "../kit";
import { wallpaper } from "../things";
import {
  black,
  board,
  booting,
  copper,
  during,
  dusting,
  fan,
  gold,
  lit,
  live,
  part,
  steel,
  type Machine,
} from "./part";

const W = 4.6;
const D = 3.1;
const ROWS = ["`1234567890-=", " QWERTYUIOP[]\\", " ASDFGHJKL;'", " ZXCVBNM,./"];

export function buildLaptop(name: string, fonts: Fonts): Machine {
  const shell = () => metal(0xd3d9e0, { roughness: 0.28 });

  // bottom cover: vents, screws, rubber feet, ports
  const cover = part([0, 0, 0], [0, -1.95, 0], [0, 0, 0]);
  {
    const skin = shell();
    const dark = black();
    const brass = gold();
    cover.root.add(box([W, 0.2, D], skin, { r: 0.09, steps: 4 }));
    for (let i = 0; i < 18; i++)
      cover.root.add(box([0.05, 0.02, 0.6], dark, { r: 0.01, at: [-1.27 + i * 0.15, 0.1, -0.95] }));
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        cover.root.add(
          rod(0.05, 0.05, 0.03, brass, {
            at: [x * (W / 2 - 0.2), 0.1, z * (D / 2 - 0.2)],
            sides: 14,
          }),
        );
        cover.root.add(
          rod(0.14, 0.14, 0.05, dark, { at: [x * (W / 2 - 0.4), -0.11, z * (D / 2 - 0.35)] }),
        );
      }
    }
    for (let i = 0; i < 3; i++)
      cover.root.add(
        box([0.02, 0.07, 0.24], dark, { r: 0.01, at: [-W / 2, 0.02, -0.5 + i * 0.4] }),
      );
    cover.root.add(box([0.02, 0.07, 0.32], dark, { r: 0.01, at: [W / 2, 0.02, -0.3] }));
    weld(cover.root);
  }

  // battery with five charge bars
  const battery = part([0, 0, 0.78], [0, -1.3, 0.78], [0, 0, 2]);
  const cells: T.MeshStandardMaterial[] = [];
  {
    const label = card(3.3, 0.95, (c, w, h) => {
      c.fillStyle = "#1b2027";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#ff7a1a";
      c.fillRect(0, 0, 0.34, h);
      c.strokeStyle = "#fff";
      c.lineWidth = 0.05;
      c.strokeRect(0.58, 0.28, 0.66, 0.36);
      c.fillStyle = "#fff";
      c.fillRect(1.27, 0.38, 0.07, 0.16);
      c.beginPath();
      c.moveTo(0.95, 0.3);
      c.lineTo(0.8, 0.49);
      c.lineTo(0.9, 0.49);
      c.lineTo(0.87, 0.62);
      c.lineTo(1.03, 0.43);
      c.lineTo(0.92, 0.43);
      c.fill();
    });
    label.rotation.x = -Math.PI / 2;
    label.position.y = 0.086;
    battery.root.add(box([3.6, 0.16, 1.12], black(), { r: 0.05 }), label);
    for (let i = 0; i < 5; i++) {
      const cell = new T.MeshStandardMaterial({
        color: 0x2c343e,
        roughness: 0.4,
        emissive: 0x2fe07a,
        emissiveIntensity: 0,
      });
      cells.push(cell);
      battery.root.add(box([0.2, 0.05, 0.62], cell, { at: [0.42 + i * 0.27, 0.1, 0.06] }));
    }
    weld(battery.root);
  }

  // main board and the two memory sticks above it
  const main = part([0, -0.02, -0.62], [0, -0.62, -0.62], [0, 0, 0.6]);
  {
    const chipBlack = black();
    const can = steel();
    const chip = (
      w: number,
      d: number,
      x: number,
      z: number,
      h = 0.07,
      m: T.Material = chipBlack,
    ) => box([w, h, d], m, { r: 0.015, at: [x, 0.03 + h / 2, z] });
    main.root.add(
      board(4.2, 1.55),
      chip(0.62, 0.62, -0.75, -0.13, 0.08, can),
      chip(0.42, 0.42, 0.15, -0.23),
      chip(0.22, 0.3, 0.6, 0.22),
      chip(0.3, 0.2, -1.75, 0.27),
      chip(0.18, 0.18, 0.05, 0.37),
      chip(0.18, 0.18, 0.33, 0.37),
      chip(0.14, 0.4, 1.95, -0.33, 0.16, can),
      chip(0.14, 0.3, 1.95, 0.17, 0.16, can),
      chip(0.14, 0.4, -2, -0.38, 0.16, can),
      box([1.15, 0.06, 0.08], chipBlack, { r: 0.01, at: [1.28, 0.05, -0.16] }),
      box([1.15, 0.06, 0.08], chipBlack, { r: 0.01, at: [1.28, 0.05, 0.32] }),
    );
    const cap = metal(0x9fb8d8);
    for (let i = 0; i < 12; i++) {
      main.root.add(
        rod(0.045, 0.045, 0.1, cap, {
          at: [-1.45 + (i % 6) * 0.13, 0.08, 0.42 + Math.floor(i / 6) * 0.13],
          sides: 14,
        }),
      );
    }
    weld(main.root);
  }
  const memory = part([0, -0.02, -0.62], [0, -0.12, -0.62], [0.2, 0, 1.9]);
  const sticks = [0x1b5fbf, 0xe0452b].map((color, i) => {
    const dark = black();
    const pins = gold();
    const stick = group(box([1.05, 0.05, 0.36], paint(color), { r: 0.01 }));
    for (let k = 0; k < 4; k++)
      stick.add(box([0.18, 0.06, 0.22], dark, { r: 0.01, at: [-0.37 + k * 0.23, 0.05, -0.02] }));
    for (let k = 0; k < 16; k++)
      stick.add(box([0.045, 0.055, 0.08], pins, { r: 0.004, at: [-0.42 + k * 0.056, 0, 0.15] }));
    stick.position.set(1.28, 0.05, i ? 0.12 : -0.36);
    memory.root.add(live(weld(stick)));
    return stick;
  });

  // cooling: fan, heat pipes, fins, dust
  const cooling = part([0, 0, -0.62], [0, 0.2, -0.62], [0, 0, 2.5]);
  const hot = copper();
  hot.emissive = new T.Color(0xff2600);
  const rotor = fan(0.44, 13, 0x55606d);
  const dust = dusting([-1.62, 0.02, -0.23], 0.42, "y");
  {
    const dark = black();
    cooling.root.add(
      rod(0.5, 0.5, 0.12, dark, { at: [-1.62, 0, -0.23], sides: 44 }),
      rod(0.55, 0.55, 0.05, shell(), { at: [-1.62, -0.05, -0.23], sides: 44 }),
      box([0.7, 0.05, 0.7], hot, { r: 0.02, at: [-0.75, -0.03, -0.13] }),
    );
    for (const o of [0, 0.17]) {
      const tube = pipe(
        [
          [-1.2, 0.02, -0.48 + o],
          [-0.75, 0.02, -0.24 + o * 0.8],
          [0.2, 0.02, -0.28 + o * 0.8],
          [0.75, 0.02, -0.6 + o * 0.6],
        ],
        0.055,
        hot,
        50,
        14,
      );
      tube.scale.y = 0.7;
      cooling.root.add(tube);
    }
    for (let i = 0; i < 16; i++)
      cooling.root.add(
        box([0.018, 0.13, 0.22], hot, { r: 0.002, at: [-1.95 + i * 0.045, 0, -0.8] }),
      );
    rotor.position.set(-1.62, 0.08, -0.23);
    cooling.root.add(rotor, dust.mesh);
    weld(cooling.root);
  }

  // keyboard deck: five keys are loose until they are repaired
  const deck = part([0, 0.15, 0], [0, 0.98, 0], [0, 0, 1.4]);
  const loose: { key: T.Mesh; x: number; z: number }[] = [];
  let marked: T.MeshStandardMaterial;
  {
    const skin = shell();
    deck.root.add(
      box([W, 0.08, D], skin, { r: 0.05, steps: 3 }),
      box([W - 0.42, 0.03, 1.46], paint(0x1c2229, { roughness: 0.8 }), {
        r: 0.02,
        at: [0, 0.033, -0.42],
      }),
      box([1.5, 0.02, 0.82], metal(0xbcc4cd, { roughness: 0.18 }), {
        r: 0.01,
        at: [0, 0.045, 0.92],
      }),
    );
    const cap = paint(0x2b333d, { roughness: 0.6 });
    const bright = paint(0x2b333d, { roughness: 0.6, emissive: 0xffc21a });
    marked = bright;
    const broken = new Set(["1,4", "1,9", "2,6", "3,3", "2,11"]);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 14; c++) {
        if (r === 4 && c > 3 && c < 9) continue;
        const x = -1.95 + c * 0.3;
        const z = -0.96 + r * 0.268;
        const isLoose = broken.has(`${r},${c}`);
        const key = box([0.255, 0.06, 0.225], isLoose ? bright : cap, { at: [x, 0.075, z] });
        if (isLoose) loose.push({ key: live(key), x, z });
        deck.root.add(key);
      }
    }
    deck.root.add(box([1.45, 0.06, 0.225], cap, { at: [0, 0.075, 0.112] }));
    const letters = card(
      4.2,
      1.34,
      (c) => {
        c.fillStyle = "#e6edf4";
        c.font = fonts.text(0.1, 700);
        c.textAlign = "center";
        ROWS.forEach((row, r) =>
          [...row].forEach((ch, i) => c.fillText(ch, 0.15 + i * 0.3, 0.17 + r * 0.268)),
        );
      },
      260,
      { transparent: true },
    );
    letters.rotation.x = -Math.PI / 2;
    letters.position.set(0, 0.1075, -0.424);
    deck.root.add(letters);
    const hinge = metal(0x8d97a2);
    for (const x of [-1.5, 1.5]) {
      const h = rod(0.09, 0.09, 0.5, hinge, { at: [x, 0.03, -D / 2 + 0.02], sides: 20 });
      h.rotation.z = Math.PI / 2;
      deck.root.add(h);
    }
    weld(deck.root);
  }

  // the lid; its panel turns over to show a new one
  const display = part([0, 0.21, -D / 2 + 0.05], [0, 1.3, -D / 2 - 0.25], [0, 0, 0.5]);
  const lid = live(new T.Group());
  const panel = live(new T.Group());
  const w = 4.3;
  const h = 2.7;
  const desktop = wallpaper(name, fonts);
  const picture = booting(w, h, 240, (c) => desktop(c, w, h), fonts.display(0.26));
  const crack = lit(crackPicture(w, h), w, h, true);
  {
    const face = lit(picture.texture, w, h);
    face.position.z = 0.02;
    crack.position.z = 0.024;
    panel.add(box([4.34, 2.74, 0.03], metal(0x7c8794), { r: 0.01 }), face, crack);
    panel.position.set(0, D / 2, 0.065);
    const frame = group(
      box([W, D - 0.05, 0.09], shell(), { r: 0.05, steps: 3, at: [0, D / 2, 0] }),
      box([W - 0.12, D - 0.17, 0.02], black(), { at: [0, D / 2, 0.045] }),
      rod(0.025, 0.025, 0.02, paint(0x3b7bd6, { roughness: 0.1 }), {
        at: [0, D - 0.12, 0.06],
        sides: 16,
        lying: true,
      }),
      box([0.6, 0.6, 0.02], metal(0xf0f3f6), { r: 0.14, at: [0, D / 2, -0.05] }),
    );
    lid.add(weld(frame), panel);
    display.root.add(lid);
  }

  let speed = 0.25;
  return {
    parts: { cover, battery, main, memory, cooling, deck, display },
    scale: 1,
    yaw: -0.62,
    repairs: {
      screen: (k) => {
        const turn = during(k, 0.2, 0.85);
        panel.rotation.y = turn * Math.PI * 2;
        crack.visible = turn < 0.25;
      },
      keys: (k) => {
        marked.emissiveIntensity = 1;
        loose.forEach(({ key, x, z }, i) => {
          const off = 1 - during(k, 0.15 + i * 0.12, 0.4 + i * 0.12);
          key.position.set(x + Math.sin(i * 4) * 0.1 * off, 0.075 + off * (0.24 + i * 0.05), z);
          key.rotation.set(off * 0.9 * Math.sin(i * 3 + 1), off * 0.5, off * 0.8 * Math.cos(i * 2));
        });
      },
      heat: (k) => {
        hot.emissiveIntensity = (1 - during(k, 0.3, 0.95)) * 1.4;
        speed = mix(0.25, 1, during(k, 0.1, 0.6));
        dust.blow(during(k, 0.1, 0.75));
      },
      memory: (k) =>
        sticks.forEach((stick, i) => {
          const off = 1 - during(k, 0.15 + i * 0.3, 0.5 + i * 0.3);
          stick.position.y = 0.05 + off * 0.75;
          stick.rotation.x = off * 0.55;
        }),
      charge: (k) =>
        cells.forEach((cell, i) => {
          const full = during(k, 0.1 + i * 0.16, 0.2 + i * 0.16);
          cell.emissive.set(i === 0 && k < 0.3 ? 0xff3b1f : 0x2fe07a);
          cell.emissiveIntensity = i === 0 ? Math.max(0.9, full) : full;
        }),
      boot: picture.draw,
    },
    tidy: () => {
      marked.emissiveIntensity = 0;
    },
    idle: (dt, now, still) => {
      if (!still) rotor.rotation.y -= dt * 9 * speed;
      lid.rotation.x = -0.3 + (still ? 0 : Math.sin(now * 0.6) * 0.012);
    },
  };
}

function crackPicture(w: number, h: number) {
  const roll = dice(29);
  const texture = card(
    w,
    h,
    (c) => {
      const [ox, oy] = [w * 0.68, h * 0.36];
      c.fillStyle = "rgb(5 7 11/.74)";
      c.beginPath();
      c.moveTo(w * 0.6, 0);
      c.lineTo(w, 0);
      c.lineTo(w, h * 0.64);
      c.quadraticCurveTo(w * 0.88, h * 0.52, w * 0.79, h * 0.32);
      c.quadraticCurveTo(w * 0.7, h * 0.2, w * 0.6, 0);
      c.fill();
      for (let i = 0; i < 19; i++) {
        let [x, y] = [ox, oy];
        let a = (i / 19) * Math.PI * 2;
        c.strokeStyle = i % 3 ? "rgb(255 255 255/.8)" : "#fff";
        c.lineWidth = 0.01 + roll() * 0.02;
        c.beginPath();
        c.moveTo(x, y);
        for (let j = 0; j < 7; j++) {
          a += (roll() - 0.5) * 0.7;
          x += Math.cos(a) * (0.18 + j * 0.06);
          y += Math.sin(a) * (0.16 + j * 0.05);
          c.lineTo(x, y);
        }
        c.stroke();
      }
      for (let ring = 1; ring < 4; ring++) {
        c.lineWidth = 0.011;
        c.beginPath();
        for (let i = 0; i <= 19; i++) {
          const a = (i / 19) * Math.PI * 2;
          const d = ring * 0.21 + Math.sin(i * 5 + ring) * 0.05;
          if (i) c.lineTo(ox + Math.cos(a) * d, oy + Math.sin(a) * d * 0.9);
          else c.moveTo(ox + Math.cos(a) * d, oy + Math.sin(a) * d * 0.9);
        }
        c.stroke();
      }
      ["#ff2fae", "#21e0ff", "#fff34a"].forEach((color, i) => {
        c.fillStyle = color;
        c.fillRect(w * (0.2 + i * 0.06), 0, 0.02, h);
      });
    },
    220,
  ).material.map!;
  return texture;
}
