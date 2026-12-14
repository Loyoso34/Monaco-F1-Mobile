// Corner-cut rule, without a browser (the game's own physics and timing): at the Nouvelle Chicane
// and both Swimming Pool chicanes a lap is invalid only when all four wheels are beyond the kerbs
// (the F1 rule: the kerbs are track) - two or three wheels over them are fine; a moment with all
// four off that falls between two frames still counts; driving straight on at the chicane is a
// cut; the test driver's laps stay valid.
//   node tools/track-limits-test.mjs
import { buildTrack } from '../js/track-core.js';
import { Vehicle } from '../js/physics.js';
import { Timing } from '../js/timing.js';
import { buildRacingLine, Autopilot } from '../js/autopilot.js';

// localStorage stand-in (js/settings.js reads and writes through it)
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); },
};

const T = buildTrack();
const H = 1 / 240;
let fails = 0;
const check = (name, ok, info = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  (' + info + ')' : ''}`); if (!ok) fails++; };

// one frame as the game runs it (js/main.js stepPhysics): the count of wheels off starts from the
// current one, n physics steps, then the timing looks at the car
function frame(car, tm, t, n) {
  car.offMax = car.offTrack;
  for (let j = 0; j < n; j++) { car.step(H); t += H; }
  car.events.length = 0;
  tm.update(car, t);
  return t;
}
// a timed lap in progress with the car placed at (s, d), aligned with the road, at `speed` m/s
// (plus `lat` m/s sideways, + = towards +d)
function placed(s, d, speed, lat = 0) {
  const car = new Vehicle(T, { assists: 'standard' });
  car.reset(s, d, { speed });
  if (lat) { const k = T.idxOfS(s); car.vx += T.nx[k] * lat; car.vz += T.nz[k] * lat; }
  const tm = new Timing(T);
  tm._startLap(0);
  tm.nextCp = T.checkpoints.filter((c) => c < s).length;
  let t = frame(car, tm, 0, 0);                  // (the timing's first look: where the car is)
  return { car, tm, t };
}
const kerbEdge = (s, side) => T.sample(T.halfW, s) + (side > 0 ? T.sample(T.curbL, s) : T.sample(T.curbR, s));

// 1. placed beyond the kerb by x (the car's centre, m, from the kerb's edge there), one frame at
// 60 fps: the verdict must follow the wheels (each one's surface where it touches; the kerbs
// taper, so the same x can leave two, three or four off), at three points of each zone, both sides
let rows = 0, oldOnly = 0;
const wrong = [], seen = { 2: 0, 3: 0, 4: 0 };
for (const z of T.cutZones) {
  const len = T.deltaS(z.s0, z.s1);
  for (const f of [0.25, 0.5, 0.75]) {
    const s = T.wrapS(z.s0 + len * f);
    for (const side of [1, -1]) {
      for (const x of [0.2, 0.5, 0.7, 0.9, 1.1, 1.3, 1.6]) {
        const { car, tm, t } = placed(s, side * (kerbEdge(s, side) + x), 12);
        frame(car, tm, t, 4);
        rows++;
        const off = car.offMax;
        if (seen[off] !== undefined) seen[off]++;
        if (tm.invalid !== (off >= 4) || (tm.invalid && tm.invalidReason !== 'cut')) wrong.push(`${z.name} s ${s.toFixed(0)} side ${side} x ${x}: ${off} off, invalid ${tm.invalid}`);
        if (x > 0.55 && !tm.invalid) oldOnly++;        // (the rule before: the centre 0.55 m beyond)
      }
    }
  }
}
check('beyond the kerbs: the lap is invalid exactly when all four wheels are off', wrong.length === 0 && seen[2] && seen[3] && seen[4],
  `${rows} placements with 2 / 3 / 4 wheels off: ${seen[2]} / ${seen[3]} / ${seen[4]}; ${oldOnly} of them valid now were invalid by the rule before${wrong.length ? '; ' + wrong.slice(0, 3).join('; ') : ''}`);

// 2. a moment with all four off between two frames (30 fps: 8 steps): the car just beyond the
// kerb with all four wheels, moving back towards the road at 6 m/s, so that the frame ends with
// a wheel back on the kerb - the frame's end alone would miss it
{
  const z = T.cutZones[0], s = T.wrapS(z.s0 + T.deltaS(z.s0, z.s1) * 0.25);
  let found = null;
  for (let x = 0.9; x <= 1.6 && !found; x += 0.02) {
    const { car, tm, t } = placed(s, kerbEdge(s, 1) + x, 15, -6);
    frame(car, tm, t, 8);
    if (car.offMax >= 4 && car.offTrack < 4) found = { x, car, tm };
  }
  check('all four off for a moment between two frames: the lap is invalid', found && found.tm.invalid && found.tm.invalidReason === 'cut',
    found ? `x ${found.x.toFixed(2)}: ${found.car.offMax} off during the frame, ${found.car.offTrack} at its end` : 'no such placement found');
}

// 3. straight on at the Nouvelle Chicane (no steering, half throttle from 60 m before it)
{
  const ch = T.corners.find((c) => c.id === 'chicane').s;
  const { car, tm } = placed(T.wrapS(ch - 60), 0, 20);
  let t = 0;
  for (let i = 0; i < 60 * 8 && !tm.invalid; i++) { car.setInput(0, 0.5, 0); t = frame(car, tm, t, 4); }
  check('straight on at the Nouvelle Chicane is a corner cut', tm.invalid && tm.invalidReason === 'cut', `${tm.invalidReason || 'valid'} at s ${car.s.toFixed(0)}`);
}

// 4. the test driver: two laps from the grid, both valid, no cut
{
  const line = buildRacingLine(T), ap = new Autopilot(T, line, { pace: 1 });
  const car = new Vehicle(T, { assists: 'standard' });
  car.reset(T.spawnS, T.spawnD);
  const tm = new Timing(T);
  let t = 0, cuts = 0, deepest = 0;
  tm.update(car, t);
  for (let i = 0; i < 60 * 260 && tm.lapNo < 3; i++) {
    const inp = ap.update(car, 4 * H); car.setInput(inp.steer, inp.throttle, inp.brake);
    const was = tm.invalid;
    t = frame(car, tm, t, 4);
    if (tm.invalid && !was) cuts++;
    for (const z of T.cutZones) if (T.deltaS(z.s0, car.s) >= 0 && T.deltaS(car.s, z.s1) >= 0) deepest = Math.max(deepest, car.offMax);
  }
  const laps = tm.laps.filter((l) => l.valid).length;
  check('the test driver: two valid laps, never invalidated', tm.lapNo >= 3 && laps >= 2 && cuts === 0, `${laps} valid laps (${tm.laps.map((l) => l.time.toFixed(3)).join(', ')}), most wheels off at once in a cut zone: ${deepest}`);
}

console.log(fails ? `\n${fails} FAILED` : '\nALL PASS');
process.exit(fails ? 1 : 0);
