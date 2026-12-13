// Offline play (the service worker): the list of files it caches names every module in js/ and
// only files that exist; after one visit the whole app is in the cache, and with the network cut
// the game still loads, drives and saves a lap time, from a fresh start of the page.
//   node tools/offline-test.mjs            (PORT=9060 by default)
import { createRequire } from 'module';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PORT || 9060);
let fails = 0;
const check = (name, ok, info = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`); if (!ok) fails++; };

// 1. the list
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const files = new Set([...sw.matchAll(/'\.\/([^'?]+)(\?[^']*)?'/g)].map((m) => m[1]));
const modules = fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f);
const missing = modules.filter((m) => !files.has(m));
const absent = [...files].filter((f) => !fs.existsSync(path.join(root, f)));
check('Every module in js/ is cached by the service worker', missing.length === 0, missing.length ? 'not listed: ' + missing.join(', ') : `${modules.length} modules`);
check('Every file the service worker caches exists', absent.length === 0, absent.length ? 'missing: ' + absent.join(', ') : `${files.size} files`);

// 2. offline
const srv = spawn(process.execPath, [path.join(root, 'tools/serve.mjs'), String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 400));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ ...devices['iPhone 15 Pro Max'], viewport: { width: 852, height: 393 }, deviceScaleFactor: 1, serviceWorkers: 'allow' });
const page = await ctx.newPage(); const errs = [];
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
const url = `http://localhost:${PORT}/?sw=1&noaudio=1&q=low&norender=1`;
try {
  await page.goto(url);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
  const reg = await page.evaluate(async () => {
    const r = await navigator.serviceWorker.ready;
    for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await new Promise((res) => setTimeout(res, 100));
    const keys = await caches.keys(), c = await caches.open(keys[0]);
    return { active: !!r.active, controlled: !!navigator.serviceWorker.controller, caches: keys, entries: (await c.keys()).length };
  });
  check('Service worker installed and in control after the first visit', reg.active && reg.controlled, `cache ${reg.caches.join(', ')}`);
  check('The whole app is in the cache', reg.entries >= files.size, `${reg.entries} entries for ${files.size} files`);
  // network cut; a fresh start of the page
  await ctx.setOffline(true);
  const online = await page.evaluate(() => fetch('https://example.com/', { mode: 'no-cors' }).then(() => true, () => false));
  errs.length = 0;
  await page.goto(url).catch((e) => errs.push('navigation: ' + e.message));
  const ready = await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 }).then(() => true, () => false);
  check('Offline: the game loads from the cache', !online && ready, online ? 'the network was still reachable' : '');
  // drive: the test driver laps, the time is kept
  await page.evaluate(() => { const a = window.__app; localStorage.removeItem('monacoTT.best.v1'); a.timing.clearBest(); });
  await page.click('#btnDrive', { timeout: 20000 }).catch(() => {});
  await page.waitForFunction(() => window.__app.state === 'driving', null, { timeout: 30000 });
  await page.evaluate(() => { window.__app.__autoOverride = true; });
  const lap = await page.waitForFunction(() => window.__app.timing.last, null, { timeout: 600000 }).then((h) => h.jsonValue(), () => null);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('monacoTT.best.v1') || 'null'));
  check('Offline: a lap is driven and its time saved', lap > 60 && saved && Math.abs(saved.time - lap) < 1e-6, lap ? `${lap.toFixed(3)} s` : 'no lap');
  check('Offline: no errors', errs.length === 0, errs.slice(0, 3).join(' | '));
} finally {
  await b.close(); srv.kill();
}
console.log(fails ? `${fails} FAILED` : 'ALL PASS');
process.exit(fails ? 1 : 0);
