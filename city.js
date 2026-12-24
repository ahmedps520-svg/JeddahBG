'use strict';
/* One very large picture of the city (tiles/, see tools/tiles.py) seen by a camera that follows the page's scroll position.
   A camera is {x,y,s,ax,ay}: picture point x,y stands at ax,ay (0..1) of the window, s = screen pixels per picture pixel. */
const {w: W, h: H, route: ROUTE, places: PLACES, steps: STEPS} = CITY, MPP = 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const root = getComputedStyle(document.documentElement), SEA = root.getPropertyValue('--sea').trim(), LAND = root.getPropertyValue('--land').trim(), RED = root.getPropertyValue('--red').trim(), TYPE = root.getPropertyValue('--type'), ARABIC = root.getPropertyValue('--arabic');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, stages = [], pictures = new Map();

function picture(level, x, y) {
  const key = `${level}/${x}_${y}`; let p = pictures.get(key);
  if (!p) { p = new Image(); pictures.set(key, p); p.src = `tiles/${key}.webp`; const done = () => { p.ready = true; stages.forEach(s => s.dirty = true); }; if (level === 3) p.onload = done; else p.decode().then(done, () => {}); }
  return p.ready ? p : null;
}
const pathOf = (rings, close) => { const p = new Path2D(); for (const r of rings) { r.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); if (close) p.closePath(); } return p; };
const roadAt = km => { const f = clamp(km / CITY.km) * (ROUTE.length - 1), i = Math.min(ROUTE.length - 2, f | 0); return [mix(ROUTE[i][0], ROUTE[i + 1][0], f - i), mix(ROUTE[i][1], ROUTE[i + 1][1], f - i), i]; };
const ROAD = pathOf([ROUTE]); STEPS.forEach(s => s.path = pathOf(s.poly, true)); const BUILT = pathOf(CITY.built, true);

class Stage {
  /* still = the camera does not follow the page: painted only when something changed */
  constructor(section, camera, paint, still = false) {
    Object.assign(this, {section, camera, paint, still, box: section.querySelector('.stage'), at: null, dirty: true}); this.canvas = section.querySelector('canvas'); this.g = this.canvas.getContext('2d', {alpha: false}); stages.push(this);
    new ResizeObserver(() => this.size()).observe(this.box); this.size();
  }
  size() {
    this.d = Math.min(devicePixelRatio || 1, 2); this.w = this.box.clientWidth; this.h = this.box.clientHeight; this.canvas.width = Math.round(this.w * this.d); this.canvas.height = Math.round(this.h * this.d); this.wide = this.w > this.h * 1.05; this.dirty = true; this.at = null;
  }
  frame() {
    const r = this.section.getBoundingClientRect(); if (r.bottom < 0 || r.top > this.h) return;
    if (this.still) { if (this.dirty) { this.dirty = false; this.draw(this.camera(0, this)); } return; }
    const goal = -r.top; if (this.at === null || calm) this.at = goal; const step = goal - this.at; if (Math.abs(step) < .3 && !this.dirty) return;
    this.at = Math.abs(step) < .3 || Math.abs(step) > this.h * 4 ? goal : this.at + step * .16; this.dirty = false; this.draw(this.camera(this.at, this));
  }
  screen(p) { const c = this.cam; return [(p[0] - c.x) * c.s + c.ax * this.w, (p[1] - c.y) * c.s + c.ay * this.h]; }
  inPicture(f) { const {g, d, w, h, cam: c} = this; g.save(); g.setTransform(d * c.s, 0, 0, d * c.s, d * (c.ax * w - c.x * c.s), d * (c.ay * h - c.y * c.s)); f(g, 1 / c.s); g.restore(); }
  draw(c) {
    const {g, d, w, h} = this, left = c.ax * w / c.s, right = (1 - c.ax) * w / c.s; c.x = left + right >= W ? W * c.ax : clamp(c.x, left, W - right); this.cam = c; g.setTransform(1, 0, 0, 1, 0, 0);
    const X = x => Math.round(d * ((x - c.x) * c.s + c.ax * w)), Y = y => Math.round(d * ((y - c.y) * c.s + c.ay * h)); g.fillStyle = SEA; g.fillRect(0, 0, w * d, h * d); g.fillStyle = LAND; g.fillRect(0, 0, w * d, Math.max(0, Y(0) + 1)); g.imageSmoothingQuality = 'high';
    const need = c.s * d, level = need > .56 ? 0 : need > .28 ? 1 : need > .14 ? 2 : 3;
    for (const l of level < 3 ? [3, level] : [3]) {
      const T = l === 3 ? W : 1024 * 2 ** l, x0 = Math.max(0, Math.floor((c.x - left) / T)), x1 = Math.min(Math.ceil(W / T) - 1, Math.floor((c.x + right) / T)), y0 = Math.max(0, Math.floor((c.y - c.ay * h / c.s) / T)), y1 = l === 3 ? 0 : Math.min(H / T - 1, Math.floor((c.y + (1 - c.ay) * h / c.s) / T));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const p = picture(l, x, y); if (p) { const ax = X(x * T), ay = Y(y * T); g.drawImage(p, ax, ay, X(Math.min(W, (x + 1) * T)) - ax, Y(l === 3 ? H : (y + 1) * T) - ay); } }
    }
    this.paint(this);
  }
  /* a name on a small white plate, standing on a pole */
  sign(place, a = 1, pole = 64) {
    if (a <= .02) return; const {g, d} = this, [x, y] = this.screen(place.top); if (x < -300 || x > this.w + 300) return; const f = this.w < 700 ? 14 : clamp(this.w / 118, 15, 21), pad = f * .6, tall = f * 1.95;
    g.save(); g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = a; g.font = `600 ${f}px ${TYPE}`; const en = g.measureText(place.en).width; g.font = `500 ${f}px ${ARABIC}`; const ar = g.measureText(place.ar).width, wide = en + ar + pad * 3.2, px = clamp(x - pad, 8, this.w - wide - 8), py = y - pole - tall;
    g.fillStyle = '#14181a'; g.fillRect(x - 1, y - pole, 2, pole); g.fillStyle = '#fff'; g.fillRect(px, py, wide, tall); g.fillStyle = '#14181a'; g.textBaseline = 'middle'; g.fillText(place.ar, px + wide - pad - ar, py + tall * .53); g.font = `600 ${f}px ${TYPE}`; g.fillText(place.en, px + pad, py + tall * .53); g.restore();
  }
}

const span = (st, m) => st.w / (st.wide ? m : m * .62) * MPP;
/* the whole city, its shore about half way down the window */
const start = st => st.wide ? {x: W / 2, y: 4650, s: st.w / W, ax: .5, ay: .5} : {x: 16950, y: 4700, s: st.w / 7900, ax: .5, ay: .43};
(function tick() { stages.forEach(s => s.frame()); requestAnimationFrame(tick); })();
