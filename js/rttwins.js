// Twin materials for the render-target passes (the rear-view mirrors, the car's reflection cube).
//
// three.js keeps one current program per material. A material drawn on screen (tone-mapped sRGB)
// and into a render target (linear, no tone mapping) switches between two programs, and every
// switch re-derives the program's parameters from scratch (a ~130-field object and a long cache
// key, then the uniform list): about 100 materials did it twice every frame - ~3 ms of main-thread
// time and ~0.4 MB of garbage per frame, plus ~1.4 ms in the garbage collector (measured,
// tools/hitch-test.mjs and a CPU profile). In the render-target passes each object now draws
// with a twin of its material - a clone sharing its textures, shader hooks, uniforms and program
// cache key, so it uses the very program compiled for the original's render-target variant -
// and every material object stays in one configuration. Twins follow their originals: the
// properties that change while driving are copied before each pass, and a material that changes
// configuration (needsUpdate) is cloned again.
import * as THREE from 'three';

const LIVE = ['visible', 'opacity', 'emissiveIntensity', 'envMapIntensity', 'roughness', 'metalness', 'envMap', 'map', 'emissiveMap'];
const LIVE_COLORS = ['color', 'emissive'];

export class RTTwins {
  constructor(scene) {
    this.scene = scene;
    this.twins = new WeakMap();
    this.arrays = new WeakMap();
    this.lists = new Map(); this.sig = -1;
    this.saved = []; this.cur = null; this.pass = 0;
  }

  twin(m) {
    let t = this.twins.get(m);
    if (t && t.__srcVersion !== m.version) t = null;          // the original changed configuration
    if (!t) {
      // clone without deep-copying userData (JSON) or a shader's uniforms (which would clone its
      // textures into new GPU textures): both are shared with the original
      const ud = m.userData, un = m.isShaderMaterial ? m.uniforms : null;
      m.userData = {}; if (un) m.uniforms = {};
      try { t = m.clone(); } finally { m.userData = ud; if (un) m.uniforms = un; }
      t.userData = ud;
      if (un) t.uniforms = un;
      // copy() resets a built-in material's defines (MeshStandardMaterial: { STANDARD }), losing
      // what the shader hooks added (CAR_SUN, SUN_STATIC_SHADOW...): share the original's
      t.defines = m.defines;
      t.onBeforeCompile = m.onBeforeCompile;
      t.customProgramCacheKey = m.customProgramCacheKey;      // the same key: the same program
      t.__srcVersion = m.version;
      this.twins.set(m, t);
    }
    if (t.__pass !== this.pass) {
      t.__pass = this.pass;
      for (let i = 0; i < LIVE.length; i++) { const k = LIVE[i]; if (k in m && t[k] !== m[k]) t[k] = m[k]; }
      for (let i = 0; i < LIVE_COLORS.length; i++) { const c = m[LIVE_COLORS[i]]; if (c && c.isColor && !t[LIVE_COLORS[i]].equals(c)) t[LIVE_COLORS[i]].copy(c); }
    }
    return t;
  }
  twinArray(arr) {
    let t = this.arrays.get(arr);
    if (!t) { t = arr.slice(); this.arrays.set(arr, t); }
    for (let i = 0; i < arr.length; i++) t[i] = this.twin(arr[i]);
    return t;
  }

  // the drawables a pass can see (rebuilt when the scene's top level changes: debris, detached parts)
  list(layers) {
    const sig = this.scene.children.length;
    if (sig !== this.sig) { this.lists.clear(); this.sig = sig; }
    let l = this.lists.get(layers.mask);
    if (!l) {
      l = [];
      this.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material && o.layers.test(layers)) l.push(o); });
      this.lists.set(layers.mask, l);
    }
    return l;
  }

  // swap the twins in for a pass seen through `layers`; end() swaps the originals back
  begin(layers) {
    this.pass++;
    const l = this.list(layers), s = this.saved;
    s.length = l.length;
    for (let i = 0; i < l.length; i++) {
      const o = l[i], m = o.material;
      s[i] = m;
      o.material = Array.isArray(m) ? this.twinArray(m) : this.twin(m);
    }
    this.cur = l;
  }
  end() {
    const l = this.cur, s = this.saved;
    if (!l) return;
    for (let i = 0; i < l.length; i++) l[i].material = s[i];
    this.cur = null;
  }
}
