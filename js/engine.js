// Cut-out animation engine. Everything is posed "on twos": 12.5 drawings a second, as in the film that inspired it.
// A 2D canvas draws the puppets; a WebGL pass then weaves the whole picture into linen. The weave is fixed: only the puppets move.
import { ART, STRIP } from './art.js';
import { glyph, glyphLines, measure, GAP } from './letters.js';

export const STEP = 0.08;
export const C = { navy: '#16222c', linen: '#d8cfbb', cream: '#ece3cf', ink: '#26333a', terra: '#a8492f', gold: '#cf9a35', green: '#7e8a56', dolive: '#43432f', blue: '#2f4d63', sky: '#5d7a88', red: '#9c2f2a', wood: '#7a5230', brick: '#a5593c' };

// ---- maths ------------------------------------------------------------------------------------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, x) => a + (b - a) * x;
export const out3 = x => 1 - (1 - x) ** 3;
export const inout = x => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2;
export const back = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
export const wave = (t, period, ph = 0) => Math.sin((t / period + ph) * Math.PI * 2);
export const hop = (t, period, amp, ph = 0) => -Math.abs(Math.sin((t / period + ph) * Math.PI)) * amp;
export const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const deg = Math.PI / 180;

// ---- panel coordinate grids: where each illustration sat on the photographed panel ---------------
const GR = { A: [0, 0, 1500], coron: [20, 180, 1300], fish: [1180, 140, 1040], church: [2120, 90, 980], hall: [3100, 60, 1700], may: [1120, 840, 1780], esther: [2780, 1060, 600], pill: [3220, 820, 1400], picton: [4500, 880, 500], fair: [20, 1820, 1200], cows: [1130, 2000, 1440], app: [2480, 1830, 950], coach: [3330, 1550, 1670], wagon: [0, 80, 1560], saints: [1280, 60, 1190], boer: [2380, 200, 1360], queen: [3660, 60, 1220], town: [0, 860, 1420], bus: [1440, 1180, 1060], sheep: [2440, 1060, 1120], cafe: [3480, 1320, 1360], scrum: [640, 1900, 1340], fash: [1840, 1980, 1460], market: [3220, 1960, 1630], dog: [0, 2380, 420], crest: [0, 0, 1500] };
const gp = (g, x, y) => { const [ox, oy, w] = GR[g], s = w / 1500; return [ox + x * s, oy + y * s]; };

// ---- images -----------------------------------------------------------------------------------
const imgs = new Map(), tints = new Map();
export function load(names) {
  return Promise.all(names.map(n => {
    if (!imgs.has(n)) {
      const im = new Image(), src = new URL(`../assets/art/${n}.webp`, import.meta.url).href, rec = { im, ok: false }; imgs.set(n, rec); im.decoding = 'async';
      // a dropped request would leave a figure out of its scene, so ask twice more before giving up
      const ask = left => { im.src = src; return im.decode().then(() => { rec.ok = true; }).catch(() => left ? new Promise(r => setTimeout(r, 500 * (3 - left))).then(() => ask(left - 1)) : imgs.delete(n)); };
      rec.p = ask(2);
    }
    return imgs.get(n).p;
  }));
}
export function evict(keep) { for (const n of imgs.keys()) if (!keep.has(n)) { imgs.delete(n); for (const k of tints.keys()) if (k.startsWith(n + '|')) tints.delete(k); } }
const get = n => { const r = imgs.get(n); return r && r.ok ? r.im : null; };
function tinted(n, col, a) {
  const k = `${n}|${col}|${a}`; if (tints.has(k)) return tints.get(k);
  const im = get(n); if (!im) return null;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d');
  x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
  tints.set(k, c); return c;
}

