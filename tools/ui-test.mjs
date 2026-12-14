// Language and touch-input acceptance test (emulated iPhone, real touch events via CDP):
//   node tools/ui-test.mjs [outdir]          (exit code 1 on failure)
// * the language selector: instant switch without a reload, <html lang>, persistence across a
//   reload, the same choice in Settings; in each language every text on every screen is in that
//   language (no string left from the other one)
// * every button acts on the FIRST tap, exactly once - including taps where the thumb drifts
//   8 px while down (the case iOS Safari turned into a lost click), with a pressed state shown
//   while the finger is down
// * driving controls: steering + throttle, then + brake, all held together (multi-touch)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const out = process.argv[2] || '.';
fs.mkdirSync(out, { recursive: true });
const PORT = +(process.env.PORT || 8796);
const base = process.env.BASE_URL || `http://localhost:${PORT}/`;
let srv = null;
if (!process.env.BASE_URL) { srv = spawn(process.execPath, [path.join(path.dirname(new URL(import.meta.url).pathname), 'serve.mjs'), String(PORT)], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 400)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ ...devices['iPhone 15 Pro Max'], viewport: { width: 956, height: 440 }, locale: 'en-US' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
let pass = 0, fail = 0;
const check = (name, ok, info = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`); ok ? pass++ : fail++; };
const ev = (fn, a) => page.evaluate(fn, a);
const cdp = await ctx.newCDPSession(page);
const wait = (ms) => page.waitForTimeout(ms);
const center = async (sel) => { await ev((s) => { const e = document.querySelector(s); if (e && e.closest('.card')) e.scrollIntoView({ block: 'center' }); }, sel); await wait(60); const b = await page.locator(sel).boundingBox(); if (!b) throw new Error('no box ' + sel); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
// a real touch: down, (optional drift while held), up
async function touchTap(sel, { drift = 0, hold = 60 } = {}) {
  const { x, y } = await center(sel);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  await wait(hold / 2);
  if (drift) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + drift, y: y + drift * 0.6, id: 1 }] });
  const pressed = await ev((s) => document.querySelector(s).classList.contains('pressed'), sel);
  await wait(hold / 2);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(250);
  return pressed;
}
await page.goto(base + '?noaudio=1&q=low');
await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
await page.waitForFunction(() => window.__app.state === 'menu', null, { timeout: 30000 });
await wait(3200);                                         // loading hand-over finished
await ev(() => { window.__noReload = 1; });

// ---- language selector ----------------------------------------------------------------------
check('First visit follows the device language (en-US -> English)', await ev(() => document.documentElement.lang) === 'en');
const lbox = await page.locator('#langSel').boundingBox();
check('Language selector in the top-right corner of the menu', lbox && lbox.x + lbox.width > 956 - 80 && lbox.y < 60, lbox && `x ${lbox.x.toFixed(0)}-${(lbox.x + lbox.width).toFixed(0)}, y ${lbox.y.toFixed(0)}`);
let p = await touchTap('#langSel [data-lang="tr"]');
const trNow = await ev(() => ({ lang: document.documentElement.lang, drive: document.getElementById('btnDrive').textContent, h1: document.querySelector('#menu h1').textContent, best: document.getElementById('menuBest').textContent, cine: document.getElementById('cineLabel').textContent, on: document.querySelector('#langSel [data-lang="tr"]').classList.contains('on'), reloaded: !window.__noReload, stored: localStorage.getItem('f1-27.lang') }));
check('Tapping Türkçe switches instantly, no reload, selection highlighted, saved', trNow.lang === 'tr' && trNow.drive === 'Piste Çık' && trNow.on && !trNow.reloaded && trNow.stored === 'tr', JSON.stringify(trNow));
check('Pressed state shown while the finger is down', p);
await page.screenshot({ path: path.join(out, 'menu_tr.png') });
await page.reload();
await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
await wait(3200);
check('Turkish kept after a reload (localStorage)', await ev(() => document.documentElement.lang === 'tr' && document.getElementById('btnDrive').textContent === 'Piste Çık'));

// ---- every screen in a language: collect visible text and compare with the other language -----
async function screenTexts() {
  return ev(() => {
    const out = [];
    const walk = (el) => {
      if (el.closest('[data-lang], #fps, #err')) return;
      const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return;
      for (const n of el.childNodes) {
        if (n.nodeType === 3 && n.textContent.trim()) out.push(n.textContent.trim());
        else if (n.nodeType === 1) walk(n);
      }
    };
    walk(document.getElementById('app'));
    return out;
  });
}
// the two dictionaries straight from the module source
const src = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../js/i18n.js'), 'utf8');
const enVals = new Set([...src.slice(src.indexOf('en: {'), src.indexOf('tr: {')).matchAll(/'[\w.]+(?: [^']*)?': '([^']*)'/g)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/\{\w+\}/g, '').trim()).filter(v => v.length > 2));
const trVals = new Set([...src.slice(src.indexOf('tr: {')).matchAll(/'[\w.]+(?: [^']*)?': '([^']*)'/g)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/\{\w+\}/g, '').trim()).filter(v => v.length > 2));
const foreign = (texts, other, own) => texts.filter(s => [...other].some(v => !own.has(v) && (s === v || (v.length > 5 && s.includes(v)))));
const shots = [];
async function audit(label, lang) {
  const texts = await screenTexts();
  const bad = lang === 'tr' ? foreign(texts, enVals, trVals) : foreign(texts, trVals, enVals);
  check(`[${lang}] ${label}: everything in ${lang === 'tr' ? 'Turkish' : 'English'}`, bad.length === 0, bad.length ? 'found: ' + bad.slice(0, 5).join(' | ') : `${texts.length} texts`);
  const f = path.join(out, `${lang}_${label.replace(/\W+/g, '_')}.png`); await page.screenshot({ path: f }); shots.push(f);
}

async function runLanguage(lang) {
  await touchTap(`#langSel [data-lang="${lang}"]`);
  await audit('menu', lang);
  // Settings: first tap opens it, every segment button toggles on the first tap
  await touchTap('#btnSettings', { drift: 8 });
  check(`[${lang}] Settings opens on the first tap (thumb drifting 8 px)`, await ev(() => document.getElementById('settings').classList.contains('on')));
  await audit('settings', lang);
  for (const [seg, v] of [['segGfx', 'medium'], ['segGfx', 'auto'], ['segAssist', 'off'], ['segAssist', 'standard'], ['segCam', 'tcam'], ['segCam', 'cockpit']]) {
    await touchTap(`#${seg} [data-v="${v}"]`, { drift: 6 });
    const on = await ev(([s, v]) => document.querySelector(`#${s} [data-v="${v}"]`).classList.contains('on'), [seg, v]);
    check(`[${lang}] ${seg} → ${v} on the first tap`, on);
  }
  // the on-screen chips: one tap toggles that choice alone (and a second tap restores it)
  for (const k of ['showFps', 'ghost', 'racingLine', 'map']) {
    const state = () => ev((k) => [...document.querySelectorAll('#chipsShow button')].map((b) => (b.dataset.k === k ? '*' : '') + (b.classList.contains('on') ? 1 : 0) + (b.getAttribute('aria-pressed') === 'true' ? 1 : 0)).join(' '), k);
    const before = await state();
    await touchTap(`#chipsShow [data-k="${k}"]`, { drift: 6 });
    const mid = await state();
    await touchTap(`#chipsShow [data-k="${k}"]`, { drift: 6 });
    const after = await state();
    const flip = (x) => x.split(' ').map((c) => c[0] === '*' ? '*' + (c[1] === '1' ? '00' : '11') : c).join(' ');
    check(`[${lang}] On screen: ${k} toggles on the first tap, the others unchanged`, mid === flip(before) && after === before, `${before} → ${mid} → ${after}`);
  }
  // Clear best lap asks first: one tap only arms it (it disarms itself after 3 s, the best kept);
  // a second tap within that time clears
  const clr = () => ev(() => ({ txt: document.getElementById('btnClearBest').textContent, best: window.__app.timing.best }));
  const L = lang === 'tr' ? ['En iyi turu sil', 'Silmek için tekrar dokun', 'En iyi tur silindi'] : ['Clear best lap', 'Tap again to clear', 'Best lap cleared'];
  await ev(() => { window.__app.timing.best = 99.999; });
  const c0 = await clr();
  await touchTap('#btnClearBest', { drift: 6 }); const c1 = await clr();
  await wait(3300); const c2 = await clr();
  await touchTap('#btnClearBest', { drift: 6 }); await wait(350); await touchTap('#btnClearBest', { drift: 6 }); const c3 = await clr();
  check(`[${lang}] Clear best lap: a single tap only asks (and disarms after 3 s); a second tap clears`, c0.txt === L[0] && c1.txt === L[1] && c1.best === 99.999 && c2.txt === L[0] && c2.best === 99.999 && c3.txt === L[2] && c3.best == null, [c0, c1, c2, c3].map((c) => `${c.txt}/${c.best}`).join(' → '));
  const other = lang === 'tr' ? 'en' : 'tr';
  await touchTap(`#segLang [data-lang="${other}"]`);
  const sw = await ev(() => ({ lang: document.documentElement.lang, title: document.querySelector('#settings h2').textContent }));
  check(`[${lang}] Language switch in Settings changes to ${other} instantly`, sw.lang === other, JSON.stringify(sw));
  await touchTap(`#segLang [data-lang="${lang}"]`);
  await touchTap('#btnSettingsBack', { drift: 8 });
  check(`[${lang}] Done closes Settings on the first tap, and its late click does not hit the menu underneath`, !(await ev(() => document.getElementById('settings').classList.contains('on'))) && await ev(() => window.__app.state) === 'menu');
  // Drive
  await touchTap('#btnDrive', { drift: 8 });
  check(`[${lang}] Drive starts on the first tap`, await ev(() => window.__app.state) === 'driving');
  await wait(400);
  await audit('hud driving', lang);
  // the track map: shown, the car on it, clear of every other part of the HUD and the controls
  const mapBox = await ev(() => {
    const box = (id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.width ? [r.left, r.top, r.right, r.bottom] : null; };
    const m = box('map'), hit = (a, b) => a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const others = { times: box('times'), dash: box('dash'), hudBtns: box('hudBtns'), camLabel: box('camLabel'), msg: box('msg'), steerZone: box('steerZone'), pedals: box('pedals') };
    return { m, clash: Object.keys(others).filter((k) => hit(m, others[k])), car: !document.querySelector('#map i.car').hidden };
  });
  check(`[${lang}] Track map on the HUD with the car on it, clear of the other HUD items`, mapBox.m && mapBox.car && !mapBox.clash.length, mapBox.clash.length ? 'overlaps ' + mapBox.clash.join(', ') : '');
  // camera: one tap = exactly one camera step
  const cams = [];
  for (let i = 0; i < 3; i++) { await touchTap('#btnCam', { drift: 5 }); cams.push(await ev(() => window.__app.rig.mode)); }
  check(`[${lang}] Camera button: one tap, one camera step`, cams.join() === 'tcam,chase,cockpit', cams.join());
  check(`[${lang}] Camera label in the language`, (await ev(() => document.getElementById('camLabel').textContent)) === (lang === 'tr' ? 'KOKPİT' : 'COCKPIT'));
  // multi-touch: steer + throttle, then + brake, all held
  const zs = await center('#steerZone'), th = await center('#throttle'), br = await center('#brake');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: zs.x, y: zs.y, id: 11 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: zs.x, y: zs.y, id: 11 }, { x: th.x, y: th.y - 40, id: 12 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: zs.x + 70, y: zs.y, id: 11 }, { x: th.x, y: th.y - 40, id: 12 }] });
  await wait(300);
  const m1 = await ev(() => ({ s: window.__app.controls.steer, th: window.__app.controls.throttle, br: window.__app.controls.brake }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: zs.x + 70, y: zs.y, id: 11 }, { x: th.x, y: th.y - 40, id: 12 }, { x: br.x, y: br.y - 40, id: 13 }] });
  await wait(250);
  const m2 = await ev(() => ({ s: window.__app.controls.steer, th: window.__app.controls.throttle, br: window.__app.controls.brake }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(300);
  const m3 = await ev(() => ({ s: window.__app.controls.steerRaw, steerTouch: window.__app.controls.steerTouch, th: window.__app.controls.throttle, br: window.__app.controls.brake }));
  check(`[${lang}] Steering + throttle held together`, m1.s > 0.3 && m1.th > 0.9 && m1.br === 0, JSON.stringify(m1));
  check(`[${lang}] Steering + throttle + brake held together`, m2.s > 0.3 && m2.th > 0.9 && m2.br > 0.5, JSON.stringify(m2));
  check(`[${lang}] All released (steering target back to centre)`, m3.s === 0 && m3.steerTouch === null && m3.th === 0 && m3.br === 0, JSON.stringify(m3));
  // a thumb landing just off the throttle pad and rolling onto it engages the throttle
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: th.x, y: th.y - 110, id: 21 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: th.x, y: th.y - 30, id: 21 }] });
  await wait(200);
  const roll = await ev(() => window.__app.controls.throttle);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  check(`[${lang}] Thumb rolling onto the throttle engages it without a re-tap`, roll > 0.9, roll.toFixed(2));
  // pause / resume / reset / restart / settings from pause / menu
  await touchTap('#btnPause', { drift: 6 });
  check(`[${lang}] Pause on the first tap`, await ev(() => window.__app.state) === 'paused');
  check(`[${lang}] No laps yet: no lap list on the pause screen`, await ev(() => document.getElementById('pauseLaps').hidden && !document.querySelector('#pause .card').classList.contains('hasLaps')));
  await audit('pause', lang);
  await touchTap('#btnResume', { drift: 8 });
  check(`[${lang}] Resume on the first tap`, await ev(() => window.__app.state) === 'driving');
  await touchTap('#btnPause'); await touchTap('#btnReset', { drift: 8 });
  check(`[${lang}] Reset Car on the first tap`, await ev(() => window.__app.state) === 'driving' && await ev(() => window.__app.timing.invalid || window.__app.timing.state === 'out'));
  await touchTap('#btnPause'); await touchTap('#btnRestart', { drift: 8 });
  check(`[${lang}] Quick Restart on the first tap`, await ev(() => window.__app.state === 'driving' && window.__app.timing.state === 'out'));
  await touchTap('#btnPause'); await touchTap('#btnFlying', { drift: 8 });
  const fly = await ev(() => { const a = window.__app; return { st: a.state, timing: a.timing.state, kmh: Math.round(a.veh.speed * 3.6), toLine: Math.round(a.track.deltaS(a.veh.s, 0)) }; });
  check(`[${lang}] Flying Lap on the first tap: at speed before the line, timing cleared`, fly.st === 'driving' && fly.timing === 'out' && fly.kmh > 60 && fly.toLine > 80 && fly.toLine <= 120, JSON.stringify(fly));
  await touchTap('#btnPause'); await touchTap('#btnPauseSettings', { drift: 8 });
  check(`[${lang}] Settings from pause on the first tap`, await ev(() => document.getElementById('settings').classList.contains('on')));
  await touchTap('#btnSettingsBack');
  // this session's laps on the pause screen (two laps logged: a personal best, then an invalid
  // lap), newest first; kept by Quick Restart
  await ev(() => { const tm = window.__app.timing; tm.laps.push({ n: ++tm.lapsN, time: 85.182, valid: true, pb: true, sec: [27.1, 30.2, 27.882], cls: ['p', 'p', 'p'] }, { n: ++tm.lapsN, time: 91.874, valid: false, pb: false, sec: [27.9, 33, 30.974], cls: ['y', 'x', 'x'] }); });
  await touchTap('#btnResume'); await touchTap('#btnPause');
  const lapRows = () => ev(() => [...document.querySelectorAll('#lapList li')].map((li) => ({ cls: li.className, txt: [...li.children].map((c) => c.textContent || [...c.children].map((i) => i.className).join('')).join('|'), over: li.scrollWidth > li.clientWidth + 1 })));
  const rows = await lapRows();
  const fit = await ev(() => { const c = document.querySelector('#pause .card'), r = c.getBoundingClientRect(); return c.scrollHeight <= c.clientHeight + 1 && r.bottom <= innerHeight && [...c.querySelectorAll('.btn')].every((b) => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().height < 60); });
  check(`[${lang}] Pause shows this session's laps, newest first`, rows.length === 2 && rows[0].txt === `2|1:31.874|yxx|${lang === 'tr' ? 'Geçersiz' : 'Invalid'}` && rows[0].cls === 'inv' && rows[1].txt === '1|1:25.182|ppp|' && rows[1].cls === 'fast', rows.map((r) => r.txt).join(' / '));
  check(`[${lang}] The pause screen with the lap list fits, nothing clipped`, fit && rows.every((r) => !r.over));
  await audit('pause with laps', lang);
  await touchTap('#btnRestart'); await touchTap('#btnPause');
  check(`[${lang}] Quick Restart keeps the session's laps`, (await lapRows()).length === 2);
  // timing messages and the crash panel in the language
  await ev(() => { const a = window.__app; a.timing._startLap(a.simTime); a.timing.invalidate('cut'); });
  await touchTap('#btnResume');
  await wait(500);
  await audit('lap invalid message', lang);
  const msg = await ev(() => document.getElementById('msg1').textContent + document.getElementById('msg2').textContent);
  check(`[${lang}] Corner-cut warning in the language`, msg.includes(lang === 'tr' ? 'Tur geçersiz — viraj kesildi.' : 'Lap invalid — corner cut.'), msg);
  await ev(() => { const a = window.__app; a.veh.damage._end('Heavy impact'); a.crashT = 2; });   // skip the 1.4 s wait (slow software rendering here)
  await page.waitForFunction(() => window.__app.state === 'crashed', null, { timeout: 120000 });
  await audit('crash', lang);
  const cm = await ev(() => document.getElementById('crashMsg').textContent);
  check(`[${lang}] Crash message in the language`, cm === (lang === 'tr' ? 'Şiddetli çarpışma. Güvenlik hücresi sağlam.' : 'Heavy impact. The survival cell is intact.'), cm);
  await touchTap('#btnCrashFlying', { drift: 8 });
  const cfly = await ev(() => { const a = window.__app; return { st: a.state, und: a.veh.damage.undriveable, kmh: Math.round(a.veh.speed * 3.6) }; });
  check(`[${lang}] Flying Lap (crash panel) on the first tap: repaired car at speed`, cfly.st === 'driving' && !cfly.und && cfly.kmh > 60, JSON.stringify(cfly));
  await ev(() => { const a = window.__app; a.veh.damage._end('Heavy impact'); a.crashT = 2; });
  await page.waitForFunction(() => window.__app.state === 'crashed', null, { timeout: 120000 });
  await touchTap('#btnCrashMenu', { drift: 8 });
  check(`[${lang}] Return to Menu (crash panel) on the first tap`, await ev(() => window.__app.state) === 'menu');
  await wait(300);
  // drive again and leave via the pause menu
  await touchTap('#btnDrive'); await touchTap('#btnPause');
  check(`[${lang}] Drive from the menu starts a new session (no laps listed)`, await ev(() => document.getElementById('pauseLaps').hidden && window.__app.timing.laps.length === 0));
  await touchTap('#btnMenu', { drift: 8 });
  check(`[${lang}] Return to Menu (pause) on the first tap`, await ev(() => window.__app.state) === 'menu');
  // the switch while driving: the HUD follows
  await touchTap('#btnDrive');
  await ev((o) => import('./js/i18n.js').then(m => m.setLang(o)), lang === 'tr' ? 'en' : 'tr');
  await wait(250);
  const lapNo = await ev(() => document.getElementById('lapNo').textContent);
  check(`[${lang}] Switching language while driving updates the HUD at once`, lapNo === (lang === 'tr' ? 'OUT LAP' : 'ÇIKIŞ TURU'), lapNo);
  await ev((o) => import('./js/i18n.js').then(m => m.setLang(o)), lang);
  await touchTap('#btnPause'); await touchTap('#btnMenu');
}
// LANGS=tr or LANGS=en runs one language (the selector / persistence checks always run)
for (const l of (process.env.LANGS || 'tr,en').split(',')) await runLanguage(l);
check('Each tap acted exactly once (no double actions seen above) and no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(`\n${pass}/${pass + fail} checks passed`);
await browser.close(); if (srv) srv.kill();
process.exit(fail ? 1 : 0);
