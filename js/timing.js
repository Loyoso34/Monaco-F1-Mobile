// Time trial rules: timing starts on the first FORWARD crossing of the start/finish line; a lap
// counts only if every checkpoint was passed in order and the line is crossed forward again.
// Reverse crossings never start or complete a lap. Cutting the Nouvelle Chicane or either
// Swimming Pool chicane invalidates the lap immediately ("Lap invalid — corner cut."); the
// player continues and a fresh lap starts at the next valid forward crossing.
// Live delta: every lap records the time it reaches each ~10 m of the lap; the best lap's record
// (stored with it) is the reference, so at any point the driver sees the time gained or lost
// against it (the last completed lap stands in until a best lap with a record exists).
// Ghost: every lap also records the car's pose 20 times a second of lap time; the reference
// lap's poses are stored with it and replayed as the ghost car (js/ghost.js).
// Sectors: the lap's three sectors (boundaries in track.sectors). Each one completed is rated
// 'p' (purple: the best time ever set in it), 'g' (green: faster than the reference lap there),
// 'y' (yellow: slower) or 'x' (the lap is invalid); the best sectors of valid laps are stored
// and their sum is the ideal lap.
// The line and the sector lines are timed at the moment the car reached them, interpolated
// within the frame, so a lap time does not depend on the frame rate.
import { loadBest, saveBest, loadSectors, saveSectors } from './settings.js';

const STEP = 10;                                  // ~metres between the points of a lap's time trace
export const GHOST_HZ = 20;                       // ghost poses per second of lap time
export const GHOST_STRIDE = 6;                    // x, y, z, pitch, yaw, roll (the car's transform)
const GHOST_MAX_S = 300;                          // a longer lap keeps no ghost

// the car's pose at every 1/GHOST_HZ s of lap time, interpolated between frames
class GhostRecorder {
  constructor() { this.buf = new Float32Array(GHOST_MAX_S * GHOST_HZ * GHOST_STRIDE); this.n = 0; this.prev = new Float32Array(GHOST_STRIDE); this.prevT = 0; this.ok = false; }
  // (t0: how far into the lap the car already is, the line having been crossed within the frame)
  start(pose, t0 = 0) { this.n = 0; this.ok = true; this.prevT = t0; this.prev.set(pose); this.add(t0, pose); }
  add(t, pose) {
    if (!this.ok) return;
    const H = 1 / GHOST_HZ, S = GHOST_STRIDE;
    while (this.n * H <= t + 1e-9) {
      if ((this.n + 1) * S > this.buf.length) { this.ok = false; return; }
      const f = t > this.prevT ? (this.n * H - this.prevT) / (t - this.prevT) : 1, o = this.n * S;
      for (let j = 0; j < S; j++) {
        const a = this.prev[j];
        let d = pose[j] - a;
        if (j === 4) d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;   // yaw: the short way round
        this.buf[o + j] = a + d * f;
      }
      this.n++;
    }
    this.prev.set(pose); this.prevT = t;
  }
  take() { return this.ok && this.n > 1 ? this.buf.slice(0, this.n * GHOST_STRIDE) : null; }
}

export class Timing {
  constructor(track) {
    this.T = track;
    const b = loadBest();
    this.best = b?.time ?? null;
    // points evenly spaced so that the last one falls on the line (the lap time itself)
    this.nSeg = Math.round(track.L / STEP); this.step = track.L / this.nSeg; this.nPts = this.nSeg + 1;
    this.bestTrace = b && Array.isArray(b.trace) && b.trace.length === this.nPts ? b.trace : null;
    this.bestGhost = this.bestTrace && b.ghostData && b.ghostData.length >= (b.time - 0.5) * GHOST_HZ * GHOST_STRIDE ? b.ghostData : null;
    this.lastTrace = null; this.lastGhost = null;
    this.rec = new GhostRecorder(); this.pose = new Float32Array(GHOST_STRIDE);
    this.secS = track.sectors.slice(0, 2);       // the S1|S2 and S2|S3 lines (m from the line)
    this.bestSec = loadSectors() || this._sectorsOf(this.bestTrace) || [null, null, null];
    this.messages = [];
    this.reset();
  }
  reset() {
    this.state = 'out';         // 'out' (not started) | 'running'
    this.lapStart = 0; this.nextCp = 0; this.invalid = false; this.invalidReason = '';
    this.last = null; this.lapNo = 0; this.prevS = null; this.prevSign = 0;
    this.trace = null; this.traceN = 0; this.prevT = 0;
    // sectors of the lap in progress: time, rating; the last split (shown for a moment by the
    // HUD) and the last lap's ratings (shown at the start of the next one)
    this.secN = 0; this.secT = [null, null, null]; this.secAt = [0, 0]; this.secCls = ['', '', ''];
    this.split = null; this.lapCls = null; this.lapClsAt = 0; this.refSec = null; this.refSplit = null;
  }
  clearBest() { this.best = null; this.bestTrace = null; this.bestGhost = null; this.bestSec = [null, null, null]; }
  // sum of the best sectors (null until each has one)
  ideal() { return this.bestSec.every((x) => x != null) ? this.bestSec[0] + this.bestSec[1] + this.bestSec[2] : null; }
  // a traced lap's time at the two sector lines and the lap's end, and its three sector times
  _splitsOf(trace) {
    if (!trace) return null;
    const at = (sb) => { const x = sb / this.step, i = Math.min(Math.floor(x), trace.length - 2); return trace[i] + (trace[i + 1] - trace[i]) * (x - i); };
    return [at(this.secS[0]), at(this.secS[1]), trace[trace.length - 1]];
  }
  _sectorsOf(trace) { const a = this._splitsOf(trace); return a && [a[0], a[1] - a[0], a[2] - a[1]]; }
  // the ghost of the lap the delta compares against (null: none recorded)
  refGhost() { return this.bestTrace ? this.bestGhost : this.lastTrace ? this.lastGhost : null; }

