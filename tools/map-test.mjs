// Track map test (Chromium + SwiftShader, landscape phone size):
//   node tools/map-test.mjs [outdir]          (exit code 1 on failure)
// * the car's marker sits on the drawn road all round the lap: for points every 97 m the marker's
//   centre is compared with the road's point there, mapped through the SVG's own screen transform
// * no ghost marker on the out lap; on the first lap the test driver's lap (js/refdriver.js) is
//   the reference, so its ghost marker shows at once; after the player's own lap, on the next lap
// * Settings -> On screen -> Track map: off hides the map (and the messages move back to the
//   right), the choice is kept across a reload, on shows it again
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const out = process.argv[2] || '.';
fs.mkdirSync(out, { recursive: true });
const PORT = +(process.env.PORT || 8798);
const base = process.env.BASE_URL || `http://localhost:${PORT}/`;
let srv = null;
if (!process.env.BASE_URL) { srv = spawn(process.execPath, [path.join(path.dirname(new URL(import.meta.url).pathname), 'serve.mjs'), String(PORT)], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 400)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'en-US' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
let pass = 0, fail = 0;
const check = (name, ok, info = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`); ok ? pass++ : fail++; };
const ev = (f, a) => page.evaluate(f, a);
const url = base + '?start=drive&noaudio=1&gfx=low';
const mapChip = '#chipsShow [data-k="map"]';
const openSettings = async () => { await page.keyboard.press('KeyP'); await page.waitForTimeout(300); await page.tap('#btnPauseSettings'); await page.waitForTimeout(300); };
try {
  await page.goto(url);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
  await page.waitForTimeout(500);
  check('the map is on by default, the messages kept to its left', await ev(() => !document.getElementById('map').hidden && document.getElementById('hud').classList.contains('withMap')));
  const res = await ev(async () => {
    const a = window.__app, T = a.track, map = a.trackMap, el = document.getElementById('map');
    const svg = el.querySelector('svg'), pt = svg.createSVGPoint();
    const rows = [];
    for (let s = 5; s < T.L; s += 97) {
      a.veh.reset(s, 0, { keepDamage: false });
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const car = el.querySelector('i.car'), r = car.getBoundingClientRect();
      const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
      const p = T.pointAt(a.veh.s, a.veh.d);
      const [u, v] = map._uv(p.x, p.z);
      pt.x = u - map.o[0]; pt.y = v - map.o[1];
      const q = pt.matrixTransform(svg.getScreenCTM());
      rows.push({ s: Math.round(s), err: Math.hypot(q.x - cx, q.y - cy), hidden: car.hidden });
    }
    return rows;
  });
  const worst = res.reduce((m, r) => Math.max(m, r.err), 0);
  check('the car marker sits on the drawn road all round the lap', worst < 0.8 && res.every(r => !r.hidden), `${res.length} points, worst ${worst.toFixed(2)} px`);
  check('no ghost marker on the out lap', await ev(() => document.querySelector('#map i.ghost').hidden));
  await page.waitForFunction(() => !!window.__app.timing.driver, null, { timeout: 60000 });
  await ev(() => { const a = window.__app; a.timing.clearBest(); a.__autoOverride = true; });
  await ev(() => { const a = window.__app, s = a.track.wrapS(a.track.L - 120); a.veh.reset(s, a.auto.line.d[a.track.idxOfS(s)], { keepDamage: false, speed: 40 }); a.timing.reset(); a.timing.teleport(a.veh.s); });
  await page.waitForFunction(() => window.__app.timing.lapNo >= 1, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  const g1 = await ev(() => ({ hidden: document.querySelector('#map i.ghost').hidden, driver: window.__app.timing.refIsDriver(), target: document.querySelector('#times .best').classList.contains('target'), best: document.getElementById('tBest').textContent }));
  check('first lap: the test driver\'s ghost marker shows, its time the target', !g1.hidden && g1.driver && g1.target && g1.best === '1:19.796', JSON.stringify(g1));
  await page.waitForFunction(() => window.__app.timing.lapNo >= 2, null, { timeout: 600000 });
  await page.waitForTimeout(1500);
  const g = await ev(() => ({ hidden: document.querySelector('#map i.ghost').hidden, ghost3d: window.__app.ghost.root.visible }));
  const own = await ev(() => ({ driver: window.__app.timing.refIsDriver(), valid: !!window.__app.timing.lastTrace, lbl: document.querySelector('#times .best .lbl').textContent }));
  check('the next lap: the ghost marker shows the player\'s own lap, BEST back in its row', !g.hidden && !own.driver && own.valid && own.lbl === 'BEST', JSON.stringify({ ...g, ...own }));
  await page.screenshot({ path: `${out}/map_ghost.png` });
  await ev(() => { window.__app.__autoOverride = false; });
  await openSettings();
  await page.tap(mapChip); await page.waitForTimeout(200);
  const off = await ev((sel) => ({ hidden: document.getElementById('map').hidden, display: getComputedStyle(document.getElementById('map')).display, withMap: document.getElementById('hud').classList.contains('withMap'), pressed: document.querySelector(sel).getAttribute('aria-pressed') }), mapChip);
  check('Track map off hides the map, the messages move back to the right', off.hidden && off.display === 'none' && !off.withMap && off.pressed === 'false', JSON.stringify(off));
  await page.goto(url);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
  check('Track map off is kept across a reload', await ev(() => document.getElementById('map').hidden && !document.getElementById('hud').classList.contains('withMap')));
  await openSettings();
  check('the Track map chip reads off after the reload', await ev((sel) => document.querySelector(sel).getAttribute('aria-pressed') === 'false' && !document.querySelector(sel).classList.contains('on'), mapChip));
  await page.tap(mapChip); await page.waitForTimeout(200);
  check('Track map on shows it again', await ev(() => !document.getElementById('map').hidden && document.getElementById('hud').classList.contains('withMap')));
} catch (e) { check('test ran to the end', false, e.message.split('\n')[0]); }
check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(`\n${pass} passed, ${fail} failed`);
await browser.close(); if (srv) srv.kill();
process.exit(fail ? 1 : 0);
