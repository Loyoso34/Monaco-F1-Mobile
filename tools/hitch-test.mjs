// Frame-time spike audit: what the game does on the main thread, frame by frame, from the Drive
// tap through complete laps (tunnel entry and exit included) and repeated race starts. WebGL is
// instrumented before the page loads, so every shader program compiled, every GL shader compile /
// link (and the time the main thread waits on it), every texture / buffer upload and render-target
// allocation is attributed to the frame it happened in; long tasks and the JS heap are recorded
// too. A smooth game compiles and uploads nothing once it is driving.
//   node tools/hitch-test.mjs <outdir> [laps=1] [cam=cockpit]
// env: PORT, Q (tier, default high), W / H (viewport, default 956 x 440), BASE_URL, AUDIO=0,
//      START=<corner id> (after the Drive tap, put the car on the racing line 25 m before that
//      corner at its speed - e.g. START=portier for the first entry into the tunnel), DIST=<m>
//      (distance to drive instead of the laps)
// Output: <outdir>/hitch-<q>-<cam>.json (every frame) and a summary on stdout.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

const out = process.argv[2] || '.';
const laps = +(process.argv[3] || 1);
const cam = process.argv[4] || 'cockpit';
const Q = process.env.Q || 'high';
fs.mkdirSync(out, { recursive: true });
const PORT = +(process.env.PORT || 8790);
let srv = null;
if (!process.env.BASE_URL) { srv = spawn(process.execPath, [path.join(path.dirname(new URL(import.meta.url).pathname), 'serve.mjs'), String(PORT)], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 400)); }
const BASE = process.env.BASE_URL || `http://localhost:${PORT}/`;
const W = +(process.env.W || 956), H = +(process.env.H || 440);

