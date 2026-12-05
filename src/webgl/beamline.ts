import * as THREE from "three";
import { createStage, disposeTree, rng } from "./stage";

export interface BeamlineHandle {
  /** Scroll progress through the beamline, 0..1. */
  setProgress(p: number): void;
  dispose(): void;
}

const INK = 0x040506;
const TEAL = 0x2ee6c8;
const BLUE = 0x3d8bff;

/** Camera focus x for each of the five stations. */
const STATIONS = [0, 10, 15, 30, 41.5];

const ELECTRON_VERT = /* glsl */ `
attribute float aPhase;
attribute vec3 aRnd;
uniform float uTime;
uniform float uDpr;
varying float vA;
void main() {
  float u = fract(aPhase + uTime * 0.11);
  float x = 20.0 + u * 22.0;
  float spread = mix(0.03, 0.46, smoothstep(20.0, 27.0, x));
  spread = mix(spread, 0.06, smoothstep(27.0, 33.5, x));
  vec3 pos = vec3(x, aRnd.x * spread, aRnd.y * spread);
  float past = max(0.0, x - 37.2);
  pos.z += sin((uTime - past * 0.05) * 2.2) * past * 0.34;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uDpr * (26.0 + 22.0 * aRnd.z) / -mv.z, 1.0, 9.0);
  vA = 0.35 + 0.65 * aRnd.z;
}`;

const PLUME_VERT = /* glsl */ `
attribute vec3 aRnd;
uniform float uTime;
uniform float uDpr;
varying float vA;
void main() {
  vec3 pos = position;
  pos.y += fract(aRnd.x + uTime * 0.25 * (0.4 + aRnd.y)) * 0.5 - 0.25;
  pos.x += sin(uTime * 2.0 + aRnd.z * 20.0) * 0.03;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uDpr * (18.0 + 30.0 * aRnd.y) / -mv.z, 1.0, 8.0);
  vA = 0.25 + 0.5 * aRnd.z;
}`;

const POINT_FRAG = /* glsl */ `
precision mediump float;
uniform vec3 uColor;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(uColor, vA * smoothstep(0.5, 0.05, d));
}`;

