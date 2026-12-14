// Keyboard acceptance test (desktop / tablet keyboard), Chromium + SwiftShader:
//   node tools/keys-test.mjs                 (exit code 1 on failure)
//   BASE_URL=https://loyoso34.github.io/Monaco-F1-Mobile/ node tools/keys-test.mjs
// * Settings is modal: over the menu or the pause screen, Escape and P close it (back to the
//   screen underneath) and the game keys F (flying lap), R (reset) and C (camera) do nothing -
//   F used to start driving with Settings still open over the car
// * Escape / P on the pause screen resume; a key held down (auto-repeat) acts once
// * a Settings slider that kept the focus does not move when the arrow keys then steer the car
// * F on the pause screen and on the crash screen start a flying lap
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import { spawn } from 'child_process';
import path from 'path';
const PORT = +(process.env.PORT || 8797);
const base = process.env.BASE_URL || `http://localhost:${PORT}/`;
let srv = null;
if (!process.env.BASE_URL) { srv = spawn(process.execPath, [path.join(path.dirname(new URL(import.meta.url).pathname), 'serve.mjs'), String(PORT)], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 400)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 852, height: 393 }, locale: 'en-US' });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto(base + '?noaudio=1&q=low');
await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
await page.waitForTimeout(2500);
let pass = 0, fail = 0;
const check = (name, ok, info = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`); ok ? pass++ : fail++; };
const st = () => page.evaluate(() => {
  const a = window.__app, on = (id) => document.getElementById(id).classList.contains('on');
  return { st: a.state, settings: on('settings'), pause: on('pause'), crash: on('crash'), menu: on('menu'), cam: a.rig.mode, s: +a.veh.s.toFixed(1), en: a.controls.enabled };
});
const key = async (k) => { await page.keyboard.press(k); await page.waitForTimeout(350); };
const tap = async (sel) => { await page.click(sel, { timeout: 5000 }); await page.waitForTimeout(400); };
// a key held down: one keydown, then auto-repeats
const hold = (code, repeats) => page.evaluate(([code, n]) => {
  const ev = (rep) => new KeyboardEvent('keydown', { code, key: code.slice(-1).toLowerCase(), repeat: rep, bubbles: true });
  window.dispatchEvent(ev(false)); for (let i = 0; i < n; i++) window.dispatchEvent(ev(true));
  window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
}, [code, repeats]);
const run = async () => {
  // Settings over the menu
  await tap('#btnSettings');
  let s = await st();
  const cam0 = s.cam;
  for (const k of ['KeyF', 'KeyR', 'KeyC']) await key(k);
  s = await st(); check('Settings over the menu: F, R and C do nothing', s.settings && s.st === 'menu' && s.cam === cam0, JSON.stringify(s));
  await key('Escape'); s = await st(); check('Settings over the menu: Escape closes it, the menu stays', !s.settings && s.st === 'menu' && s.menu, JSON.stringify(s));
  if (s.settings) return;
  await tap('#btnSettings'); await key('KeyP'); s = await st(); check('Settings over the menu: P closes it', !s.settings && s.st === 'menu', JSON.stringify(s));
  if (s.settings) return;
  // Settings over the pause screen
  await tap('#btnDrive'); await page.waitForTimeout(1200);
  await key('KeyP'); s = await st(); check('P pauses', s.st === 'paused' && s.pause, JSON.stringify(s));
  await tap('#btnPauseSettings');
  const b = await st();
  for (const k of ['KeyF', 'KeyR', 'KeyC']) await key(k);
  s = await st(); check('Settings over the pause screen: F, R and C do nothing (F used to start driving under Settings)', s.settings && s.st === 'paused' && s.cam === b.cam && s.s === b.s && !s.en, JSON.stringify(s));
  await key('Escape'); s = await st(); check('Settings over the pause screen: Escape goes back to the pause screen', !s.settings && s.st === 'paused' && s.pause, JSON.stringify(s));
  if (s.settings) return;
  await key('Escape'); s = await st(); check('Escape on the pause screen resumes', s.st === 'driving' && !s.pause && s.en, JSON.stringify(s));
  await key('KeyP'); await tap('#btnPauseSettings'); await key('KeyP');
  s = await st(); check('Settings over the pause screen: P goes back to the pause screen', !s.settings && s.st === 'paused' && s.pause, JSON.stringify(s));
  if (s.settings) return;
  // a focused slider, then steering with the arrow keys
  await tap('#btnPauseSettings');
  await page.click('#sSteer', { position: { x: 30, y: 8 } }); await page.waitForTimeout(300);
  const v0 = await page.evaluate(() => document.getElementById('sSteer').value);
  await tap('#btnSettingsBack'); await tap('#btnResume');
  for (const k of ['ArrowLeft', 'ArrowRight']) { await page.keyboard.down(k); await page.waitForTimeout(700); await page.keyboard.up(k); }
  const v1 = await page.evaluate(() => ({ v: document.getElementById('sSteer').value, stored: JSON.parse(localStorage.getItem('monacoTT.settings.v1') || '{}').steerSens }));
  check('a slider used before Done does not move when the arrow keys steer', v1.v === v0 && +v1.stored === +v0, `${v0} -> ${v1.v} (saved ${v1.stored})`);
  await key('KeyP'); await tap('#btnPauseSettings');
  await page.click('#sSteer', { position: { x: 60, y: 8 } }); await page.waitForTimeout(300);
  const w0 = await page.evaluate(() => document.getElementById('sSteer').value);
  await key('Escape'); await key('Escape');
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(700); await page.keyboard.up('ArrowRight');
  const w1 = await page.evaluate(() => document.getElementById('sSteer').value);
  check('a slider used before Escape does not move when the arrow keys steer', w0 === w1, `${w0} -> ${w1}`);
  // held keys
  s = await st(); await hold('KeyP', 7); await page.waitForTimeout(300);
  const s2 = await st(); check('P held down (7 auto-repeats) pauses once', s.st === 'driving' && s2.st === 'paused', `${s.st} -> ${s2.st}`);
  await key('Escape');
  const c0 = (await st()).cam; await hold('KeyC', 4); await page.waitForTimeout(300);
  const c1 = (await st()).cam, modes = await page.evaluate(() => window.__app.M.cameras.CAM_MODES);
  check('C held down changes the camera once', c1 === modes[(modes.indexOf(c0) + 1) % modes.length], `${c0} -> ${c1}`);
  // F on the pause and crash screens
  await key('KeyP'); await key('KeyF');
  s = await st(); check('F on the pause screen starts a flying lap', s.st === 'driving' && !s.pause && !s.settings && s.s > 3000, JSON.stringify(s));
  await page.evaluate(() => { const a = window.__app; for (const p of ['fwL', 'fwR', 'nose', 'wheelFL', 'wheelFR', 'body']) a.veh.damage.impact(p, 60000, 30, 1, 'carbon'); });
  await page.waitForFunction(() => window.__app.state === 'crashed', null, { timeout: 15000 }).catch(() => {});
  await key('KeyF');
  s = await st(); check('F on the crash screen starts a flying lap', s.st === 'driving' && !s.crash && s.s > 3000, JSON.stringify(s));
};
try { await run(); } catch (e) { check('test ran to the end', false, e.message.split('\n')[0]); }
check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(`\n${pass} passed, ${fail} failed`);
await browser.close(); if (srv) srv.kill();
process.exit(fail ? 1 : 0);
