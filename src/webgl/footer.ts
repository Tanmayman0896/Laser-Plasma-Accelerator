import * as THREE from "three";
import { createStage, disposeTree, FULLSCREEN_VERT, GLSL_NOISE } from "./stage";

export interface FooterHandle {
  dispose(): void;
}

const FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
varying vec2 vUv;
${GLSL_NOISE}

const float H = 0.37;          // horizon
const float WATER = 0.2;       // line the bunch skims along

vec3 sky(vec2 s, vec2 sun, float asp) {
  float y = clamp((s.y - H) / (1.0 - H), 0.0, 1.0);
  vec3 top = vec3(0.016, 0.02, 0.026);
  vec3 mid = vec3(0.03, 0.15, 0.21);
  vec3 low = vec3(0.56, 0.86, 0.87);
  vec3 c = mix(low, mid, smoothstep(0.0, 0.26, y));
  c = mix(c, top, smoothstep(0.16, 0.62, y));
  vec2 d = (s - sun) * vec2(asp, 1.0);
  float r = length(d);
  c += vec3(0.7, 0.9, 1.0) * exp(-r * 8.0) * 0.55;
  c += vec3(1.0) * smoothstep(0.024, 0.019, r);
  // distant ridge
  float ridge = H + 0.008 + 0.06 * fbm(vec2(s.x * 3.4 + 1.7, 0.0)) * smoothstep(0.62, 0.2, s.x)
              + 0.035 * fbm(vec2(s.x * 5.0 + 9.0, 3.0)) * smoothstep(0.7, 1.0, s.x);
  float m = smoothstep(ridge + 0.002, ridge - 0.002, s.y);
  c = mix(c, mix(vec3(0.05, 0.2, 0.24), c, 0.35), m);
  return c;
}

float streak(vec2 uv, vec2 head, float asp, float t) {
  vec2 d = (uv - head) * vec2(asp, 1.0);
  float tx = -d.x;
  float core = exp(-dot(d, d) * 5200.0);
  float w = 0.0035 + max(tx, 0.0) * 0.018;
  float tail = exp(-(d.y * d.y) / (w * w)) * exp(-max(tx, 0.0) * 4.5) * step(0.0, tx);
  return core * 2.2 + tail * 0.75;
}

void main() {
  float asp = uRes.x / uRes.y;
  vec2 uv = vUv;
  float t = uTime;
  vec2 sun = vec2(0.66 + (uMouse.x - 0.5) * 0.03, H + 0.03);

  bool water = uv.y < H;
  float depth = max(H - uv.y, 0.0);
  vec2 s = uv;
  if (water) {
    s.y = H + depth;
    s.x += sin(depth * 150.0 / (0.3 + depth * 3.0) + t * 1.3) * 0.004 * (0.3 + depth * 6.0);
    s.x += (noise(vec2(uv.x * 40.0, depth * 240.0 - t * 0.8)) - 0.5) * 0.09 * depth;
  }
  vec3 col = sky(s, sun, asp);
  if (water) {
    col *= 0.8 - depth * 0.5;
    col += vec3(0.5, 0.85, 0.9) * exp(-depth * 90.0) * 0.25;
  }

  // The bunch: a streak racing over the water, its reflection, and spray.
  float bx = mod(t * 0.075, 1.6) - 0.3;
  vec2 head = vec2(bx, WATER + 0.045 + sin(t * 3.0) * 0.003);
  float b = streak(uv, head, asp, t);
  vec2 ruv = vec2(s.x, uv.y);
  float refl = streak(ruv, vec2(bx, 2.0 * WATER - head.y), asp, t) * 0.4;
  float tx = (bx - uv.x) * asp;
  float band = exp(-pow((uv.y - WATER) / 0.016, 2.0));
  vec2 cell = floor(vec2(tx * 240.0, (uv.y - WATER) * 420.0));
  float spray = step(0.93, hash(cell + floor(t * 9.0))) * band * exp(-max(tx, 0.0) * 5.0) * step(0.0, tx);
  float ringsD = length(vec2(tx * 1.0, (uv.y - WATER) * 7.0));
  float rings = (0.5 + 0.5 * sin(ringsD * 90.0 - t * 9.0)) * exp(-ringsD * 9.0) * band;

  col += vec3(0.25, 0.95, 0.85) * (b + refl) * 0.8 + vec3(1.0) * (b * b) * 0.5;
  col += vec3(0.85, 1.0, 1.0) * spray * 0.75;
  col += vec3(0.4, 0.9, 0.9) * rings * 0.3;

  // keep the upper band calm for the footer text
  col *= mix(1.0, 0.72, smoothstep(0.5, 0.95, uv.y));
  col += (hash(uv * uRes + t) - 0.5) * 0.012;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}`;

export function mountFooter(canvas: HTMLCanvasElement): FooterHandle | null {
  const stage = createStage(canvas, { maxDpr: 1.5 });
  if (!stage) return null;

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const uniforms = {
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
  };
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ vertexShader: FULLSCREEN_VERT, fragmentShader: FRAG, uniforms, depthTest: false }),
  );
  quad.frustumCulled = false;
  scene.add(quad);

  stage.onResize((w, h, dpr) => uniforms.uRes.value.set(w * dpr, h * dpr));
  stage.start((time) => {
    uniforms.uTime.value = stage.reduced ? 7.2 : time;
    uniforms.uMouse.value.set(stage.pointer.x, stage.pointer.y);
    stage.renderer.render(scene, camera);
  });

  return {
    dispose() {
      stage.dispose();
      disposeTree(scene);
    },
  };
}
