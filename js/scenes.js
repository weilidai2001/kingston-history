import { C, STEP, clamp, seg, lerp, out3, inout, back, wave, hop, rnd, deg } from './engine.js';

const L1 = '#d98a63', L2 = C.cream; // lettering on dark cloth
const D1 = C.terra, D2 = C.ink;     // lettering on pale cloth
const FR = ['salmon', 'dogB', 'crown', 'sh1', 'cowA', 'dogA', 'sh6', 'cat'];
const up = (t, t0, h = 760, d = .6) => t <= t0 ? 9999 : (1 - back(seg(t, t0, t0 + d))) * h; // puppet pops up from below the cloth

// Title card: friezes above and below, a running-stitch frame, and a figure leaning in from each side.
function card(S, t, a, b, rows) {
  S.frieze(6, 104, t * 9); S.frieze(790, 104, -t * 9, 1);
  const m = S.narrow ? 24 : 150, q = seg(t, .1, 1.3), P = [[S.vL + m, 150], [S.vR - m, 150], [S.vR - m, 752], [S.vL + m, 752], [S.vL + m, 150]];
  S.run(P, { c: '#a98a55', w: 3, d: 9, g: 7, p: q });
  const s = out3(seg(t, .25, 1.05)); a(S.vL + (S.narrow ? 120 : 210) - (1 - s) * 460, t); b(S.vR - (S.narrow ? 120 : 210) + (1 - s) * 460, t);
  S.title(t, rows, { Y: S.narrow ? 205 : 330 - rows.length * 34, max: S.narrow ? S.vR - S.vL - 110 : S.vR - S.vL - 860, t0: .8 });
}

// ---- shared puppets ------------------------------------------------------------------------------
function horse(S, dx, t, ph, tint) { // one coach horse, trotting; drawn inside at('coach', …)
  const T = .64, sw = (p, a) => wave(t, T, ph + p) * a, by = hop(t, T / 2, 9, ph), o = { tint }, D = { ...o, dx, dy: by };
  S.part('horse_h2', { ...D, pv: [552, 775], r: sw(.5, .42) }); S.part('horse_f1', { ...D, pv: [310, 785], r: sw(0, .4) - .1 });
  S.part('horse_h1', { ...D, pv: [612, 772], r: sw(0, .42) }); S.part('horse_f2', { ...D, pv: [380, 785], r: sw(.5, .4) });
  S.part('horse_body', { ...D, pv: [460, 710], r: sw(.25, .018) }); S.part('horse_neck', { ...o, dx: dx + 128, dy: by - 4, pv: [185, 690], r: sw(.1, .07) });
}
function coachAndFour(S, X, Y, K, t, flip) {
  S.at('coach', 640, 1000, X, Y, K, () => {
    const far = [C.green, .3], b = hop(t, .32, 5), dy = 104;
    horse(S, -232, t, .15, far); horse(S, 232, t, .4, far); horse(S, -262, t, 0); horse(S, 200, t, .55);
    const q = (x, y) => S.q(x, y + dy); const w = (x, y, rx, ry, k) => { const [a, c] = q(x, y); S.wheel(a, c, rx / .898, ry / .898, -t * k, { w: 8, n: 10 }); };
    S.run([q(-60, 660), q(300, 640), q(620, 610), q(930, 560 + b)], { c: '#5a4030', w: 4, d: 30, g: 2 });
    S.laid([q(985, 640), q(1140, 640), q(1150, 790), q(1010, 780)], '#2c2521', { a: 0 }); S.stem([q(860, 690), q(1010, 700)], { c: '#4a372b', w: 14 });
    w(1050, 776, 34, 74, 7.4); S.part('hornman', { dy: dy + b, pv: [1235, 430], r: Math.max(0, wave(t, 3.2)) * .1 - .02 }); S.part('coach', { dy: dy + b, pv: [1080, 640], r: wave(t, .64) * .012 }); w(1147, 778, 38, 80, 7); w(1246, 734, 37, 94, 6);
    const c = wave(t, 1.9), [hx, hy] = q(938, 470 + b); S.stem([[hx, hy], [hx - 90, hy - 150 - c * 30], [hx - 230, hy - 190 - c * 60], [hx - 330, hy - 60 + c * 50], [hx - 390, hy + 20 + c * 70]], { c: '#2f2018', w: 3.4 });
    if (wave(t, 3.2) > .1) for (let i = 0; i < 3; i++) { const [ax, ay] = q(1068, 252 + b), k = (t * 1.6 + i / 3) % 1; S.run([[ax - 26 - k * 90, ay - 46 - k * 50 + i * 26], [ax - 50 - k * 90, ay - 56 - k * 54 + i * 34]], { c: C.gold, w: 6, d: 12, g: 8 }); }
  }, { flip });
}
function omnibus(S, X, Y, K, t, go = 1) {
  S.at('bus', 760, 745, X, Y, K, () => {
    const T = .72, sw = (p, a) => wave(t, T, p) * a * go, b = hop(t, .36, 4 * go), w = (x, y, rx, ry, k) => { const [a, c] = S.q(x, y); S.wheel(a, c, rx / 1.415, ry / 1.415, t * k * go, { c: '#b07b3d', w: 6, n: 12, hub: 10 }); };
    w(905, 640, 42, 86, 5); S.part('bh_h2', { pv: [990, 555], r: sw(.5, .34), dy: b }); S.part('bh_f2', { pv: [1287, 560], r: sw(0, .34), dy: b }); S.part('bh_h1', { pv: [1050, 550], r: sw(0, .36), dy: b }); S.part('bh_f1', { pv: [1232, 550], r: sw(.5, .36), dy: b });
    S.part('bushorse', { dy: b, pv: [1100, 560], r: sw(.2, .016) }); S.part('bus', { dy: b * .7, pv: [650, 600], r: wave(t, .72) * .007 * go }); w(522, 628, 98, 100, 4.4); w(773, 636, 88, 94, 4.8);
  });
}
function marcher(S, X, Y, K, t, ph, tint) {
  S.at('boer', 755, 950, X, Y, K, () => { const T = .96, a = wave(t, T, ph), dy = hop(t, T / 2, 8, ph * 2 + .25); S.part('march_l1', { pv: [735, 640], r: a * .4, dy, tint }); S.part('march_l2', { pv: [772, 635], r: -a * .4 + .16, dy, tint }); S.part('march_body', { dy, pv: [760, 650], r: a * .025, tint }); S.part('march_arm', { pv: [708, 446], r: -a * .34, dy, tint }); });
}