function edges(geo: THREE.BufferGeometry, opacity = 0.75, color = 0xffffff, angle = 20) {
  const e = new THREE.EdgesGeometry(geo, angle);
  geo.dispose();
  return new THREE.LineSegments(e, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
}

function glow(geo: THREE.BufferGeometry, color: number, opacity: number) {
  return new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
}

/** A cylinder or cone lying along the x axis between x0 and x1. */
function alongX(x0: number, x1: number, r0: number, r1: number, seg = 48, open = true) {
  const g = new THREE.CylinderGeometry(r1, r0, x1 - x0, seg, 1, open);
  g.rotateZ(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, 0);
  return g;
}

export function mountBeamline(canvas: HTMLCanvasElement): BeamlineHandle | null {
  const stage = createStage(canvas, { antialias: true, maxDpr: 1.75 });
  if (!stage) return null;
  stage.renderer.setClearColor(INK, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(INK, 9, 40);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
  const rand = rng(11);

  // Floor grid
  const grid = new THREE.GridHelper(120, 120, 0x1c2a30, 0x10181c);
  grid.position.set(20, -2.2, 0);
  scene.add(grid);

  // 01 Laser system
  const laser = new THREE.Group();
  laser.add(edges(new THREE.BoxGeometry(4.4, 1.7, 1.9), 0.8));
  const inner = edges(new THREE.BoxGeometry(3.6, 1.1, 1.3), 0.25);
  laser.add(inner);
  for (let i = 0; i < 4; i++) {
    const ring = edges(new THREE.TorusGeometry(0.42, 0.04, 6, 28), 0.5, 0xffffff, 1);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = -1.2 + i * 0.8;
    laser.add(ring);
  }
  const aperture = edges(alongX(2.2, 2.9, 0.34, 0.34, 20, false), 0.7);
  laser.add(aperture);
  laser.position.x = -1;
  scene.add(laser);

  // Focusing beam, laser exit to gas jet
  scene.add(glow(alongX(1.9, 10, 0.3, 0.025), BLUE, 0.2));
  scene.add(glow(alongX(1.9, 10, 0.1, 0.012), 0x9cc6ff, 0.35));
  // Spent laser light diverging after the plasma
  scene.add(glow(alongX(20, 25.5, 0.03, 0.7), BLUE, 0.06));

  // 02 Gas jet and plasma
  const nozzle = edges(new THREE.CylinderGeometry(0.28, 0.5, 1.1, 16, 1, true), 0.8);
  nozzle.position.set(10.6, -1.25, 0);
  scene.add(nozzle);
  const feed = edges(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 8, 1, true), 0.4);
  feed.position.set(10.6, -2.0, 0);
  scene.add(feed);

  const PLUME = 700;
  const pp = new Float32Array(PLUME * 3);
  const pr = new Float32Array(PLUME * 3);
  for (let i = 0; i < PLUME; i++) {
    const u = rand();
    const a = rand() * Math.PI * 2;
    const rr = Math.sqrt(rand()) * (0.25 + u * 0.5);
    pp[i * 3] = 10.6 + Math.cos(a) * rr * 1.6;
    pp[i * 3 + 1] = -0.7 + u * 1.5;
    pp[i * 3 + 2] = Math.sin(a) * rr;
    pr[i * 3] = rand();
    pr[i * 3 + 1] = rand();
    pr[i * 3 + 2] = rand();
  }
  const timeU = { value: 0 };
  const dprU = { value: 1 };
  const plumeGeo = new THREE.BufferGeometry();
  plumeGeo.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  plumeGeo.setAttribute("aRnd", new THREE.BufferAttribute(pr, 3));
  const pointMat = (vert: string, color: number) =>
    new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: POINT_FRAG,
      uniforms: { uTime: timeU, uDpr: dprU, uColor: { value: new THREE.Color(color) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  const plume = new THREE.Points(plumeGeo, pointMat(PLUME_VERT, TEAL));
  plume.frustumCulled = false;
  scene.add(plume);

  // Plasma channel
  scene.add(glow(alongX(10, 20, 0.34, 0.34), TEAL, 0.05));
  scene.add(edges(alongX(10, 20, 0.62, 0.62, 12), 0.1, TEAL, 1));

  // 03 Travelling pulse and its wake
  const train = new THREE.Group();
  const pulse = glow(new THREE.SphereGeometry(0.2, 16, 12), 0xcfe3ff, 0.95);
  pulse.scale.set(0.45, 1, 1);
  train.add(pulse);
  const shells: THREE.LineSegments[] = [];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.42, 1)),
      new THREE.LineBasicMaterial({ color: TEAL, transparent: true, opacity: 0, fog: false }),
    );
    s.position.x = -0.5 - i * 0.82;
    s.scale.setScalar(1 - i * 0.13);
    shells.push(s);
    train.add(s);
  }
  const bunch = glow(new THREE.SphereGeometry(0.075, 12, 8), 0xffffff, 0);
  bunch.position.x = -0.78;
  train.add(bunch);
  scene.add(train);

  // Electron beam after the plasma
  const N = 900;
  const ep = new Float32Array(N * 3);
  const ePhase = new Float32Array(N);
  const eRnd = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    ePhase[i] = rand();
    const a = rand() * Math.PI * 2;
    const rr = Math.sqrt(rand());
    eRnd[i * 3] = Math.cos(a) * rr;
    eRnd[i * 3 + 1] = Math.sin(a) * rr;
    eRnd[i * 3 + 2] = rand();
  }
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute("position", new THREE.BufferAttribute(ep, 3));
  eGeo.setAttribute("aPhase", new THREE.BufferAttribute(ePhase, 1));
  eGeo.setAttribute("aRnd", new THREE.BufferAttribute(eRnd, 3));
  const electrons = new THREE.Points(eGeo, pointMat(ELECTRON_VERT, 0x9ffff0));
  electrons.frustumCulled = false;
  scene.add(electrons);

  // 04 Magnets: quadrupole triplet and a spectrometer dipole
  const quads: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const q = new THREE.Group();
    const yoke = edges(new THREE.TorusGeometry(1.25, 0.2, 4, 8), 0.75, 0xffffff, 1);
    yoke.rotation.y = Math.PI / 2;
    q.add(yoke);
    for (let k = 0; k < 4; k++) {
      const pole = edges(new THREE.BoxGeometry(0.5, 0.62, 0.4), 0.6, k % 2 ? BLUE : TEAL);
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      pole.position.set(0, Math.cos(a) * 0.72, Math.sin(a) * 0.72);
      pole.rotation.x = a;
      q.add(pole);
    }
    q.position.x = 28 + i * 1.9;
    quads.push(q);
    scene.add(q);
  }
  const dipoleTop = edges(new THREE.BoxGeometry(1.6, 0.35, 1.5), 0.55);
  dipoleTop.position.set(35, 0.6, 0);
  const dipoleBot = dipoleTop.clone();
  dipoleBot.position.y = -0.6;
  scene.add(dipoleTop, dipoleBot);
  const pipe = edges(alongX(21, 37, 0.5, 0.5, 10), 0.08, 0xffffff, 1);
  scene.add(pipe);

  // 05 Treatment chamber
  const chamber = new THREE.Group();
  chamber.position.x = 42;
  chamber.add(edges(new THREE.BoxGeometry(6.4, 4.3, 9.5), 0.7));
  chamber.add(edges(new THREE.BoxGeometry(7.4, 5.1, 10.5), 0.16));
  const hornGeo = new THREE.CylinderGeometry(0.22, 1.9, 2.6, 4, 1, true);
  hornGeo.rotateY(Math.PI / 4);
  const horn = edges(hornGeo, 0.7);
  horn.rotation.z = Math.PI / 2;
  horn.scale.set(0.22, 1, 1);
  horn.position.x = -4.4;
  chamber.add(horn);
  for (const x of [-0.75, 0.75]) {
    const rail = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, -1.25, -6.5), new THREE.Vector3(x, -1.25, 6.5)]),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }),
    );
    chamber.add(rail);
  }
  for (const z of [-3.2, 3.2]) {
    const panel = edges(new THREE.PlaneGeometry(0.9, 0.9), 0.6, BLUE);
    panel.rotation.y = Math.PI / 2;
    panel.position.set(2.4, 0.2, z);
    chamber.add(panel);
  }
  const curtain = glow(new THREE.PlaneGeometry(4.2, 3.6), TEAL, 0.05);
  curtain.rotation.x = Math.PI / 2;
  curtain.position.x = -1.2;
  chamber.add(curtain);

  const canisters: Array<{ g: THREE.Group; fill: THREE.Mesh }> = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    g.add(edges(new THREE.CylinderGeometry(0.55, 0.55, 1.5, 14), 0.75));
    const lid = edges(new THREE.CylinderGeometry(0.6, 0.6, 0.14, 14), 0.5);
    lid.position.y = 0.82;
    g.add(lid);
    const fill = glow(new THREE.CylinderGeometry(0.5, 0.5, 1.4, 14), TEAL, 0);
    g.add(fill);
    g.position.y = -0.45;
    canisters.push({ g, fill });
    chamber.add(g);
  }
  scene.add(chamber);

  let aspect = 1;
  stage.onResize((w, h, dpr) => {
    aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    dprU.value = dpr;
  });

  let progress = 0;
  let focus = 0;
  let pull = 0;
  const look = new THREE.Vector3();

  stage.start((time, dt) => {
    timeU.value = time;

    const f = Math.max(0, Math.min(0.9999, progress)) * (STATIONS.length - 1);
    const i = Math.floor(f);
    const target = STATIONS[i] + (STATIONS[i + 1] - STATIONS[i]) * (f - i);
    const ease = Math.min(1, dt * 4.5);
    focus += (target - focus) * ease;
    pull += (Math.max(0, f - 3) - pull) * ease;

    const dist = (aspect < 1 ? 17 : 10.5) * (1 + 0.55 * pull);
    const px = stage.pointer.x - 0.5;
    const py = stage.pointer.y - 0.5;
    const wide = aspect >= 1;
    camera.position.set(focus + (wide ? 0.4 : 2.2) + px * 1.6, 2.3 + pull * 1.6 + py * 0.9, dist);
    look.set(focus - (wide ? 2.4 + pull * 1.2 : 0), wide ? -1.5 - pull * 0.5 : -1.2, 0);
    camera.lookAt(look);

    // Pulse train loops from the laser exit through the plasma.
    const u = (time * 0.24) % 1;
    const x = 2 + u * 22;
    train.position.x = x;
    const inPlasma = THREE.MathUtils.smoothstep(x, 10, 11.2) * (1 - THREE.MathUtils.smoothstep(x, 19.2, 20.6));
    const fadeOut = 1 - THREE.MathUtils.smoothstep(x, 20, 23.5);
    (pulse.material as THREE.MeshBasicMaterial).opacity = 0.95 * fadeOut;
    shells.forEach((s, k) => {
      (s.material as THREE.LineBasicMaterial).opacity = inPlasma * (0.75 - k * 0.14);
      s.rotation.x = time * (0.6 + k * 0.2);
    });
    (bunch.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.smoothstep(x, 11.5, 14) * fadeOut;

    quads.forEach((q, k) => (q.rotation.x = Math.sin(time * 0.4 + k) * 0.05 + (k % 2 ? Math.PI / 4 : 0)));

    canisters.forEach((c, k) => {
      const z = ((k * 2.6 + time * 0.55) % 13) - 6.5;
      c.g.position.z = z;
      (c.fill.material as THREE.MeshBasicMaterial).opacity = 0.34 * Math.exp(-z * z * 0.55);
    });

    stage.renderer.render(scene, camera);
  });

  return {
    setProgress(p) {
      progress = p;
    },
    dispose() {
      stage.dispose();
      disposeTree(scene);
    },
  };
}
