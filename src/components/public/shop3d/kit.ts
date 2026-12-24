/**
 * A small 3D stage on three.js for the public pages: studio light, one soft
 * shadow, a loop that sleeps while the canvas is off screen, and a picture
 * size that drops by itself on slow phones. Loaded only in the browser.
 */

import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export { T };

export type Vec3 = [number, number, number];
type StandardOptions = T.MeshStandardMaterialParameters;

export const prefersStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** How far `x` is on its way from `a` to `b`, 0 to 1. */
export const span = (x: number, a: number, b: number) => clamp((x - a) / (b - a));
export const smooth = (x: number) => x * x * (3 - 2 * x);

/** Repeatable "random" numbers, so the shop looks the same on every visit. */
export function dice(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

export const paint = (color: T.ColorRepresentation, o: StandardOptions = {}) =>
  new T.MeshStandardMaterial({ color, roughness: 0.42, ...o });
export const matt = (color: T.ColorRepresentation, o: StandardOptions = {}) =>
  new T.MeshStandardMaterial({ color, roughness: 0.86, ...o });
export const metal = (color: T.ColorRepresentation = 0xc9cfd6, o: StandardOptions = {}) =>
  new T.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.85, ...o });
export const lamp = (color: T.ColorRepresentation, intensity = 1) =>
  new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity });
export const glass = (color: T.ColorRepresentation, opacity: number) =>
  new T.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: 0.04, clearcoat: 1 });

function solid(geometry: T.BufferGeometry, material: T.Material, [x, y, z]: Vec3) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** A box with softened edges: width, height, depth. */
export function box(
  [w, h, d]: Vec3,
  material: T.Material,
  { r = 0.03, at = [0, 0, 0] as Vec3, steps = 2 } = {},
) {
  const radius = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  return solid(new RoundedBoxGeometry(w, h, d, steps, radius), material, at);
}

export function rod(
  top: number,
  bottom: number,
  height: number,
  material: T.Material,
  { at = [0, 0, 0] as Vec3, sides = 28, lying = false } = {},
) {
  const mesh = solid(new T.CylinderGeometry(top, bottom, height, sides), material, at);
  if (lying) mesh.rotation.x = Math.PI / 2;
  return mesh;
}

export function group(...children: T.Object3D[]) {
  const g = new T.Group();
  if (children.length) g.add(...children);
  return g;
}

/** A cable or pipe through the given points. */
export function pipe(points: Vec3[], radius: number, material: T.Material, steps = 40, sides = 8) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return solid(new T.TubeGeometry(curve, steps, radius, sides), material, [0, 0, 0]);
}

export type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export function canvasOf(w: number, h: number, draw: Draw, px: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * px);
  canvas.height = Math.round(h * px);
  const c = canvas.getContext("2d")!;
  c.scale(px, px);
  draw(c, w, h);
  return canvas;
}

/** A texture painted on a canvas; `w` and `h` are in the units used to draw. */
export function picture(w: number, h: number, draw: Draw, px = 160) {
  const texture = new T.CanvasTexture(canvasOf(w, h, draw, px));
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A flat picture that takes the light of the room. */
export function card(w: number, h: number, draw: Draw, px = 160, o: StandardOptions = {}) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({ map: picture(w, h, draw, px), roughness: 0.7, ...o }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

/** A lit screen: it is its own light, so neither sun nor night changes it. */
export function screen(w: number, h: number, draw: Draw, px = 220) {
  return new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: picture(w, h, draw, px), toneMapped: false, color: 0xf0f0f0 }),
  );
}

/** Soft dark patch where a thing meets the floor or a wall. */
let patch: T.CanvasTexture | null = null;
export function contact(
  w: number,
  d: number,
  at: Vec3,
  strength = 0.5,
  upright: "floor" | "back" | "left" = "floor",
) {
  patch ??= new T.CanvasTexture(
    canvasOf(
      1,
      1,
      (c) => {
        c.filter = "blur(14px)";
        c.fillStyle = "#000";
        c.fillRect(0.14, 0.14, 0.72, 0.72);
      },
      128,
    ),
  );
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w * 1.38, d * 1.38),
    new T.MeshBasicMaterial({
      map: patch,
      transparent: true,
      opacity: strength,
      depthWrite: false,
      color: 0x1a0a10,
    }),
  );
  if (upright === "floor") mesh.rotation.x = -Math.PI / 2;
  if (upright === "left") mesh.rotation.y = Math.PI / 2;
  mesh.position.set(...at);
  mesh.renderOrder = 1;
  return mesh;
}