// ---- in-page instrumentation (runs before any page script) ----
const INIT = () => {
  const P = window.__hp = { rec: false, phase: '', frames: [], longtasks: [], gl: {}, compiled: [] };
  const kinds = {
    compileShader: 'compile', linkProgram: 'link', getProgramParameter: 'progq', getShaderParameter: 'shq',
    // the first queries on a new program wait for its compile / link to finish
    getUniformLocation: 'progq', getActiveUniform: 'progq', getAttribLocation: 'progq', getActiveAttrib: 'progq', getUniformBlockIndex: 'progq',
    texImage2D: 'tex', texSubImage2D: 'texsub', texStorage2D: 'texstore', texImage3D: 'tex3d', texSubImage3D: 'tex3dsub',
    generateMipmap: 'mip', bufferData: 'buf', bufferSubData: 'bufsub',
    renderbufferStorage: 'rbo', renderbufferStorageMultisample: 'rbo', createFramebuffer: 'fbo', readPixels: 'read',
  };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue;
    const proto = C.prototype;
    for (const [name, k] of Object.entries(kinds)) {
      const orig = proto[name]; if (!orig) continue;
      proto[name] = function () {
        const t0 = performance.now();
        const r = orig.apply(this, arguments);
        const g = P.gl, dt = performance.now() - t0;
        g[k] = (g[k] || 0) + 1; g[k + 'Ms'] = (g[k + 'Ms'] || 0) + dt;
        return r;
      };
    }
  }
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) P.longtasks.push([+e.startTime.toFixed(1), +e.duration.toFixed(1), P.phase]); }).observe({ entryTypes: ['longtask'] }); } catch (e) { /* not supported */ }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((ts) => {
    // only the game's own frame loop is measured
    if (!P.rec || !String(cb).includes('frame(app)')) return cb(ts);
    const g0 = Object.assign({}, P.gl), n0 = P.sample ? P.progCount() : 0, t0 = performance.now();
    cb(ts);
    const t1 = performance.now();
    const d = {};
    for (const k in P.gl) { const v = P.gl[k] - (g0[k] || 0); if (v) d[k] = k.endsWith('Ms') ? +v.toFixed(2) : v; }
    const row = { ts: +ts.toFixed(1), js: +(t1 - t0).toFixed(1), ph: P.phase, gl: d };
    if (P.sample) {
      Object.assign(row, P.sample());
      if (row.prog > n0) row.newProg = P.newPrograms(n0);
    }
    P.frames.push(row);
  });
};

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
const ctx = await browser.newContext({ ...devices['iPhone 15 Pro Max'], viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: 'en-US' });
const page = await ctx.newPage();
await page.addInitScript(INIT);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const cdp = await ctx.newCDPSession(page);
const tap = async (sel) => {
  const bb = await page.locator(sel).boundingBox();
  const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
const tLoad0 = Date.now();
await page.goto(`${BASE}?q=${Q}&cam=${cam}${process.env.AUDIO === '0' ? '&noaudio=1' : ''}`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
const loadS = (Date.now() - tLoad0) / 1000;
// per-frame sample of the game state
await page.evaluate(() => {
  const P = window.__hp, a = window.__app, T = a.track, info = a.renderer.info;
  P.progCount = () => info.programs.length;
  P.newPrograms = (n0) => info.programs.slice(n0).map((p) => `${p.name}${p.cacheKey.includes('srgb-linear') ? ' [RT]' : ''}`);
  let lastS = a.veh.s; P.dist = 0;
  P.sample = () => {
    const ds = T.deltaS(lastS, a.veh.s); lastS = a.veh.s;
    if (a.state === 'driving' && Math.abs(ds) < 60) P.dist += ds;
    return {
      st: a.state, s: +a.veh.s.toFixed(1), kmh: Math.round(a.veh.speed * 3.6), dl: +a.daylight.toFixed(2),
      prog: info.programs.length, tex: info.memory.textures, geo: info.memory.geometries, calls: info.render.calls,
      heap: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null, dist: Math.round(P.dist),
    };
  };
});
const progAtReady = await page.evaluate(() => window.__app.renderer.info.programs.length);
const loadParts = await page.evaluate(() => ({ warmup: window.__app.warmup || null, audioPrepMs: window.__app.audioPrepMs ?? null }));
const setPhase = (ph) => page.evaluate((ph) => { window.__hp.phase = ph; window.__hp.rec = true; }, ph);
const frames = () => page.evaluate(() => window.__hp.frames.length);
const waitFrames = async (n) => { const f0 = await frames(); while ((await frames()) < f0 + n) await page.waitForTimeout(250); };

// 1) the menu (cinematic) once the loading screen has gone
await page.waitForFunction(() => window.__app.state === 'menu' && !document.getElementById('loading').classList.contains('on'), null, { timeout: 60000 });
await setPhase('menu');
await waitFrames(40);
// 2) the Drive tap, then the test driver takes the car round
await setPhase('start');
await tap('#btnDrive');
await page.evaluate(() => { const a = window.__app; a.__autoOverride = true; });
await waitFrames(90);
if (process.env.START) {
  await page.evaluate((id) => {
    const a = window.__app, T = a.track, s0 = T.wrapS(T.corners.find(c => c.id === id).s - 25), k = T.idxOfS(s0);
    a.veh.reset(s0, a.auto.line.d[k], { speed: a.auto.line.vmax[k] * 0.95 }); a.timing.teleport(a.veh.s); a.lightS = null;
  }, process.env.START);
}
await setPhase('lap');
const L = await page.evaluate(() => window.__app.track.L);
const tunnel = await page.evaluate(() => window.__app.track.tunnelS);
const target = process.env.DIST ? +process.env.DIST : laps * L + 250, tLap0 = Date.now(), maxMin = +(process.env.MAXMIN || 120);
for (;;) {
  const d = await page.evaluate(() => window.__hp.dist);
  if (d >= target) break;
  if (Date.now() - tLap0 > maxMin * 60000) { errors.push(`lap not completed in ${maxMin} min (${d} m)`); break; }
  await page.waitForTimeout(2000);
}
// 3) restart from the pause menu, then back to the menu and Drive again (repeated starts)
await setPhase('pause'); await tap('#btnPause'); await waitFrames(10);
await setPhase('restart'); await tap('#btnRestart'); await waitFrames(90);
await setPhase('pause2'); await tap('#btnPause'); await waitFrames(6);
await setPhase('menu2'); await tap('#btnMenu'); await waitFrames(30);
await setPhase('start2'); await tap('#btnDrive');
await page.evaluate(() => { window.__app.__autoOverride = true; });
await waitFrames(90);
await page.evaluate(() => { window.__hp.rec = false; });
const res = await page.evaluate(() => ({ frames: window.__hp.frames, longtasks: window.__hp.longtasks }));
await browser.close(); if (srv) srv.kill();

// ---- summary ----
const F = res.frames;
for (let i = 1; i < F.length; i++) F[i].dt = +(F[i].ts - F[i - 1].ts).toFixed(1);
const pct = (a, p) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const near = (s, a, lo, hi) => { let d = s - a; while (d > L / 2) d -= L; while (d < -L / 2) d += L; return d >= lo && d <= hi; };
const groups = {
  'menu (cinematic)': F.filter(f => f.ph === 'menu' || f.ph === 'menu2'),
  'Drive tap: first 90 frames': F.filter(f => f.ph === 'start'),
  'lap(s), all frames': F.filter(f => f.ph === 'lap'),
  'tunnel entry (-150 m .. +100 m)': F.filter(f => f.ph === 'lap' && near(f.s, tunnel[0], -150, 100)),
  'tunnel exit (-100 m .. +150 m)': F.filter(f => f.ph === 'lap' && near(f.s, tunnel[1], -100, 150)),
  'restart (pause -> Restart)': F.filter(f => f.ph === 'restart'),
  'second Drive from the menu': F.filter(f => f.ph === 'start2'),
};
const sum = (a, k) => a.reduce((x, f) => x + ((f.gl && f.gl[k]) || 0), 0);
const summary = { tier: Q, cam, viewport: `${W}x${H}`, loadS, loadParts, progAtReady, progAtEnd: F.length ? F[F.length - 1].prog : null, errors, groups: {} };
const lines = [];
for (const [name, g] of Object.entries(groups)) {
  const js = g.map(f => f.js), dts = g.filter(f => f.dt).map(f => f.dt);
  const newProg = g.flatMap(f => f.newProg || []);
  const r = {
    frames: g.length, jsP50: pct(js, 0.5), jsP95: pct(js, 0.95), jsMax: Math.max(0, ...js),
    intervalP50: pct(dts, 0.5), intervalMax: Math.max(0, ...dts),
    programs: newProg.length, link: sum(g, 'link'), linkMs: +(sum(g, 'linkMs') + sum(g, 'progqMs') + sum(g, 'compileMs')).toFixed(1),
    texUploads: sum(g, 'tex') + sum(g, 'texstore') + sum(g, 'texsub'), texMs: +(sum(g, 'texMs') + sum(g, 'texstoreMs') + sum(g, 'texsubMs') + sum(g, 'mipMs')).toFixed(1),
    bufUploads: sum(g, 'buf'), rbo: sum(g, 'rbo'),
    worst: g.slice().sort((a, b) => b.js - a.js).slice(0, 3).map(f => ({ s: f.s, js: f.js, prog: (f.newProg || []).length })),
  };
  summary.groups[name] = r;
  lines.push(`${name.padEnd(34)} ${String(r.frames).padStart(5)} fr | main thread p50 ${r.jsP50} ms, p95 ${r.jsP95}, max ${r.jsMax} | ${r.programs} shader programs compiled (${r.link} links, ${r.linkMs} ms blocked) | ${r.texUploads} texture uploads (${r.texMs} ms), ${r.bufUploads} buffer uploads, ${r.rbo} renderbuffers`);
}
const compiledAt = F.filter(f => f.newProg).map(f => ({ ph: f.ph, s: f.s, dl: f.dl, n: f.newProg.length, js: f.js, names: [...new Set(f.newProg)].slice(0, 8) }));
summary.compiledAt = compiledAt;
summary.longtasks = res.longtasks;
const heap = F.map(f => f.heap).filter(h => h != null);
summary.heap = heap.length ? { min: Math.min(...heap), max: Math.max(...heap), end: heap[heap.length - 1] } : null;
fs.writeFileSync(path.join(out, `hitch-${Q}-${cam}.json`), JSON.stringify({ summary, frames: F }, null, 0));
console.log(`tier ${Q}, ${cam}, ${W}x${H}: ready in ${loadS.toFixed(1)} s with ${progAtReady} shader programs; ${summary.progAtEnd} at the end${loadParts.warmup ? ` (warm-up ${loadParts.warmup.ms} ms: ${loadParts.warmup.programs} programs; audio graph ${loadParts.audioPrepMs} ms)` : ''}`);
for (const l of lines) console.log(l);
console.log(`frames that compiled shaders: ${compiledAt.length}`);
for (const c of compiledAt.slice(0, 40)) console.log(`  [${c.ph}] s=${c.s} daylight ${c.dl}: ${c.n} programs, main thread ${c.js} ms — ${c.names.join(', ')}`);
console.log(`long tasks: ${res.longtasks.length}${res.longtasks.length ? ', longest ' + Math.max(...res.longtasks.map(l => l[1])) + ' ms' : ''}; JS heap ${summary.heap ? `${summary.heap.min}-${summary.heap.max} MB` : 'n/a'}`);
if (errors.length) console.log('page errors:', errors.slice(0, 5));