  // time gained (< 0) or lost (> 0) at this point of the lap against the reference lap
  delta(s, simTime) {
    const ref = this.bestTrace || this.lastTrace;
    if (this.state !== 'running' || !ref) return null;
    const x = s / this.step, i = Math.floor(x);
    if (i < 0 || i + 1 >= ref.length || i > this.traceN) return null;
    return (simTime - this.lapStart) - (ref[i] + (ref[i + 1] - ref[i]) * (x - i));
  }
  // Teleports (reset car) must not register as crossings
  teleport(s) { this.prevS = s; }

  current(simTime) { return this.state === 'running' ? simTime - this.lapStart : null; }

  invalidate(reason) {
    if (this.state !== 'running' || this.invalid) return;
    this.invalid = true; this.invalidReason = reason;
    this.messages.push({ key: reason === 'cut' ? 'msg.cut' : 'msg.reset', kind: 'bad', dur: 3.2 });
  }

  update(car, simTime) {
    const T = this.T, s = car.s, L = T.L;
    const pt = this.prevT; this.prevT = simTime; this.now = simTime;
    const pose = this.pose;
    pose[0] = car.x; pose[1] = car.y + car.heave; pose[2] = car.z; pose[3] = car.yRoadPitch; pose[4] = car.psi; pose[5] = -car.yRoadRoll;
    if (this.prevS === null) { this.prevS = s; return; }
    const ps = this.prevS;
    this.prevS = s;
    const ds = T.deltaS(ps, s);
    if (Math.abs(ds) > 30) return;                 // projection jump / teleport
    // direction of travel along the track
    const k = T.idxOfS(s);
    const vAlong = car.vx * T.tx[k] + car.vz * T.tz[k];
    const crossedLine = (ps > L - 40 && s < 40 && ds > 0) || (ps < 40 && s > L - 40 && ds < 0);
    const onTrack = Math.abs(car.d) < Math.max(T.sample(T.barL, s), T.sample(T.barR, s)) + 1;
    let started = false;
    if (crossedLine && onTrack) {
      // the moment the car reached the line, within this frame; (the frame on the line ends the
      // lap's ghost and starts the next one's)
      const tx = pt + (simTime - pt) * Math.max(0, Math.min(1, (L - ps) / ds));
      if (ds > 0 && vAlong > 0) { if (this.state === 'running') this.rec.add(simTime - this.lapStart, pose); this._forwardCross(tx); started = true; }
      else if (ds < 0) this._reverseCross();
    }
    // sector lines (the time interpolated within the frame, as for the line)
    if (this.state === 'running' && !started && ds > 0 && this.secN < 2) {
      const sb = this.secS[this.secN], a = T.deltaS(ps, sb);
      if (a > 0 && T.deltaS(sb, s) >= 0) {
        const split = pt + (simTime - pt) * Math.min(1, a / ds) - this.lapStart;
        this._sector(this.secN, split - (this.secN ? this.secAt[this.secN - 1] : 0), split);
        this.secAt[this.secN++] = split;
      }
    }
    // the lap's time trace: when the car passes each 10 m point (interpolated within the frame)
    if (this.state === 'running' && this.trace && !started && ds > 0) {
      while (this.traceN < this.nSeg && ps < this.traceN * this.step && s >= this.traceN * this.step) {
        const f = (this.traceN * this.step - ps) / (s - ps);
        this.trace[this.traceN++] = pt + (simTime - pt) * f - this.lapStart;
      }
    }
    if (this.state === 'running' && !started) this.rec.add(simTime - this.lapStart, pose);
    // checkpoints (in order)
    if (this.state === 'running') {
      const cps = T.checkpoints;
      if (this.nextCp < cps.length) {
        const cp = cps[this.nextCp];
        if (ds > 0 && T.deltaS(ps, cp) > 0 && T.deltaS(cp, s) >= 0 && vAlong > 0) this.nextCp++;
      }
      if (this.nextCp > 0 && ds < 0) {
        const cp = cps[this.nextCp - 1];
        if (T.deltaS(s, cp) > 0 && T.deltaS(cp, ps) >= 0) this.nextCp--;   // backed over it
      }
      // corner cuts
      for (const z of T.cutZones) {
        if (T.deltaS(z.s0, s) >= 0 && T.deltaS(s, z.s1) >= 0) {
          const curb = car.d > 0 ? T.sample(T.curbL, s) : T.sample(T.curbR, s);
          const limit = T.sample(T.halfW, s) + curb + 0.55;
          if (Math.abs(car.d) > limit) this.invalidate('cut');
        }
      }
    }
  }

