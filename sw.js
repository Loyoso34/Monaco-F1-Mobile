/* F1-27 Monaco Time Trial – service worker: network-first for the app code (updates appear on the
   next reload), cache-first for the vendored engine, icons and images (fast cold starts).
   The whole app is cached when the worker installs, so the game starts offline from the first
   visit on, and right after an update too (the previous version's cache is deleted then); the
   list must name every file the game loads (tools/offline-test.mjs checks it against js/). */
const VERSION = 'v1.11.0';
const CACHE = 'monaco-tt-' + VERSION;
const APP = [
  './js/audio.js', './js/autopilot.js', './js/bench.js', './js/cameras.js', './js/carenv.js',
  './js/carmodel.js', './js/carspec.js', './js/city.js', './js/cockpit.js', './js/controls.js',
  './js/corridor.js', './js/damage.js', './js/decals.js', './js/engine-worklet.js',
  './js/envmap.js', './js/fx.js', './js/geom.js', './js/ghost.js', './js/halo.js',
  './js/helmet.js', './js/hud.js', './js/i18n.js', './js/lighting.js', './js/livery.js',
  './js/main.js', './js/mirrors.js', './js/perf.js', './js/physics.js', './js/raceline.js',
  './js/rttwins.js', './js/scenery.js', './js/settings.js', './js/shade.js', './js/streetlife.js',
  './js/sunshadow.js', './js/tap.js', './js/textures.js', './js/timing.js', './js/track-core.js',
  './js/trackdata.js', './js/trackmap.js', './js/refdriver.js', './js/trackmesh.js', './js/warmup.js',
];
const CORE = ['./', './index.html', './manifest.webmanifest?v=3', './vendor/three/three.module.min.js',
  './vendor/three/addons/BufferGeometryUtils.js', './vendor/three/addons/RoomEnvironment.js',
  './assets/hero.webp', './icons/icon-180.png?v=3', './icons/icon-192.png?v=3', './icons/icon-32.png?v=3', ...APP];
self.addEventListener('install', (e) => {
  // (fresh copies: past the browser's HTTP cache, which may still hold the previous version)
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('monaco-tt-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const immutable = url.pathname.includes('/vendor/') || url.pathname.includes('/icons/') || url.pathname.includes('/assets/');
  if (immutable) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; })));
  } else {
    e.respondWith(fetch(req).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; }).catch(() => caches.match(req).then(hit => hit || caches.match('./index.html'))));
  }
});