// ---- maps ----------------------------------------------------------------------------------------
const THAMES = [[51.46, -1.0], [51.535, -.9], [51.57, -.77], [51.525, -.7], [51.485, -.605], [51.43, -.51], [51.388, -.49], [51.386, -.44], [51.404, -.41], [51.4125, -.361], [51.4035, -.342], [51.392, -.325], [51.392, -.312], [51.411, -.308], [51.431, -.322], [51.445, -.326], [51.447, -.315], [51.457, -.308], [51.47, -.32], [51.483, -.306], [51.487, -.287], [51.472, -.27], [51.4725, -.254], [51.486, -.246], [51.488, -.23], [51.467, -.213], [51.461, -.19], [51.473, -.178], [51.484, -.165], [51.486, -.127], [51.501, -.122], [51.508, -.117], [51.51, -.104], [51.506, -.08], [51.485, -.01], [51.495, .06], [51.515, .14], [51.485, .19], [51.475, .25], [51.45, .4], [51.5, .6]];
const curve = P => { const o = []; for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [P[i - 1] || P[i], P[i], P[i + 1], P[i + 2] || P[i + 1]]; for (let k = 0; k < 5; k++) { const t = k / 5, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.push([f(0), f(1)]); } } o.push(P.at(-1)); return o; };
// coastlines as [latitude, longitude]
const AFRICA = [[35.8, -5.9], [35.2, -3], [35.7, -.6], [36.8, 3], [37.1, 7], [37.3, 9.8], [37, 11], [35.6, 10.9], [34.3, 10.1], [33.2, 11.2], [32.8, 13.3], [32.3, 15.3], [30.4, 18.6], [30.3, 19.5], [31.6, 20], [32.8, 21.8], [32.5, 23.2], [31.6, 25.2], [31.1, 27.5], [31, 29.2], [31.5, 31], [31.3, 32.3], [29.9, 32.5], [27.8, 33.7], [26, 34.3], [24, 35.5], [22, 36.9], [19.6, 37.2], [18, 38.4], [15.6, 39.6], [14.5, 41], [12.7, 43.2], [11.5, 43.1], [10.6, 44.5], [11.2, 47.5], [11.9, 51.2], [10.4, 51.1], [8, 50], [5, 48.2], [2, 45.4], [-.5, 42.6], [-2.6, 40.6], [-4.7, 39.3], [-7, 39.4], [-10.7, 40.5], [-15, 40.7], [-17.8, 37], [-20, 34.8], [-23.8, 35.5], [-25.9, 32.7], [-28.8, 32.1], [-32, 29], [-34, 25.7], [-34.8, 20], [-34.1, 18.4], [-31.5, 18.2], [-28.6, 16.4], [-22.9, 14.4], [-17.3, 11.8], [-12.6, 13.4], [-8.8, 13.2], [-6, 12.3], [-4, 11], [-.7, 8.8], [1, 9.6], [4, 9.6], [4.4, 7], [4.4, 6], [6.3, 4.3], [6.3, 2], [5, -2], [4.4, -7.5], [7, -11.4], [9.5, -13.7], [12.5, -16.7], [14.7, -17.4], [18, -16], [21, -17], [24, -15.9], [27.7, -13], [30.4, -9.6], [33.6, -7.6]];
const EURASIA = [[57.5, 10.5], [56, 8.2], [53.5, 7], [52.5, 4.6], [51, 2.2], [50.1, 1.4], [49.4, 0], [49.7, -1.9], [48.6, -1.6], [48.7, -3.4], [48.4, -4.7], [47.3, -2.6], [46, -1.2], [43.4, -1.6], [43.5, -4], [43.7, -7.7], [43, -9.2], [38.7, -9.4], [37, -8.9], [36.9, -6.4], [36.1, -5.4], [36.8, -2.2], [38.7, .2], [41.3, 2.2], [43.2, 3.2], [43.1, 6], [44.3, 8.9], [43, 10.4], [41.2, 12.7], [40, 15.6], [38, 16], [38.9, 17.1], [40.4, 17], [40, 18.4], [41.9, 15.6], [43.6, 13.5], [45, 12.4], [45.5, 13.6], [44, 15.2], [42, 19.3], [40, 19.9], [38.3, 21.2], [36.7, 22], [37.8, 24], [39.2, 23.2], [40.5, 22.8], [40.8, 25.8], [40.7, 27.4], [40, 26.2], [38.4, 26.6], [36.9, 27.4], [36.2, 29.4], [36.8, 30.7], [36.1, 32.7], [36.8, 34.7], [36.5, 36], [34.5, 35.9], [32.8, 35], [31.3, 34.3], [31.2, 32.5], [29.9, 32.6], [27.8, 34.2], [29.4, 34.9], [28, 35.2], [25.5, 36.9], [22, 39], [18, 41.4], [15, 42.7], [12.7, 43.5], [12.9, 45], [14, 48.5], [15.6, 52.2], [17.2, 55.3], [19, 57.7], [21, 58.7], [22.6, 59.7], [24, 57.6], [26.2, 56.3], [25.3, 55.2], [24.2, 53.8], [24.8, 51.6], [26.1, 51.2], [25, 50.3], [27, 49.6], [29.4, 48], [30, 48.8], [30.1, 50.2], [28.4, 51.2], [27, 53.4], [27, 56.4], [25.7, 57.6], [25.3, 61], [25.2, 64.5], [25.2, 66.6], [23.8, 68], [22.5, 69.2], [20.8, 70.8], [21.7, 72.5], [19, 72.8], [15.5, 73.8], [12, 75], [8.1, 77.5], [9.2, 79], [10.4, 79.8], [13, 80.3], [15.8, 80.5], [17.3, 83], [19.8, 86], [21.6, 87.5], [21.8, 90], [22.4, 91.6], [20.3, 92.8], [17, 94.4], [16, 94.3], [16.5, 96.6], [14, 98], [10, 98.5], [8, 98.3], [5.5, 100.3], [2.8, 101.3], [1.3, 103.6], [3.5, 103.4], [6.2, 102.2], [9.3, 99.9], [13.4, 100.4], [12.6, 101.6], [10.6, 103.6], [8.7, 104.9], [10.5, 107], [12, 109.2], [15.8, 108.6], [18.6, 105.8], [21.5, 108], [20.4, 110], [21.8, 112], [22.7, 115], [25, 119], [28, 121.3], [30.8, 121.8], [34.4, 120.3], [37, 122.4], [37.8, 119.5], [39, 117.8], [40.7, 121.5], [39, 121.5], [39.8, 124.3], [37.7, 125.3], [34.5, 126.4], [35.3, 129.2], [37.6, 129], [39.5, 127.5], [42.5, 130.6], [43.2, 132.5], [46, 137.5], [49, 140.4], [53, 141], [54.5, 136], [59.2, 145], [59.5, 151], [62, 158], [60, 164], [62.5, 178], [69, 180], [70, 160], [71.5, 150], [72.5, 138], [71.5, 130], [73.4, 124], [73.2, 113], [73.6, 100], [73.4, 86], [71.8, 82], [72.8, 75], [71.5, 68], [68.7, 67.5], [69.5, 60], [68, 54], [68, 46], [66.8, 44], [65.8, 41], [64.6, 40], [64.3, 36], [66.6, 33], [66.3, 38], [67.7, 41], [69.3, 34], [70.2, 30], [71.1, 26], [69.8, 19], [67.5, 14.5], [64.5, 10.6], [62.5, 6], [60.5, 5], [58.5, 5.6], [58, 7.5], [59, 10], [58.9, 11.2], [57.3, 12], [55.5, 13], [55.5, 14.3], [56.2, 16], [58.5, 16.8], [60, 18.7], [61.7, 17.2], [63.4, 19], [65.8, 22.5], [65.8, 24.5], [64.8, 25.2], [63, 21.5], [61, 21.3], [60, 23], [60.4, 28], [59.9, 30], [59.4, 28], [59.3, 24], [58.4, 23.6], [57.2, 24.3], [57.6, 21.9], [55.7, 21.1], [54.4, 19.6], [54.6, 18.4], [54, 14.5], [54, 11], [54.8, 10], [56.5, 10.9]];
const SEAS = [[[41.2, 29], [42.5, 27.6], [44, 28.7], [45.4, 29.7], [46.5, 31], [46, 33], [44.5, 33.6], [45.1, 35.5], [44.6, 38], [43.3, 40.2], [41.6, 41.6], [41, 39.5], [41.2, 36.5], [42, 35], [41.6, 32.3]], [[47, 51.5], [46.6, 49], [44.6, 47], [42.5, 47.8], [40.4, 50.2], [38.5, 49], [36.8, 50.5], [36.9, 53.8], [39, 53.3], [40.6, 53], [42, 52.6], [44.5, 50.6], [45.4, 53], [46.8, 53]]];
const ISLES = [[[38.2, 12.5], [38.2, 15.6], [36.7, 15.1], [37.5, 12.7]], [[41.2, 9.2], [39.2, 9.6], [39, 8.5], [40.8, 8.2]], [[43, 9.4], [41.5, 9.2], [42.3, 8.6]], [[35.6, 23.6], [35.3, 26.2], [35, 24.7]], [[35.2, 32.4], [35.6, 34.4], [34.7, 33]], [[56, 12.4], [55, 12], [55.5, 11]], [[65.5, -24], [66.4, -22.5], [65.5, -20], [66.4, -16], [64.8, -13.7], [63.5, -18.5], [64, -22.5], [65, -22]], [[9.7, 80.1], [7.5, 81.8], [6, 80.6], [7.8, 79.8]], [[5.6, 95.3], [3.5, 98.8], [-2.5, 106], [-5.7, 105.6], [-3, 101.6], [1.5, 98.5]], [[-6, 105.8], [-6.8, 111], [-8.3, 114.4], [-7.7, 108]], [[1.8, 109.2], [3, 112.5], [7, 116.8], [5, 119], [1, 118], [-3.8, 116], [-3.3, 111.5], [0, 109.2]], [[18.5, 121], [16, 122], [13, 124], [13.8, 120.6], [16.2, 119.9]], [[9.6, 125.6], [6.3, 126], [6, 124.5], [7.5, 122]], [[25.2, 121.6], [22, 120.8], [23.5, 120.2]], [[41.4, 141], [38.3, 141.5], [35.6, 140.8], [34.7, 137.5], [33.5, 135.8], [34.4, 133.3], [31.2, 131], [32, 130.2], [34, 131], [35.6, 133.4], [37, 137], [39.5, 140]], [[45.4, 141.8], [43.3, 145.4], [42, 143.2], [41.6, 140.4], [43.3, 140.5]], [[54.3, 142.5], [49, 144], [46.1, 142.4], [50, 142.2]]];
const MADAGASCAR = [[-12, 49.3], [-15.8, 50.4], [-25, 47], [-25.3, 44.2], [-22, 43.4], [-16.2, 44.5], [-14, 48]];
const BRITAIN = [[50.1, -5.6], [50.3, -3.7], [50.6, -2.4], [50.8, -1], [51, 1], [51.4, 1.4], [51.5, .6], [52.4, 1.7], [52.9, .9], [53, .3], [53.7, 0], [54.6, -1.2], [55.8, -2], [56.4, -2.8], [57.6, -1.9], [57.7, -4], [58.6, -3.1], [58.5, -5], [57, -5.8], [55.5, -5.2], [54.8, -4], [54.5, -3.5], [53.4, -3], [53.2, -4.5], [52.5, -4.1], [51.8, -5.1], [51.5, -3.3], [51.2, -3.2], [50.6, -4.8]];
const IRELAND = [[51.5, -9.7], [52.2, -6.4], [54, -6.1], [55.2, -6.5], [55, -8.3], [53.4, -10]];

