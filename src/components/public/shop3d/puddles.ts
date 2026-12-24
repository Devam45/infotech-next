/** Wet paving: a mirror, broken up by the stone and clearer where the water stands. */

import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { T, likePage } from "./kit";

export function puddles(pixels: number) {
  const mirror = new Reflector(new T.PlaneGeometry(40, 17), {
    textureWidth: pixels,
    textureHeight: pixels,
    multisample: 0,
    shader: {
      name: "Puddles",
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
      },
      vertexShader: /* glsl */ `
        uniform mat4 textureMatrix;
        varying vec4 vMirror;
        varying vec3 vWorld;
        void main() {
          vMirror = textureMatrix * vec4(position, 1.0);
          vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        varying vec4 vMirror;
        varying vec3 vWorld;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1, 0)), f.x),
            mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x),
            f.y
          );
        }
        void main() {
          vec2 at = vMirror.xy / vMirror.w;
          vec2 p = vWorld.xz;
          float water = noise(p * vec2(0.55, 0.9)) * 0.6 + noise(p * 1.7) * 0.28 + noise(p * 6.0) * 0.12;
          float pool = smoothstep(0.4, 0.62, water);
          float rough = mix(0.05, 0.007, pool);
          vec2 ripple = (vec2(noise(p * 9.0), noise(p * 9.0 + 7.0)) - 0.5) * mix(0.02, 0.004, pool);
          vec3 color = vec3(0.0);
          float total = 0.0;
          for (int i = 0; i < 12; i++) {
            float k = (float(i) + hash(gl_FragCoord.xy + float(i))) / 12.0 - 0.5;
            float weight = 1.0 - abs(k) * 1.4;
            vec3 seen = texture2D(tDiffuse, at + ripple + vec2(k * rough * 0.35, k * rough * 2.6)).rgb;
            // the picture is ready for the eye: mix its light, not its numbers
            color += seen * seen * weight;
            total += weight;
          }
          vec3 eye = normalize(cameraPosition - vWorld);
          float glance = 0.1 + 0.9 * pow(1.0 - max(eye.y, 0.0), 3.2);
          gl_FragColor = vec4(sqrt(color / total * mix(0.55, 1.0, pool)), glance * mix(0.42, 0.86, pool));
        }`,
    },
  });
  likePage(mirror.getRenderTarget());
  const material = mirror.material as T.ShaderMaterial;
  material.transparent = true;
  material.depthWrite = false;
  mirror.rotation.x = -Math.PI / 2;
  return mirror;
}