export interface Placed {
  at: Vec3;
  turn?: Vec3;
  size?: Vec3;
  color?: T.ColorRepresentation;
}

const M4 = new T.Matrix4();
const Q = new T.Quaternion();
const E = new T.Euler();
const V = new T.Vector3();
const S = new T.Vector3();

export function place(
  mesh: T.InstancedMesh,
  i: number,
  { at, turn = [0, 0, 0], size = [1, 1, 1] }: Placed,
) {
  mesh.setMatrixAt(i, M4.compose(V.set(...at), Q.setFromEuler(E.set(...turn)), S.set(...size)));
}

/** Many copies of one shape in a single draw call. */
export function many(geometry: T.BufferGeometry, material: T.Material, list: Placed[]) {
  const mesh = new T.InstancedMesh(geometry, material, list.length);
  const color = new T.Color();
  list.forEach((item, i) => {
    place(mesh, i, item);
    if (item.color !== undefined) mesh.setColorAt(i, color.set(item.color));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/**
 * Join the still parts of `root` that share a material into one mesh each:
 * hundreds of small parts become a few draw calls. Anything that moves,
 * is instanced or is marked `userData.live` stays as it is.
 */
export function weld<O extends T.Object3D>(root: O): O {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const byMaterial = new Map<T.Material, T.Mesh[]>();
  const visit = (o: T.Object3D) => {
    if (o.userData.live) return;
    if (o instanceof T.Mesh && !(o instanceof T.InstancedMesh) && !Array.isArray(o.material)) {
      const material = o.material as T.Material;
      byMaterial.set(material, [...(byMaterial.get(material) ?? []), o]);
    }
    o.children.forEach(visit);
  };
  visit(root);
  for (const [material, meshes] of byMaterial) {
    if (meshes.length < 2) continue;
    const parts = meshes.map((m) => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const name of Object.keys(g.attributes)) {
        if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
      }
      return g.applyMatrix4(m.matrixWorld).applyMatrix4(inverse);
    });
    const merged = mergeGeometries(parts);
    if (!merged) continue;
    const mesh = new T.Mesh(merged, material);
    mesh.castShadow = meshes.some((m) => m.castShadow);
    mesh.receiveShadow = true;
    meshes.forEach((m) => m.removeFromParent());
    root.add(mesh);
  }
  return root;
}

/** A value that follows its target like a weight on a spring. */
export class Spring {
  to: number;
  private speed = 0;
  constructor(
    public v = 0,
    private stiffness = 120,
    private damping = 15,
  ) {
    this.to = v;
  }
  step(dt: number) {
    if (prefersStill()) return (this.v = this.to);
    for (let i = 0; i < 2; i++) {
      const h = dt / 2;
      this.speed += ((this.to - this.v) * this.stiffness - this.speed * this.damping) * h;
      this.v += this.speed * h;
    }
    return this.v;
  }
  jump(v: number) {
    this.v = v;
    this.speed = 0;
  }
  get resting() {
    return Math.abs(this.to - this.v) < 0.0005 && Math.abs(this.speed) < 0.0005;
  }
}

export interface Stage {
  scene: T.Scene;
  camera: T.PerspectiveCamera;
  renderer: T.WebGLRenderer;
  sun: T.DirectionalLight;
  pointer: { x: number; y: number };
  /** Called before every picture: seconds since the last one, and in total. */
  onTick: (dt: number, now: number) => void;
  /** Called when the canvas gets a new size. */
  onFit: (w: number, h: number) => void;
  /** Draws the picture. Replace it to put more than one view on the canvas. */
  draw: () => void;
  /** Redraw the shadow with the next picture (it is kept while nothing moves). */
  shadow: () => void;
  /** Resolves when the first picture can be drawn without holding up the page. */
  start: () => Promise<void>;
  dispose: () => void;
}

export function createStage(
  host: HTMLElement,
  {
    fov,
    light,
    shadowBox,
    studio = new RoomEnvironment(),
  }: {
    fov: number;
    light: Vec3;
    shadowBox: [number, number, number, number];
    /** What the metal and glass mirror. */
    studio?: T.Scene;
  },
): Stage | null {
  let renderer: T.WebGLRenderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch {
    return null;
  }
  const small = Math.min(innerWidth, innerHeight) < 700;
  let ratio = Math.min(devicePixelRatio, small ? 1.75 : 2);
  renderer.setPixelRatio(ratio);
  // asking for errors makes the page wait for the graphics card
  renderer.debug.checkShaderErrors = process.env.NODE_ENV === "development";
  // the film curve: soft highlights, deep shadows
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const canvas = renderer.domElement;
  canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y";
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(fov, 1, 0.1, 80);
  const environment = new T.PMREMGenerator(renderer);
  scene.environment = environment.fromScene(studio, 0.03).texture;
  environment.dispose();

  const sun = new T.DirectionalLight(0xffffff, 2.5);
  sun.position.set(...light);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  const [left, right, top, bottom] = shadowBox;
  Object.assign(sun.shadow.camera, { left, right, top, bottom, near: 0.5, far: 46 });
  scene.add(sun, sun.target);

  const pointer = { x: 0, y: 0 };
  let visible = true;
  let last = 0;
  let frame = 0;
  let slow = 0;
  let stopped = false;
  let prepared: Promise<unknown> = Promise.resolve();

  const api: Stage = {
    scene,
    camera,
    renderer,
    sun,
    pointer,
    onTick: () => {},
    onFit: () => {},
    draw: () => renderer.render(scene, camera),
    shadow: () => {
      renderer.shadowMap.needsUpdate = true;
    },
    start: async () => {
      fit();
      // The graphics card prepares its programs in the background; drawing at
      // once would freeze the page until the last one is ready.
      prepared = Promise.all([compileShadows(), renderer.compileAsync(scene, camera)]);
      await prepared;
      if (!stopped) frame = requestAnimationFrame(loop);
    },
    dispose: () => {
      stopped = true;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      removeEventListener("pointermove", move);
      canvas.remove();
      void prepared.then(() => {
        renderer.dispose();
        renderer.forceContextLoss();
      });
    },
  };

  /** The programs of the shadow pass, asked for the way three.js asks for them. */
  function compileShadows() {
    const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    const plate = new T.PlaneGeometry();
    const casts = new T.Group().add(
      new T.Mesh(plate, depth),
      new T.InstancedMesh(plate, depth.clone(), 1),
    );
    const target = new T.WebGLRenderTarget(1, 1);
    renderer.setRenderTarget(target);
    const ready = renderer.compileAsync(casts, camera, scene);
    renderer.setRenderTarget(null);
    return ready;
  }
  function fit() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    api.onFit(w, h);
    camera.updateProjectionMatrix();
  }
  function move(e: PointerEvent) {
    if (e.pointerType === "touch") return;
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
  }
  function loop(now: number) {
    if (stopped) return;
    frame = requestAnimationFrame(loop);
    if (!visible || document.hidden) {
      last = now;
      return;
    }
    const gap = (now - last) / 1000;
    last = now;
    // A device that keeps missing frames gets a smaller picture, step by step.
    slow = gap > 0.03 && gap < 0.4 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && ratio > 0.8) {
      ratio = Math.max(0.8, ratio * 0.8);
      slow = 0;
      renderer.setPixelRatio(ratio);
      fit();
    }
    api.onTick(Math.min(gap, 0.05), now / 1000);
    api.draw();
  }

  const sizes = new ResizeObserver(fit);
  sizes.observe(host);
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry!.isIntersecting;
  });
  sight.observe(host);
  addEventListener("pointermove", move, { passive: true });
  return api;
}

/**
 * Draw into a picture exactly as onto the page, film curve and all (three.js
 * knows such a target as "XR"). Then the page's own graphics programs serve;
 * any other target needs a second set, and the page freezes while it is made.
 */
export function likePage(target: T.WebGLRenderTarget) {
  target.texture.type = T.UnsignedByteType;
  target.texture.colorSpace = T.SRGBColorSpace;
  target.texture.internalFormat = "RGBA8";
  return Object.assign(target, { isXRRenderTarget: true });
}

/** Lets the page react to a tap between two pieces of building work. */
export const breathe = () => new Promise<void>((done) => setTimeout(done));

/** The page's own typeface as canvas font strings, loaded and ready. */
export async function pageFonts(sample: string) {
  const face =
    getComputedStyle(document.body).getPropertyValue("--font-sans").trim() || "sans-serif";
  await document.fonts.load(`800 40px ${face}`, sample).catch(() => []);
  return {
    display: (size: number) => `800 semi-expanded ${size}px ${face}`,
    text: (size: number, weight = 800) => `${weight} ${size}px ${face}`,
  };
}
export type Fonts = Awaited<ReturnType<typeof pageFonts>>;
