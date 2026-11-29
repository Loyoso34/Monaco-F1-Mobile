// Shader and GPU-resource warm-up, run while the loading screen is up.
//
// three.js compiles a material's shader program the first time it draws it in a new configuration,
// and uploads a geometry or a texture the first time it draws it. Safari compiles shaders in its
// GPU process and the main thread waits for the result: one new program can hold a frame for
// 50-500 ms, a batch of them freezes the game for seconds. The game draws its materials in four
// configurations:
//   * on screen (tone-mapped sRGB): what the driver's camera can see (render layers 0, 1, 3);
//   * into the rear-view mirrors' render targets (linear HDR, layer 0, sun and sky lights);
//   * into the car's reflection cube (linear HDR, the reflection layer: a camera that does not
//     see the lights, so a different lighting configuration again);
//   * into the car's shadow map (depth materials).
// Each is compiled here for exactly the objects that pass can draw, including the ones that only
// appear later (the tunnel, far districts, building detail shown near the camera, debris), and
// one draw of the whole scene into a few pixels uploads every geometry and texture. While driving
// nothing is compiled or uploaded any more (tools/hitch-test.mjs checks it frame by frame).
import * as THREE from 'three';

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

export async function warmUp(app, onProgress = () => {}) {
  const { renderer: r, scene, camera, mirrors, carEnv, fx, M } = app;
  const t0 = performance.now(), prog0 = r.info.programs.length;
  const REFLECT = M.carenv.REFLECT_LAYER;
  // the car's live environment first (after a tier change it is re-primed): its materials are
  // then compiled with the environment they will use
  if (carEnv.q && !carEnv.primed) { const p = app.car.root.position; carEnv.update(new THREE.Vector3(p.x, p.y + 0.9, p.z)); }
  // effects that enter the scene only when they happen (debris fragments)
  const extras = fx.warmObjects ? fx.warmObjects() : [];
  for (const o of extras) scene.add(o);
  scene.updateMatrixWorld(true);
  const drawables = [];
  scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) drawables.push(o); });
  // three.js compiles what scene.traverse() reaches: a stand-in 'scene' that reaches only the
  // objects a pass can draw (the lights still come from the real scene, as in that pass)
  const subset = (layers) => {
    const list = drawables.filter((o) => o.layers.test(layers));
    const g = new THREE.Object3D();
    g.traverse = (cb) => { for (const o of list) cb(o); };
    g.traverseVisible = () => {};
    return g;
  };
  const compile = async (sub, cam, target) => {
    const prev = r.getRenderTarget();
    r.setRenderTarget(target);
    let p;
    try { p = r.compileAsync ? r.compileAsync(sub, cam, scene) : (r.compile(sub, cam, scene), null); } finally { r.setRenderTarget(prev); }
    if (p) await p;
  };
  // (any render target gives the render-target variants - linear output, no tone mapping; an
  // 8-bit one can be bound on every GPU)
  const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true });
  const mirrorCam = camera.clone(); mirrorCam.layers.set(0);
  const cubeCam = camera.clone(); cubeCam.layers.set(REFLECT);
  // 1) shader programs, pass by pass (parallel compilation where the browser offers it)
  await compile(subset(camera.layers), camera, null); onProgress(0.35); await nextFrame();
  // the render-target passes draw through twin materials (js/rttwins.js): compiled as twins
  const tw = app.rtTwins;
  const rtCompile = async (cam) => {
    const sub = subset(cam.layers);
    if (tw) tw.begin(cam.layers);
    try { await compile(sub, cam, rt); } finally { if (tw) tw.end(); }
  };
  await rtCompile(mirrorCam); onProgress(0.6); await nextFrame();
  if (carEnv.q) await rtCompile(cubeCam);                                  // (Low has no live cube)
  // the car's shadow map: three.js draws every shadow caster with one shared depth material whose
  // texture and side it changes caster by caster without telling the program cache, so the depth
  // variant it builds depends on the order the casters come in, and a different order while
  // driving can call for one that was never built. Every variant the casters can produce (with or
  // without a texture, each side, plain or instanced, per vertex layout) is compiled here with
  // stand-in depth materials (programs are shared by key; the stand-ins are never disposed, which
  // would delete the programs again)
  if (r.shadowMap.enabled) {
    // each re-derivation happens for the caster being drawn, with its own texture and side: the
    // possible variants are the casters' own combinations (shadow side = the opposite face)
    const SHADOW_SIDE = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
    const combos = new Map();
    for (const o of drawables) {
      if (!o.castShadow || !o.isMesh || !o.layers.test(camera.layers)) continue;
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!mat || (mat.alphaTest > 0 && (mat.map || mat.alphaMap))) continue;   // own depth material: built by the shadow pass below
        const side = mat.shadowSide ?? SHADOW_SIDE[mat.side];
        const k = `${o.isInstancedMesh ? (o.instanceColor ? 'Ic' : 'I') : 'M'}|${mat.map ? mat.map.channel : '-'}|${side}|${Object.keys(o.geometry.attributes).sort().join(',')}`;
        if (!combos.has(k)) combos.set(k, { o, map: mat.map || null, side });
      }
    }
    const list = [];
    for (const { o, map, side } of combos.values()) {
      const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, side });
      const t = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, m, 1) : new THREE.Mesh(o.geometry, m);
      if (o.isInstancedMesh && o.instanceColor) t.instanceColor = o.instanceColor;
      list.push(t);
    }
    const g = new THREE.Object3D(); g.traverse = (cb) => { for (const o of list) cb(o); }; g.traverseVisible = () => {};
    // the shadow pass draws without a scene (no fog) under the main view's light configuration:
    // a scene with lights of the same kinds (the program key counts lights, not their values)
    const ds = new THREE.Scene();
    scene.traverseVisible((l) => {
      if (!l.isLight || !l.layers.test(camera.layers)) return;
      const c = l.isDirectionalLight ? new THREE.DirectionalLight() : l.isHemisphereLight ? new THREE.HemisphereLight()
        : l.isPointLight ? new THREE.PointLight() : l.isSpotLight ? new THREE.SpotLight() : l.isAmbientLight ? new THREE.AmbientLight() : null;
      if (c) { c.castShadow = l.castShadow; ds.add(c); }
    });
    const prev = r.getRenderTarget();
    r.setRenderTarget(rt);
    let p;
    try { p = r.compileAsync ? r.compileAsync(g, camera, ds) : (r.compile(g, camera, ds), null); } finally { r.setRenderTarget(prev); }
    if (p) await p;
  }
  // a program's uniform and attribute locations are fetched on its first draw - hundreds of
  // synchronous queries for a new set of programs (Safari sends each to its GPU process): fetched
  // now for every program, including those that are only compiled here and first drawn later
  for (const p of r.info.programs) { p.getUniforms(); p.getAttributes(); }
  onProgress(0.75); await nextFrame();

  // 2) one draw of everything (nothing hidden, nothing culled) into a few pixels: uploads every
  //    geometry and texture (uploads are per resource: one pass is enough) and renders the
  //    car's shadow map once (its depth programs)
  const saved = [];
  scene.traverse((o) => { saved.push(o, o.visible, o.frustumCulled); o.visible = true; o.frustumCulled = false; });
  // each object draws only its first triangle (one instance): the whole buffers are uploaded and
  // every texture bound all the same, without the vertex work of the whole city
  const ranges = new Map(), counts = [];
  for (const o of drawables) {
    const g = o.geometry;
    if (g && !ranges.has(g)) { ranges.set(g, g.drawRange.count); g.drawRange.count = 3; }
    if (o.isInstancedMesh) { counts.push(o, o.count); o.count = Math.min(1, o.count); }
  }
  const prevTarget = r.getRenderTarget(), prevAuto = r.shadowMap.autoUpdate, prevScissor = r.getScissorTest();
  const vp = r.getViewport(new THREE.Vector4()), sc = r.getScissor(new THREE.Vector4());
  try {
    r.setRenderTarget(null);
    r.setViewport(0, 0, 2, 2); r.setScissor(0, 0, 2, 2); r.setScissorTest(true);
    r.shadowMap.autoUpdate = true; r.shadowMap.needsUpdate = true;
    r.render(scene, camera);
    r.shadowMap.autoUpdate = false;
    // the mirrors' own targets (framebuffers allocated now, not on the first frame of driving)
    for (const m of mirrors.list) { r.setRenderTarget(m.rt); r.clear(); }
  } finally {
    for (let i = 0; i < saved.length; i += 3) { saved[i].visible = saved[i + 1]; saved[i].frustumCulled = saved[i + 2]; }
    for (const [g, c] of ranges) g.drawRange.count = c;
    for (let i = 0; i < counts.length; i += 2) counts[i].count = counts[i + 1];
    r.setRenderTarget(prevTarget);
    r.setViewport(vp); r.setScissor(sc); r.setScissorTest(prevScissor);
    r.shadowMap.autoUpdate = prevAuto; r.shadowMap.needsUpdate = false;   // (the next frame re-renders the sun's map)
    for (const o of extras) scene.remove(o);
    rt.dispose();
  }
  onProgress(1);
  const res = { ms: Math.round(performance.now() - t0), programs: r.info.programs.length - prog0, total: r.info.programs.length, drawables: drawables.length };
  app.warmup = res;
  return res;
}
