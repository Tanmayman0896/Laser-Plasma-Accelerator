import * as THREE from "three";
import { createStage, disposeTree, FULLSCREEN_VERT, GLSL_NOISE, rng } from "./stage";

export interface HeroHandle {
  /** Fire a laser pulse at a vertical position (0 = bottom, 1 = top). */
  fire(y?: number): void;
  dispose(): void;
}

const MAX_PULSES = 4;
const PLASMA_KP = 46;

const FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMouseK;
uniform vec3 uPulse[${MAX_PULSES}];
uniform float uKp;
varying vec2 vUv;
${GLSL_NOISE}

// Filament pattern standing in for plasma density structure.
float filaments(vec2 p, float t) {
  const float TAU = 6.28318;
  vec2 q = mod(p * TAU, TAU) - 250.0;
  vec2 i = q;
  float c = 1.0;
  const float inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = q + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(q.x / (sin(i.x + tt) / inten), q.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.0;
  c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 8.0);
}

void main() {
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  vec2 p = (vUv - 0.5) * asp;
  vec2 m = (uMouse - 0.5) * asp;

  vec2 d = p - m;
  float md = length(d);
  float ripple = sin(md * 38.0 - uTime * 5.0) * exp(-md * 7.0) * uMouseK;
  vec2 q = p + normalize(d + 1e-4) * ripple * 0.02;

  float wake = 0.0, laser = 0.0, bunch = 0.0;
  for (int i = 0; i < ${MAX_PULSES}; i++) {
    vec3 pu = uPulse[i];
    if (pu.z < 0.5) continue;
    vec2 c = vec2((pu.x - 0.5) * asp.x, pu.y - 0.5);
    float xi = c.x - q.x;
    float r = q.y - c.y;
    laser += exp(-(xi * xi) / 0.0007 - (r * r) / 0.0035);
    float behind = smoothstep(0.0, 0.02, xi);
    float ph = uKp * xi - 42.0 * r * r;
    wake += pow(0.5 + 0.5 * cos(ph), 5.0) * exp(-(r * r) / 0.012) * behind * exp(-xi * 1.7);
    float xb = 5.0 / uKp;
    float grown = smoothstep(0.05, 0.4, pu.x);
    bunch += grown * exp(-((xi - xb) * (xi - xb)) / 0.00012 - (r * r) / 0.00022);
  }

  float fil = filaments(q * 1.5 + vec2(-wake * 0.03 + uTime * 0.008, 0.0), uTime * 0.35);
  float n = noise(q * 3.0 + uTime * 0.05);

  vec3 col = vec3(0.012, 0.018, 0.024) + vec3(0.0, 0.045, 0.055) * n;
  col += vec3(0.08, 0.5, 0.52) * fil * 0.75;
  col += vec3(0.18, 0.95, 0.82) * wake * 1.25;
  col += vec3(0.3, 0.58, 1.0) * laser * 1.3 + vec3(1.0) * laser * laser;
  col += vec3(1.0) * bunch * 1.6;
  col += vec3(0.1, 0.32, 0.62) * exp(-md * 6.0) * 0.22 * uMouseK;

  vec2 v = p * vec2(0.75, 1.25);
  col *= 1.0 - 0.6 * dot(v, v);
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}`;

const DUST_VERT = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMouseK;
uniform float uAsp;
uniform float uDpr;
varying float vA;
void main() {
  vec2 p = position.xy;
  float s = position.z;
  p.x = fract(p.x + uTime * 0.004 * (0.3 + s));
  p.y += sin(uTime * 0.3 * aSeed + s * 6.28) * 0.012;
  vec2 d = (p - uMouse) * vec2(uAsp, 1.0);
  float l = length(d);
  p += (d / (l + 1e-4)) * 0.07 * exp(-l * l * 40.0) * uMouseK / vec2(uAsp, 1.0);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = (1.0 + s * 2.6) * uDpr;
  vA = 0.2 + 0.55 * aSeed;
}`;

const DUST_FRAG = /* glsl */ `
precision mediump float;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(0.62, 1.0, 0.94, vA * smoothstep(0.5, 0.0, d));
}`;

export function mountHero(canvas: HTMLCanvasElement, onPulse?: () => void): HeroHandle | null {
  const stage = createStage(canvas, { maxDpr: 1.5 });
  if (!stage) return null;

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const pulses = Array.from({ length: MAX_PULSES }, () => new THREE.Vector3(0, 0.5, 0));

  const uniforms = {
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uMouseK: { value: 0 },
    uPulse: { value: pulses },
    uKp: { value: PLASMA_KP },
  };
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ vertexShader: FULLSCREEN_VERT, fragmentShader: FRAG, uniforms, depthTest: false }),
  );
  quad.frustumCulled = false;
  scene.add(quad);

  const COUNT = 1300;
  const rand = rng(7);
  const pos = new Float32Array(COUNT * 3);
  const seed = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = rand();
    pos[i * 3 + 1] = rand();
    pos[i * 3 + 2] = rand();
    seed[i] = rand();
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  dustGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const dustUniforms = {
    uTime: uniforms.uTime,
    uMouse: uniforms.uMouse,
    uMouseK: uniforms.uMouseK,
    uAsp: { value: 1 },
    uDpr: { value: 1 },
  };
  const dust = new THREE.Points(
    dustGeo,
    new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      uniforms: dustUniforms,
      transparent: true,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  dust.frustumCulled = false;
  scene.add(dust);

  stage.onResize((w, h, dpr) => {
    uniforms.uRes.value.set(w * dpr, h * dpr);
    dustUniforms.uAsp.value = w / h;
    dustUniforms.uDpr.value = dpr;
  });

  let sinceAuto = 3.2;

  const fire = (y = 0.5) => {
    const slot = pulses.find((p) => p.z < 0.5) ?? pulses.reduce((a, b) => (a.x > b.x ? a : b));
    slot.set(-0.08, Math.min(0.9, Math.max(0.1, y)), 1);
    sinceAuto = 0;
    onPulse?.();
  };

  if (stage.reduced) pulses[0].set(0.66, 0.5, 1);

  stage.start((time, dt) => {
    uniforms.uTime.value = time;
    uniforms.uMouse.value.set(stage.pointer.x, stage.pointer.y);
    uniforms.uMouseK.value = stage.pointer.active;

    if (!stage.reduced) {
      for (const p of pulses) {
        if (p.z < 0.5) continue;
        p.x += dt * 0.3;
        if (p.x > 1.9) p.z = 0;
      }
      sinceAuto += dt;
      if (sinceAuto > 5.2) fire(0.42 + 0.16 * Math.sin(time * 1.7));
    }
    stage.renderer.render(scene, camera);
  });

  return {
    fire,
    dispose() {
      stage.dispose();
      disposeTree(scene);
    },
  };
}
