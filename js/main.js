import { Pen, Cloth, STEP, C, load, evict, clamp, lerp } from './engine.js';
import { SCENES } from './scenes.js';
import { svgPath, glyph, measure } from './letters.js';

const $ = s => document.querySelector(s), roll = $('#roll'), N = SCENES.length;
const secs = SCENES.map(s => document.getElementById(s.id));
const buf = document.createElement('canvas'), pen = new Pen(buf.getContext('2d', { alpha: false })), cloth = new Cloth($('#cloth'));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const T = Array(N).fill(0), ready = Array(N).fill(false);
let vw = 1, vh = 1, stage = 1, dpr = 1, cur = -1, clock = 0, last = 0, drawnStep = -1, drawnPos = -1, dirty = true, playing = false, still = calm.matches;

// ---- layout -----------------------------------------------------------------------------------
function resize() {
  const w = roll.clientWidth, h = roll.clientHeight, deck = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--deck'));
  const keep = cur < 0 ? 0 : cur, first = vw === 1; vw = w; vh = h; stage = h - deck;
  dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (w * h))); buf.width = Math.round(w * dpr); buf.height = Math.round(h * dpr); pen.glyphs.clear(); pen.fr = {}; dirty = true;
  if (!first) roll.scrollTo({ left: keep * vw, behavior: 'instant' });
}

// ---- drawing ----------------------------------------------------------------------------------
const wrap = (rows, max) => rows.flatMap(r => {
  const w = s => measure(s) * r.h / 14, words = r.t.split(' '); if (w(r.t) <= max * 1.12 || words.length < 2) return [r];
  let best = null; for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(w(a), w(b)); if (!best || m < best.m) best = { m, a, b }; } return [{ ...r, t: best.a }, { ...r, t: best.b }];
});
function drawScene(i, x0) {
  const s = SCENES[i], x = pen.x, t = Math.floor(T[i] / STEP + 1e-6) * STEP, full = !!s.end, area = full ? vh - 60 : stage;
  let k = area / 900, W = vw / k; const span = s.span || 0; if (W < span) { k = Math.max(vw / span, k * .8); W = vw / k; }
  const p = s.pan && W < span ? clamp((span - W) / Math.max(1, span - 640)) : 0, h = Math.max(0, t / s.dur - .4) / .38, u = .5 - .5 * Math.cos(Math.PI * (h > 1 ? 1 + (h - 1) * .5 : h)), cam = p ? lerp(s.pan[0], s.pan[1], u) * p : 0;
  Object.assign(pen, { px: k * dpr, vL: -W / 2, vR: W / 2, L: cam - W / 2, R: cam + W / 2, narrow: W < 1000, still });
  x.save(); x.setTransform(dpr, 0, 0, dpr, x0 * dpr, 0); x.beginPath(); x.rect(0, 0, vw + .5, vh); x.clip(); x.fillStyle = s.ground; x.fillRect(0, 0, vw + 1, vh);
  x.translate(vw / 2, area - 900 * k); x.scale(k, k); x.save(); x.translate(-cam, 0); s.draw(pen, t); x.restore();
  if (s.rows && !s.end) { const max = W - (pen.narrow ? 60 : 200); pen.title(t, wrap(s.rows, max), { Y: 900 - area / k + (pen.narrow ? 46 : 48), max }); }
  x.restore();
}
function seam(X) { // where two lengths of cloth are joined
  const x = pen.x; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(X - 8, 0, 19, vh); x.fillStyle = '#cfc5ad'; x.fillRect(X - 8, 0, 16, vh); const o = Math.PI; for (let y = 6; y < vh; y += 13) pen.stem([[X - 11, y + 5], [X + 11, y - 5]], { c: C.terra, w: 2.6, d: 40 });
}
function render(pos) {
  const a = clamp(Math.floor(pos), 0, N - 1), f = pos - a; drawScene(a, -f * vw); if (f > .001 && a + 1 < N) { drawScene(a + 1, (1 - f) * vw); seam((1 - f) * vw); }
  cloth.draw(buf, still ? 3 : drawnStep % 97, dpr, pos * vw);
}

