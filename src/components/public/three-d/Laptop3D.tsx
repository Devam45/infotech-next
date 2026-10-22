"use client";

/**
 * The hero's real 3D laptop (three.js, loaded only by HeroStage). Built
 * from rounded boxes, so there is no model file to download. The lid opens
 * and the laptop turns to face the visitor as its stage scrolls into view;
 * it floats and leans toward the pointer. Rendering pauses when it is off
 * screen or the tab is hidden;
 * visitors who ask for reduced motion get one still, open frame.
 */

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

type Props = {
  /** Shop name drawn on the screen. */
  title: string;
  /** Short lines drawn as tiles on the screen (service names). */
  tiles: string[];
  onReady: () => void;
};

const LID_OPEN = -0.26;
const LID_CLOSED = Math.PI / 2;

/** The screen's picture: a gradient desktop with the shop's name and tiles. */
function drawScreen(title: string, tiles: string[]) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 660;
  const g = canvas.getContext("2d")!;
  const font = getComputedStyle(document.body).fontFamily;

  const bg = g.createLinearGradient(0, 0, 1024, 660);
  bg.addColorStop(0, "#2563eb");
  bg.addColorStop(0.55, "#7c3aed");
  bg.addColorStop(1, "#06b6d4");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1024, 660);

  const glow = g.createRadialGradient(780, 120, 10, 780, 120, 420);
  glow.addColorStop(0, "rgba(255,255,255,0.35)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, 1024, 660);

  const round = (x: number, y: number, w: number, h: number, r: number) => {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else g.rect(x, y, w, h); // Safari < 16
    g.fill();
  };

  g.fillStyle = "rgba(255,255,255,0.9)";
  round(48, 40, 928, 64, 18);
  g.fillStyle = "#1e3a8a";
  g.font = `800 34px ${font}`;
  g.textBaseline = "middle";
  g.fillText(title, 80, 73);

  tiles.slice(0, 3).forEach((tile, i) => {
    const x = 48 + i * 316;
    g.fillStyle = "rgba(255,255,255,0.18)";
    round(x, 140, 296, 300, 26);
    g.fillStyle = "rgba(255,255,255,0.85)";
    round(x + 28, 172, 72, 72, 20);
    g.fillStyle = "#ffffff";
    g.font = `700 30px ${font}`;
    g.fillText(tile, x + 28, 300, 250);
    g.fillStyle = "rgba(255,255,255,0.55)";
    round(x + 28, 340, 200, 16, 8);
    round(x + 28, 372, 140, 16, 8);
  });

  g.fillStyle = "rgba(255,255,255,0.92)";
  round(48, 480, 928, 132, 28);
  g.fillStyle = "#7c3aed";
  round(76, 512, 68, 68, 34);
  g.fillStyle = "#cbd5e1";
  round(170, 524, 520, 18, 9);
  round(170, 556, 360, 18, 9);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** A soft round shadow for the floor. */
function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "rgba(30,58,138,0.35)");
  r.addColorStop(1, "rgba(30,58,138,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

export default function Laptop3D({ title, tiles, onReady }: Props) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.setAttribute("aria-hidden", "true");
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 2.1, 7.6);
    camera.lookAt(0, 0.55, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xc7d2fe, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x8b5cf6, 1.4);
    rim.position.set(-4, 2, -3);
    scene.add(rim);

    // ── The laptop ────────────────────────────────────────────────────────
    const disposables: { dispose(): void }[] = [renderer, pmrem, env];
    const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

    const aluminium = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xdfe6f2,
        metalness: 0.75,
        roughness: 0.32,
        clearcoat: 0.4,
      }),
    );
    const laptop = new THREE.Group();
    scene.add(laptop);

    const base = new THREE.Mesh(track(new RoundedBoxGeometry(3.2, 0.12, 2.2, 4, 0.05)), aluminium);
    laptop.add(base);

    const deck = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.9, 1.15)),
      track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })),
    );
    deck.rotation.x = -Math.PI / 2;
    deck.position.set(0, 0.061, -0.3);
    laptop.add(deck);

    const keyGeo = track(new RoundedBoxGeometry(0.17, 0.03, 0.16, 2, 0.02));
    const keyMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }));
    const cols = 13;
    const rows = 5;
    const keys = new THREE.InstancedMesh(keyGeo, keyMat, cols * rows);
    const m = new THREE.Matrix4();
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        m.setPosition(-1.27 + c * 0.212, 0.075, -0.78 + r * 0.205);
        keys.setMatrixAt(r * cols + c, m);
      }
    laptop.add(keys);

    const pad = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.0, 0.56)),
      track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.3, roughness: 0.4 })),
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.062, 0.66);
    laptop.add(pad);

    // The lid turns on a hinge at the back edge of the base.
    const hinge = new THREE.Group();
    hinge.position.set(0, 0.06, -1.08);
    laptop.add(hinge);
    const lid = new THREE.Mesh(track(new RoundedBoxGeometry(3.2, 2.1, 0.07, 4, 0.03)), aluminium);
    lid.position.set(0, 1.05, 0);
    hinge.add(lid);
    const screenTex = track(drawScreen(title, tiles));
    const screen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(3.0, 1.93)),
      track(new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })),
    );
    screen.position.set(0, 1.05, 0.037);
    hinge.add(screen);
    hinge.rotation.x = still ? LID_OPEN : LID_CLOSED;

    const floorTex = track(shadowTexture());
    const floor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(5.5, 4)),
      track(new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, depthWrite: false })),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.45;
    scene.add(floor);

    laptop.rotation.set(0.05, -0.5, 0);

    // ── Size, input, visibility ───────────────────────────────────────────
    const resize = () => {
      const { width, height } = el.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = width / height;
      // Narrow frames pull the camera back so the laptop always fits.
      camera.position.z = width / height < 1 ? 9.2 : 7.6;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (still) renderer.render(scene, camera);
    });
    ro.observe(el);

    const pointer = { x: 0, y: 0 };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(el);

    let frame = 0;
    let ready = false;
    let opened = 0.25;
    const start = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      const t = (now - start) / 1000;

      // Scroll progress of the stage: 0 when its top meets the bottom of the
      // window, 1 once it has risen 90% of the window. The lid starts a
      // quarter open so the first frame already reads as a laptop.
      const top = el.getBoundingClientRect().top;
      const p = Math.min(Math.max((window.innerHeight - top) / (window.innerHeight * 0.9), 0), 1);
      const target = 0.25 + 0.75 * (1 - Math.pow(1 - p, 2));
      opened += (target - opened) * 0.1;
      hinge.rotation.x = LID_CLOSED + (LID_OPEN - LID_CLOSED) * opened;

      const targetY = -0.6 * (1 - p) + pointer.x * 0.2;
      const targetX = 0.05 + pointer.y * 0.06;
      laptop.rotation.y += (targetY - laptop.rotation.y) * 0.06;
      laptop.rotation.x += (targetX - laptop.rotation.x) * 0.06;
      laptop.position.y = Math.sin(t * 1.1) * 0.06;

      renderer.render(scene, camera);
      if (!ready) {
        ready = true;
        onReady();
      }
    };

    if (still) {
      renderer.render(scene, camera);
      onReady();
    } else {
      window.addEventListener("pointermove", onPointer, { passive: true });
      frame = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      ro.disconnect();
      io.disconnect();
      keys.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.domElement.remove();
    };
  }, [title, tiles, onReady]);

  return <div ref={host} className="absolute inset-0" />;
}