// ---- thread -----------------------------------------------------------------------------------
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const q = v => clamp(Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f), 0, 255); return `rgb(${q(n >> 16)},${q(n >> 8 & 255)},${q(n & 255)})`; };
function walk(pts, fn, d, g, upto) {
  // calls fn(ax, ay, bx, by, i) for stitches of length d separated by g along a polyline
  let need = d, on = true, i = 0, acc = 0, sx = pts[0][0], sy = pts[0][1];
  for (let k = 1; k < pts.length; k++) {
    let [ax, ay] = pts[k - 1]; const [bx, by] = pts[k]; let L = Math.hypot(bx - ax, by - ay); if (!L) continue;
    const ux = (bx - ax) / L, uy = (by - ay) / L;
    while (L >= need) {
      ax += ux * need; ay += uy * need; L -= need; acc += need; if (acc > upto) return;
      if (on) { fn(sx, sy, ax, ay, i++); need = g || .001; if (!g) { sx = ax; sy = ay; need = d; continue; } on = false; } else { sx = ax; sy = ay; need = d; on = true; }
    }
    need -= L; acc += L;
  }
  if (on && need < d * .6) fn(sx, sy, pts.at(-1)[0], pts.at(-1)[1], i);
}
export const plen = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };

/** Drawing surface handed to each scene. World units: y 0 to 900 (ground near 860), x centred on 0. */
export class Pen {
  constructor(ctx) { this.x = ctx; this.g = 'A'; this.glyphs = new Map(); }
  // running stitch
  run(pts, { c = C.cream, w = 4, d = 15, g = 9, p = 1 } = {}) {
    const x = this.x, a = new Path2D(), up = p >= 1 ? 1e9 : plen(pts) * p; if (p <= 0) return;
    walk(pts, (ax, ay, bx, by) => { a.moveTo(ax, ay); a.lineTo(bx, by); }, d, g, up);
    x.lineCap = 'round'; x.lineWidth = w; x.save(); x.translate(0, w * .4); x.strokeStyle = 'rgba(0,0,0,.32)'; x.stroke(a); x.restore();
    x.strokeStyle = c; x.stroke(a); x.save(); x.translate(-w * .1, -w * .2); x.lineWidth = w * .32; x.strokeStyle = 'rgba(255,255,255,.28)'; x.stroke(a); x.restore();
  }
  // stem stitch: a continuous twisted rope of short slanted stitches
  stem(pts, { c = C.cream, w = 5, p = 1, d = w * 2.1 } = {}) {
    if (p <= 0) return; const x = this.x, A = new Path2D(), B = new Path2D(), n = w * .22, up = p >= 1 ? 1e9 : plen(pts) * p;
    walk(pts, (ax, ay, bx, by, i) => { const L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L * n, ny = (bx - ax) / L * n, ex = (bx - ax) * .22, ey = (by - ay) * .22, P = i % 2 ? A : B; P.moveTo(ax - ex + nx, ay - ey + ny); P.lineTo(bx + ex - nx, by + ey - ny); }, d, 0, up);
    x.lineCap = 'round'; x.lineWidth = w;
    x.save(); x.translate(0, w * .34); x.strokeStyle = 'rgba(0,0,0,.3)'; x.stroke(A); x.stroke(B); x.restore();
    x.strokeStyle = shade(c, .84); x.stroke(A); x.strokeStyle = c; x.stroke(B);
    x.save(); x.translate(-w * .08, -w * .18); x.lineWidth = w * .26; x.strokeStyle = 'rgba(255,255,255,.25)'; x.stroke(B); x.restore();
  }
  // laid-and-couched fill: flat wool with parallel thread lines
  laid(pts, c, { a = 25, gap = 7, edge, ew = 5 } = {}) {
    const x = this.x, p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath();
    x.fillStyle = c; x.fill(p); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [u, v] of pts) { x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
    x.save(); x.clip(p); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2; x.translate(cx, cy); x.rotate(a * deg);
    const l = new Path2D(); for (let v = -R; v < R; v += gap) { l.moveTo(-R, v); l.lineTo(R, v); } x.lineWidth = gap * .3; x.strokeStyle = 'rgba(0,0,0,.17)'; x.stroke(l); x.translate(0, gap * .4); x.strokeStyle = 'rgba(255,255,255,.12)'; x.stroke(l); x.restore();
    if (edge) this.stem([...pts, pts[0]], { c: edge, w: ew });
  }
  // place a group so that grid point (gx, gy) of an illustration lands on world (X, Y)
  at(g, gx, gy, X, Y, K, fn, { flip = 0, r = 0, sy = 1 } = {}) {
    const x = this.x, og = this.g; this.g = g; x.save(); x.translate(X, Y); x.rotate(r); x.scale(flip ? -K : K, K * sy); const [px, py] = gp(g, gx, gy); x.translate(-px, -py); fn(this); x.restore(); this.g = og;
  }
  q(gx, gy) { return gp(this.g, gx, gy); }
  // draw one cut-out inside a group; pv is the joint (grid coordinates) it swings on
  part(n, { dx = 0, dy = 0, r = 0, pv, sx = 1, sy = 1, a = 1, tint } = {}) {
    const m = ART[n], im = tint ? tinted(n, tint[0], tint[1]) : get(n); if (!m) throw new Error('no art ' + n); this.used?.add(n); if (!im || a <= 0) return;
    const x = this.x, s = GR[this.g][2] / 1500; x.save(); if (a < 1) x.globalAlpha *= a; x.translate(dx * s, dy * s);
    if (pv) { const [px, py] = gp(this.g, pv[0], pv[1]); x.translate(px, py); x.rotate(r); x.scale(sx, sy); x.translate(-px, -py); }
    x.drawImage(im, m[0], m[1], m[2], m[3]); x.restore();
  }
  // a free-standing cut-out, feet at (X, Y), scaled by K relative to its natural size
  spr(n, X, Y, { K = 1, flip = 0, r = 0, a = 1, tint, ax = .5, ay = 1, sy = 1 } = {}) {
    const m = ART[n], im = tint ? tinted(n, tint[0], tint[1]) : get(n); if (!m) throw new Error('no art ' + n); this.used?.add(n); if (!im || a <= 0) return;
    const w = m[2] * m[4] * K, h = m[3] * m[4] * K, x = this.x; x.save(); if (a < 1) x.globalAlpha *= a; x.translate(X, Y); x.rotate(r); x.scale(flip ? -1 : 1, sy); x.drawImage(im, -w * ax, -h * ay, w, h); x.restore();
  }
  // spoked wheel on an ellipse, so carriage wheels turn properly in perspective
  wheel(cx, cy, rx, ry, rot, { c = C.red, n = 10, w = 7, hub = 9 } = {}) {
    const x = this.x, E = (r, k = 1) => Array.from({ length: 41 }, (_, i) => [cx + Math.cos(i / 40 * 6.2832) * rx * r, cy + Math.sin(i / 40 * 6.2832) * ry * r]);
    x.save(); x.globalAlpha *= .28; x.fillStyle = '#120d0a'; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); x.restore();
    for (let i = 0; i < n; i++) { const a = rot + i / n * 6.2832; this.stem([[cx, cy], [cx + Math.cos(a) * rx * .9, cy + Math.sin(a) * ry * .9]], { c: shade(c, 1.12), w: w * .62 }); }
    this.stem(E(1), { c: C.ink, w: w * 1.15 }); this.stem(E(.9), { c, w }); x.fillStyle = shade(c, .7); x.beginPath(); x.ellipse(cx, cy, hub * Math.max(.5, rx / ry), hub, 0, 0, 7); x.fill();
  }
  // scalloped outline like the stitched clouds and hills in the tapestry film
  scallop(x0, x1, y, r, { c = C.cream, w = 4, fill, down = 1500, up = 1, ph = 0, wob = 0 } = {}) {
    const pts = [], n = Math.ceil((x1 - x0) / (r * 1.8)) + 1; let sx = x0 - ((ph % 1) + 1) % 1 * r * 1.8;
    for (let i = 0; i <= n; i++) { const rr = r * (.82 + .36 * rnd(i + Math.floor(ph) * -1)), cx = sx + i * r * 1.8 + r * .9; for (let k = 0; k <= 9; k++) { const a = Math.PI * (1 - k / 9); pts.push([cx + Math.cos(a) * r * .95, y - up * Math.sin(a) * rr + wob * Math.sin(i * 1.7)]); } }
    if (fill) { const x = this.x; x.fillStyle = fill; x.beginPath(); x.moveTo(pts[0][0], down); for (const p of pts) x.lineTo(p[0], p[1]); x.lineTo(pts.at(-1)[0], down); x.fill(); }
    if (w) this.run(pts, { c, w, d: 13, g: 7 }); return pts;
  }
  ground(y, fill, c = 'rgba(0,0,0,0)', { r = 34, w = 4, ph = 0 } = {}) { this.scallop(this.L - 90, this.R + 90, y, r, { fill, c, w, ph, up: .42 }); }
  puff(X, Y, R, { fill = C.linen, c = C.cream, a = 1, seed = 1, w = 4 } = {}) {
    if (a <= 0 || R <= 1) return; const x = this.x, pts = [], n = 8; x.save(); x.globalAlpha *= a;
    for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832, R1 = R * (.8 + .3 * rnd(seed + i)), mx = Math.cos((a0 + a1) / 2) * R1 * .72, my = Math.sin((a0 + a1) / 2) * R1 * .6; for (let k = 0; k <= 6; k++) { const q = (a0 + a1) / 2 - 1.5 + k * .5; pts.push([X + mx + Math.cos(q) * R * .34, Y + my + Math.sin(q) * R * .32]); } }
    x.fillStyle = fill; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.fill(); x.beginPath(); x.ellipse(X, Y, R * .8, R * .66, 0, 0, 7); x.fill(); if (R > 38) this.run(pts, { c, w, d: 12, g: 7 }); x.restore();
  }
  tree(X, Y, H, { c = '#8a9a52', trunk = C.cream, lean = 0, seed = 1 } = {}) {
    const top = [X + lean * H, Y - H * .62], pts = [], R = H * .3, q = (f, w) => [X + w * H + lean * H * f * 1.4, Y - H * f];
    for (const l of [[q(0, -.045), q(.2, -.022), q(.62, -.012)], [q(0, .045), q(.2, .022), q(.62, .012)], [q(.4, 0), q(.66, -.13)], [q(.46, 0), q(.7, .12)]]) this.stem(l, { c: trunk, w: 4 });
    for (let i = 0; i <= 11; i++) { const a = i / 11 * 6.2832, r = R * (.86 + .24 * rnd(seed * 7 + i % 11)); for (let k = 0; k < 6; k++) { const q = a - 1.4 + k * .5; pts.push([top[0] + H * .04 + Math.cos(a) * r + Math.cos(q) * R * .3, top[1] - H * .06 + Math.sin(a) * r * .88 + Math.sin(q) * R * .28]); } }
    this.run(pts, { c, w: 4, d: 14, g: 6 });
  }
  star(X, Y, r, c = C.cream) { this.run([[X - r, Y], [X + r, Y]], { c, w: 2.6, d: r * 2, g: 9 }); this.run([[X, Y - r], [X, Y + r]], { c, w: 2.6, d: r * 2, g: 9 }); }
  stars(t, n, y1, c = '#b9c3c4') { for (let i = 0; i < n; i++) { const X = this.L + rnd(i * 3 + 1) * (this.R - this.L), Y = 20 + rnd(i * 5 + 2) * y1; if ((Math.floor(t / STEP / 5) + i) % 6) this.star(X, Y, 4 + rnd(i) * 5, c); } }
  burst(X, Y, r0, r1, n, p, { c = C.gold, w = 5, rot = 0 } = {}) { if (p <= 0 || p >= 1) return; for (let i = 0; i < n; i++) { const a = rot + i / n * 6.2832, k = i % 2 ? .78 : 1, A = lerp(r0, r1 * k, Math.max(0, p * 1.6 - .6)), B = lerp(r0, r1 * k, Math.min(1, p * 1.5)); if (B - A > 5) this.run([[X + Math.cos(a) * A, Y + Math.sin(a) * A], [X + Math.cos(a) * B, Y + Math.sin(a) * B]], { c, w, d: 16, g: 7 }); } }
  sun(X, Y, r, t) { const pts = Array.from({ length: 25 }, (_, i) => [X + Math.cos(i / 24 * 6.2832) * r * (1 + .03 * Math.sin(i * 5)), Y + Math.sin(i / 24 * 6.2832) * r]); this.laid(pts, '#d9a640', { edge: '#8a5a1e', ew: 4, a: 50 + wave(t, 4) * 3 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832 + Math.floor(t / .64) * .09, l = i % 2 ? 26 : 40; this.run([[X + Math.cos(a) * (r + 16), Y + Math.sin(a) * (r + 16)], [X + Math.cos(a) * (r + 16 + l), Y + Math.sin(a) * (r + 16 + l)]], { c: '#e4bd5e', w: 5, d: 14, g: 6 }); } }
  // sewn-on linen label
  patch(X, Y, text, { h = 26, r = 0, c = C.ink, pin = 0, a = 1, bg = '#ded5c1', p = 1 } = {}) {
    if (a <= 0 || p <= 0) return; const u = h / 14, w = measure(text) * u + h * 1.5, H = h * 1.95, x = this.x; x.save(); x.translate(X, Y); x.rotate(r); x.scale(p, p); x.globalAlpha *= a;
    x.fillStyle = 'rgba(0,0,0,.34)'; x.fillRect(-w / 2 + 5, -H / 2 + 8, w, H); x.fillStyle = bg; x.fillRect(-w / 2, -H / 2, w, H);
    const i = 5; this.run([[-w / 2 + i, -H / 2 + i], [w / 2 - i, -H / 2 + i], [w / 2 - i, H / 2 - i], [-w / 2 + i, H / 2 - i], [-w / 2 + i, -H / 2 + i]], { c: '#a08a62', w: 2.6, d: 9, g: 6 });
    this.text(text, 0, -h / 2, h, c); if (pin) { x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.arc(3, -H / 2 + 5, 9, 0, 7); x.fill(); x.fillStyle = '#b48a3c'; x.beginPath(); x.arc(0, -H / 2, 9, 0, 7); x.fill(); x.fillStyle = '#f1d998'; x.beginPath(); x.arc(-3, -H / 2 - 3, 3, 0, 7); x.fill(); } x.restore();
  }
  // ---- stitched lettering
  glyphSprite(ch, h, c) {
    const q = this.px, k = `${ch}|${Math.round(h)}|${c}|${q.toFixed(2)}`; if (this.glyphs.has(k)) return this.glyphs.get(k);
    if (this.glyphs.size > 500) this.glyphs.clear();
    const u = h / 14, w = Math.max(2.4, h * .085), pad = w * 2, cv = document.createElement('canvas'), W = (glyph(ch)[0] + 4) * u + pad * 2, H = 18 * u + pad * 2; cv.width = Math.ceil(W * q); cv.height = Math.ceil(H * q);
    const o = this.x; this.x = cv.getContext('2d'); this.x.scale(q, q); this.x.translate(pad + 2 * u, pad + u); for (const l of glyphLines(ch)) this.stem(l.map(p => [p[0] * u, p[1] * u]), { c, w, d: w * 1.75 }); this.x = o;
    const s = { cv, W, H, ox: pad + 2 * u, oy: pad + u }; this.glyphs.set(k, s); return s;
  }
  text(s, X, Y, h, c) { const u = h / 14; let x = X - measure(s) * u / 2; for (const ch of s) { if (ch !== ' ') { const g = this.glyphSprite(ch, h, c); this.x.drawImage(g.cv, x - g.ox, Y - g.oy, g.W, g.H); } x += (glyph(ch)[0] + GAP) * u; } }
  /** Letters drop into place one step at a time, drawn along by a salmon towing the thread. */
  title(t, rows, { X = 0, Y = 54, max = 1500, t0 = .5, gap = 24 } = {}) {
    let k = 1; for (const r of rows) k = Math.min(k, max / (measure(r.t) * r.h / 14));
    let y = Y, i = 0; const pos = [];
    for (const r of rows) { const h = r.h * k, u = h / 14; let x = X - measure(r.t) * u / 2; for (const ch of r.t) { const w = glyph(ch)[0] * u; if (ch !== ' ') pos.push({ ch, x, y, w, h, c: r.c, i }); i += ch === ' ' ? .4 : 1; x += w + GAP * u; } y += h + gap * k; i += 3.2; }
    const now = this.still ? 1e9 : (t - t0) / .072, x = this.x;
    for (const p of pos) { const a = (now - p.i) * .072 / STEP; if (a < 0) continue; const g = this.glyphSprite(p.ch, p.h, p.c), dy = a < 1 ? p.h * .42 : a < 2 ? p.h * .16 : a < 3 ? -p.h * .06 : 0, r = a < 1 ? .16 : a < 2 ? -.05 : 0; x.save(); x.translate(p.x, p.y + dy); x.rotate(r); x.drawImage(g.cv, -g.ox, -g.oy, g.W, g.H); x.restore(); }
    const last = pos.at(-1).i; if (now < -6 || now > last + 22) return y;
    let a = pos[0], b = pos[0]; for (const p of pos) { if (p.i <= now) { a = p; } } b = pos.find(p => p.i > now) || a; const f = b === a ? 0 : (now - a.i) / (b.i - a.i);
    let sx, sy, r; if (now < 0) { const q = 1 + now / 6; sx = lerp(this.vL - 120, pos[0].x + 30, q); sy = pos[0].y + 20 - Math.sin(q * 3.14) * 90; r = lerp(-.7, .3, q); } else if (now > last + 1) { const q = (now - last - 1) / 21; sx = lerp(a.x + a.w + 60, this.vR + 200, q); sy = a.y + 10 - Math.sin(q * 3.14) * 130 + q * 70; r = lerp(-.6, .8, q); }
    else { sx = lerp(a.x + a.w, b.x + (b.y > a.y + 4 ? -20 : b.w), f) + 58; sy = lerp(a.y, b.y, f) - 8 + wave(t, .6) * 10; r = wave(t, .6, .2) * .16; }
    if (now > 0 && now < last + 5) this.stem([[a.x + a.w * .6, a.y + a.h * .5], [lerp(a.x + a.w, sx, .5), Math.max(a.y, sy) + a.h * .5], [sx - 60, sy + 10]], { c: a.c, w: 3 });
    this.spr('salmon', sx, sy, { K: .36, r: r + wave(t, .32) * .08, ay: .5 }); return y;
  }
  /** Border band of slanting bars and Kingston beasts, prerendered once per size. */
  frieze(y, h, ph = 0, flip = 0) {
    const key = `f${h}${this.px.toFixed(2)}`, M = ['salmon', 'dogB', 'crown', 'sh1', 'cowA', 'dogA', 'sh6', 'cat']; let f = this.fr?.[key];
    if (!f) { if (M.some(n => !get(n))) return; const W = M.length * 170, cv = document.createElement('canvas'); cv.width = W * this.px; cv.height = h * this.px; const o = this.x; this.x = cv.getContext('2d'); this.x.scale(this.px, this.px); const cs = [C.terra, C.ink, C.gold, '#6d7a45', C.blue];
      M.forEach((n, i) => { const x = i * 170, s = i % 2 ? 1 : -1, q = 26 * s; this.laid([[x + 8 - q, 6], [x + 24 - q, 6], [x + 24 + q, h - 6], [x + 8 + q, h - 6]].map(([a, b]) => [a + 26, b]), cs[i % 5], { a: s * 60, gap: 5 }); const m = ART[n], K = Math.min((h - 26) / (m[3] * m[4]), 96 / (m[2] * m[4])); this.spr(n, x + 112, h / 2, { K, ay: .5, flip: i % 3 === 1 }); }); this.x = o; f = { cv, W }; (this.fr ||= {})[key] = f; }
    const x = this.x; x.save(); if (flip) { x.translate(0, 2 * y + h); x.scale(1, -1); } for (let X = Math.floor((this.vL + ph) / f.W) * f.W - ph; X < this.vR; X += f.W) x.drawImage(f.cv, X, y, f.W, h); x.restore();
  }
  // the whole panel as a length of cloth, rippling
  ribbon(x0, x1, yc, h, off, t, amp = 26) {
    const im = get('strip'); this.used?.add('strip'); if (!im) return; const k = STRIP[1] / h, len = STRIP[0] / k, x = this.x, dx = 9; const Y = X => yc + amp * Math.sin(X * .0062 + t * 1.1) + amp * .4 * Math.sin(X * .013 - t * .8);
    for (let X = x0; X < x1; X += dx) { const w = Math.min(dx, x1 - X), sl = Y(X + dx) - Y(X), y = Y(X) - h / 2; let u = ((X - x0 + off) % len + len) % len; const sw = Math.min(w * k, STRIP[0] - u * k); x.fillStyle = '#d6cdb9'; x.fillRect(X, y - 9, w + .8, h + 18); x.drawImage(im, u * k, 0, Math.max(1, sw), STRIP[1], X, y, w + .8, h); x.fillStyle = sl > 0 ? `rgba(10,14,20,${Math.min(.4, sl * .12)})` : `rgba(255,250,235,${Math.min(.25, -sl * .08)})`; x.fillRect(X, y - 9, w + .8, h + 18); } return Y;
  }
}