// ---- the rolling year ---------------------------------------------------------------------------
const CH = [...'0123456789 NOW'], yearEl = $('#year');
const face = (c, w) => { const g = glyph(c)[0], q = Math.max(w, g / 2 + 1.2); return `<svg preserveAspectRatio="none" viewBox="${g / 2 - q} -2 ${q * 2} 18">${c === ' ' ? '' : `<path d="${svgPath(c)}"/>`}</svg>`; };
yearEl.innerHTML = Array.from({ length: 4 }, () => `<div class="slot nil"><div class="reel">${CH.map(c => face(c, 4.75)).join('')}</div></div>`).join('') + `<div class="slot small nil"><div class="reel">${face(' ', 3.2)}${face('s', 3.2)}</div></div>`;
const slots = [...yearEl.children]; let shown = null;
function setYear(y) {
  if (y === shown) return; shown = y; yearEl.classList.toggle('off', !y); if (!y) return; const m = y === 'now' ? ' NOW' : y.slice(0, 4).padStart(4, ' ');
  slots.forEach((el, i) => { const c = i < 4 ? m[i] : y[4] || ' ', n = i < 4 ? CH.indexOf(c) : c === 's' ? 1 : 0; el.classList.toggle('nil', c === ' '); if (c !== ' ') el.firstChild.style.transform = `translateY(${-n / (i < 4 ? CH.length : 2) * 100}%)`; });
}

// ---- timeline -----------------------------------------------------------------------------------
$('#knots').innerHTML = SCENES.map((s, i) => { const y = s.year === 'now' ? 'Now' : s.year, nav = secs[i].dataset.nav; return `<li class="${s.card ? 'part' : ''}"><a href="#${s.id}" data-nav="${nav}" aria-label="${y ? y + ': ' : ''}${nav}">${y}</a></li>`; }).join('') + '<img id="swim" src="assets/art/salmon.webp" alt="">';
const knots = [...document.querySelectorAll('#knots a')], swim = $('#swim'), title = document.title;

// ---- moving along the cloth -----------------------------------------------------------------------
let target = 0;
function go(i, cut) { i = clamp(i, 0, N - 1); target = i; if (i === cur) { T[i] = still ? rest(i) : 0; dirty = true; } roll.scrollTo({ left: i * vw, behavior: cut || still || Math.abs(i - roll.scrollLeft / vw) > 1.6 ? 'instant' : 'smooth' }); }
const rest = i => SCENES[i].still ?? Math.min(SCENES[i].dur * .8, 9);
function play(on) { playing = on; $('#play').setAttribute('aria-pressed', on); $('#play').setAttribute('aria-label', on ? 'Pause the story' : 'Play the story'); if (on && still) freeze(false); if (on && cur === N - 1) go(0, 1); }
function freeze(on) { still = on; $('#still').setAttribute('aria-pressed', on); $('#still').textContent = on ? 'Start moving' : 'Stop moving'; if (on) { playing && play(false); } dirty = true; }
async function fetchNear(i) {
  const want = [i, i + 1, i - 1, i + 2].filter(k => k >= 0 && k < N); for (const k of want) { await load(['salmon', ...SCENES[k].use]); ready[k] = true; dirty = true; if (k === cur || cur < 0) document.body.classList.add('ready'); if (Math.abs(k - cur) > 2) return; }
  const keep = new Set(['salmon']); SCENES.forEach((s, k) => { if (Math.abs(k - cur) <= 3) s.use.forEach(n => keep.add(n)); else ready[k] = false; }); evict(keep);
}
function enter(i) {
  cur = i; T[i] = still ? rest(i) : 0; knots.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); swim.style.left = (i + .5) / N * 100 + '%';
  $('#prev').disabled = i === 0; $('#next').disabled = i === N - 1; $('#cloth').setAttribute('aria-label', 'Embroidered animation: ' + secs[i].dataset.nav); document.title = i ? `${secs[i].dataset.nav} | Kingston in thread` : title;
  history.replaceState(null, '', i ? '#' + SCENES[i].id : location.pathname + location.search); fetchNear(i);
}
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; if (!vw) return;
  const pos = clamp(roll.scrollLeft / vw, 0, N - 1), near = Math.round(pos); if (near !== cur) enter(near);
  if (!still) { clock += dt; for (const k of new Set([Math.floor(pos), Math.ceil(pos)])) if (ready[k] && (k === cur || T[k] > 0)) T[k] += dt; }
  const s = SCENES[cur]; let y = s.year; for (const [at, v] of s.years || []) if (T[cur] >= at) y = v; setYear(y);
  if (playing && T[cur] > s.dur && Math.abs(pos - cur) < .01) cur < N - 2 ? go(cur + 1) : (go(N - 1), play(false));
  const step = Math.floor(clock / STEP); if (step === drawnStep && pos === drawnPos && !dirty) return; drawnStep = step; drawnPos = pos; dirty = false; render(pos);
}

