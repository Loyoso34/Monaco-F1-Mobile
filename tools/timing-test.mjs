// Lap timing without a browser: a synthetic car driven round the real track at known speeds,
// sampled at different frame rates (steady 120/60/30/24 fps and an irregular 15-120 fps), must
// get the exact lap and sector times whatever the frame rate; sector ratings (purple / green /
// yellow / invalid), stored best sectors and the ideal lap are checked on chosen laps; the test
// driver's lap (js/refdriver.js) is the reference of a first lap, until the player has one.
//   node tools/timing-test.mjs
import { buildTrack } from '../js/track-core.js';
import { Timing, decodeRef, GHOST_HZ, GHOST_STRIDE } from '../js/timing.js';
import { REF } from '../js/refdriver.js';
globalThis.atob ??= (b) => Buffer.from(b, 'base64').toString('binary');

// localStorage stand-in (js/settings.js reads and writes through it)
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); },
};

const T = buildTrack();
const L = T.L, [b1, b2] = T.sectors;
const cutZ = T.cutZones.find((z) => z.s0 > b2 && z.s1 > z.s0);   // the first Swimming Pool chicane
let fails = 0;
const check = (name, ok, info = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  (' + info + ')' : ''}`); if (!ok) fails++; };

// one lap's speed profile: [s from the line, speed (m/s)] steps; the speed changes well away
// from the line and the sector lines, so the car is at a steady speed where they are crossed
// (and every lap crosses the line at the same speed: a real car's speed does not jump there)
const VL = 50;
function lapProfile(v1, v2, v3) { return [[0, VL], [60, v1], [b1 + 60, v2], [b2 + 60, v3], [L - 60, VL]]; }
const speedAt = (prof, u) => { let v = prof[0][1]; for (const [s0, sv] of prof) if (u >= s0) v = sv; return v; };
// the exact time to drive from u0 to u1 (u in m from the lap's line, u1 >= u0)
function timeOver(prof, u0, u1) {
  let t = 0;
  const pts = [u0, ...prof.map((p) => p[0]).filter((s) => s > u0 && s < u1), u1];
  for (let i = 0; i + 1 < pts.length; i++) t += (pts[i + 1] - pts[i]) / speedAt(prof, pts[i]);
  return t;
}

// drive the given laps (profiles) from 40 m before the line; frame intervals from `frames`
function drive(laps, frames, { cut = -1, driver = null, probe = null } = {}) {
  const tm = new Timing(T);
  if (driver) tm.setDriver(driver);
  let lap = -1, u = L - 40;                       // u: m along the lap (from the line); lap -1 = out lap
  let simTime = 0, k = 0;
  const car = { s: 0, d: 0, x: 0, y: 0, z: 0, heave: 0, yRoadPitch: 0, psi: 0, yRoadRoll: 0, vx: 0, vz: 0 };
  const results = [];
  const place = () => {
    car.s = T.wrapS(u);
    const i = T.idxOfS(car.s), prof = laps[Math.max(0, Math.min(laps.length - 1, lap))];
    const v = speedAt(prof, u >= L ? u - L : u);
    car.vx = v * T.tx[i]; car.vz = v * T.tz[i];
    car.d = lap === cut && u > cutZ.s0 + 2 && u < cutZ.s1 - 2 ? 30 : 0;   // off the road in a cut zone after S2
  };
  place(); tm.update(car, simTime);
  while (lap < laps.length) {
    let dt = frames(k++);
    // advance exactly through the speed steps
    while (dt > 1e-12) {
      const prof = laps[Math.max(0, Math.min(laps.length - 1, lap))];
      const uu = lap < 0 ? u - L : u;               // the out lap runs on the first lap's profile from -40 m
      const v = speedAt(prof, Math.max(0, uu) + 1e-9);   // (the same rounding margin as the next step point)
      const next = [...prof.map((p) => p[0]), L].filter((s) => s > uu + 1e-9);
      const lim = uu < 0 ? 0 : next.length ? Math.min(...next) : L;
      const step = Math.min(dt, (lim - uu) / v);
      u += v * step; dt -= step; simTime += step;
      if (lap < 0 && u >= L - 1e-9) { u -= L; lap = 0; }
      else if (lap >= 0 && u >= L - 1e-9) { u -= L; lap++; }
      if (lap >= laps.length) break;
    }
    if (lap >= laps.length) { u = Math.min(u, 5); }
    place(); tm.update(car, simTime);
    if (probe) probe(tm, car, simTime, lap, u);
    if (tm.split && (!results.length || results[results.length - 1] !== tm.split)) results.push(tm.split);
    if (simTime > 2000) break;
  }
  return { tm, splits: results };
}

const fps = (f) => () => 1 / f;
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const irregular = () => 1 / (15 + 105 * rnd());
const rates = [['120 fps', fps(120)], ['60 fps', fps(60)], ['30 fps', fps(30)], ['24 fps', fps(24)], ['15-120 fps', irregular]];

// 1. lap and sector times are exact at every frame rate
const prof = lapProfile(55, 40, 48);
const exp = [timeOver(prof, 0, b1), timeOver(prof, b1, b2), timeOver(prof, b2, L)];
const expLap = exp[0] + exp[1] + exp[2];
for (const [name, fr] of rates) {
  store.clear(); seed = 7;
  const { tm, splits } = drive([prof, prof], fr);
  const lapErr = Math.abs(tm.last - expLap);
  const s3 = splits.filter((s) => s.i === 2);
  const secErr = Math.max(...[0, 1, 2].map((i) => Math.abs(splits.find((s) => s.i === i).t - exp[i])));
  check(`${name}: lap time exact`, lapErr < 1e-6, `${tm.last.toFixed(6)} s, expected ${expLap.toFixed(6)}, error ${(lapErr * 1000).toFixed(4)} ms`);
  check(`${name}: sector times exact`, secErr < 1e-6 && s3.length >= 1, `S1 ${exp[0].toFixed(3)} S2 ${exp[1].toFixed(3)} S3 ${exp[2].toFixed(3)}, max error ${(secErr * 1000).toFixed(4)} ms`);
}

// 2. ratings: lap A fast S1 (purple everywhere: the first lap), lap B faster overall with a slower S1
// (S1 yellow, S2 / S3 purple; B is the new best lap and reference), lap C with an S1 between A's
// and B's (green: faster than the reference lap there, not the best ever) and slow elsewhere
store.clear();
const A = lapProfile(60, 38, 45), B = lapProfile(54, 44, 52), C = lapProfile(57, 36, 40);
{
  const { tm, splits } = drive([A, B, C], fps(60));
  const cls = (lap) => splits.slice(lap * 3, lap * 3 + 3).map((s) => s.cls).join('');
  check('first lap: every sector purple', cls(0) === 'ppp', cls(0));
  check('faster lap with a slower S1: yellow, purple, purple', cls(1) === 'ypp', cls(1));
  check('S1 between the best and the reference lap: green; slower after: yellow', cls(2) === 'gyy', cls(2));
  const log = tm.laps.map((l) => `${l.n}:${l.valid ? (l.pb ? 'pb' : 'ok') : 'inv'}:${l.cls.join('')}`).join(' ');
  check('the session\'s laps are logged in order, personal bests marked', log === '1:pb:ppp 2:pb:ypp 3:ok:gyy' && Math.abs(tm.laps[2].time - timeOver(C, 0, L)) < 1e-6, log);
  tm.reset();
  check('Quick Restart keeps the session\'s laps; a new session clears them', tm.laps.length === 3 && (tm.newSession(), tm.laps.length === 0 && tm.lapsN === 0));
  const bestS = [timeOver(A, 0, b1), timeOver(B, b1, b2), timeOver(B, b2, L)];
  const ideal = tm.ideal();
  check('ideal lap = best S1 (lap A) + best S2, S3 (lap B)', Math.abs(ideal - (bestS[0] + bestS[1] + bestS[2])) < 1e-6, `${ideal.toFixed(3)} s vs best lap ${tm.best.toFixed(3)} s`);
  check('best sectors stored', JSON.stringify(JSON.parse(store.get('monacoTT.sectors.v1')).map((x) => +x.toFixed(6))) === JSON.stringify(bestS.map((x) => +x.toFixed(6))));
  const dB = splits[5].d, expD = timeOver(B, 0, L) - timeOver(A, 0, L);
  check('split at the line: the lap gap to the reference lap', Math.abs(dB - expD) < 1e-6, `${dB.toFixed(3)} s`);
  // a new Timing (the next session) reads the best sectors back
  const tm2 = new Timing(T);
  check('best sectors read back in the next session', tm2.ideal() != null && Math.abs(tm2.ideal() - ideal) < 1e-6);
  tm2.clearBest();
  check('clearing the best lap clears the sectors', tm2.ideal() === null);
}

// 3. an invalid lap: its sectors after the cut are rated x and none of them is stored
store.clear();
{
  const fast = lapProfile(70, 60, 60);
  const { tm, splits } = drive([A, fast], fps(60), { cut: 1 });
  const cls1 = splits.slice(3, 6).map((s) => s.cls).join('');
  check('invalid lap: sectors after the cut rated x', cls1 === 'ppx', cls1);
  check('invalid lap: its sectors are not stored', Math.abs(tm.bestSec[0] - timeOver(A, 0, b1)) < 1e-6 && Math.abs(tm.ideal() - timeOver(A, 0, L)) < 1e-6);
  const inv = tm.laps[1];
  check('invalid lap: logged for the session as invalid, with its time', tm.laps.length === 2 && inv && !inv.valid && !inv.pb && inv.cls.join('') === 'ppx' && Math.abs(inv.time - timeOver(fast, 0, L)) < 1e-6, inv && `${inv.time.toFixed(3)} s ${inv.cls.join('')}`);
}

// 4. the splits are exact where the speed changes just before a sector line (a slow corner): the
// reference lap's own times at the lines are kept with it, not read off its time trace
{
  const slow = (v1, vs, v2, v3) => [[0, VL], [60, v1], [b1 - 1.5, vs], [b1 + 40, v2], [b2 - 1.5, vs], [b2 + 60, v3], [L - 60, VL]];
  const P = slow(55, 12, 40, 48), Q = slow(58, 13, 41, 47);
  const expD = [timeOver(Q, 0, b1) - timeOver(P, 0, b1), timeOver(Q, 0, b2) - timeOver(P, 0, b2)];
  for (const [name, fr] of rates) {
    store.clear(); seed = 7;
    const { splits } = drive([P, Q], fr);
    const got = [splits[3].d, splits[4].d];
    const err = Math.max(Math.abs(got[0] - expD[0]), Math.abs(got[1] - expD[1]));
    check(`${name}: splits at the sector lines exact in a slow corner`, err < 1e-6, `S1 ${got[0].toFixed(4)} S2 ${got[1].toFixed(4)} s, max error ${(err * 1000).toFixed(4)} ms`);
  }
  // the best lap's splits are saved with it and read back in the next session
  const tm2 = new Timing(T), expS = [timeOver(Q, 0, b1), timeOver(Q, 0, b2), timeOver(Q, 0, L)];
  check('the best lap\'s splits are stored with it and read back', tm2.bestSplits && expS.every((x, i) => Math.abs(tm2.bestSplits[i] - x) < 1e-6), tm2.bestSplits && tm2.bestSplits.map((x) => x.toFixed(3)).join(' / '));
  check('the live delta trace has a point every ~2.5 m', tm2.bestTrace.length === tm2.nPts && Math.abs(tm2.step - 2.5) < 0.01, `${tm2.nPts} points, ${tm2.step.toFixed(3)} m apart`);
}

// 5. a best lap saved by an older version (a 10 m trace, no splits) is still the reference: its
// trace is resampled; the splits and the best sectors are read off it
store.clear();
{
  const P = lapProfile(55, 40, 48), n1 = Math.round(L / 10), h1 = L / n1;
  const tr = []; for (let k = 0; k <= n1; k++) tr.push(Math.round(timeOver(P, 0, k * h1) * 1000) / 1000);
  store.set('monacoTT.best.v1', JSON.stringify({ time: timeOver(P, 0, L), date: '2026-01-01T00:00:00Z', trace: tr }));
  const tm = new Timing(T);
  // (resampling loses nothing: the new points lie on the old trace's own interpolation)
  let err = 0, errTrue = 0;
  for (let k = 0; k < tm.nPts; k++) {
    const x = Math.min(k * tm.step / h1, n1), i = Math.min(Math.floor(x), n1 - 1);
    err = Math.max(err, Math.abs(tm.bestTrace[k] - (tr[i] + (tr[i + 1] - tr[i]) * (x - i))));
    errTrue = Math.max(errTrue, Math.abs(tm.bestTrace[k] - timeOver(P, 0, k * tm.step)));
  }
  check('an older best lap (10 m trace) is read and resampled', tm.bestTrace && tm.bestTrace.length === tm.nPts && err < 1e-9, `${tm.bestTrace?.length} points; off the old trace by ${(err * 1000).toFixed(4)} ms; the old 10 m trace itself off the true times by up to ${(errTrue * 1000).toFixed(1)} ms`);
  const ex = [timeOver(P, 0, b1), timeOver(P, b1, b2), timeOver(P, b2, L)];
  check('its best sectors are read off the trace', tm.bestSec.every((x, i) => Math.abs(x - ex[i]) < 0.01), tm.bestSec.map((x) => x.toFixed(3)).join(' / '));
  const { splits } = drive([P, P], fps(60));
  check('the next lap is compared with it', splits.length >= 3 && splits[0].d != null && Math.abs(splits[0].d) < 0.01, `S1 split ${splits[0].d?.toFixed(4)} s (the same driving)`);
}

// 6. the test driver's lap is the reference until the player has a valid lap of their own: the
// delta, the splits and the ghost compare a first lap with the driver's lap that starts the same
// way (from the grid or flying, by the speed at the line); an invalid first lap keeps it; the
// sector colours still rate the player's own sectors (a first lap is purple everywhere)
store.clear();
{
  const Dp = lapProfile(62, 50, 56), Gp = lapProfile(45, 35, 40), P = lapProfile(55, 40, 48), P2 = lapProfile(57, 41, 49);
  const n = new Timing(T).nPts, step = L / (n - 1);
  const mk = (prof) => { const time = timeOver(prof, 0, L); return { time, splits: [timeOver(prof, 0, b1), timeOver(prof, 0, b2), time], trace: Array.from({ length: n }, (_, k) => timeOver(prof, 0, Math.min(k * step, L))), ghost: new Float32Array((Math.ceil(time * GHOST_HZ) + 1) * GHOST_STRIDE) }; };
  const dLap = mk(Dp), other = mk(Gp), dTime = dLap.time;
  // (the test laps cross the line at 50 m/s: flying when the split speed is below that)
  for (const [name, drv] of [['flying', { vSplit: 40, flying: dLap, grid: other }], ['from the grid', { vSplit: 60, grid: dLap, flying: other }]]) {
    let dErr = 0, nD = 0, early = null, ghostOk = true;
    const probe = (tm, car, t, lap, u) => {
      if (lap !== 0 || tm.state !== 'running' || u < 5 || u > L - 5) return;
      const d = tm.delta(car.s, t);
      if (d == null) { early ??= u; return; }
      dErr = Math.max(dErr, Math.abs(d - (timeOver(P, 0, u) - timeOver(Dp, 0, u)))); nD++;
      if (tm.refGhost() !== dLap.ghost || !tm.refIsDriver() || tm.driverLap() !== dLap) ghostOk = false;
    };
    store.clear();
    const { tm, splits } = drive([P, P2], fps(60), { driver: drv, probe });
    check(`test driver (${name} start): the live delta of a first lap is against the driver's lap that starts the same way`, nD > 1000 && early === null && dErr < 0.005, `${nD} frames, max error ${(dErr * 1000).toFixed(2)} ms (the trace's interpolation)`);
    check(`test driver (${name} start): its ghost is the first lap's ghost`, ghostOk);
    const expSp = [timeOver(P, 0, b1) - dLap.splits[0], timeOver(P, 0, b2) - dLap.splits[1], timeOver(P, 0, L) - dTime];
    const spErr = Math.max(...[0, 1, 2].map((i) => Math.abs(splits[i].d - expSp[i])));
    check(`test driver (${name} start): the first lap's splits are against its exact sector times`, spErr < 1e-6, splits.slice(0, 3).map((x) => '+' + x.d.toFixed(3)).join(' '));
    if (name === 'flying') {
      check('test driver: a first lap is still purple everywhere (the player\'s own sectors)', splits.slice(0, 3).map((x) => x.cls).join('') === 'ppp');
      const expSp2 = timeOver(P2, 0, L) - timeOver(P, 0, L);
      check('a valid lap of the player\'s own replaces it as the reference', !tm.refIsDriver() && Math.abs(splits[5].d - expSp2) < 1e-6, `line split ${splits[5].d.toFixed(3)} s against the player's lap`);
      store.clear();
      const r2 = drive([P, P2], fps(60), { driver: drv, cut: 0 });
      const expSp3 = timeOver(P2, 0, L) - dTime;
      check('an invalid first lap keeps the driver\'s lap as the reference', !r2.tm.laps[0].valid && Math.abs(r2.splits[5].d - expSp3) < 1e-6, `lap 2 line split ${r2.splits[5].d.toFixed(3)} s against the driver`);
    }
  }
  const tmR = new Timing(T); tmR.setDriver({ vSplit: 40, grid: other, flying: dLap });
  check('before the line: the grid lap after Drive / Quick Restart, the flying lap after Flying Lap', (tmR.reset(), tmR.driverLap() === other) && (tmR.reset(true), tmR.driverLap() === dLap));
  store.clear();
  const r3 = drive([P], fps(60));
  check('without a driver\'s lap a first lap has no reference (as before)', r3.splits.slice(0, 3).every((x) => x.d === null));
}
// the shipped laps (tools/make-reference.mjs): they decode, fit this track's trace and are consistent
store.clear();
{
  const R = decodeRef(REF), tm = new Timing(T);
  tm.setDriver(R);
  check('the shipped test driver\'s laps decode and are accepted for this track', !!R && tm.driver === R && tm.refIsDriver(), R ? `from the grid ${R.grid.time.toFixed(3)} s, flying ${R.flying.time.toFixed(3)} s, flying above ${(R.vSplit * 3.6).toFixed(0)} km/h at the line` : 'null');
  for (const [name, l] of R ? [['from the grid', R.grid], ['flying', R.flying]] : []) {
    const tr = l.trace;
    let mono = true; for (let k = 1; k < tr.length; k++) if (!(tr[k] > tr[k - 1])) mono = false;
    const at = (sb) => { const x = sb / tm.step, i = Math.floor(x); return tr[i] + (tr[i + 1] - tr[i]) * (x - i); };
    const spOff = Math.max(Math.abs(at(b1) - l.splits[0]), Math.abs(at(b2) - l.splits[1]), Math.abs(tr[tr.length - 1] - l.time));
    check(`${name}: ${tr.length} points rising all the way, agreeing with its sector times; its ghost covers the lap`, tr.length === tm.nPts && mono && spOff < 0.01 && l.ghost.length / GHOST_STRIDE >= l.time * GHOST_HZ, `max ${(spOff * 1000).toFixed(1)} ms, ${l.ghost.length / GHOST_STRIDE} poses`);
  }
  check('the flying lap is the faster one', R && R.flying.time < R.grid.time, R && `${(R.grid.time - R.flying.time).toFixed(3)} s lost from the grid`);
  const tm2 = new Timing(T); tm2.setDriver({ ...R, grid: { ...R.grid, trace: R.grid.trace.slice(1) } });
  check('a driver\'s lap traced for another track length is refused', tm2.driver === null && !tm2.refIsDriver());
  check('a damaged file is refused', decodeRef({ ...REF, grid: { ...REF.grid, time: REF.grid.time + 1 } }) === null && decodeRef({ ...REF, flying: { ...REF.flying, ghost: '@@' } }) === null && decodeRef({ ...REF, vSplit: NaN }) === null && decodeRef({ trace: REF.flying.trace }) === null);
}

console.log(fails ? `${fails} FAILED` : 'ALL PASS');
process.exit(fails ? 1 : 0);
