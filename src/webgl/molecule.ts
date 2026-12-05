import * as THREE from "three";
import { createStage, disposeTree, rng } from "./stage";

export interface MoleculeHandle {
  /** Illustrative absorbed dose, 0..1. */
  setDose(d: number): void;
  dispose(): void;
}

const VERT = /* glsl */ `
attribute vec4 aSeed;
uniform float uDose;
uniform float uTime;
varying float vEdge;
varying vec3 vN;
varying vec3 vV;
varying float vDepth;
varying float vHit;
void main() {
  float k = smoothstep(aSeed.w * 0.75, aSeed.w * 0.75 + 0.25, uDose) * step(0.001, uDose);
  vec4 wp = instanceMatrix * vec4(position * (1.0 - 0.5 * k), 1.0);
  wp.xyz += aSeed.xyz * k * (1.4 + 2.4 * aSeed.w);
  wp.xyz += aSeed.xyz * sin(uTime * 0.8 + aSeed.w * 30.0) * (0.03 + 0.12 * k);
  vec4 mv = viewMatrix * modelMatrix * wp;
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  vDepth = -mv.z;
  vEdge = length(mv.xy * vec2(0.62, 1.0));
  vHit = k;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform vec3 uPaper;
uniform float uFocus;
varying float vEdge;
varying vec3 vN;
varying vec3 vV;
varying float vDepth;
varying float vHit;
void main() {
  vec3 n = normalize(vN);
  float fres = pow(1.0 - max(dot(n, normalize(vV)), 0.0), 2.0);
  vec3 c = mix(uColor, vec3(0.72, 0.8, 0.9), fres * 0.9);
  c += vec3(1.0) * pow(max(dot(n, normalize(vec3(0.4, 0.7, 0.6))), 0.0), 30.0) * 0.45;
  c = mix(c, vec3(0.16, 0.72, 0.7), vHit * 0.45);
  float haze = max(smoothstep(1.2, 6.0, abs(vDepth - uFocus)) * 0.9, smoothstep(2.0, 4.6, vEdge));
  gl_FragColor = vec4(mix(c, uPaper, haze), 1.0);
}`;

export function mountMolecule(canvas: HTMLCanvasElement): MoleculeHandle | null {
  const stage = createStage(canvas, { alpha: true, antialias: true, maxDpr: 1.75 });
  if (!stage) return null;
  stage.renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const lattice = new THREE.Group();
  scene.add(lattice);

  // Stacked honeycomb sheets: triangular lattice with a two-atom basis, bond length 1.
  const pts: THREE.Vector3[] = [];
  const s3 = Math.sqrt(3);
  for (let layer = -1; layer <= 1; layer++) {
    for (let j = -5; j <= 5; j++) {
      for (let i = -9; i <= 9; i++) {
        const bx = i * s3 + (j * s3) / 2;
        const by = j * 1.5;
        for (const oy of [0, 1]) {
          const px = bx;
          const py = by + oy;
          if ((px * px) / 90 + (py * py) / 26 > 1) continue;
          pts.push(new THREE.Vector3(px, py, layer * 2.4));
        }
      }
    }
  }

  const rand = rng(23);
  const count = pts.length;
  const seeds = new Float32Array(count * 4);
  const dir = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    dir.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
    seeds.set([dir.x, dir.y, dir.z, rand()], i * 4);
  }

  const uniforms = {
    uDose: { value: 0 },
    uTime: { value: 0 },
    uFocus: { value: 17 },
    uPaper: { value: new THREE.Color(0xf2f4f5) },
  };
  const build = (radius: number, color: number, zOffset: number, seg: number) => {
    const geo = new THREE.SphereGeometry(radius, seg, Math.round(seg * 0.7));
    geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { ...uniforms, uColor: { value: new THREE.Color(color) } },
    });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const m = new THREE.Matrix4();
    pts.forEach((p, i) => mesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z + zOffset)));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    lattice.add(mesh);
  };
  build(0.47, 0x11161b, 0, 28);
  build(0.12, 0xf4f7f9, 0.44, 12);

  stage.onResize((w, h) => {
    camera.aspect = w / h;
    camera.position.z = w / h < 1 ? 34 : 21;
    uniforms.uFocus.value = camera.position.z;
    camera.updateProjectionMatrix();
  });

  let dose = 0;
  let rx = 0;
  let ry = 0;
  stage.start((time, dt) => {
    uniforms.uTime.value = time;
    uniforms.uDose.value += (dose - uniforms.uDose.value) * Math.min(1, dt * 5);
    const tx = -(stage.pointer.y - 0.5) * 0.5 * stage.pointer.active - 0.18;
    const ty = (stage.pointer.x - 0.5) * 0.9 * stage.pointer.active + Math.sin(time * 0.18) * 0.2;
    rx += (tx - rx) * Math.min(1, dt * 3);
    ry += (ty - ry) * Math.min(1, dt * 3);
    lattice.rotation.set(rx, ry, 0.12);
    stage.renderer.render(scene, camera);
  });

  return {
    setDose(d) {
      dose = Math.max(0, Math.min(1, d));
    },
    dispose() {
      stage.dispose();
      disposeTree(scene);
    },
  };
}
