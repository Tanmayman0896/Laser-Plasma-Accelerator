import * as THREE from "three";
import { createStage, disposeTree, rng } from "./stage";

export interface CrystalHandle {
  dispose(): void;
}

const FACET_VERT = /* glsl */ `
varying vec3 vP;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vP = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const ROCK_FRAG = /* glsl */ `
precision highp float;
varying vec3 vP;
void main() {
  vec3 n = normalize(cross(dFdx(vP), dFdy(vP)));
  vec3 v = normalize(-vP);
  float key = max(dot(n, normalize(vec3(-0.5, 0.8, 0.5))), 0.0);
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 c = vec3(0.035, 0.045, 0.055) + vec3(0.2, 0.23, 0.26) * key + vec3(0.1, 0.55, 0.55) * rim * 0.5;
  gl_FragColor = vec4(c, 1.0);
}`;

const CRYSTAL_FRAG = /* glsl */ `
precision highp float;
uniform float uTime;
varying vec3 vP;
void main() {
  vec3 n = normalize(cross(dFdx(vP), dFdy(vP)));
  vec3 v = normalize(-vP);
  float fres = pow(1.0 - abs(dot(n, v)), 2.2);
  float spec = pow(max(dot(reflect(-normalize(vec3(-0.4, 0.8, 0.6)), n), v), 0.0), 24.0);
  float band = 0.5 + 0.5 * sin(vP.y * 5.0 + n.x * 4.0 + uTime * 0.6);
  vec3 c = mix(vec3(0.05, 0.3, 0.36), vec3(0.75, 0.97, 1.0), fres);
  c += vec3(0.2, 0.5, 1.0) * band * 0.12 + vec3(1.0) * spec * 0.9;
  gl_FragColor = vec4(c, 0.42 + 0.5 * fres + spec);
}`;

const SPRAY_VERT = /* glsl */ `
attribute vec3 color;
attribute float aSize;
uniform float uTime;
uniform float uDpr;
varying vec3 vC;
varying float vA;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.75 + 0.25 * sin(uTime * 1.6 + position.x * 9.0 + position.y * 7.0);
  gl_PointSize = clamp(uDpr * aSize * 34.0 * tw / -mv.z, 1.0, 14.0);
  vC = color;
  vA = tw;
}`;

const SPRAY_FRAG = /* glsl */ `
precision mediump float;
varying vec3 vC;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(vC, vA * smoothstep(0.5, 0.1, d));
}`;

/** Height of the rock's upper surface at a local (x, z). */
const ROCK = { x: 2.7, y: 0.78, z: 1.55 };
function surface(x: number, z: number) {
  const k = 1 - (x * x) / (ROCK.x * ROCK.x) - (z * z) / (ROCK.z * ROCK.z);
  return ROCK.y * Math.sqrt(Math.max(0, k));
}

export function mountCrystal(canvas: HTMLCanvasElement): CrystalHandle | null {
  const stage = createStage(canvas, { alpha: true, antialias: true, maxDpr: 1.75 });
  if (!stage) return null;
  stage.renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  const rand = rng(41);
  const timeU = { value: 0 };
  const dprU = { value: 1 };

  const garden = new THREE.Group();
  garden.rotation.z = -0.2;
  scene.add(garden);

  // Rock
  const rockGeo = new THREE.IcosahedronGeometry(1, 5);
  const rp = rockGeo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < rp.count; i++) {
    v.fromBufferAttribute(rp, i);
    const n =
      0.16 * Math.sin(v.x * 3.1 + 1.3) * Math.sin(v.y * 2.7 + 0.5) * Math.sin(v.z * 3.3) +
      0.07 * Math.sin(v.x * 8.0 + v.z * 5.0) * Math.sin(v.y * 9.0 + 1.0) +
      0.03 * Math.sin(v.x * 21.0) * Math.sin(v.z * 19.0 + v.y * 17.0);
    const under = v.y < 0 ? 1 + 0.5 * -v.y : 1;
    v.multiplyScalar(1 + n * under);
    rp.setXYZ(i, v.x * ROCK.x, v.y * ROCK.y * (v.y < 0 ? 1.5 : 1), v.z * ROCK.z);
  }
  const rock = new THREE.Mesh(
    rockGeo,
    new THREE.ShaderMaterial({ vertexShader: FACET_VERT, fragmentShader: ROCK_FRAG }),
  );
  garden.add(rock);

  // Crystals
  const crystalMat = new THREE.ShaderMaterial({
    vertexShader: FACET_VERT,
    fragmentShader: CRYSTAL_FRAG,
    uniforms: { uTime: timeU },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const crystals: Array<[number, number, number, number, number, number]> = [
    // x, z, height, radius, tilt z, tilt x
    [1.35, -0.2, 2.5, 0.4, -0.32, 0.1],
    [0.7, 0.35, 1.25, 0.26, -0.1, 0.25],
    [1.85, 0.25, 0.9, 0.2, -0.55, -0.1],
    [-1.5, 0.3, 1.5, 0.34, 0.5, 0.15],
    [-1.05, -0.3, 0.8, 0.2, 0.25, -0.2],
    [-0.2, -0.5, 0.6, 0.15, 0.1, -0.3],
  ];
  for (const [x, z, h, r, tz, tx] of crystals) {
    const g = new THREE.Group();
    const body = new THREE.CylinderGeometry(r * 0.86, r, h, 6, 1, true);
    body.translate(0, h / 2, 0);
    const tip = new THREE.ConeGeometry(r * 0.86, r * 1.1, 6, 1, true);
    tip.translate(0, h + r * 0.55, 0);
    g.add(new THREE.Mesh(body, crystalMat), new THREE.Mesh(tip, crystalMat));
    g.position.set(x, surface(x, z) - 0.25, z);
    g.rotation.set(tx, rand() * 3, tz);
    garden.add(g);
  }

  // Stems, sprays and ground cover, all as lines and points
  const TEAL = new THREE.Color(0x2ee6c8);
  const BLUE = new THREE.Color(0x6fb0ff);
  const WHITE = new THREE.Color(0xffffff);
  const sprayPos: number[] = [];
  const sprayCol: number[] = [];
  const spraySize: number[] = [];
  const addPoint = (p: THREE.Vector3, c: THREE.Color, size: number) => {
    sprayPos.push(p.x, p.y, p.z);
    sprayCol.push(c.r, c.g, c.b);
    spraySize.push(size);
  };

  const tmp = new THREE.Vector3();
  for (let i = 0; i < 2600; i++) {
    const a = rand() * Math.PI * 2;
    const rr = Math.sqrt(rand()) * 0.94;
    const x = Math.cos(a) * rr * ROCK.x;
    const z = Math.sin(a) * rr * ROCK.z;
    tmp.set(x, surface(x, z) + 0.02 + rand() * 0.1, z);
    addPoint(tmp, rand() > 0.5 ? TEAL : BLUE, 0.25 + rand() * 0.45);
  }

  const stemMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 });
  const blooms: THREE.Group[] = [];
  const ringGeo = new THREE.TorusGeometry(0.19, 0.007, 6, 48);
  const coreGeo = new THREE.SphereGeometry(0.035, 12, 8);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0x2ee6c8 });

  for (let i = 0; i < 16; i++) {
    const x = -2.1 + rand() * 4.1;
    const z = (rand() - 0.5) * 1.6;
    const base = new THREE.Vector3(x, surface(x, z), z);
    const h = 0.9 + rand() * 1.9;
    const lean = (rand() - 0.5) * 1.2;
    const top = new THREE.Vector3(x + lean, base.y + h, z + (rand() - 0.5) * 0.6);
    const mid = new THREE.Vector3(x + lean * 0.15, base.y + h * 0.6, z);
    const curve = new THREE.QuadraticBezierCurve3(base, mid, top);
    garden.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(18)), stemMat));

    if (i % 3 === 0) {
      // An orbital bloom: three crossed rings around a nucleus.
      const b = new THREE.Group();
      for (let k = 0; k < 3; k++) {
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.scale.set(1, 0.42, 1);
        ring.rotation.z = (k * Math.PI) / 3;
        b.add(ring);
      }
      b.add(new THREE.Mesh(coreGeo, coreMat));
      b.position.copy(top);
      b.rotation.set(rand(), rand() * 3, 0);
      b.scale.setScalar(0.8 + rand() * 0.7);
      blooms.push(b);
      garden.add(b);
    } else {
      // A spray of points along the upper stem.
      const n = 26 + Math.floor(rand() * 26);
      for (let k = 0; k < n; k++) {
        const t = 0.5 + rand() * 0.5;
        curve.getPoint(t, tmp);
        const spread = 0.05 + 0.3 * (t - 0.5);
        tmp.x += (rand() - 0.5) * spread;
        tmp.y += (rand() - 0.5) * spread * 0.6;
        tmp.z += (rand() - 0.5) * spread;
        const pick = rand();
        addPoint(tmp, pick > 0.6 ? WHITE : pick > 0.25 ? TEAL : BLUE, 0.6 + rand() * 1.2);
      }
    }
  }

  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute("position", new THREE.Float32BufferAttribute(sprayPos, 3));
  sprayGeo.setAttribute("color", new THREE.Float32BufferAttribute(sprayCol, 3));
  sprayGeo.setAttribute("aSize", new THREE.Float32BufferAttribute(spraySize, 1));
  garden.add(
    new THREE.Points(
      sprayGeo,
      new THREE.ShaderMaterial({
        vertexShader: SPRAY_VERT,
        fragmentShader: SPRAY_FRAG,
        uniforms: { uTime: timeU, uDpr: dprU },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );

  stage.onResize((w, h, dpr) => {
    const aspect = w / h;
    camera.aspect = aspect;
    camera.position.set(0, 1.5, aspect < 1 ? 13.5 : 10.5);
    camera.lookAt(0, 0.9, 0);
    camera.updateProjectionMatrix();
    dprU.value = dpr;
  });

  let ry = 0;
  let rx = 0;
  stage.start((time, dt) => {
    timeU.value = time;
    const ty = (stage.pointer.x - 0.5) * 0.7 * stage.pointer.active + Math.sin(time * 0.2) * 0.18 - 0.25;
    const tx = -(stage.pointer.y - 0.5) * 0.25 * stage.pointer.active + 0.08;
    ry += (ty - ry) * Math.min(1, dt * 2.5);
    rx += (tx - rx) * Math.min(1, dt * 2.5);
    garden.rotation.set(rx, ry, -0.2);
    garden.position.y = -0.35 + Math.sin(time * 0.5) * 0.06;
    blooms.forEach((b, i) => {
      b.rotation.y += dt * (0.5 + i * 0.12);
      b.rotation.x += dt * 0.2;
    });
    stage.renderer.render(scene, camera);
  });

  return {
    dispose() {
      stage.dispose();
      disposeTree(scene);
    },
  };
}
