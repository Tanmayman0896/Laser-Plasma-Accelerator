import * as THREE from "three";

export type Frame = (time: number, dt: number) => void;

export interface Stage {
  renderer: THREE.WebGLRenderer;
  size: { w: number; h: number; dpr: number };
  /** Pointer position relative to the canvas, 0..1 with y pointing up. */
  pointer: { x: number; y: number; active: number };
  reduced: boolean;
  onResize(cb: (w: number, h: number, dpr: number) => void): void;
  start(frame: Frame): void;
  dispose(): void;
}

interface Options {
  alpha?: boolean;
  antialias?: boolean;
  maxDpr?: number;
}

/**
 * One WebGL renderer bound to a canvas. Handles sizing, pointer tracking and
 * only runs its frame loop while the canvas is on screen and the tab is visible.
 */
export function createStage(canvas: HTMLCanvasElement, opts: Options = {}): Stage | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: opts.alpha ?? false,
      antialias: opts.antialias ?? false,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  const host = canvas.parentElement ?? canvas;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const size = { w: 1, h: 1, dpr: 1 };
  const pointer = { x: 0.5, y: 0.5, active: 0 };
  const resizeCbs: Array<(w: number, h: number, dpr: number) => void> = [];

  const resize = () => {
    size.w = Math.max(1, host.clientWidth);
    size.h = Math.max(1, host.clientHeight);
    size.dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr ?? 1.75);
    renderer.setPixelRatio(size.dpr);
    renderer.setSize(size.w, size.h, false);
    resizeCbs.forEach((cb) => cb(size.w, size.h, size.dpr));
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  let targetActive = 0;
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = 1 - (e.clientY - r.top) / r.height;
    const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
    targetActive = inside ? 1 : 0;
    if (inside) {
      pointer.x = x;
      pointer.y = y;
    }
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  let visible = false;
  let raf = 0;
  let frame: Frame | null = null;
  let last = 0;
  let clock = 0;

  const tick = (now: number) => {
    raf = 0;
    if (!frame) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (!reduced) clock += dt;
    pointer.active += (targetActive - pointer.active) * Math.min(1, dt * 5);
    frame(reduced ? 2.4 : clock, dt);
    schedule();
  };
  const schedule = () => {
    if (!raf && visible && !document.hidden && frame) raf = requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      last = 0;
      schedule();
    },
    { rootMargin: "120px" },
  );
  io.observe(canvas);
  const onVis = () => {
    last = 0;
    schedule();
  };
  document.addEventListener("visibilitychange", onVis);

  return {
    renderer,
    size,
    pointer,
    reduced,
    onResize(cb) {
      resizeCbs.push(cb);
      cb(size.w, size.h, size.dpr);
    },
    start(f) {
      frame = f;
      resize();
      schedule();
    },
    dispose() {
      frame = null;
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
      renderer.dispose();
    },
  };
}

/** Disposes every geometry and material under a root object. */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose?.();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else mat?.dispose?.();
  });
}

export const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

export const GLSL_NOISE = /* glsl */ `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; }
  return s;
}`;

/** Deterministic PRNG so scenes look identical on every load. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
