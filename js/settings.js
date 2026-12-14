// Persistent settings and the personal-best lap (localStorage, failure-tolerant).
const KEY = 'monacoTT.settings.v1';
const BEST = 'monacoTT.best.v1';
// the cockpit (driver's eye) is the default view; ver 2 moves saved settings from before that
// change to it once (the camera button still cycles cockpit -> T-cam -> chase)
const DEFAULTS = { steerSens: 1.0, master: 0.9, engine: 0.9, fx: 0.8, camera: 'cockpit', gfx: 'auto', assists: 'standard', showFps: false, ghost: true, racingLine: false, map: true, ver: 2 };

function read(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }
function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }

export const settings = Object.assign({}, DEFAULTS, read(KEY) || {});
if (!(settings.ver >= 2)) { settings.camera = 'cockpit'; settings.ver = 2; }
export function saveSettings() { write(KEY, settings); }

// trace: the lap's elapsed time at points ~2.5 m apart (the live delta's reference), to the ms;
// splits: its exact times at the two sector lines and the line; ghost: the car's pose 20 times a
// second (js/timing.js), as base64 of its float32 values (~55 KB for a lap); if the storage is
// full the best lap is kept without its ghost
export function loadBest() {
  const b = read(BEST);
  if (!(b && typeof b.time === 'number' && b.time > 30)) return null;
  try {
    if (b.ghost && b.ghost.v === 1 && typeof b.ghost.d === 'string') {
      const bin = atob(b.ghost.d), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const f = u.length % 24 === 0 ? new Float32Array(u.buffer) : null;
      if (f && f.every(Number.isFinite)) b.ghostData = f;
    }
  } catch {}
  return b;
}
export function saveBest(time, trace, ghost, splits) {
  const rec = { time, date: new Date().toISOString(), trace: trace ? trace.map((x) => Math.round(x * 1000) / 1000) : undefined, splits: splits || undefined };
  if (ghost) {
    const u = new Uint8Array(ghost.buffer, ghost.byteOffset, ghost.byteLength);
    let bin = '';
    for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    rec.ghost = { v: 1, d: btoa(bin) };
  }
  if (!write(BEST, rec) && rec.ghost) { delete rec.ghost; write(BEST, rec); }
}
// the best time set in each of the three sectors on a valid lap (their sum is the ideal lap)
const SECT = 'monacoTT.sectors.v1';
export function loadSectors() {
  const a = read(SECT);
  return Array.isArray(a) && a.length === 3 && a.every((x) => x === null || (typeof x === 'number' && x > 1 && x < 600)) ? a : null;
}
export function saveSectors(a) { write(SECT, a); }
export function clearBest() { try { localStorage.removeItem(BEST); localStorage.removeItem(SECT); } catch {} }

export function fmtTime(t) {
  if (t == null || !isFinite(t)) return '–:––.–––';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}
