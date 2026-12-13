// Ghost car: the reference lap (the personal best, else the last completed lap; the same lap the
// live delta compares against, js/timing.js) driven again as a translucent car.
//
// The shape is the game's own car, merged into one mesh and simplified (vertex clustering at
// 2 cm: the silhouette stays, the vertex count drops several times). It is drawn in two passes,
// after everything else: depth first, then a rim-lit translucent shell over the depth it wrote,
// so only its outer surface shows (no x-ray clutter of the parts inside it). It is drawn in the
// driver's view only (render layer 1: not in the mirrors, the reflections or the shadows) and
// fades out as it comes within a few metres of the player's car or of the camera. Both programs
// are compiled and the geometry uploaded with everything else under the loading screen
// (js/warmup.js): the ghost appearing mid-lap costs nothing.
import * as THREE from 'three';

export const GHOST_HZ = 20;                       // poses per second of lap time
export const GHOST_STRIDE = 6;                    // x, y, z, pitch, yaw, roll

const VERT = /* glsl */`
varying vec3 vN;
varying vec3 vV;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalMatrix * normal;
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */`
uniform vec3 uBody;
uniform vec3 uRim;
uniform float uOpacity;
varying vec3 vN;
varying vec3 vV;
void main() {
  float ln = length(vN);
  vec3 n = ln > 1e-4 ? vN / ln : vec3(0.0);
  float f = 1.0 - abs(dot(n, normalize(vV)));
  float rim = f * f;
  gl_FragColor = vec4(mix(uBody, uRim, rim), uOpacity * (0.30 + 0.70 * rim));
}`;

// one indexed geometry (position, normal) of the car's visible opaque surfaces, in the car's frame
function mergedCarGeometry(root, cell) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const helmet = root.getObjectByName('helmet');
  const inHelmet = (o) => { for (let p = o; p; p = p.parent) if (p === helmet) return true; return false; };
  const shown = (o) => { for (let p = o; p && p !== root; p = p.parent) if (!p.visible) return false; return true; };
  const parts = [];
  root.traverse((o) => {
    if (!o.isMesh || !shown(o) || o.name === 'contactShadow') return;
    if (!(o.layers.mask & 1) && !inHelmet(o)) return;               // cockpit-only parts: the helmet only
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.every((m) => !m || m.transparent || m.visible === false)) return;   // decals, glass
    const g = o.geometry;
    if (!g || !g.attributes.position) return;
    const rel = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    if (o.isInstancedMesh) {
      const im = new THREE.Matrix4();
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); parts.push({ g, m: rel.clone().multiply(im) }); }
    } else parts.push({ g, m: rel });
  });
  // vertex clustering: every vertex snaps to the 2 cm cell it falls in (one vertex per cell,
  // the mean of its members), triangles that collapse are dropped
  const cells = new Map();
  let sx = [], sy = [], sz = [], nx = [], ny = [], nz = [], cnt = [];
  const tris = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  const seen = new Set();
  for (const { g, m } of parts) {
    nm.getNormalMatrix(m);
    const P = g.attributes.position, N = g.attributes.normal;
    const ids = new Int32Array(P.count);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m);
      const key = (Math.round(v.x / cell) + 2048) * 16777216 + (Math.round(v.y / cell) + 2048) * 4096 + (Math.round(v.z / cell) + 2048);
      let id = cells.get(key);
      if (id === undefined) { id = cnt.length; cells.set(key, id); sx.push(0); sy.push(0); sz.push(0); nx.push(0); ny.push(0); nz.push(0); cnt.push(0); }
      sx[id] += v.x; sy[id] += v.y; sz[id] += v.z; cnt[id]++;
      if (N) { n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nx[id] += n.x; ny[id] += n.y; nz[id] += n.z; }
      ids[i] = id;
    }
    const I = g.index, nt = (I ? I.count : P.count) / 3;
    for (let t = 0; t < nt; t++) {
      const a = ids[I ? I.getX(3 * t) : 3 * t], b = ids[I ? I.getX(3 * t + 1) : 3 * t + 1], c = ids[I ? I.getX(3 * t + 2) : 3 * t + 2];
      if (a === b || b === c || a === c) continue;
      // the same triangle twice (two surfaces collapsed onto one): kept once per winding
      const k = a < b ? (a < c ? `${a},${b},${c}` : `${c},${a},${b}`) : (b < c ? `${b},${c},${a}` : `${c},${a},${b}`);
      if (seen.has(k)) continue;
      seen.add(k);
      tris.push(a, b, c);
    }
  }
  const nv = cnt.length;
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) {
    pos[3 * i] = sx[i] / cnt[i]; pos[3 * i + 1] = sy[i] / cnt[i]; pos[3 * i + 2] = sz[i] / cnt[i];
    const l = Math.hypot(nx[i], ny[i], nz[i]);
    if (l > 1e-6) { nor[3 * i] = nx[i] / l; nor[3 * i + 1] = ny[i] / l; nor[3 * i + 2] = nz[i] / l; }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setIndex(nv > 65535 ? new THREE.BufferAttribute(new Uint32Array(tris), 1) : new THREE.BufferAttribute(new Uint16Array(tris), 1));
  geo.computeBoundingSphere();
  return { geo, srcVerts: parts.reduce((s, p) => s + p.g.attributes.position.count, 0), verts: nv, tris: tris.length / 3 };
}

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const wrap = (a) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;

export class Ghost {
  constructor(carRoot, { layer = 1, cell = 0.02 } = {}) {
    const t0 = performance.now();
    const { geo, srcVerts, verts, tris } = mergedCarGeometry(carRoot, cell);
    this.stats = { srcVerts, verts, tris, ms: 0 };
    // depth of the shell (drawn after every transparent surface of the scene, so it hides none of them)
    this.depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, depthWrite: true, fog: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uBody: { value: new THREE.Color(0.30, 0.52, 0.70) }, uRim: { value: new THREE.Color(0.80, 0.95, 1.0) }, uOpacity: { value: 0 } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
    });
    this.root = new THREE.Group(); this.root.name = 'ghost';
    this.root.rotation.order = 'YXZ';
    const d = new THREE.Mesh(geo, this.depthMat), c = new THREE.Mesh(geo, this.mat);
    d.renderOrder = 9000; c.renderOrder = 9001; d.name = 'ghostDepth'; c.name = 'ghostShell';
    for (const m of [d, c]) { m.layers.set(layer); m.castShadow = false; m.receiveShadow = false; this.root.add(m); }
    this.root.layers.set(layer);
    this.root.visible = false;
    this.pos = new THREE.Vector3();
    this.stats.ms = Math.round(performance.now() - t0);
  }
  hide() { this.root.visible = false; }
  // pose of the recorded lap `data` (Float32Array, GHOST_STRIDE values per 1/GHOST_HZ s) at lap
  // time t; false once the recorded lap is over
  place(data, t) {
    const n = data.length / GHOST_STRIDE, k = t * GHOST_HZ, i = Math.floor(k);
    if (!(i >= 0) || i + 1 >= n) return false;
    const f = k - i, a = i * GHOST_STRIDE, b = a + GHOST_STRIDE;
    const L = (j) => data[a + j] + (data[b + j] - data[a + j]) * f;
    this.pos.set(L(0), L(1), L(2));
    this.root.position.copy(this.pos);
    this.root.rotation.set(L(3), data[a + 4] + wrap(data[b + 4] - data[a + 4]) * f, L(5));
    return true;
  }
  // opacity from how close it is to the player's car and to the camera (never drawn through them)
  show(carPos, camPos, strength = 1) {
    const near = Math.min(this.pos.distanceTo(carPos), this.pos.distanceTo(camPos));
    const a = strength * smooth(2.4, 7.5, near);
    this.mat.uniforms.uOpacity.value = a;
    this.root.visible = a > 0.01;
  }
}
