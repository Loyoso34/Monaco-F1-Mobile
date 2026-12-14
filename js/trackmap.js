// Track map on the driving HUD: the circuit as the broadcast graphic shows Monaco (turned 42 deg
// from north, so the long axis runs across and the hairpin is on the right), the start / finish
// and the two sector lines, the player's car and the ghost (the reference lap).
//
// The outline is an SVG drawn once. The two markers are separate composited layers moved with
// transforms (no layout and no repaint while driving), and a transform is written only when a
// marker has moved by a quarter of a pixel.

const ANGLE = -42 * Math.PI / 180;
const NS = 'http://www.w3.org/2000/svg';

// Ramer-Douglas-Peucker on a closed polyline (iterative): keeps the points that matter at this
// tolerance (metres)
function simplify(P, eps) {
  const n = P.length, keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = P[a], [bx, by] = P[b];
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy);
    let im = -1, dm = eps;
    for (let i = a + 1; i < b; i++) {
      // (a closed loop starts with a zero-length chord: the distance to its end point then)
      const d = l > 1e-6 ? Math.abs((P[i][0] - ax) * dy - (P[i][1] - ay) * dx) / l : Math.hypot(P[i][0] - ax, P[i][1] - ay);
      if (d > dm) { dm = d; im = i; }
    }
    if (im > 0) { keep[im] = 1; stack.push([a, im], [im, b]); }
  }
  return P.filter((_, i) => keep[i]);
}

export class TrackMap {
  constructor(el, track) {
    this.el = el; this.track = track;
    this.c = Math.cos(ANGLE); this.s = Math.sin(ANGLE);
    const N = track.N, P = new Array(N);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (let k = 0; k < N; k++) {
      const [u, v] = this._uv(track.px[k], track.pz[k]);
      P[k] = [u, v];
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    // margin around the outline for the stroke and the markers (metres)
    const m = 28;
    this.o = [u0 - m, v0 - m]; this.W = u1 - u0 + 2 * m; this.H = v1 - v0 + 2 * m;
    const pts = simplify(P.concat([P[0]]), 0.8);
    const f = (p) => `${(p[0] - this.o[0]).toFixed(1)} ${(p[1] - this.o[1]).toFixed(1)}`;
    const d = 'M' + pts.map(f).join('L') + 'Z';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${this.W.toFixed(1)} ${this.H.toFixed(1)}`);
    svg.setAttribute('aria-hidden', 'true');
    const path = (cls, dd) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', dd); p.setAttribute('class', cls); p.setAttribute('vector-effect', 'non-scaling-stroke'); svg.appendChild(p); return p; };
    path('case', d); path('road', d);
    // start / finish and the sector lines: short bars across the track
    const tick = (s, half) => {
      const p = track.pointAt(s, half), q = track.pointAt(s, -half);
      return 'M' + f(this._uv(p.x, p.z)) + 'L' + f(this._uv(q.x, q.z));
    };
    path('sec', tick(track.sectors[0], 26) + tick(track.sectors[1], 26));
    path('sf', tick(0, 30));
    el.replaceChildren(svg);
    this.dots = {};
    for (const k of ['ghost', 'car']) {
      const i = document.createElement('i'); i.className = k; i.hidden = true; el.appendChild(i);
      this.dots[k] = { el: i, x: NaN, y: NaN, on: false };
    }
    this.k = 0;                     // map units -> CSS px (0: measure on the next update)
    addEventListener('resize', () => { this.k = 0; });
  }
  _uv(x, z) { return [this.c * x + this.s * z, -this.s * x + this.c * z]; }
  // where the outline sits in the element (preserveAspectRatio: xMidYMid meet)
  _measure() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return false;
    this.k = Math.min(w / this.W, h / this.H);
    this.ox = (w - this.W * this.k) / 2; this.oy = (h - this.H * this.k) / 2;
    return true;
  }
  _place(key, x, z) {
    const dot = this.dots[key];
    if (x == null) { if (dot.on) { dot.on = false; dot.el.hidden = true; } return; }
    if (!dot.on) { dot.on = true; dot.el.hidden = false; }
    const [u, v] = this._uv(x, z);
    const px = Math.round(((u - this.o[0]) * this.k + this.ox) * 4) / 4;
    const py = Math.round(((v - this.o[1]) * this.k + this.oy) * 4) / 4;
    if (px === dot.x && py === dot.y) return;
    dot.x = px; dot.y = py;
    dot.el.style.transform = `translate3d(${px}px,${py}px,0)`;
  }
  // car: world position; ghost: world position of the reference lap's car, or null
  update(car, ghost) {
    if (!this.k && !this._measure()) return;
    this._place('car', car.x, car.z);
    if (ghost) this._place('ghost', ghost.x, ghost.z); else this._place('ghost', null);
  }
}
