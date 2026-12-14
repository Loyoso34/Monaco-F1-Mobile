// HUD layout on real screens (Chromium + SwiftShader):
//   node tools/hud-layout-test.mjs [outdir] [names]     (exit code 1 on failure)
// For 18 phones and tablets, with the safe-area insets of the real devices in landscape (set on
// the page's --sa-* variables: the tests' Chromium reports none), in the three camera views and
// both languages, the HUD is filled with its widest content - the longest lap label, a sector
// split in the delta box, the two longest messages, the camera's name - and every box is checked
// against every other one and against the touch controls: no two overlap, none leaves the screen,
// no label is wider than its box. A screenshot of each phone's cockpit view (Turkish) is saved.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const out = process.argv[2] || '.';
fs.mkdirSync(out, { recursive: true });
const PORT = +(process.env.PORT || 8799);
const base = process.env.BASE_URL || `http://localhost:${PORT}/`;
let srv = null;
if (!process.env.BASE_URL) { srv = spawn(process.execPath, [path.join(path.dirname(new URL(import.meta.url).pathname), 'serve.mjs'), String(PORT)], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 400)); }
// [name, width, height, safe-area left, right, bottom] in CSS px, landscape
const ALL = [
  ['iPhone SE (1st)', 568, 320, 0, 0, 0], ['Android 640', 640, 360, 0, 0, 0], ['iPhone SE', 667, 375, 0, 0, 0],
  ['Android 720', 720, 360, 0, 0, 0], ['Galaxy S8', 740, 360, 0, 0, 0], ['Android 780', 780, 360, 0, 0, 0],
  ['Galaxy S20 (cutout left)', 800, 360, 32, 0, 0], ['iPhone X', 812, 375, 44, 44, 21], ['iPhone 13', 844, 390, 47, 47, 21],
  ['iPhone 15', 852, 393, 59, 59, 21], ['iPhone 16 Pro', 874, 402, 62, 62, 21], ['Galaxy Fold', 882, 344, 0, 0, 0],
  ['iPhone 11', 896, 414, 48, 48, 21], ['iPhone 13 Pro Max', 926, 428, 47, 47, 21], ['iPhone 15 Pro Max', 932, 430, 59, 59, 21],
  ['iPhone 16 Pro Max', 956, 440, 62, 62, 21], ['iPad', 1024, 768, 0, 0, 0], ['iPad Air', 1180, 820, 0, 0, 20],
];
const pick = process.argv[3] ? process.argv[3].split(',') : null;
const devices = pick ? ALL.filter(d => pick.some(p => d[0].includes(p))) : ALL;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const check = (name, ok, info = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`); ok ? pass++ : fail++; };
for (const [name, w, h, sl, sr, sb] of devices) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'en-US' });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(base + '?start=drive&noaudio=1&gfx=low');
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
    await page.addStyleTag({ content: `:root { --sa-l: ${sl}px !important; --sa-r: ${sr}px !important; --sa-b: ${sb}px !important; }` });
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await page.waitForTimeout(400);
    for (const lang of ['en', 'tr']) {
      for (const cam of ['cockpit', 'tcam', 'chase']) {
        const res = await page.evaluate(async ([lang, cam]) => {
          const a = window.__app, i18n = await import('./js/i18n.js');
          i18n.setLang(lang);
          a.rig.setMode(cam);
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          // the widest content, set and measured within this task (no HUD refresh in between)
          const $ = (id) => document.getElementById(id), t = i18n.t;
          const dl = $('tDelta'); dl.className = 'delta split'; dl.textContent = 'S2  +9.999';
          const m1 = $('msg1'), m2 = $('msg2');
          m1.className = 'm on bad'; m1.textContent = t('msg.reset');
          m2.className = 'm on best'; m2.textContent = t('msg.pb', { t: '1:23.456' });
          const cl = $('camLabel'); cl.style.opacity = '1'; cl.textContent = t('cam.' + cam);
          $('lapNo').textContent = t('hud.lap', { n: 88 }) + t('hud.invalid');
          const boxes = {};
          const add = (k, el) => { const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0) boxes[k] = r; };
          add('lap label', $('lapNo')); add('lap time', $('tCur')); add('last / best', document.querySelector('#times .best'));
          add('delta', dl); add('buttons', $('hudBtns')); add('map', $('map')); add('camera name', cl);
          add('message 1', m1); add('message 2', m2); add('speed panel', $('dash'));
          add('steering pad', $('steerZone')); add('brake', $('brake')); add('throttle', $('throttle'));
          const fine = new Set(['lap label|lap time', 'lap time|last / best', 'lap label|last / best', 'message 1|message 2', 'brake|throttle', 'steering pad|brake', 'steering pad|throttle']);
          const bad = [], ks = Object.keys(boxes);
          for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
            if (fine.has(ks[i] + '|' + ks[j])) continue;
            const A = boxes[ks[i]], B = boxes[ks[j]];
            const ix = Math.min(A.right, B.right) - Math.max(A.left, B.left), iy = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
            if (ix > 1 && iy > 1) bad.push(`${ks[i]} × ${ks[j]} (${ix.toFixed(0)} × ${iy.toFixed(0)} px)`);
          }
          for (const k of ks) { const B = boxes[k]; if (B.left < -1 || B.right > innerWidth + 1 || B.top < -1 || B.bottom > innerHeight + 1) bad.push(`${k} off the screen`); }
          for (const el of document.querySelectorAll('#controls .lab, #steerHint, #times .lbl, #speedU')) {
            const rg = document.createRange(); rg.selectNodeContents(el);
            const tw = rg.getBoundingClientRect().width, bw = el.getBoundingClientRect().width;
            if (tw > bw + 0.5) bad.push(`"${el.textContent}" ${tw.toFixed(0)} px in a ${bw.toFixed(0)} px box`);
          }
          const hud = $('hud');
          return { bad, top: hud.classList.contains('dashTop'), low: hud.classList.contains('deltaLow'), s: getComputedStyle(hud).getPropertyValue('--dashS') };
        }, [lang, cam]);
        check(`${name} ${w}×${h}${sl || sr ? ` (insets ${sl}/${sr})` : ''} ${lang} ${cam}`, res.bad.length === 0,
          res.bad.length ? res.bad.join('; ') : `speed panel ${res.top ? 'top' : 'bottom'} ×${res.s.trim()}, delta ${res.low ? 'under the tower' : 'beside the time'}`);
        if (lang === 'tr' && cam === 'cockpit') await page.screenshot({ path: path.join(out, `hud-${w}x${h}.png`) });
      }
    }
  } catch (e) { check(`${name}: test ran to the end`, false, e.message.split('\n')[0]); }
  check(`${name}: no page errors`, errors.length === 0, errors.slice(0, 2).join(' | '));
  await ctx.close();
}
console.log(`\n${pass} passed, ${fail} failed`);
await browser.close(); if (srv) srv.kill();
process.exit(fail ? 1 : 0);
