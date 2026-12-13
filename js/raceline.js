// Racing line assist (Settings → Racing line, off by default): the test driver's line drawn on the
// road - the minimum-curvature line and the grip-limited speed profile of js/autopilot.js - as a
// ribbon of chevrons pointing the way round, coloured by what the car does there: green under
// power, amber at the cornering limit (carry the speed), red under braking. A guide for learning
// Monaco, not the only way round.
// Drawn in the driver's view only (render layer 1: not in the mirrors or the reflections), in the
// scene from the start, so the warm-up compiles and uploads it and switching it on costs nothing.
import * as THREE from 'three';

const GREEN = new THREE.Color(0x2bd45a), AMBER = new THREE.Color(0xffb400), RED = new THREE.Color(0xff2b2b);

export function buildLineOverlay(T, line, { layer = 1, lift = 0.025, width = 0.8, period = 1.6, opacity = 0.85, anisotropy = 4 } = {}) {
  const N = T.N, v = line.vmax, ds = T.ds;
  // longitudinal acceleration along the profile, a = d(v²)/ds / 2, smoothed over ~7 m
  const raw = new Float32Array(N), acc = new Float32Array(N);
  for (let k = 0; k < N; k++) { const a = v[(k + 1) % N], b = v[(k - 1 + N) % N]; raw[k] = (a * a - b * b) / (4 * ds); }
  for (let k = 0; k < N; k++) { let s = 0; for (let j = -3; j <= 3; j++) s += raw[(k + j + N) % N]; acc[k] = s / 7; }
  const smooth = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  // a ribbon of chevrons pointing the way round; the texture's v runs with s, a whole number of
  // chevrons per lap, and the last vertex pair repeats the first at v = reps so the ribbon closes
  // at the line without a seam
  const reps = Math.max(1, Math.round(N * ds / period)), vs = reps / (N * ds);
  const pos = new Float32Array((N + 1) * 2 * 3), col = new Float32Array((N + 1) * 2 * 3), uv = new Float32Array((N + 1) * 2 * 2);
  const c = new THREE.Color(), p = {};
  for (let k = 0; k <= N; k++) {
    const kk = k % N, s = kk * ds, d = line.d[kk];
    // braking (red) below about -2.5 m/s², under power (green) above about +0.8 m/s² or flat out
    const brake = smooth(-1.5, -4.0, acc[kk]), power = Math.max(smooth(0.4, 1.4, acc[kk]), smooth(80, 83, v[kk]));
    c.copy(AMBER).lerp(GREEN, power * (1 - brake)).lerp(RED, brake);
    for (let j = 0; j < 2; j++) {
      T.pointAt(s, d + (j ? -width / 2 : width / 2), p);
      const o = (k * 2 + j) * 3;
      pos[o] = p.x; pos[o + 1] = p.y + lift; pos[o + 2] = p.z;
      col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
      uv[(k * 2 + j) * 2] = j; uv[(k * 2 + j) * 2 + 1] = k * ds * vs;
    }
  }
  const idx = [];
  for (let k = 0; k < N; k++) { const a = k * 2, b = a + 2; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  // face up whichever way the lateral axis points
  const e1 = new THREE.Vector3(pos[6] - pos[0], pos[7] - pos[1], pos[8] - pos[2]), e2 = new THREE.Vector3(pos[3] - pos[0], pos[4] - pos[1], pos[5] - pos[2]);
  if (e1.cross(e2).y < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const m = new THREE.MeshBasicMaterial({
    alphaMap: chevronCoverage(anisotropy), vertexColors: true, transparent: true, opacity, depthWrite: false, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'racingLine';
  mesh.layers.set(layer);
  mesh.renderOrder = 2;                 // under the car's contact shadow (3): the car darkens it
  mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.frustumCulled = false;           // one mesh round the whole lap
  mesh.visible = false;
  return mesh;
}

// Coverage of one tile, as a grey data texture for the alpha map (it reads the green channel): a
// soft base stripe, so the line still reads where the chevrons are too small to see, and a
// brighter chevron pointing to +v (the way round), both fading at the ribbon's sides. Stored as
// plain coverage, so the mipmaps average it correctly (a canvas would darken the edges).
function chevronCoverage(anisotropy) {
  const W = 32, H = 64, SS = 4, data = new Uint8Array(W * H * 4);
  const BASE = 0.34, T1 = 0.30, THICK = 0.36, SWEEP = 0.62;   // chevron band, in tile lengths
  const sstep = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let cov = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const u = (x + (i + 0.5) / SS) / W, t = (y + (j + 0.5) / SS) / H;
      const side = sstep(0, 0.16, u) * sstep(1, 0.84, u);
      const a = t + SWEEP * Math.abs(u - 0.5) - T1, f = a - Math.floor(a);
      const chev = f < THICK ? 1 : 0;
      cov += side * (chev + BASE * (1 - chev));
    }
    const o = (y * W + x) * 4, g = Math.round(255 * cov / (SS * SS));
    data[o] = data[o + 1] = data[o + 2] = g; data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = anisotropy;
  t.needsUpdate = true;
  return t;
}
