// HUD: lap timer, last / best, lap number, speed (km/h), gear, rev lights, damage diagram and
// transient messages. DOM text is refreshed at ~20 Hz; messages animate with opacity only.
import { fmtTime } from './settings.js';
import { SHIFT_RPM } from './physics.js';
import { t } from './i18n.js';

export class Hud {
  constructor() {
    const $ = (id) => document.getElementById(id);
    this.el = { cur: $('tCur'), delta: $('tDelta'), last: $('tLast'), best: $('tBest'), lap: $('lapNo'), gear: $('gear'), speed: $('speed'), revs: $('revs'), m1: $('msg1'), m2: $('msg2'), camLabel: $('camLabel'), fps: $('fps') };
    this.el.bestLine = this.el.best.parentElement; this.el.bestLbl = this.el.bestLine.querySelector('.lbl');
    Object.assign(this.el, { hud: $('hud'), controls: $('controls'), dash: $('dash'), steer: $('steerZone'), pedals: $('pedals') });
    // the layout is worked out again after anything that moves the boxes (see layout())
    this.cockpit = false; this.laidOut = false;
    const redo = () => { this.laidOut = false; };
    addEventListener('resize', redo);
    screen.orientation?.addEventListener?.('change', redo);
    document.fonts?.addEventListener?.('loadingdone', redo);
    for (let i = 0; i < 15; i++) { const d = document.createElement('i'); this.el.revs.appendChild(d); }
    this.revEls = [...this.el.revs.children];
    this.secEls = [...document.getElementById('secs').children];
    this.acc = 0; this.queue = []; this.showing = [null, null];
    this.dmgEls = {};
    for (const id of ['fwL', 'fwR', 'nose', 'wheelFL', 'wheelFR', 'body', 'wheelRL', 'wheelRR', 'rw']) this.dmgEls[id] = document.getElementById('dm-' + id);
    this.lastDmgVer = -1; this.camLabelT = 0;
    this.prev = {};
  }
  flashCamera(label) { this.el.camLabel.textContent = label; this.el.camLabel.style.opacity = '1'; this.camLabelT = 1.6; }
  // messages are kept as a key + values and rendered when shown, so they always appear (and
  // stay) in the current language
  message(key, vars, kind = '', dur = 2.5) { this.queue.push({ key, vars, kind, dur }); }
  clearMessages() {
    this.queue.length = 0;
    for (let i = 0; i < 2; i++) { this.showing[i] = null; const el = i ? this.el.m2 : this.el.m1; el.classList.remove('on'); el.textContent = ''; }
  }
  // the camera view (the cockpit keeps the panel at the top: the steering wheel is below)
  setView(cockpit) { this.cockpit = cockpit; this.el.hud.classList.toggle('cockpitView', cockpit); this.laidOut = false; this.layout(); }
  // Where the speed / gear / revs panel and the delta go on this screen, measured (the safe
  // areas of a phone with a notch, the steering pad and the pedals, this language's labels):
  // the panel at the bottom centre when it fits there between the steering pad and the pedals at
  // 80 % of its size or more, else (and always in the cockpit) at the top centre, scaled to clear
  // the timing tower and the camera's name; the delta beside the lap time when its widest text
  // fits left of the panel, else under the tower.
  layout() {
    const el = this.el, hud = el.hud;
    if (!hud.classList.contains('on') || !el.controls.classList.contains('on')) return;   // once on screen
    this.laidOut = true;
    const W = innerWidth, GAP = 8, rc = (e) => e.getBoundingClientRect();
    hud.classList.remove('dashTop', 'deltaLow');
    const dw = el.dash.offsetWidth, steer = rc(el.steer), ped = rc(el.pedals), cur = rc(el.cur);
    // the longest lap label and camera name in this language (both shown for a moment)
    const widest = (e, texts) => { const keep = e.textContent; let w = 0; for (const x of texts) { e.textContent = x; w = Math.max(w, e.offsetWidth); } e.textContent = keep; return w; };
    const lapR = rc(el.lap).left + widest(el.lap, [t('hud.outLap'), t('hud.lap', { n: 88 }) + t('hud.invalid')]);
    const camL = rc(el.camLabel).right - widest(el.camLabel, ['cockpit', 'tcam', 'chase'].map((m) => t('cam.' + m)));
    const sBottom = (2 * Math.min(W / 2 - steer.right, ped.left - W / 2) - 2 * GAP) / dw;
    const top = this.cockpit || sBottom < 0.8;
    const s = top ? Math.max(0.5, Math.min(0.74, (2 * Math.min(W / 2 - Math.max(cur.right, lapR), camL - W / 2) - 2 * GAP) / dw)) : Math.min(1, sBottom);
    hud.classList.toggle('dashTop', top);
    hud.style.setProperty('--dashS', s.toFixed(3));
    const dl = el.delta, cls = dl.className;
    dl.className = 'delta split';
    const dlW = widest(dl, ['S2  +0.000', 'S2  25.537']);
    dl.className = cls;
    hud.classList.toggle('deltaLow', top && cur.right + 6 + dlW + GAP > W / 2 - s * dw / 2);
  }
  // language switch: rewrite the text fields on the next refresh and the messages on screen now
  relabel() {
    this.prev.lap = null; this.laidOut = false;
    for (let i = 0; i < 2; i++) { const s = this.showing[i]; if (s) (i ? this.el.m2 : this.el.m1).textContent = t(s.key, s.vars); }
  }

  set(k, el, v) { if (this.prev[k] !== v) { this.prev[k] = v; el.textContent = v; } }

