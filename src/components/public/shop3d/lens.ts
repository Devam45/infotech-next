/**
 * A round lens over the picture: outside the circle one drawing, inside it
 * another. Both are drawn apart and put together on the canvas.
 */

import { T, likePage } from "./kit";

export function createLens(renderer: T.WebGLRenderer) {
  const make = () => likePage(new T.WebGLRenderTarget(4, 4, { samples: 4 }));
  const outside = make();
  const inside = make();
  const material = new T.ShaderMaterial({
    uniforms: {
      outside: { value: outside.texture },
      inside: { value: inside.texture },
      center: { value: new T.Vector2() },
      radius: { value: 0 },
    },
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    transparent: true,
    blending: T.NoBlending,
    vertexShader: /* glsl */ `
      varying vec2 at;
      void main() {
        at = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D outside, inside;
      uniform vec2 center;
      uniform float radius;
      varying vec2 at;
      void main() {
        float k = clamp(0.5 - (distance(gl_FragCoord.xy, center) - radius), 0.0, 1.0);
        gl_FragColor = mix(texture2D(outside, at), texture2D(inside, at), k);
      }`,
  });
  const plate = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  plate.frustumCulled = false;
  const flat = new T.Scene().add(plate);
  const eye = new T.Camera();
  let width = 1;
  let height = 1;

  return {
    fit: (w: number, h: number) => {
      width = w;
      height = h;
      const p = renderer.getPixelRatio();
      outside.setSize(w * p, h * p);
      inside.setSize(w * p, h * p);
    },
    /** `x`, `y` and `r` in pixels of the page, from the top left. */
    draw: (
      { x, y, r }: { x: number; y: number; r: number },
      drawOutside: () => void,
      drawInside: () => void,
    ) => {
      const p = renderer.getPixelRatio();
      renderer.setClearColor(0, 0);
      renderer.setRenderTarget(outside);
      renderer.clear();
      drawOutside();
      // only the square around the circle is drawn a second time
      const left = Math.max(0, (x - r - 2) * p);
      const bottom = Math.max(0, (height - y - r - 2) * p);
      const right = Math.min(width * p, (x + r + 2) * p);
      const top = Math.min(height * p, (height - y + r + 2) * p);
      inside.scissorTest = true;
      inside.scissor.set(left, bottom, Math.max(1, right - left), Math.max(1, top - bottom));
      renderer.setRenderTarget(inside);
      renderer.clear();
      drawInside();
      renderer.setRenderTarget(null);
      material.uniforms.center!.value.set(x * p, (height - y) * p);
      material.uniforms.radius!.value = r * p;
      renderer.render(flat, eye);
    },
    dispose: () => {
      outside.dispose();
      inside.dispose();
      material.dispose();
      plate.geometry.dispose();
    },
  };
}