export const SCENES = [
  {
    id: 'start', year: '', nav: 'Start', dur: 9.5, card: 1, ground: C.linen, use: ['strip', 'f7', 'f7_arm', 'king', ...FR],
    draw(S, t) {
      const T = 3.1, z = seg(t, T, T + .9);
      if (z < 1) {
        const x = S.x; x.save(); x.fillStyle = C.navy; x.fillRect(S.L - 50, -400, S.R - S.L + 100, 3000); const e = inout(z); x.translate(0, 430); x.scale(1 + e * 3.4, 1 + e * 3.4); x.translate(-lerp(0, 120, e), -430);
        const W = S.R - S.L, p = out3(seg(t, .15, 2.7)), x0 = S.L - 40, x1 = lerp(x0 + 60, S.R - (S.narrow ? 70 : 190), p), h = S.narrow ? 250 : 330, Y = S.ribbon(x0, x1, 430, h, t * 34, t, 24 * (1 - e)), y = Y ? Y(x1) : 430, r = lerp(74, 40, p);
        const g = x.createLinearGradient(x1 - r * .3, 0, x1 + r * 1.5, 0); g.addColorStop(0, '#8f8570'); g.addColorStop(.3, '#efe7d4'); g.addColorStop(.65, '#cfc5ad'); g.addColorStop(1, '#6d6350'); x.fillStyle = g; x.beginPath(); x.roundRect(x1 - r * .3, y - h / 2 - 16, r * 1.8, h + 32, 12); x.fill();
        for (let i = 1; i < 4; i++) S.stem(Array.from({ length: 13 }, (_, k) => [x1 + r * .6 + Math.cos(k / 6 * 3.14 + t * 5) * r * .24 * i, y - h / 2 - 14 + Math.sin(k / 6 * 3.14 + t * 5) * 3.6 * i]), { c: '#9b8f76', w: 2 }); x.restore();
      }
      if (z > .45) {
        const x = S.x, u = t - T - .4; x.save(); x.globalAlpha = seg(z, .45, 1); x.fillStyle = C.linen; x.fillRect(S.L - 50, -400, S.R - S.L + 100, 3000);
        card(S, u, (X, q) => S.at('fash', 950, 765, X - 10, 748, S.narrow ? .5 : .8, () => { S.part('f7'); S.part('f7_arm', { pv: [985, 175], r: wave(q, 1.4) * .09 - .04 }); }),
          (X, q) => S.at('coron', 500, 1640, X, 750, S.narrow ? .27 : .44, () => { S.part('king', { pv: [520, 1640], r: wave(q, 3) * .008 }); S.part('crown', { dy: 100 + hop(q, 1.1, 26), dx: 4, pv: [455, 420], r: wave(q, 2.2) * .06 }); }), [{ t: 'A HISTORY OF', h: 46, c: D1 }, { t: 'KINGSTON', h: 112, c: D2 }, { t: 'UPON THAMES', h: 58, c: D1 }]); x.restore();
      }
    },
  },
  {
    id: 'crowned', year: '925', nav: 'Saxon kings', dur: 12, ground: C.navy, span: 1560, pan: [-340, 440], use: ['chapel', 'king', 'bishop', 'bishop_arm', 'crown', 'witA', 'witB', 'witC'],
    rows: [{ t: 'CROWNED', h: 78, c: L2 }, { t: 'IN KINGSTON', h: 40, c: L1 }],
    draw(S, t) {
      S.stars(t, 34, 460); S.ground(640, '#1d2b36', '#5d7277', { r: 40 }); S.spr('chapel', 500, 772, { K: .98 }); S.ground(790, '#22313b', '#4a5e66', { r: 30 });
      S.at('coron', 515, 1640, -385, 884, .56, () => {
        const cheer = seg(t, 4.2, 4.8), wy = (i, ph) => up(t, .5 + i * .22, 1500) + hop(t, .72, 26, ph) * cheer * (t < 8 ? 1 : .35);
        S.part('witC', { dy: wy(2, .3), dx: 40 }); S.part('witB', { dy: wy(1, .6), dx: 26 }); S.part('witA', { dy: wy(0, 0), dx: 10 });
        const lift = -70 * seg(t, 1.6, 2.2), low = 172 * inout(seg(t, 2.8, 3.9)), cr = lift + low, arm = t < 4.3 ? cr : lerp(cr, 0, inout(seg(t, 4.3, 5)));
        const [cx, cy] = S.q(462, 440); for (let k = 0; k < 4; k++) S.burst(cx, cy, 130, 450, 20, seg(t, 3.95 + k * 2.2, 5.6 + k * 2.2), { w: 9, rot: k * .16 });
        S.part('bishop', { pv: [150, 1490], r: wave(t, 3.4) * .008 }); S.part('bishop_arm', { dy: arm, pv: [320, 600], r: wave(t, 2.2) * .02 });
        S.part('king', { pv: [520, 1640], r: wave(t, 4) * .004, sy: 1 - (t > 3.9 && t < 4.06 ? .012 : 0) }); S.part('crown', { dy: cr, dx: 4 * seg(t, 2.8, 3.9), pv: [455, 420], r: t < 4 ? wave(t, 1.6) * .05 : 0 });
      });
      for (let i = 0; i < 7; i++) { const p = back(seg(t, 5.2 + i * .24, 5.7 + i * .24)); if (p > 0) S.spr('crown', 210 + i * 97, 330 - Math.sin((i + .5) / 7 * 3.1416) * 62 + hop(t, 1.4, 8, i * .14), { K: 1.05 * p, ay: .5, a: i < 2 ? 1 : .34, r: wave(t, 2, i * .2) * .06 }); }
    },
  },
  {
    id: 'salmon', year: '1086', nav: 'Three fisheries', dur: 11, ground: '#cfc6b1', span: 1420, pan: [-330, 200], use: ['salmon', 'wife', 'boy', 'cat', 'girl', 'lad', 'crest'],
    rows: [{ t: 'THREE FISHERIES', h: 62, c: D2 }, { t: 'IN DOMESDAY BOOK', h: 34, c: D1 }],
    draw(S, t) {
      S.sun(-600, 235, 44, t); const g = 700;
      S.scallop(S.L - 90, S.R + 90, g - 60, 36, { fill: '#b9b183', c: '#7c8551', up: .4 });
      const cp = back(seg(t, 5.2, 5.9)); if (cp > 0) S.spr('crest', 40, 350, { K: .4 * cp, ay: .5, r: wave(t, 3) * .03 });
      S.at('fish', 420, 900, -430, g, .72, () => {
        S.part('cat', { pv: [140, 880], r: wave(t, .96) * .03, sy: 1 + .03 * wave(t, .48) }); S.part('boy', { pv: [290, 870], r: wave(t, 2.1) * .012 }); S.part('wife', { pv: [570, 900], r: wave(t, 1.3) * .012 });
        S.part('salmon', { pv: [620, 230], r: wave(t, .64) * .07 + .01, sy: 1 + .06 * wave(t, .32) });
      });
      S.at('fish', 1200, 1050, 470, g + 6, .72, () => { S.part('lad', { pv: [1240, 1060], r: wave(t, 1.6) * .02 }); S.part('girl', { pv: [1030, 990], r: wave(t, 1.6, .3) * .015 }); });
      const x = S.x, band = (y, c, sp, a, i) => { const pts = []; for (let X = S.L - 60; X <= S.R + 60; X += 16) pts.push([X, y + Math.sin(X * .012 + t * sp + i * 2) * a + Math.sin(X * .031 - t * sp * .7) * a * .35]); x.fillStyle = c; x.beginPath(); x.moveTo(S.L - 60, 2400); pts.forEach(p => x.lineTo(...p)); x.lineTo(S.R + 60, 2400); x.fill(); return pts; };
      const fish = (k, X, H, Wd, T, sc) => { const u = ((t + k) % T) / 1.12; if (t < .6 || u > 1) return; const fx = X + (u - .5) * Wd, fy = 770 - Math.sin(u * 3.1416) * H; S.spr('salmon', fx, fy, { K: sc, ay: .5, r: lerp(-1, 1, u) * .95 }); for (const [w, b] of [[0, u], [1, 1 - u]]) if (b < .3) for (let i = 0; i < 6; i++) { const a = -2.6 + i * .42, q = b / .3; S.run([[X + (w - .5) * Wd + Math.cos(a) * 60 * q, 770 + Math.sin(a) * 90 * q], [X + (w - .5) * Wd + Math.cos(a) * (60 * q + 26), 770 + Math.sin(a) * (90 * q + 30)]], { c: '#e9eef0', w: 5, d: 22, g: 9 }); } };
      const w1 = band(742, '#4d7183', 1.4, 12, 0); S.run(w1, { c: '#dfe6e2', w: 4 }); fish(0, 20, 330, 330, 3.3, .8); fish(2.2, -190, 230, 260, 3.3, .62); fish(1.1, 250, 260, 280, 3.3, .7);
      const w2 = band(786, '#3b5d72', -1.1, 13, 1); S.run(w2, { c: '#a9bfc4', w: 4 }); const w3 = band(830, '#2f4d63', 1.2, 14, 2); S.run(w3, { c: '#d08562', w: 4 }); const w4 = band(880, '#274257', -.9, 12, 3); S.run(w4, { c: '#8fa9b2', w: 4 });
    },
  },
  {
    id: 'fair', year: '1256', nav: 'The November fair', dur: 10, ground: C.green, span: 1500, pan: [-260, 300], use: ['jug', 'jug_armL', 'jug_armR', 'piper', 'whitelady', 'basketlady', 'barrel', 'family', 'maid', 'tent', 'dogB'],
    rows: [{ t: 'EIGHT DAYS OF FAIR', h: 60, c: '#2b332a' }, { t: 'EVERY NOVEMBER', h: 34, c: '#7c2f22' }],
    draw(S, t) {
      S.sun(-560, 245, 48, t); S.ground(738, '#717c4a', '#aab37c'); S.spr('tent', -470, 752, { K: 1.2, flip: 1, tint: [C.green, .3] }); S.spr('tent', 430, 800, { K: 1.7, tint: [C.green, .1] }); S.ground(800, '#66713f', '#a4ad74', { r: 28 });
      const flagx = 0; S.at('fair', 760, 1070, 0, 868, .76, () => {
        S.part('family', { dx: -150, dy: up(t, .3) + hop(t, 1.3, 6) }); S.part('maid', { dx: 52, dy: up(t, .7) + 40 }); S.part('basketlady', { dx: 150, dy: up(t, 1.1) + 10, pv: [1370, 910], r: wave(t, 1.7) * .02 }); S.part('barrel', { dx: 160, dy: up(t, 1.1) + 8 });
        S.part('whitelady', { dx: 60, dy: up(t, .9), pv: [1200, 1060], r: wave(t, 1.5) * .02 }); S.part('piper', { dy: up(t, .5) + hop(t, .72, 12), pv: [740, 1070], r: wave(t, 1.44) * .03, dx: 6 });
        const b = hop(t, .48, 5), dy = up(t, .15) + b, a = wave(t, .48), dx = -60; S.part('jug_armR', { dx, dy, pv: [592, 540], r: -.12 + a * .16 }); S.part('jug', { dx, dy, pv: [480, 1080], r: wave(t, .96) * .012 }); S.part('jug_armL', { dx, dy, pv: [408, 492], r: .1 - a * .16 });
        const x = S.x; if (t > .7) for (let i = 0; i < 6; i++) { const u = (t / 1.44 + i / 6) % 1; let bx, by; if (u < .78) { const q = u / .78; bx = lerp(622, 338, q); by = 430 - Math.sin(q * 3.1416) * 330 - q * 70; } else { const q = (u - .78) / .22; bx = lerp(338, 622, q); by = lerp(360, 430, q) + Math.sin(q * 3.1416) * 60; } const [px, py] = S.q(bx + dx, by + dy); S.laid(Array.from({ length: 13 }, (_, k) => [px + Math.cos(k / 12 * 6.283) * 21, py + Math.sin(k / 12 * 6.283) * 21]), '#b53a24', { a: u * 720, gap: 7, edge: '#3a1b14', ew: 4 }); }
      });
      const dgx = lerp(-1100, 1100, (t % 7) / 7); S.spr('dogB', dgx, 884 + hop(t, .56, 26), { K: .62, flip: 1, r: wave(t, .56) * .09 });
    },
  },
  {
    id: 'part-two', year: '', nav: 'Mirth and mishap', dur: 5, card: 1, ground: C.linen, use: ['may1', 'esther', ...FR],
    draw(S, t) { card(S, t, (X, q) => S.spr('may1', X, 744 + hop(q, .56, 22), { K: S.narrow ? .85 : 1.3, flip: 1, r: wave(q, 1.12) * .06 }), (X, q) => S.spr('esther', X - 20, 748, { K: S.narrow ? .47 : .79, flip: 1, r: wave(q, 1.8) * .02 }), [{ t: 'MIRTH', h: 100, c: D2 }, { t: 'AND MISHAP', h: 60, c: D1 }]); },
  },
  {
    id: 'may', year: '1500s', nav: 'May Games', dur: 10, ground: '#c4963d', span: 1380, pan: [-260, 260], use: ['may_pole', ...Array.from({ length: 11 }, (_, i) => `may${i + 1}`)],
    rows: [{ t: 'A MERRY MAY', h: 66, c: '#2a2f2c' }, { t: 'FOR THE CHURCH FUNDS', h: 30, c: '#7c2f22' }],
    draw(S, t) {
      S.ground(690, '#a97f2e', '#e3c27a'); S.ground(812, '#99712a', '#d6b265', { r: 26 });
      S.at('may', 770, 770, 0, 868, .755, () => {
        const [px, py] = S.q(885, 28), cols = ['#9c2f2a', '#ece3cf', '#2f4d63', '#5f6e37', '#ece3cf', '#9c2f2a', '#2f4d63', '#ece3cf']; const D = [[1, 60, 520], [2, 320, 400], [4, 610, 340], [6, 700, 340], [7, 830, 330], [8, 915, 580], [10, 1235, 360], [11, 1345, 300]];
        const sway = i => wave(t, 2.24, i * .13) * 22, hp = i => hop(t, .56, 26, (i % 2) * .5 + i * .06);
        const rib = f => D.forEach(([n, gx, gy], i) => { if ((i % 2 === 0) !== f) return; const [ax, ay] = S.q(gx + sway(n), gy + hp(n)), pts = []; for (let k = 0; k <= 16; k++) { const u = k / 16; pts.push([lerp(px, ax, u) + Math.sin(u * 5 + t * 2.2 + i) * 26 * u, lerp(py + 10, ay, u ** .8) + Math.sin(u * 3.1416) * 60]); } S.stem(pts, { c: cols[i], w: 8, p: seg(t, .4 + i * .1, 1.6 + i * .1) }); });
        const d = (n, o = {}) => { S.part('may' + n, { dx: sway(n) * (o.s ?? 1), dy: hp(n) * (o.h ?? 1) + (o.y || 0), pv: o.pv || [D.find(q => q[0] === n)?.[1] || 700, 740], r: wave(t, 1.12, n * .17) * (o.r ?? .05) }); };
        rib(true); d(6, { h: .5 }); d(7, { h: .5 }); d(4); S.part('may_pole', { pv: [885, 380], r: wave(t, 2.2) * .008 }); S.stem([S.q(885, 380), S.q(885, 760)], { c: '#e9dfc8', w: 16 }); S.run([S.q(885, 380), S.q(885, 760)], { c: '#332820', w: 15, d: 14, g: 26 });
        d(8, { h: .4, r: .03 }); d(10); d(11, { r: .09 }); d(2); d(1, { r: .08 }); d(3, { h: .5, r: .03, pv: [440, 770] }); S.part('may5', { pv: [650, 750], r: wave(t, .56) * .05, dy: hop(t, .56, 16), dx: wave(t, 4.5) * 30 }); d(9, { h: .5, r: .025, pv: [1060, 770] }); rib(false);
      });
    },
  },
  {
    id: 'cattle', year: '1603', years: [[5.2, '1628']], nav: 'The seven-mile rule', dur: 12, ground: '#8f9558', span: 1300, pan: [120, -260], use: ['cowA', 'cowA_h', 'cowB', 'cowC', 'cowC_h', 'cowD', 'cowD_h', 'cowE', 'cowE_h', 'cowF', 'cowG', 'drover1', 'drover2'],
    rows: [{ t: 'NO OTHER MARKET', h: 58, c: '#24302c' }, { t: 'WITHIN SEVEN MILES', h: 36, c: '#7c2f22' }],
    draw(S, t) {
      const kx = 60, ky = 404, u = 232 / .1013, M = ([la, lo]) => [kx + (lo + .3007) * u * .624, ky - (la - 51.4123) * u]; const R = curve(THAMES.map(M));
      for (let i = 0; i < 70; i++) { const X = S.L + rnd(i) * (S.R - S.L), Y = 200 + rnd(i + 90) * 470; S.run([[X, Y], [X + 10, Y - 12]], { c: '#6f783f', w: 4, d: 9, g: 5 }); }
      S.stem(R, { c: '#2f4d63', w: 24, d: 16 }); S.stem(R, { c: '#456a80', w: 13, d: 14 }); S.run(R, { c: '#c4d4d6', w: 3, d: 12, g: 26 });
      const p = inout(seg(t, 5, 7.4)), a0 = -Math.PI / 2, ring = Array.from({ length: 81 }, (_, i) => [kx + Math.cos(a0 + i / 80 * 6.2832) * 232, ky + Math.sin(a0 + i / 80 * 6.2832) * 232]); if (p > 0) { S.x.save(); S.x.globalAlpha = .13 * p; S.x.fillStyle = '#9c2f2a'; S.x.beginPath(); S.x.arc(kx, ky, 232, 0, 7); S.x.fill(); S.x.restore(); S.run(ring, { c: '#a32e22', w: 8, d: 20, g: 13, p }); }
      const pl = (n, la, lo, i, dx = 0, dy = -30) => { const [X, Y] = M([la, lo]); S.patch(X + dx, Y + dy, n, { h: 15, p: back(seg(t, 1.6 + i * .25, 2 + i * .25)), r: (rnd(i) - .5) * .08, pin: 1 }); };
      pl('RICHMOND', 51.457, -.308, 0, -84, -14); pl('WIMBLEDON', 51.422, -.207, 1, 74, -22); pl('EPSOM', 51.334, -.268, 2, 60, -40); pl('ESHER', 51.369, -.365, 3, -60, -6); pl('WESTMINSTER', 51.499, -.125, 4, 60, -20); S.patch(kx + 8, ky - 44, 'KINGSTON', { h: 24, pin: 1, p: back(seg(t, 1.1, 1.6)) });
      if (t > 5.4) { const [X, Y] = ring[Math.min(80, Math.floor(p * 80))]; S.patch(lerp(X, kx + 250, seg(p, .97, 1)), lerp(Y, ky + 96, seg(p, .97, 1)), '7 MILES', { h: 20, bg: '#c9ae7c', c: '#7c1f18' }); }
      S.ground(790, '#7a5a35', '#b48c55', { r: 28 });
      S.at('cows', 700, 640, 0, 868, .74, () => {
        const y = i => up(t, .3 + i * .16) + hop(t, 1.3, 5, i * .3), n = (i, a = .05, T = 2.3) => wave(t, T, i * .27) * a;
        S.part('drover1', { dy: up(t, .2) + hop(t, 1.1, 9), pv: [500, 240], r: n(1, .03) }); S.part('drover2', { dy: up(t, .4) + hop(t, 1.1, 9, .5), pv: [785, 215], r: n(2, .04) });
        S.part('cowG', { dy: y(5), pv: [1200, 300], r: n(4, .015) }); S.part('cowB', { dy: y(1) }); S.part('cowF', { dy: y(4), pv: [1230, 600], r: n(3, .015) }); S.part('cowE', { dy: y(3) }); S.part('cowE_h', { dy: y(3), pv: [1100, 262], r: n(3, .08) });
        S.part('cowC', { dy: y(2) }); S.part('cowC_h', { dy: y(2), pv: [540, 420], r: n(2, .09, 1.9) }); S.part('cowD', { dy: y(3) }); S.part('cowD_h', { dy: y(3), pv: [880, 262], r: n(5, .07, 2.7) }); S.part('cowA', { dy: y(0) }); S.part('cowA_h', { dy: y(0), pv: [235, 310], r: n(1, .08) });
      });
    },
  },
  {
    id: 'guilds', year: '1600s', nav: 'Four guilds', dur: 8.5, ground: C.dolive, span: 1260, pan: [-210, 210], use: ['ap1', 'ap2', 'ap3', 'ap4', 'tudorL', 'tudorR'],
    rows: [{ t: 'APPRENTICED', h: 70, c: L2 }, { t: 'TO ONE OF FOUR GUILDS', h: 32, c: L1 }],
    draw(S, t) {
      const k = [C.dolive, .4]; S.spr('tudorL', -500, 800, { K: 1.02, tint: k }); S.spr('tudorR', 520, 800, { K: 1.05, tint: k }); S.ground(792, '#36362a', '#77775a'); const u = Math.max(0, t - 2.2), w = Math.floor(u / 1.28) % 4, f = (u / 1.28) % 1;
      for (const i of [1, 2, 0, 3]) { const X = [-330, -112, 112, 336][i], on = t > 2.2 && w === i, h = on ? -Math.sin(clamp(f * 2.2) * 3.1416) * 62 : 0, s = on ? 1 + .06 * Math.sin(clamp(f) * 3.1416) : 1; S.spr('ap' + (i + 1), X, 868 + up(t, .3 + i * .2) + h, { K: .98 * s, r: on ? wave(f, 1) * .05 : wave(t, 2.6, i * .2) * .008 }); if (on) S.burst(X, 560, 200, 290, 14, seg(f, .15, .75), { c: C.gold }); }
      S.laid([[-520, 838], [520, 838], [540, 880], [-540, 880]], '#8a6236', { a: 1, gap: 9, edge: '#4a321b' }); S.laid([[-470, 880], [-430, 880], [-436, 1000], [-464, 1000]], '#6d4c2a', { a: 88 }); S.laid([[430, 880], [470, 880], [464, 1000], [436, 1000]], '#6d4c2a', { a: 88 });
    },
  },
  {
    id: 'storm', year: '1703', nav: 'The great storm', dur: 11, ground: '#141d27', span: 1120, pan: [-160, 60], use: ['nave', 'tower_stone', 'spire', 'tower_brick', 'flag'],
    rows: [{ t: 'THE STORM', h: 74, c: L2 }, { t: 'TAKES THE SPIRE', h: 36, c: '#f0c49a' }],
    draw(S, t) {
      const hit = 3.5, gust = clamp(seg(t, 0, 3) - seg(t, 5, 7)), fl = (t >= hit && t < hit + .16) || (t >= hit + .32 && t < hit + .4), x = S.x; if (fl) { x.fillStyle = '#5d7084'; x.fillRect(S.L - 50, -400, S.R - S.L + 100, 3000); }
      if (gust < .6) S.stars(t, 22, 330); for (let k = 0; k < 2; k++) { const pts = S.scallop(S.L - 100, S.R + 100, 300 - k * 52 - (1 - gust) * 400, 66, { c: '#8795a0', fill: null, up: -1, ph: -t * (.5 + k * .3) * (1 + gust) }); x.fillStyle = ['#33424f', '#26333f'][k]; x.beginPath(); x.moveTo(pts[0][0], -500); pts.forEach(p => x.lineTo(...p)); x.lineTo(pts.at(-1)[0], -500); x.fill(); S.run(pts, { c: '#8795a0', w: 4 }); }
      S.tree(-640, 846, 330, { lean: .2 * gust + wave(t, .72) * .05 * gust, c: '#5f7350', trunk: '#8d8a78' }); S.tree(650, 846, 280, { lean: .24 * gust + wave(t, .64, .3) * .06 * gust, c: '#5f7350', trunk: '#8d8a78', seed: 4 }); S.ground(820, '#1f2c36', '#506068');
      S.at('church', 760, 1014, 0, 856, .98, () => {
        const sway = gust * wave(t, .64) * .02 * (t < hit), f = Math.max(0, t - hit - .1), a = Math.min(2.2, f * f * 1.3), sink = inout(seg(t, 5.6, 6.8)) * 420, rise = (1 - out3(seg(t, 6.4, 7.8))) * 620;
        if (t < 7) S.part('tower_stone', { dy: sink }); if (t < hit + 2.2) S.part('spire', { pv: [t < hit ? 435 : 486, 396], r: sway * 3 + a, dx: f * 60, dy: f * f * 210 });
        if (t > 6.3) { const m = .84 / 1, [bx, by] = S.q(442, 770); x.save(); x.beginPath(); x.rect(bx - 200, by - 900, 420, 900); x.clip(); x.translate(bx, by + rise / 1.5); const w = 215 * m, h = 387 * m; S.spr('tower_brick', 0, 0, { K: m }); if (t > 8.2) S.spr('flag', 6, -h + 28, { K: .8, r: wave(t, 1.1) * .05 }); x.restore(); }
        if (t > 7.4) { const [bx, by] = S.q(442, 770); S.laid([[bx - 70, by - 24], [bx + 70, by - 24], [bx + 70, by + 60], [bx - 70, by + 60]], '#7d654a', { a: 0, gap: 6 }); }
        S.part('nave'); const [cx, cy] = S.q(440, 640); for (let i = 0; i < 7; i++) { const q = seg(t, 5.4 + i * .08, 7.8 + i * .1); if (q > 0 && q < 1) S.puff(cx + (i - 3) * 62, cy - 10 - q * 60 - rnd(i) * 60, 74 * Math.sin(q * 3.14), { fill: '#a59d8b', seed: i }); }
        if (f > 0 && f < 2) for (let i = 0; i < 12; i++) { const [sx, sy] = S.q(450, 380), vx = (rnd(i) - .3) * 420, vy = -260 * rnd(i + 5); S.laid([[0, 0], [22, 3], [20, 19], [-2, 16]].map(([a1, b1]) => [sx + vx * f + a1, sy + vy * f + 620 * f * f + b1]), '#b9b09a', { gap: 5, a: i * 40 }); }
      });
      if (gust > 0) { const n = 90; const P = []; for (let i = 0; i < n * gust; i++) { const q = (rnd(i + 1) + t * (1.1 + rnd(i) * .5)) % 1, X = lerp(S.L - 300, S.R + 200, rnd(i * 3)) + q * 260, Y = -60 + q * 1000; S.run([[X, Y], [X + 14, Y + 46]], { c: '#8fa5b2', w: 3, d: 48, g: 5 }); } }
      if (fl || (t > hit && t < hit + .4)) S.stem([[-250, 90], [-190, 210], [-236, 224], [-160, 330], [-214, 340], [-205, 372]], { c: '#fff3c4', w: 12 });
    },
  },
  {
    id: 'pillory', year: '1706', nav: 'Queen Anne and the pillory', dur: 10, ground: '#b06a4b', span: 1420, pan: [0, 340], use: ['hall1706', 'houses1706', 'pillory', 'pill_head', 'pill_couple', 'pill_family', 'pill_gent', 'pill_lady'],
    rows: [{ t: 'QUEEN ANNE IN GOLD', h: 54, c: '#2b2320' }, { t: 'OFFENDERS IN THE PILLORY', h: 32, c: '#f0dcc0' }],
    draw(S, t) {
      S.at('hall', 640, 515, 40, 690, .84, () => { S.part('houses1706'); S.part('hall1706'); const [a, b] = S.q(248, 305); S.burst(a, b, 26, 92, 12, (t % 2.2) / 1.7, { c: '#ffd873', w: 5 }); }); S.ground(690, '#9d5a3e', '#dba182'); S.ground(800, '#8c4e36', '#cf9070', { r: 26 });
      const thr = [[1, -520, 2.4], [-1, 560, 3.5], [1, -560, 4.7], [-1, 520, 5.8], [1, -480, 7], [-1, 600, 8.1]], loop = t % 9; const duck = thr.reduce((m, q) => m + Math.max(0, 1 - Math.abs(loop - q[2] - .55) / .4) * q[0], 0);
      S.at('pill', 515, 598, 0, 872, 1.13, () => { S.part('pillory', { pv: [515, 595], r: wave(t, .4) * .006 * Math.abs(duck) }); S.part('pill_head', { dx: duck * 16, dy: Math.abs(duck) * 10, pv: [525, 105], r: duck * .5 + wave(t, 1.7) * .09 }); });
      for (const [d, x0, T] of thr) { const u = (loop - T) / .55; if (u > 0 && u < 1) { const X = lerp(x0, d * 26, u), Y = lerp(620, 366, u) - Math.sin(u * 3.14) * 170; S.laid(Array.from({ length: 11 }, (_, k) => [X + Math.cos(k / 10 * 6.283) * 17, Y + Math.sin(k / 10 * 6.283) * 16]), T % 2 > 1 ? '#8a9a4a' : '#c5432c', { a: u * 500, edge: '#33201a', ew: 4 }); } const v = (loop - T - .55) / .7; if (v > 0 && v < 1) S.burst(d * 26 + d * 30, 372, 12, 74, 9, v, { c: '#d9593a', w: 7 }); }
      const cl = (i, T = 1.2) => hop(t, T, 12 * (Math.abs(duck) > .2 ? 1.8 : .6), i);
      S.at('pill', 220, 757, -400, 884, .93, () => { S.part('pill_family', { dx: -385, dy: up(t, .8) + 104 + cl(.5), pv: [390, 500], r: .02 }); S.part('pill_couple', { dy: up(t, .3) + cl(0), pv: [220, 750], r: wave(t, 2.4) * .014 }); });
      S.at('pill', 740, 736, 420, 884, .93, () => { S.part('pill_lady', { dx: 50, dy: up(t, .9) + cl(.2), pv: [815, 730], r: wave(t, 2) * .02 }); S.part('pill_gent', { dx: -16, dy: up(t, .6) + cl(.7), pv: [690, 728], r: wave(t, .96) * .018 }); });
    },
  },
  {
    id: 'esther', year: '1730', nav: 'Esther Hammerton', dur: 10, ground: '#3c3b2c', span: 900, pan: [0, 0], use: ['chapel', 'esther'],
    rows: [{ t: 'ESTHER HAMMERTON', h: 58, c: L2 }, { t: 'THE SEXTON WHO SURVIVED', h: 32, c: L1 }],
    draw(S, t) {
      const x = S.x, crash = 2.7; S.stars(t, 16, 260, '#8b8a70'); for (const [X, h, r] of [[-560, 90, -.1], [-450, 70, .06], [470, 84, .08], [590, 74, -.05], [700, 96, .1]]) { x.save(); x.translate(X, 838); x.rotate(r); S.laid([[-30, 0], [-30, -h * .8], [-16, -h], [16, -h], [30, -h * .8], [30, 0]], '#8f8b77', { a: 80, edge: '#5e5b4a', ew: 4 }); x.restore(); } S.ground(822, '#2f2e22', '#6f6d52');
      const m = 700, H = 440, ox = -m / 2, oy = 838 - H, cols = 5, rows = 4, f = t - crash;
      const e = up(t, 4.3, 900, .9); if (t > 4.2) S.spr('esther', 0, 878 + e + hop(t, 2.8, 4), { K: .97, r: wave(t, 3) * .01 });
      for (let i = 0; i < cols * rows; i++) {
        const c = i % cols, r = Math.floor(i / cols), j = (a, b) => (rnd(a * 13 + b * 7) - .5) * 60, P = (a, b) => [ox + a * m / cols + (a % cols ? j(a, b) : 0), oy + b * H / rows + (b % rows ? j(b, a + 3) : 0)], q = [P(c, r), P(c + 1, r), P(c + 1, r + 1), P(c, r + 1)];
        const d = Math.max(0, f - rnd(i) * .35 - (rows - r) * .05), cx = ox + (c + .5) * m / cols, cy = oy + (r + .5) * H / rows, land = 878 - (rnd(i + 4) * 62) * (1 - Math.abs(c - 2) * .3), fall = Math.min(d * d * 1500, land - cy), done = fall >= land - cy, tx = (rnd(i + 8) - .5) * 160 + (c - 2) * 44, k = Math.min(1, d / .6), s = f > 0 ? lerp(1, .7, k) : 1; const shake = t < crash ? wave(t, .16, i * .1) * 5 * seg(t, 1.1, crash) : 0;
        x.save(); x.translate(cx + tx * k + shake, cy + fall); x.rotate((rnd(i + 2) - .5) * 2.6 * k); x.scale(s, s); x.translate(-cx, -cy); x.beginPath(); q.forEach((p, n) => n ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.clip(); S.spr('chapel', 0, 838, { K: 1.09 }); x.restore();
      }
      if (f > 0) for (let i = 0; i < 13; i++) { const q = seg(f, rnd(i) * .3, 2.3 + rnd(i + 1)); if (q > 0 && q < 1) S.puff((i - 6) * 66 + (i - 6) * 34 * q, 850 - rnd(i * 5 + 3) * 330 * out3(q), (60 + 110 * rnd(i * 3)) * Math.sin(Math.min(1, q * 1.6 + .1) * 1.57) * (1 - seg(q, .7, 1)), { fill: ['#c9bfa8', '#b5ab92'][i % 2], seed: i * 3 }); }
      if (t > 5) S.burst(0, 420, 350, 520, 22, seg(t, 5, 6.6), { c: C.gold, w: 6 });
    },
  },
  {
    id: 'part-three', year: '', nav: 'Coaches and crowds', dur: 5, card: 1, ground: C.linen, use: ['waiting', 'tophats', 'dogB', ...FR],
    draw(S, t) { card(S, t, (X, q) => S.spr('waiting', X, 748 + hop(q, 1.3, 7), { K: S.narrow ? .9 : 1.35, r: wave(q, 2.6) * .015 }), (X, q) => S.spr('tophats', X, 748 + hop(q, 1.1, 9), { K: S.narrow ? .66 : 1.08, flip: 1 }), [{ t: 'COACHES', h: 100, c: D2 }, { t: 'AND CROWDS', h: 60, c: D1 }]); },
  },
  {
    id: 'picton', year: '1761', nav: 'Cesar Picton', dur: 12, ground: '#34566c', span: 1260, pan: [-330, 330], use: ['picton'],
    rows: [{ t: 'CESAR PICTON', h: 64, c: L2 }, { t: 'FROM SENEGAL TO KINGSTON', h: 32, c: '#e3b36a' }],
    draw(S, t) {
      const x = S.x, M = ([la, lo]) => [-340 + (lo + 9) * 8.8, 790 - (la - 14.7) * 10.6]; for (let i = 0; i < 40; i++) { const X = S.L + rnd(i) * (S.R - S.L), Y = 220 + rnd(i + 40) * 640, a = wave(t, 3, rnd(i)) * 6; S.run([[X, Y + a], [X + 14, Y - 6 + a], [X + 28, Y + a]], { c: '#6f8fa0', w: 3, d: 11, g: 5 }); }
      for (const [P, f, ew = 7] of [[EURASIA, '#8f9558'], [AFRICA, '#a88a4c'], ...SEAS.map(P => [P, '#34566c', 5]), ...ISLES.map(P => [P, '#8f9558', 4]), [MADAGASCAR, '#a88a4c', 5], [BRITAIN, '#a0a55f'], [IRELAND, '#8f9558']]) S.laid(P.map(M), f, { a: 12, gap: 8, edge: '#a5593c', ew });
      const route = curve([[14.7, -17.6], [20, -20.5], [30, -19], [40, -14.5], [47, -9.5], [49.6, -4], [50.5, .2], [51.35, 1.75], [51.5, .5], [51.41, -.3]].map(M)), p = inout(seg(t, 1.3, 5)); S.run(route, { c: '#d9593a', w: 6, d: 15, g: 11, p });
      if (p > 0 && p < 1) { const i = Math.min(route.length - 2, Math.floor(p * (route.length - 1))), [X, Y] = route[i], b = wave(t, .96) * .08; x.save(); x.translate(X, Y - 8); x.rotate(b); S.laid([[-34, -8], [34, -8], [22, 14], [-24, 14]], '#6d4526', { a: 0, gap: 6, edge: '#2e1d12', ew: 4 }); S.stem([[0, -8], [0, -66]], { c: '#e8dcc0', w: 4 }); S.laid([[4, -62], [34, -20], [4, -14]], '#e8dcc0', { a: 90, edge: '#9b8f76', ew: 3 }); S.laid([[-4, -58], [-28, -18], [-4, -14]], '#d8c79c', { a: 90, edge: '#9b8f76', ew: 3 }); x.restore(); }
      const [sx, sy] = M([14.7, -17.4]), [kx, ky] = M([51.41, -.3]); S.patch(sx + 96, sy - 32, 'SENEGAL', { h: 19, pin: 1, p: back(seg(t, .9, 1.3)), r: -.03 }); S.patch(kx - 16, ky - 106, 'KINGSTON', { h: 19, p: back(seg(t, 4.8, 5.2)), r: .03 }); const kp = back(seg(t, 4.8, 5.2)); if (kp > 0) S.laid(Array.from({ length: 13 }, (_, i) => [kx + Math.cos(i / 12 * 6.283) * 8 * kp, ky + Math.sin(i / 12 * 6.283) * 8 * kp]), '#e3b36a', { gap: 5, edge: '#2e1d12', ew: 3 });
      const q = back(seg(t, 5, 5.8)), Y = (1 - q) * 900; x.save(); x.translate(350, Y); x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.roundRect(-262, 232, 540, 590, 44); x.fill(); x.fillStyle = '#d8c493'; x.beginPath(); x.roundRect(-272, 220, 540, 590, 44); x.fill(); x.save(); x.clip(); for (let i = 0; i < 5; i++) S.puff(-230 + i * 116, 300 + rnd(i) * 160, 90, { fill: '#e3b75a', c: '#c9973c', seed: i, a: .5 }); S.spr('picton', 0, 818, { K: 1.06, r: wave(t, 4.2) * .006, sy: 1 + .004 * wave(t, 2.8) }); x.restore();
      const rr = [[-228, 234], [224, 234], [252, 262], [252, 768], [224, 796], [-228, 796], [-256, 768], [-256, 262], [-228, 234]]; S.run(rr, { c: '#8a4a2c', w: 4, d: 13, g: 8 }); S.patch(0, 828, 'COAL MERCHANT', { h: 24, p: back(seg(t, 6.4, 6.9)), r: -.02 }); x.restore();
    },
  },
  {
    id: 'invasion', year: '1803', nav: 'Against Napoleon', dur: 8.5, ground: '#18232f', span: 1200, pan: [-200, 200], use: ['redcoat1', 'redcoat2'],
    rows: [{ t: 'READY FOR NAPOLEON', h: 62, c: L2 }],
    draw(S, t) {
      const x = S.x; S.stars(t, 36, 420); S.scallop(S.L - 100, S.R + 100, 660, 90, { fill: '#1e2c39', c: '#3f5361', up: .5 });
      for (const [X, w, y] of [[-650, 420, 500], [690, 400, 530]]) { const P = [[X - w, 1000]]; for (let i = 0; i <= 14; i++) P.push([X + (i / 7 - 1) * w, y + (1 - Math.cos((i / 7 - 1) * 1.7)) * 190 + Math.sin(i * 2.3) * 7]); P.push([X + w, 1000]); S.laid(P, '#263846', { a: 8, gap: 9 }); S.run(P.slice(1, -1), { c: '#6d8392', w: 4 }); }
      for (const [X, Y, k] of [[-650, 462, 1.25], [690, 494, 1.1]]) { S.stem([[X - 26 * k, Y + 60 * k], [X, Y - 10 * k], [X + 26 * k, Y + 60 * k]], { c: '#7a5230', w: 7 * k }); for (let j = 0; j < 3; j++) { const h = (120 - j * 32) * k * (1 + .16 * wave(t, .32 + j * .1, X)), w = (44 - j * 12) * k, s = wave(t, .48, j * .3 + X) * 12 * k; S.laid([[X - w, Y], [X - w * .7, Y - h * .45], [X - w * .2 + s * .5, Y - h * .55], [X + s, Y - h], [X + w * .4, Y - h * .5], [X + w, Y - h * .3], [X + w * .8, Y]], ['#b5432a', '#d98b35', '#f0cf6a'][j], { a: 80, gap: 6 }); } for (let i = 0; i < 6; i++) { const q = (t * .6 + i / 6) % 1; S.run([[X + wave(q, .7, i * .3) * 24 * k, Y - 110 * k - q * 150 * k], [X + 5, Y - 122 * k - q * 150 * k]], { c: '#f0b04a', w: 4 * (1 - q) + 1, d: 8, g: 4 }); } }
      S.ground(730, '#1d2b37', '#3f5361');
      const row = (y, K, n, sp, off, tint, d) => { for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * sp + off, s = (i + Math.floor(t / .48)) % 2; S.spr(i % 2 ? 'redcoat2' : 'redcoat1', X, y + up(t, d + i * .08) - (s ? 14 : 0), { K, r: (s ? 1 : -1) * .012, tint }); } };
      row(806, .64, 9, 128, 0, ['#18232f', .4], .7); S.scallop(S.L - 100, S.R + 100, 846, 24, { fill: '#35452f', c: '#7f8f5c', up: .8 }); row(886, .84, 7, 168, 0, null, .2);
    },
  },
  {
    id: 'coaches', year: '1800s', nav: 'Fifty coaches a day', dur: 11, ground: '#a7ab7c', span: 1330, pan: [-300, 330], use: ['horse_neck', 'horse_body', 'horse_f1', 'horse_f2', 'horse_h1', 'horse_h2', 'coach', 'hornman', 'inn', 'tudorR', 'tudorL', 'dogA', 'dogB', 'wagon'],
    rows: [{ t: 'FIFTY COACHES A DAY', h: 60, c: '#28302a' }, { t: 'AND THE ROYAL MAIL', h: 34, c: '#7c2f22' }],
    draw(S, t) {
      const v = t * 250, W = 2900, put = (n, X, K, y = 706) => { const a = (((X + v) % W) + W) % W - W / 2; if (a > S.L - 700 && a < S.R + 700) S.spr(n, a, y, { K, tint: ['#a7ab7c', .18] }); };
      put('inn', 0, .98); put('tudorR', 760, 1.02); put('tudorL', 1350, 1.02); put('inn', 2060, .9); put('wagon', 2600, .62, 712);
      S.scallop(S.L - 100, S.R + 100, 704, 27, { fill: '#7b8450', c: '#c0c596', up: .9, ph: -v / 48.6 }); S.x.fillStyle = '#b5946a'; S.x.fillRect(S.L - 60, 748, S.R - S.L + 120, 1700); for (let i = 0; i < 26; i++) { const X = ((rnd(i) * 2400 + v * 1.25) % 2400) - 1200, Y = 764 + rnd(i + 9) * 128; S.run([[X, Y], [X + 60, Y + 1]], { c: '#93734b', w: 4, d: 22, g: 12 }); }
      const pr = lerp(900, 0, out3(seg(t, .1, 1.8))); coachAndFour(S, pr + 10 + wave(t, 5) * 16, 866, .73, t);
      S.spr('dogB', pr * 1.4 - 620 + wave(t, 3.4) * 40, 888 + hop(t, .56, 34), { K: .62, r: wave(t, .56) * .1 }); S.spr('dogA', pr * 1.4 + 640 + wave(t, 2.9, .3) * 40, 886 + hop(t, .56, 32, .4), { K: .74, r: wave(t, .56, .3) * .1 });
    },
  },
  {
    id: 'town-hall', year: '1840', nav: 'A new Town Hall', dur: 11, ground: C.navy, span: 1400, pan: [-250, 330], use: ['hall1840', 'memorial', 'bus', 'bushorse', 'bh_h1', 'bh_h2', 'bh_f1', 'bh_f2', 'tophats', 'basketman', 'clothlady', 'waistcoat', 'buscrowd'],
    rows: [{ t: 'THE NEW TOWN HALL', h: 58, c: L2 }],
    draw(S, t) {
      S.stars(t, 20, 300); S.tree(-690, 806, 430, { lean: wave(t, 5) * .008 }); S.tree(-330, 800, 330, { seed: 3 }); S.tree(470, 806, 440, { seed: 5, lean: wave(t, 5, .4) * .008 }); S.tree(720, 806, 340, { seed: 9 });
      S.spr('hall1840', 70, 806 + up(t, .1, 900, .9), { K: 1.02 }); S.run([[S.L - 60, 806], [S.R + 60, 806]], { c: '#a5593c', w: 5 }); S.x.fillStyle = '#1c2a34'; S.x.fillRect(S.L - 60, 809, S.R - S.L + 120, 1600); S.spr('memorial', -500, 846 + up(t, .5), { K: .92 });
      const h = (i, T = 1.4) => hop(t, T, 7, i * .3); S.spr('clothlady', 560, 846 + up(t, .8) + h(0), { K: .74 }); S.spr('waistcoat', 410, 838 + up(t, .9) + h(1), { K: .74 }); S.spr('basketman', 690, 842 + up(t, 1) + h(2), { K: .67 });
      const T = 8.5, u = ((t - .8) % T) / T; if (t > .8) omnibus(S, lerp(S.L - 520, S.R + 520, u), 892, .72, t);
      S.spr('tophats', -170, 896 + up(t, 1.2) + h(3, 1.1), { K: .68 }); S.spr('buscrowd', 270, 898 + up(t, 1.4) + h(4, 1.7), { K: .86 });
    },
  },
  {
    id: 'football', year: '1867', nav: 'Football banned', dur: 12, ground: '#7d7a45', span: 1200, pan: [-140, 140], use: ['football', 'sc_stand', 'sc_armup', 'sc_push', 'sc_lie', 'sc_core', 'sc_back', 'sc_right', 'sc_kneel'],
    rows: [{ t: 'SHROVE TUESDAY FOOTBALL', h: 52, c: '#262c26' }],
    draw(S, t) {
      const T = 11, u = t % T, ban = 6, live = u < ban ? 1 : 0, E = live, w = (p, a, k = 0) => E * wave(t, p, k) * a; S.ground(752, '#6b683a', '#a7a36c'); S.ground(828, '#5e5b32', '#97935e', { r: 24 });
      S.at('scrum', 750, 985, 0, 880, .8, () => {
        S.part('sc_back', { dy: w(.56, 10), dx: w(.8, 8) }); S.part('sc_stand', { dy: w(.64, 9, .3), pv: [240, 500], r: w(.96, .05) }); S.part('sc_armup', { dy: E * hop(t, .8, 34), pv: [500, 390], r: w(.8, .1) }); S.part('sc_right', { dx: w(.72, 13), pv: [1360, 980], r: w(.72, .025) });
        S.part('sc_lie', { dy: w(.6, 4), pv: [250, 840], r: w(1.1, .03) }); S.part('sc_core', { pv: [680, 940], sy: 1 + w(.36, .012), r: w(.72, .012, .3) }); S.part('sc_push', { dx: w(.72, 14, .4), pv: [70, 790], r: w(.72, .03, .4) }); S.part('sc_kneel', { dy: w(.48, 5), pv: [1030, 960], r: w(.96, .03) });
      });
      const b = live ? (u % 1.44) / 1.44 : 1, bx = live ? lerp(-150, 160, Math.floor(u / 1.44) % 2 ? 1 - b : b) : lerp(160, 900, seg(u, ban, ban + 2.4)), by = live ? 330 - Math.sin(b * 3.1416) * 150 : 330 + 480 * inout(seg(u, ban, ban + .9)) - Math.abs(Math.sin((u - ban) * 4)) * 60 * (1 - seg(u, ban, ban + 2)); if (u < ban + 3) S.spr('football', bx, by, { K: .82, ay: .5, r: t * 5 });
      if (live && t > .8) for (let i = 0; i < 6; i++) { const q = (t / 1.3 + i / 6) % 1; S.puff((i - 2.5) * 210, 890 - q * 50, 84 * Math.sin(q * 3.14), { fill: '#a8996c', c: '#d8cba0', seed: i }); }
      if (!live) { const q = seg(u, ban, ban + .24), k = lerp(2.6, 1, q), e = seg(u, T - .5, T), sh = u - ban < .5 ? wave(t, .16) * 7 : 0; S.x.save(); S.x.translate(sh, 540 + e * 700); S.x.rotate(-.1); S.x.scale(k, k); S.x.globalAlpha = q; S.patch(0, 0, 'BANNED!', { h: 124, c: '#a02c22' }); S.x.restore(); S.burst(0, 540, 330, 560, 26, seg(u, ban + .2, ban + 1.3), { c: '#f0dcae', w: 7 }); }
    },
  },
  {
    id: 'home', year: '1900', nav: 'Home from the war', dur: 10, ground: '#cbbfa4', span: 1420, pan: [-340, 340], use: ['hatman', 'hatarm', 'crowdL', 'crowdR', 'balcony', 'march_body', 'march_arm', 'march_l1', 'march_l2'],
    rows: [{ t: 'HOME FROM THE WAR', h: 58, c: D2 }],
    draw(S, t) {
      const x = S.x; for (let r = 0; r < 2; r++) { const n = 26, P = Array.from({ length: n + 1 }, (_, i) => { const X = lerp(S.L - 60, S.R + 60, i / n); return [X, 176 + r * 46 + Math.sin(i / n * 3.14 * 3 + r * 1.6) ** 2 * 60 + wave(t, 2.4, i * .05) * 4]; }); for (let i = 0; i < n; i++) { const [a, b] = P[i], [c, d] = P[i + 1]; S.laid([[a + 4, b], [c - 4, d], [(a + c) / 2 + wave(t, .9, i * .2) * 6, (b + d) / 2 + 56]], ['#9c2f2a', '#ece3cf', '#2f4d63'][(i + r) % 3], { a: 90, gap: 6 }); } S.stem(P, { c: '#5a4030', w: 4 }); }
      S.ground(716, '#b7a986', '#8f7d57'); S.at('boer', 1190, 330, 400, 520, .82, () => S.part('balcony', { dy: hop(t, .9, 7) })); S.laid([[90, 470], [700, 470], [690, 492], [100, 492]], '#7a5230', { a: 0, edge: '#4a321b', ew: 4 }); for (const X of [130, 660]) S.laid([[X - 11, 492], [X + 11, 492], [X + 11, 800], [X - 11, 800]], '#7a5230', { a: 90 });
      const cheer = (i, T = .8) => hop(t, T, 14, i * .37); S.at('boer', 1280, 800, 460, 812, .9, () => S.part('crowdR', { dy: up(t, .6) + cheer(1, .96) }));
      const n = 7, sp = 150, v = t * 84, span = n * sp + 500; for (let i = n - 1; i >= 0; i--) { const X = ((i * sp + v) % span) - span / 2; marcher(S, X, 862, .92, t, i * .02); }
      S.at('boer', 440, 1010, -480, 896, .82, () => { S.part('hatarm', { dy: up(t, .2) + cheer(.4), pv: [215, 335], r: wave(t, .72) * .2 - .04 }); S.part('hatman', { dy: up(t, .2) + cheer(.4) }); S.part('crowdL', { dy: up(t, .35) + cheer(2, .88) }); });
      S.at('boer', 440, 1010, 660, 896, .82, () => S.part('crowdL', { dy: up(t, .55) + cheer(3, .92) }), { flip: 1 });
    },
  },
  {
    id: 'part-four', year: '', nav: 'Market town, modern town', dur: 5, card: 1, ground: C.linen, use: ['farmer', 'm3', ...FR],
    draw(S, t) { card(S, t, (X, q) => S.spr('farmer', X + (S.narrow ? 6 : 44), 752 + hop(q, 1.2, 6), { K: S.narrow ? .54 : .96, r: wave(q, 1.6) * .03 }), (X, q) => S.spr('m3', X, 748 + hop(q, 1.1, 7), { K: S.narrow ? .62 : .92, flip: 0 }), [{ t: 'OLD MARKET', h: 84, c: D2 }, { t: 'MODERN TOWN', h: 60, c: D1 }]); },
  },
  {
    id: 'fashions', year: '1900s', years: [[.5, '1910'], [2.6, '1915'], [4.2, '1926'], [5.6, '1940'], [7.6, '1966']], nav: 'A century of fashion', dur: 12, ground: '#1a2430', span: 1240, pan: [-280, 300], use: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f7_arm', 'f8', 'f9', 'f10', 'fkids'],
    rows: [{ t: 'FASHIONS AND UNIFORMS', h: 54, c: L2 }],
    draw(S, t) {
      const x = S.x, war = clamp(seg(t, 5.8, 6.4) - seg(t, 10.5, 11.5) * .5); S.stars(t, 26, 420); if (war > 0) for (const [X, k] of [[-420, 0], [120, .4], [560, .7]]) { const a = wave(t, 5.6, k) * .5; x.save(); x.translate(X, 860); x.rotate(a); const g = x.createLinearGradient(0, 0, 0, -950); g.addColorStop(0, `rgba(236,220,170,${.42 * war})`); g.addColorStop(1, 'rgba(236,220,170,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-14, 0); x.lineTo(-90, -950); x.lineTo(90, -950); x.lineTo(14, 0); x.fill(); x.restore(); }
      x.fillStyle = '#222f3b'; const sk = [[S.L - 60, 1800]]; for (let i = 0; i < 40; i++) { const X = lerp(S.L - 60, S.R + 60, i / 39); sk.push([X, 610 - rnd(i) * 90], [X + (S.R - S.L) / 39, 610 - rnd(i) * 90]); } sk.push([S.R + 100, 1800]); x.beginPath(); sk.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.fill(); S.run(sk.slice(1, -1), { c: '#4c5f6e', w: 3 }); S.ground(662, '#27343f', '#586b78'); S.ground(826, '#2c3b47', '#4c5f6e', { r: 26 });
      S.at('fash', 765, 862, 0, 892, .83, () => { const y = (T, i) => up(t, T, 1000, .5) + (t > T + .6 ? hop(t, 1.44, 8, i * .31) : 0), r = i => wave(t, 2.88, i * .21) * .012;
        S.part('f1', { dy: y(.5, 0) }); S.part('f2', { dy: y(.8, 1) }); S.part('f5', { dy: y(1.7, 2) }); S.part('f3', { dy: y(2.5, 3), pv: [400, 600], r: r(1) }); S.part('f4', { dy: y(1.3, 4), pv: [560, 730], r: r(2) }); S.part('f6', { dy: y(4.1, 5), pv: [780, 740], r: r(3) });
        const w = y(5.5, 6); S.part('f7', { dy: w }); S.part('f7_arm', { dy: w, pv: [985, 175], r: lerp(.9, 0, back(seg(t, 6, 6.5))) + wave(t, 1.3) * .05 }); S.part('f8', { dy: y(5.9, 7) + 100 }); S.part('f9', { dy: y(6.4, 8), pv: [1270, 670], r: r(5) }); S.part('f10', { dy: y(7.5, 9) + (t > 8.2 ? hop(t, .48, 16) : 0), pv: [1380, 620], r: t > 8.2 ? wave(t, .96) * .07 : 0 }); S.part('fkids', { dy: y(1.1, 10) }); });
    },
  },
  {
    id: 'sheep', year: '1925', nav: 'The last sheep', dur: 10, ground: '#93a06a', span: 1300, pan: [-120, 260], use: ['sheephouses', 'farmer', 'menL', 'menR', 'whistler', 'flock', 'sh1', 'sh2', 'sh3', 'sh6', 'sh7'],
    rows: [{ t: 'THE LAST SHEEP', h: 64, c: '#27302a' }, { t: 'IN THE MARKET PLACE', h: 34, c: '#7c2f22' }],
    draw(S, t) {
      S.sun(330, 262, 42, t); S.spr('sheephouses', -400, 706, { K: .98 }); S.spr('sheephouses', 610, 690, { K: .72, flip: 1, tint: ['#93a06a', .3] }); S.ground(672, '#84915a', '#bcc692'); S.at('sheep', 800, 740, 0, 716, .88, () => { S.part('menL', { dy: hop(t, 1.7, 4) }); S.part('menR', { dy: hop(t, 1.5, 4, .4) }); S.part('flock', { dy: hop(t, .9, 5) }); S.part('whistler', { dy: hop(t, 1.1, 6) }); S.part('farmer', { pv: [870, 740], r: wave(t, 1.6) * .045, dy: hop(t, .8, 7) }); }); S.ground(738, '#768350', '#aeb984', { r: 28 });
      S.patch(560, 560 + up(t, 2.2), 'FAIRFIELD', { h: 28, r: .03 }); S.stem([[560, 590 + up(t, 2.2)], [560, 760 + up(t, 2.2)]], { c: '#7a5230', w: 10 }); S.run([[520, 616 + up(t, 2.2)], [606, 616 + up(t, 2.2)], [588, 604 + up(t, 2.2)], [606, 616 + up(t, 2.2)], [588, 628 + up(t, 2.2)]], { c: '#7c2f22', w: 5, d: 11, g: 4 });
      const A = [['sh6', 0], ['sh1', 1], ['sh7', 0], ['sh2', 1], ['sh6', 0], ['sh3', 1], ['sh1', 1], ['sh7', 0], ['sh6', 0], ['sh2', 1], ['sh1', 1]]; for (const lane of [0, 1]) A.forEach(([n, f], i) => { const sp = 204, W = A.length * sp, X = (((i * sp + rnd(i + lane * 20) * 60 + lane * 90 + t * (96 + lane * 26)) % W) + W) % W - W / 2; S.spr(n, X, 806 + lane * 78 + rnd(i + lane) * 14 + hop(t, .48, 20, rnd(i * 3 + lane)), { K: .74 + lane * .2, flip: f, r: wave(t, .48, rnd(i * 3 + lane)) * .06 }); });
    },
  },
  {
    id: 'jubilee', year: '2002', nav: 'Golden Jubilee', dur: 9.5, ground: '#202a45', span: 1150, pan: [-160, 160], use: ['theatre', 'q1', 'q2', 'q3', 'q4', 'q5'],
    rows: [{ t: 'GOLDEN JUBILEE', h: 64, c: '#efd28b' }, { t: 'A NEW THEATRE RISES', h: 32, c: L2 }],
    draw(S, t) {
      S.stars(t, 26, 430); for (let i = 0; i < 6; i++) { const T = 3.2, k = Math.floor((t - 1.2) / T + i / 6), u = (((t - 1.2) / T + i / 6) % 1 + 1) % 1; if (t < 1.2 + i * .3) continue; const X = (rnd(k * 7 + i * 13) - .5) * 1500, Y = 210 + rnd(k * 3 + i) * 210, c = ['#e4b04a', '#d9593a', '#a9c3d0', '#ece3cf'][(k + i) % 4]; if (u < .25) S.run([[X, 760], [X, lerp(760, Y, u / .25)]], { c: '#8894a8', w: 3, d: 9, g: 12 }); else S.burst(X, Y, 14, 140, 18, (u - .25) / .55, { c, w: 5 }); }
      const x = S.x; x.save(); x.beginPath(); x.rect(S.L - 60, -200, S.R - S.L + 120, 940); x.clip(); S.spr('theatre', 0, 742 + (1 - out3(seg(t, .2, 2.2))) * 560, { K: 1.12 }); x.restore(); S.ground(742, '#2a3556', '#6676a0');
      const Q = [['q1', -455, .6], ['q2', -262, .75], ['q4', 268, .9], ['q5', 465, 1.05], ['q3', 0, 1.3]]; Q.forEach(([n, X, d], i) => S.spr(n, X, 906 + up(t, d + .8, 520, .7) + hop(t, 2.4, 6, i * .27), { K: n === 'q3' ? 1.13 : 1.02, r: wave(t, 3.6, i * .2) * .012 }));
      S.scallop(S.L - 100, S.R + 100, 884, 30, { fill: '#303d63', c: '#d9b45e', up: .9 });
    },
  },
  {
    id: 'today', year: 'now', nav: 'Market Place today', dur: 11, ground: '#b9b58c', span: 1500, pan: [-360, 330], use: ['stall', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'cafe', 'saints'],
    rows: [{ t: 'STILL TRADING', h: 66, c: D2 }, { t: 'AFTER 800 YEARS', h: 36, c: D1 }],
    draw(S, t) {
      S.spr('saints', -575, 640, { K: .92, tint: ['#b9b58c', .22] }); S.ground(628, '#a8a479', '#dcd8b4'); S.spr('cafe', 380, 772, { K: .72 }); S.ground(752, '#98946a', '#cfcaa2', { r: 28 });
      const step = (i, T = .8) => hop(t, T, 10, i * .37), walk = (n, i, K, y, v, flip) => { const W = 2100, X = ((i * 390 + t * v) % W + W) % W - W / 2; S.spr(n, X, y + step(i), { K, flip, r: wave(t, 1.6, i * .3) * .022 }); };
      walk('m4', 0, .74, 838, 58, 1); walk('m6', 2, .69, 836, -44, 0); walk('m7', 3.6, .74, 838, -58, 0); walk('m1', 5, .78, 842, 46, 0);
      S.spr('stall', -470, 890 + up(t, .2), { K: 1, r: 0 }); S.spr('m2', -210, 886 + up(t, .5) + hop(t, 2.2, 5), { K: .9, flip: 0 }); walk('m5', 1.3, .86, 890, 64, 0); walk('m8', 3, .84, 892, -52, 0); walk('m3', 4.4, .86, 890, 50, 0);
    },
  },
  {
    id: 'end', year: '', nav: 'About this cloth', dur: 1e9, ground: C.navy, use: ['strip', 'crest', 'dogB'], end: 1,
    rows: [{ t: 'THE CLOTH ROLLS ON', h: 54, c: L2 }],
    draw(S, t) { S.stars(t, 30, 860); S.ribbon(S.L - 60, S.R + 60, 440, S.narrow ? 250 : 340, t * 62, t, 26); S.spr('crest', 0, 760, { K: S.narrow ? .3 : .34, ay: .5, r: wave(t, 3) * .03 }); S.spr('dogB', lerp(S.R + 200, S.L - 200, (t % 8) / 8), 860 + hop(t, .56, 30), { K: .62, r: wave(t, .56) * .1 }); },
  },
];