  update(dt, car, timing, simTime, fps) {
    if (!this.laidOut) this.layout();
    this.acc += dt;
    if (this.camLabelT > 0) { this.camLabelT -= dt; if (this.camLabelT <= 0) this.el.camLabel.style.opacity = '0'; }
    // messages: two slots
    for (let i = 0; i < 2; i++) {
      const s = this.showing[i];
      if (s) { s.t -= dt; if (s.t <= 0) { this.showing[i] = null; const el = i ? this.el.m2 : this.el.m1; el.classList.remove('on'); setTimeout(() => { if (!this.showing[i]) el.textContent = ''; }, 300); } }
    }
    while (this.queue.length && (!this.showing[0] || !this.showing[1])) {
      const m = this.queue.shift();
      const i = !this.showing[0] ? 0 : 1;
      const el = i ? this.el.m2 : this.el.m1;
      el.textContent = t(m.key, m.vars); el.className = 'm on ' + (m.kind || '');
      this.showing[i] = { t: m.dur, key: m.key, vars: m.vars };
    }
    if (this.acc < 0.05) return;
    this.acc = 0;
    const kmh = Math.round(car.speed * 3.6);
    this.set('speed', this.el.speed, String(kmh));
    this.set('gear', this.el.gear, car.reverse ? 'R' : (car.speed < 0.6 && car.input.throttle < 0.05 ? 'N' : String(car.gear)));
    // rev lights: green 5 / red 5 / blue 5 from ~9,800 rpm to the shift point; flash at the limit
    const f = (car.rpm - 9600) / (SHIFT_RPM - 9600);
    const n = Math.max(0, Math.min(15, Math.round(f * 15)));
    if (this.prev.revN !== n) {
      this.prev.revN = n;
      this.revEls.forEach((e, i) => { e.className = i < n ? (i < 5 ? 'g' : i < 10 ? 'r' : 'b') : ''; });
    }
    this.el.revs.classList.toggle('flash', car.rpm > SHIFT_RPM + 150);
    const cur = timing.current(simTime);
    this.set('cur', this.el.cur, timing.state === 'out' ? '0:00.000' : fmtTime(cur));
    this.el.cur.classList.toggle('invalid', timing.invalid);
    // live delta to the reference lap (js/timing.js): − ahead (green), + behind (red); held for
    // a moment at each sector line and at the line (the split), with the sector's number
    const running = timing.state === 'running';
    const sp = running && timing.split && simTime - timing.split.at < 2.5 ? timing.split : null;
    const dl = sp ? sp.d : timing.delta ? timing.delta(car.s, simTime) : null;
    const da = dl == null ? 0 : Math.abs(dl);
    const dTxt = dl == null ? '' : `${dl < 0 ? '−' : '+'}${da < 10 ? da.toFixed(3) : da.toFixed(1)}`;
    this.set('delta', this.el.delta, sp ? `S${sp.i + 1}  ${dl == null ? (sp.t < 60 ? sp.t.toFixed(3) : fmtTime(sp.t)) : dTxt}` : dTxt);
    const dc = dl == null ? (sp ? 'delta split' : 'delta') : dl < 0 ? 'delta ahead' : 'delta behind';
    if (this.prev.deltaCls !== dc) { this.prev.deltaCls = dc; this.el.delta.className = dc; }
    // sectors of this lap (the last lap's for the first seconds of the next)
    const held = running && timing.lapCls && timing.secN === 0 && simTime - timing.lapClsAt < 4 ? timing.lapCls : null;
    for (let i = 0; i < 3; i++) {
      const c = !running ? '' : held ? held[i] : timing.secCls[i] || (i === timing.secN ? 'now' : '');
      if (this.prev['sec' + i] !== c) { this.prev['sec' + i] = c; this.secEls[i].className = c; }
    }
    this.set('last', this.el.last, fmtTime(timing.last));
    // before the player's first lap the test driver's lap is the reference: its time (from the
    // grid or flying, as this lap) is the target, in the ghost's colour, where the best lap will be
    const tgt = timing.best == null && !!timing.refIsDriver?.();
    if (this.prev.tgt !== tgt) {
      this.prev.tgt = tgt;
      this.el.bestLine.classList.toggle('target', tgt);
      this.el.bestLbl.dataset.i18n = tgt ? 'hud.target' : 'hud.best'; this.el.bestLbl.textContent = t(this.el.bestLbl.dataset.i18n);
    }
    this.set('best', this.el.best, fmtTime(tgt ? timing.driverLap().time : timing.best));
    this.set('lap', this.el.lap, timing.state === 'out' ? t('hud.outLap') : t('hud.lap', { n: timing.lapNo }) + (timing.invalid ? t('hud.invalid') : ''));
    if (fps != null) this.set('fps', this.el.fps, fps);
    // damage diagram
    const dm = car.damage;
    if (dm.version !== this.lastDmgVer) {
      this.lastDmgVer = dm.version;
      const lvl = (p) => dm.level(p);
      const setL = (id, l) => { const e = this.dmgEls[id]; e.classList.toggle('d1', l === 1); e.classList.toggle('d2', l >= 2); };
      setL('fwL', lvl('fwL')); setL('fwR', lvl('fwR')); setL('nose', lvl('nose'));
      for (const w of ['FL', 'FR', 'RL', 'RR']) setL('wheel' + w, lvl('wheel' + w));
      setL('rw', Math.max(lvl('rwL'), lvl('rwR')));
      setL('body', Math.max(lvl('sidepodL'), lvl('sidepodR'), lvl('floorL'), lvl('floorR'), lvl('diffuser'), lvl('gearbox')));
    }
  }
}