// ---- WebGL cloth pass ----------------------------------------------------------------------------
const FS = `precision highp float;uniform sampler2D u;uniform vec2 res;uniform float dpr,off;varying vec2 v;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 px=v*res/dpr;px.x+=off;float s=111.;
vec2 d=vec2(n(px*.14+s),n(px*.14+s*1.7+40.))-.5;d+=.55*(vec2(n(px*.42+s*2.),n(px*.42-s+90.))-.5);
vec3 c=texture2D(u,v+d*1.5*dpr/res*vec2(1.,-1.)).rgb;
float jx=n(vec2(px.x*.35,px.y*.025)+s)*3.,jy=n(vec2(px.x*.025,px.y*.35)-s)*3.;
float P=2.05;float warp=sin(px.x*P+jx),weft=sin(px.y*P+jy);float ch=step(0.,sin(px.x*P*.5)*sin(px.y*P*.5));
float w=mix(weft,warp,ch);
float sl=(n(vec2(px.x*.022,px.y*.75)+s*3.)-.5)+(n(vec2(px.x*.75,px.y*.022)-s*5.)-.5);
float mo=n(px*.011+s*.2)-.5;float l=dot(c,vec3(.3,.59,.11));
float k=1.+w*.05+sl*.17+mo*.06;c=c*k+w*.008+sl*.012*(1.-l);
vec2 q=v-.5;c*=1.-dot(q,q)*.28;gl_FragColor=vec4(c,1.);}`;
export class Cloth {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); const l = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.U = k => gl.getUniformLocation(p, k); this.u = { res: this.U('res'), dpr: this.U('dpr'), off: this.U('off') };
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); cv.addEventListener('webglcontextrestored', () => location.reload());
  }
  draw(src, dpr, off = 0) {
    const { gl, cv } = this; if (this.lost) return; if (cv.width !== src.width || cv.height !== src.height) { cv.width = src.width; cv.height = src.height; }
    if (!gl) { (this.c2 ||= cv.getContext('2d')).drawImage(src, 0, 0); return; }
    gl.viewport(0, 0, cv.width, cv.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.uniform2f(this.u.res, cv.width, cv.height); gl.uniform1f(this.u.dpr, dpr); gl.uniform1f(this.u.off, off % 4096); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