  _forwardCross(t) {
    if (this.state === 'out') {
      this._startLap(t);
      this.messages.push({ key: 'msg.lapStarted', kind: 'good', dur: 1.6 });
      return;
    }
    const complete = this.nextCp >= this.T.checkpoints.length;
    if (complete && this.secN === 2) {
      this._sector(2, t - this.lapStart - this.secAt[1], t - this.lapStart);
      if (!this.invalid) {
        for (let i = 0; i < 3; i++) if (this.bestSec[i] == null || this.secT[i] < this.bestSec[i]) this.bestSec[i] = this.secT[i];
        saveSectors(this.bestSec);
      }
      this.lapCls = this.secCls.slice(); this.lapClsAt = t;
    }
    if (complete && !this.invalid) {
      const lap = t - this.lapStart;
      this.last = lap;
      if (this.trace && this.traceN === this.nSeg) this.trace[this.traceN++] = lap;   // the line itself
      const traced = this.trace && this.traceN >= this.nPts ? this.trace.slice() : null;
      const ghost = traced ? this.rec.take() : null;
      if (traced) { this.lastTrace = traced; this.lastGhost = ghost; }
      const pb = this.best === null || lap < this.best;
      // (a best lap without a full trace has no record: the last traced lap stands in as the reference)
      if (pb) { this.best = lap; this.bestTrace = traced; this.bestGhost = ghost; saveBest(lap, traced, ghost); }
      this.messages.push({ key: pb ? 'msg.pb' : 'msg.lap', vars: { t: fmt(lap) }, kind: pb ? 'best' : 'good', dur: 4.5, lap });
    } else if (complete && this.invalid) {
      this.messages.push({ key: 'msg.notCounted', kind: 'bad', dur: 2.5 });
    }
    this._startLap(t);
  }
  _reverseCross() {
    // never starts or completes a lap; the lap in progress no longer counts
    if (this.state === 'running') { this.invalid = true; this.invalidReason = 'reverse'; this.nextCp = 0; }
  }
  _startLap(t) {
    this.state = 'running'; this.lapStart = t; this.nextCp = 0; this.invalid = false; this.invalidReason = ''; this.lapNo++;
    this.trace = new Array(this.nPts); this.trace[0] = 0; this.traceN = 1;
    this.rec.start(this.pose, (this.now ?? t) - t);
    // this lap's sectors, rated against the reference lap's (the one the delta compares against)
    const ref = this.bestTrace || this.lastTrace;
    this.secN = 0; this.secT = [null, null, null]; this.secCls = ['', '', ''];
    this.refSplit = this._splitsOf(ref); this.refSec = this._sectorsOf(ref);
  }
  // a sector completed: its time t and the lap's time at its end
  _sector(i, t, split) {
    const best = this.bestSec[i], ref = this.refSec;
    const cls = this.invalid ? 'x' : best == null || t < best ? 'p' : ref && t < ref[i] ? 'g' : 'y';
    this.secT[i] = t; this.secCls[i] = cls;
    this.split = { i, t, cls, d: this.refSplit ? split - this.refSplit[i] : null, at: this.now };
  }
}
function fmt(t) { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(3).padStart(6, '0')}`; }
