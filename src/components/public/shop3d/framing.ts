import * as T from "three";
import type { Vec3 } from "./kit";

/**
 * The lens (and the shift in pixels) that shows `points` as large as `box`
 * allows on a screen of `size`. `rest` says where left-over room goes: 0 puts
 * the points against the left or top of the box, 1 against the right or bottom.
 */
export function fitLens(
  eye: Vec3,
  look: Vec3,
  points: Vec3[],
  [w, h]: [number, number],
  box: { left: number; right: number; top: number; bottom: number },
  rest: [number, number],
) {
  const camera = new T.PerspectiveCamera();
  camera.position.set(...eye);
  camera.lookAt(...look);
  camera.updateMatrixWorld();
  const flat = points.map((p) => {
    const v = new T.Vector3(...p).applyMatrix4(camera.matrixWorldInverse);
    return [v.x / -v.z, v.y / v.z] as const;
  });
  const xs = flat.map(([x]) => x);
  const ys = flat.map(([, y]) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const wide = Math.max(...xs) - left;
  const tall = Math.max(...ys) - top;
  /** Pixels for one unit at one unit away. */
  const scale = Math.min((box.right - box.left) / wide, (box.bottom - box.top) / tall);
  return {
    fov: T.MathUtils.radToDeg(2 * Math.atan(h / 2 / scale)),
    x: box.left + (box.right - box.left - wide * scale) * rest[0] - (w / 2 + left * scale),
    y: box.top + (box.bottom - box.top - tall * scale) * rest[1] - (h / 2 + top * scale),
  };
}