// ---- input ----------------------------------------------------------------------------------------
const hand = () => { if (playing) play(false); };
$('#prev').onclick = () => { hand(); go(cur - 1); }; $('#next').onclick = () => { hand(); go(cur + 1); }; $('#play').onclick = () => play(!playing); $('#still').onclick = () => freeze(!still);
$('.playall').onclick = () => { play(true); go(1); };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); hand(); go(SCENES.findIndex(s => '#' + s.id === a.getAttribute('href'))); });
addEventListener('hashchange', () => { const i = SCENES.findIndex(s => '#' + s.id === location.hash); if (i >= 0) go(i); });
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[k]; if (d) { e.preventDefault(); hand(); go(Math.abs(target - cur) < 2 && Math.abs(roll.scrollLeft / vw - target) > .02 ? target + d : cur + d); } else if (k === 'Home' || k === 'End') { e.preventDefault(); hand(); go(k === 'Home' ? 0 : N - 1); } else if (k === ' ' && !e.target.closest('button,a')) { e.preventDefault(); play(!playing); } });
let wAt = 0, wGo = 0, wSum = 0;
roll.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return hand(); const box = e.target.closest('.about'); if (box && box.scrollHeight > box.clientHeight) return; e.preventDefault(); const n = performance.now(); if (n - wAt > 170) wSum = 0; wAt = n; wSum += e.deltaY; if (Math.abs(wSum) > 24 && n - wGo > 850) { hand(); go(cur + Math.sign(wSum)); wGo = n; wSum = 0; } }, { passive: false });
let drag = null;
roll.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button || e.target.closest('.label')) { hand(); return; } hand(); drag = { x: e.clientX, l: roll.scrollLeft, id: e.pointerId }; });
addEventListener('pointermove', e => { if (!drag) return; if (Math.abs(e.clientX - drag.x) > 4) roll.classList.add('pull'); roll.scrollLeft = drag.l - (e.clientX - drag.x); });
addEventListener('pointerup', e => { if (!drag) return; const dx = drag.x - e.clientX, i = Math.round(drag.l / vw) + (Math.abs(dx) > 60 ? Math.sign(dx) : 0); drag = null; if (roll.classList.contains('pull')) { go(i); setTimeout(() => roll.classList.remove('pull'), 700); } });
document.addEventListener('visibilitychange', () => { last = performance.now(); });
calm.addEventListener('change', () => freeze(calm.matches));
new ResizeObserver(resize).observe(roll); resize(); freeze(still);
const at = SCENES.findIndex(s => '#' + s.id === location.hash); if (at > 0) go(at, 1);
requestAnimationFrame(tick);

// small hooks for checking poses by hand: kingston.pose('storm', 4.2)
window.kingston = { pose(id, t) { const i = SCENES.findIndex(s => s.id === id); freeze(true); go(i, 1); return load(SCENES[i].use).then(() => new Promise(r => setTimeout(() => { T[i] = t; pen.still = false; dirty = true; requestAnimationFrame(() => r(id + ' ' + t)); }, 60))); }, SCENES, pen, T, load, render: drawScene, go, drawScene, buf, secs, get state() { return { cur, playing, still, T: T[cur], dpr }; } };
