// Art-direction board: one 懸橋島 fight moment, now vs three 皮影 treatments, plus title and 風浪島 in the pick.
// Board only — nothing here is imported by the game. ?m=now|a|b|c|title|island shows a single 390×844 phone;
// &live animates it (idle sway, lamp flicker) and reports frame cost in window.__perf. ?fallback forces the plain font.
import { CONFIG as CFG } from '../src/config.js';
import { deckGeometry } from '../src/deck.js';
import { newJoints, solveInto } from './old/cel.js';
import { POSES, MOVE_POSES } from '../src/poses.js';
import { spline, ellipse, band, deco, below, above, pathPoly, bellShape, M, rng, rgba, mix, TAU } from './old/pkit.js';
import { PAL, X, bake, put, texture, cvs, drawPuppet, bakePuppet, gripBack, glyph, walk, SERIF } from './arkit.js';
import { wanderer, erlang, ganning } from './arpuppets.js';

const L = (p) => spline(p), O = (p) => spline(p, false), W = 390, H = 844, INS = { t: 0, r: 0, b: 0, l: 0 };
const BASE = 0.487;                              // css px per world unit in the game today
CFG.deck.maxAspect = 1.15;                       // this page only: the spare strip under the pad goes to the fight
const G0 = deckGeometry(W, H, INS, false), SC = G0.screen;
const rrP = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const rad = (g, x, y, r0, r1, st) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
const lin = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
const font = (px, w = 900) => `${w} ${px}px ${SERIF}`;

// ---------------------------------------------------------------- looks -----------------------------------------
const LOOK = {
  A: { hot: [[0, '#fffbe2'], [0.26, '#ffecb0'], [0.52, '#f6bd62'], [0.74, '#b8571f'], [0.9, '#4a180c'], [1, '#1c0906']], r: 330, name: '#ffe9bd', nameEdge: 'rgba(20,6,2,0.9)',
    trough: '#1d0a06', deck: ['#24120e', '#160a09', '#0e0606'], sheet: '#3a1d14', line: 'rgba(255,190,110,0.32)', lamp: 'rgba(214,98,32,', glyph: '#ffe7b4', dye: { light: '#1f6b45', heavy: '#a02a1c', special: '#a06a12', dodge: '#2f4f9a', guard: '#176f78' } },
  B: { hot: [[0, '#fffdf0'], [0.45, '#fff3cf'], [0.72, '#f9dc9a'], [0.9, '#dfa552'], [1, '#9c6028']], r: 400, name: '#1a100c', nameEdge: 'rgba(255,246,220,0.85)',
    trough: '#120a09', deck: ['#191412', '#110d0c', '#0a0807'], sheet: '#221b18', line: 'rgba(255,214,140,0.26)', lamp: 'rgba(230,150,60,', glyph: '#ffeec4', dye: { light: '#0f6e46', heavy: '#b82816', special: '#b87a0c', dodge: '#1d59ae', guard: '#0a7480' } },
  C: { hot: [[0, '#fff8df'], [0.5, '#fbe8bd'], [0.8, '#f0cd92'], [1, '#d59f62']], r: 420, name: '#1a1214', nameEdge: 'rgba(255,244,214,0.95)',
    trough: '#1a1214', deck: ['#1c2540', '#141a30', '#0d1122'], sheet: '#26304f', line: 'rgba(244,222,176,0.34)', lamp: 'rgba(226,150,90,', glyph: '#fbeccb', dye: { light: '#2a7a48', heavy: '#b5302c', special: '#a8741c', dodge: '#4a5fb0', guard: '#22757e' } },
};

// ---------------------------------------------------------------- scenery (baked like the puppets) ----------------
const stat = (g, T, dpr, pieces, o = {}) => { const im = bake({ pieces }, dpr, T, { u: o.u ?? 0.9, back: o.back }); g.save(); g.globalAlpha = o.a ?? 1; g.globalCompositeOperation = o.op || (T === 'A' ? 'multiply' : 'source-over'); if (o.solid && T === 'A') { g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#eeb163'; for (const p of pieces) { g.beginPath(); pathPoly(g, p.poly); g.fill(); } g.restore(); } if (o.blur) g.filter = `blur(${o.blur}px)`; put(g, im); g.restore(); };
const cloudP = (x, y, w, c, dir = 1) => {      // 如意雲: stacked curls on a flat tail
  const h = w * 0.3, s = deco(L([[x - w * 0.5, y + h * 0.32], [x - w * 0.34, y - h * 0.1], [x - w * 0.16, y - h * 0.5], [x + w * 0.06, y - h * 0.72], [x + w * 0.24, y - h * 0.3], [x + w * 0.5, y + h * 0.1], [x + w * 0.3, y + h * 0.36]]), 'scallop', w * 0.15, w * 0.035, above(y + h * 0.2, 4));
  return { c, poly: s, rim: 1.5, holes: (g) => { M.cloud(g, x - w * 0.02, y - h * 0.2, w * 0.085, 0, dir); M.cloud(g, x - w * 0.24, y + h * 0.05, w * 0.055, 0, -dir); M.cloud(g, x + w * 0.24, y + h * 0.02, w * 0.055, 0, dir); } };
};
const pine = (x, y, s, dir, c = 'green') => {  // needle fans cut as half rosettes on a bent trunk
  const tr = band(O([[x, y], [x + dir * s * 0.5, y - s * 0.6], [x + dir * s * 0.35, y - s * 1.1], [x + dir * s * 1.05, y - s * 1.5]]), (t) => s * 0.075 * (1.3 - t));
  const fan = (fx, fy, r) => ({ c, poly: deco(L([[fx - r, fy + r * 0.22], [fx - r * 0.7, fy - r * 0.42], [fx, fy - r * 0.66], [fx + r * 0.7, fy - r * 0.42], [fx + r, fy + r * 0.22], [fx, fy + r * 0.36]]), 'saw', r * 0.2, r * 0.07), rim: 1.3, slits: [[0.8, (g) => { for (let i = 0; i < 9; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 9; g.moveTo(fx + Math.cos(a) * r * 0.22, fy + r * 0.12 + Math.sin(a) * r * 0.14); g.lineTo(fx + Math.cos(a) * r * 0.78, fy + r * 0.08 + Math.sin(a) * r * 0.5); } }]] });
  return [{ c: 'brown', poly: tr, rim: 1.2 }, fan(x + dir * s * 0.15, y - s * 0.72, s * 0.42), fan(x + dir * s * 0.75, y - s * 0.98, s * 0.4), fan(x + dir * s * 1.05, y - s * 1.55, s * 0.5), fan(x + dir * s * 0.3, y - s * 1.36, s * 0.38)];
};
// rock: stepped ledges with 皴 cuts and a border row
const cliff = (pts, c, seed, side) => {
  const poly = L(pts), r = rng(seed), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const marks = []; let j = 0; for (let y = y0 + 16; y < y1 - 8; y += 13, j++) for (let x = x0 + 4 + (j % 2) * 10; x < x1; x += 20) marks.push([x + r() * 5, y + r() * 4, 6.5 + r() * 3, r()]);
  return { c, poly, rim: 2, holes: (g) => {
    for (const [x, y, s, k] of marks) { const ok = [[-s, 0], [s, 0], [0, -s], [0, s]].every(([a, b]) => inPoly(poly, x + a, y + b)); if (!ok) continue;
      if (k < 0.3) M.cloud(g, x, y, s * 0.42, 0, side); else { const q = xfm([[-s, s * 0.5], [-s * 0.42, -s * 0.55], [s * 0.12, -s * 0.7], [s * 0.8, -s * 0.35], [s, s * 0.6], [s * 0.45, -s * 0.12], [s * 0.05, -s * 0.18], [-s * 0.36, -s * 0.05]], x, y, side); g.moveTo(...q[0]); g.quadraticCurveTo(...q[1], ...q[2]); g.quadraticCurveTo(...q[3], ...q[4]); g.quadraticCurveTo(...q[5], ...q[6]); g.quadraticCurveTo(...q[7], ...q[0]); } }
    X.border(g, poly, 3.6, 7, 4.4, 1.2);
  } };
};
const xfm = (p, x, y, s) => p.map(([a, b]) => [x + a * s, y + b]);
const inPoly = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
const bellPlate = (x, y, h) => { const p = bellShape(x, y, h, h * 0.86); return [{ c: 'brown', poly: L([[x - h * 0.07, y - h * 0.16], [x + h * 0.07, y - h * 0.16], [x + h * 0.07, y + h * 0.05], [x - h * 0.07, y + h * 0.05]]), rim: 1.2 }, { c: 'gold', poly: p, rim: 2.1, holes: (g) => {
  for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) X.dot(g, x + sx * h * (0.1 + i * 0.11), y + h * (0.2 + j * 0.1), h * 0.026);
  M.ruyi(g, x, y + h * 0.63, h * 0.1); M.cloud(g, x - h * 0.24, y + h * 0.68, h * 0.05, 0, 1); M.cloud(g, x + h * 0.24, y + h * 0.68, h * 0.05, 0, -1); X.surf(g, x - h * 0.4, x + h * 0.4, y + h * 0.95, h * 0.067);
}, slits: [[h * 0.012 + 0.4, (g) => { for (const k of [0.13, 0.52, 0.8]) { const w = h * (0.27 + k * 0.17); g.moveTo(x - w, y + h * k); g.quadraticCurveTo(x, y + h * (k + 0.03), x + w, y + h * k); } }]] }]; };

function sky(g, T, w, h, cx, cy) {
  const K = LOOK[T]; g.fillStyle = K.hot[K.hot.length - 1][1]; g.fillRect(0, 0, w, h);
  if (T === 'B') {                               // stacked sheets of plain paper, each cut wider than the one behind
    const seq = [['#c98f48', 1.5], ['#e2ae62', 1.18], ['#f1cb88', 0.93], ['#fae3b4', 0.71], ['#fff5d8', 0.5]];
    g.fillStyle = '#a86a30'; g.fillRect(0, 0, w, h);
    seq.forEach(([c, k], i) => { g.save(); g.shadowColor = 'rgba(70,30,0,0.45)'; g.shadowBlur = 14; g.fillStyle = c; g.beginPath(); pathPoly(g, deco(ellipse(cx, cy, w * 0.62 * k, h * 0.56 * k, 0, 160), 'scallop', 30 - i * 3, 7 - i)); g.fill(); g.restore(); });
    g.fillStyle = rad(g, cx, cy, 0, w * 0.6, [[0, 'rgba(255,255,248,0.95)'], [1, 'rgba(255,248,220,0)']]); g.fillRect(0, 0, w, h);
  } else { g.fillStyle = rad(g, cx, cy, 6, LOOK[T].r * Math.max(1, h / 430) ** 0.6, K.hot); g.fillRect(0, 0, w, h); }
  if (T === 'C') {                               // 套色 sky bands pulled across the block
    for (const [y, hh, c, a] of [[0, 104, '#2f66b4', 0.92], [66, 84, '#e8638a', 0.42]]) { g.save(); g.fillStyle = lin(g, 0, y, 0, y + hh, [[0, rgba(c, y ? 0 : a)], [0.45, rgba(c, a * (y ? 1 : 0.7))], [1, rgba(c, 0)]]); g.fillRect(0, y, w, hh); g.restore(); }
    texture(g, 'wood', 0, 0, w, h, 1.1, 0.5);
    if (h < 600) { const x = w * 0.36, y = 128; g.save(); g.fillStyle = '#dc3a2c'; g.strokeStyle = '#1a1214'; g.lineWidth = 1.2; g.beginPath(); pathPoly(g, deco(ellipse(x, y, 20, 20, 0, 90), 'tooth', 6.3, 5)); g.fill(); g.stroke(); g.fillStyle = '#f3704a'; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 0.8; g.beginPath(); for (const yy of [-6, -2, 2, 6]) { const q = Math.sqrt(170 - yy * yy) - 1; g.moveTo(x - q, y + yy); g.quadraticCurveTo(x, y + yy + 3, x + q, y + yy); } g.stroke(); g.restore(); }
  }
  texture(g, 'cloth', 0, 0, w, h, 0.5, T === 'A' ? 1 : 0.6);
}
function finish(g, T, w, h, cx, cy) {
  if (T === 'A') {                               // the lamp only reaches so far; scenery burns down into the dark
    g.fillStyle = rad(g, cx, cy, h * 0.3, h * 0.72, [[0, 'rgba(24,6,2,0)'], [0.55, 'rgba(24,6,2,0.42)'], [1, 'rgba(12,3,2,0.93)']]); g.fillRect(0, 0, w, h);
    g.fillStyle = lin(g, 0, 0, 0, 82, [[0, 'rgba(14,4,2,0.9)'], [0.65, 'rgba(14,4,2,0.55)'], [1, 'rgba(14,4,2,0)']]); g.fillRect(0, 0, w, 82);
  } else if (T === 'B') { g.fillStyle = rad(g, cx, cy, h * 0.4, h * 0.8, [[0, 'rgba(60,24,0,0)'], [1, 'rgba(60,24,0,0.4)']]); g.fillRect(0, 0, w, h); }
  else { g.fillStyle = rad(g, cx, cy, h * 0.4, h * 0.85, [[0, 'rgba(90,40,10,0)'], [1, 'rgba(90,40,10,0.34)']]); g.fillRect(0, 0, w, h); }
}

// 懸橋島: a gorge. Cliffs pinch the light into a V, the bridge hangs across it, nothing but air and river below.
function bridgeStage(g, T, w, h, G, dpr) {
  const cx = w * 0.5, cy = G - 96; sky(g, T, w, h, cx, cy);
  const far = T === 'B' ? { a: 0.26, blur: 0.4 } : { a: T === 'A' ? 0.36 : 0.3 };
  // far peaks leaning into the V, thin sheets
  stat(g, T, dpr, [{ c: T === 'C' ? 'pink' : 'iron', rim: 1, poly: L([[-20, 128, 1], [22, 104], [38, 140], [62, 122], [76, 186], [98, 176], [112, 262], [128, 330], [150, h + 10, 1], [-20, h + 10, 1]]), holes: (q) => { M.cloud(q, 34, 178, 6, 0, 1); M.cloud(q, 78, 238, 5, 0, -1); } }], far);
  stat(g, T, dpr, [{ c: T === 'C' ? 'blue' : 'iron', rim: 1, poly: L([[w + 20, 96, 1], [w - 18, 116], [w - 36, 92], [w - 56, 150], [w - 84, 162], [w - 92, 226], [w - 116, 290], [w - 132, h + 10, 1], [w + 20, h + 10, 1]]), holes: (q) => { M.cloud(q, w - 46, 176, 6, 0, -1); M.cloud(q, w - 88, 262, 5, 0, 1); } }], far);
  stat(g, T, dpr, [cloudP(w * 0.62, 112, 84, T === 'C' ? 'white' : 'red', 1)], { a: T === 'B' ? 0.34 : 0.62 }); if (T !== 'C') stat(g, T, dpr, [cloudP(w * 0.38, 96, 56, T === 'C' ? 'pink' : 'yellow', -1)], { a: T === 'B' ? 0.3 : 0.6 });
  // hawk
  stat(g, T, dpr, [{ c: 'black', rim: 0.8, poly: L([[w * 0.5 - 17, 143, 1], [w * 0.5 - 7, 136], [w * 0.5, 141], [w * 0.5 + 8, 134], [w * 0.5 + 19, 138, 1], [w * 0.5 + 8, 141], [w * 0.5 + 2, 149, 1], [w * 0.5 - 6, 143]]) }], { a: 0.8, u: 0.6 });
  // river far below: mist curls and wave rows, seen through the slats
  const river = [0, 1].map((i) => ({ c: i ? 'blue' : 'green', rim: 1.1, poly: [...O([[50, h - 36 + i * 17], [110, h - 41 + i * 17], [w / 2, h - 37 + i * 17], [w - 110, h - 42 + i * 17], [w - 40, h - 36 + i * 17]]), { x: w - 40, y: h + 10 }, { x: 50, y: h + 10 }], holes: (q) => X.surf(q, 58 + i * 8, w - 50, h - 19 + i * 17, 9) }));
  stat(g, T, dpr, river, { a: T === 'B' ? 0.7 : 0.85 });
  // near cliffs
  const cL = [[-24, 152, 1], [14, 150], [36, 158], [30, 190], [44, 214], [36, 262], [50, 300], [46, G - 4], [66, G + 4, 1], [58, G + 34], [82, G + 58], [92, h + 14, 1], [-24, h + 14, 1]];
  const cR = [[w + 24, 176, 1], [w - 10, 172], [w - 26, 190], [w - 18, 230], [w - 34, 262], [w - 26, 304], [w - 42, G - 4], [w - 58, G + 4, 1], [w - 50, G + 30], [w - 76, G + 60], [w - 82, h + 14, 1], [w + 24, h + 14, 1]];
  const rock = T === 'B' ? 'green' : 'green', nearA = T === 'A' ? { solid: 1 } : T === 'B' ? { a: 0.92 } : {};
  stat(g, T, dpr, [cliff(cL, rock, 61, 1)], nearA); stat(g, T, dpr, [cliff(cR, rock, 67, -1)], nearA);
  // waterfall: long slits of bare lamp
  g.save(); g.strokeStyle = T === 'B' ? '#fff3cf' : T === 'C' ? '#fdf3d8' : 'rgba(255,226,160,0.85)'; g.lineCap = 'round'; for (const [x, y0, y1, lw] of [[w - 12, 196, 300, 2.2], [w - 7, 190, 330, 1.6], [w - 16, 214, 268, 1.2]]) { g.lineWidth = lw; g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x - 3, (y0 + y1) / 2, x - 1, y1); g.stroke(); } g.restore();
  stat(g, T, dpr, pine(w - 14, 184, 40, -1)); 
  // the bell gate stands on the left cliff, not in the middle of the fight
  const rf = 118, gate = [
    { c: 'brown', poly: L([[8, rf + 12, 1], [15, rf + 12, 1], [15, 206, 1], [8, 206, 1]]), rim: 1.4 }, { c: 'brown', poly: L([[58, rf + 12, 1], [64, rf + 12, 1], [64, rf + 34, 1], [58, rf + 34, 1]]), rim: 1.4 },
    { c: 'red', rim: 1.6, poly: L([[-20, rf + 12, 1], [74, rf + 12, 1], [74, rf + 21, 1], [-20, rf + 21, 1]]), holes: (q) => { for (let x = 2; x < 72; x += 11) X.lozenge(q, x, rf + 16.5, 3, 2); } },
    { c: 'blue', rim: 1.8, poly: L([[-24, rf - 16, 1], [30, rf - 16], [54, rf - 10], [90, rf + 4, 1], [80, rf + 12, 1], [-24, rf + 12, 1]]), slits: [[1, (q) => { for (let x = -4; x < 78; x += 7) { q.moveTo(x, rf + 9); q.lineTo(x - 4, rf - 6 + Math.max(0, x - 40) * 0.26); } }]] }];
  stat(g, T, dpr, gate, { solid: 1 }); stat(g, T, dpr, bellPlate(39, rf + 30, 44), { solid: 1 });
  // cables: two sagging ropes twisted from the gate to the far cliff
  const cab = (y0, y1, sag, lw, a) => { const c = O([[62, y0], [w * 0.28, y0 + (sag - y0) * 0.72], [w * 0.52, sag], [w * 0.76, y1 + (sag - y1) * 0.7], [w - 30, y1]]); g.save(); g.globalAlpha = a; g.strokeStyle = PAL[T].edge; g.lineWidth = lw; g.beginPath(); c.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); g.strokeStyle = T === 'A' ? '#e9a24a' : T === 'B' ? '#ffdc94' : '#f0c25a'; g.lineWidth = lw * 0.42; g.setLineDash([3, 3.4]); g.stroke(); g.setLineDash([]); g.strokeStyle = PAL[T].edge; g.lineWidth = 0.8; g.globalAlpha = a * 0.6; for (let i = 8; i < c.length; i += Math.round(c.length / 17)) { g.beginPath(); g.moveTo(c[i].x, c[i].y); g.lineTo(c[i].x, G); g.stroke(); } g.restore(); };
  cab(rf + 26, 188, G - 22, 3, 0.62);
  // the deck: separate plank ends lashed over two carrying ropes; light comes up between them
  const pl = [], n = 15, pw = (w + 20) / n; for (let i = 0; i < n; i++) { const x = -10 + i * pw, d = Math.sin((i / (n - 1)) * Math.PI) * 2; pl.push({ c: i % 2 ? 'brown' : 'red', rim: 1.6, poly: L([[x + 1.4, G + 1, 1], [x + pw - 1.4, G + 1, 1], [x + pw - 2.6, G + 13 + d, 1], [x + 2.6, G + 13 + d, 1]]), holes: (q) => X.flower(q, x + pw / 2, G + 7.4, 3.8, 4, 0.78), slits: [[0.7, (q) => { q.moveTo(x + 5, G + 5); q.lineTo(x + 5, G + 10); q.moveTo(x + pw - 5, G + 5); q.lineTo(x + pw - 5, G + 10); }]] }); }
  stat(g, T, dpr, pl, { op: 'source-over' });
  g.save(); g.lineCap = 'round'; const under = O([[-6, G + 14], [w * 0.25, G + 24], [w / 2, G + 28], [w * 0.75, G + 24], [w + 6, G + 14]]);
  g.strokeStyle = PAL[T].edge; g.lineWidth = 3; g.beginPath(); under.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); g.strokeStyle = T === 'C' ? '#f0c25a' : '#d98f3c'; g.lineWidth = 1.2; g.setLineDash([3, 3.4]); g.stroke(); g.setLineDash([]);
  for (let i = 1; i < n; i++) { const x = -10 + i * pw, k = Math.min(under.length - 1, Math.round((x + 6) / (w + 12) * (under.length - 1))), y = under[Math.max(0, k)].y; g.strokeStyle = PAL[T].edge; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, G + 6); g.lineTo(x, y + 2); g.stroke(); g.lineWidth = 0.9; for (const q of [-2.4, 0, 2.4]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + q, y + 9 + (i % 3) * 3); g.stroke(); } } g.restore();
  stat(g, T, dpr, [cloudP(w * 0.36, G + 52, 88, 'white', -1), cloudP(w * 0.68, G + 44, 70, 'white', 1)], { a: T === 'B' ? 0.35 : 0.55 });
  finish(g, T, w, h, cx, cy);
}

// 風浪島: fought on the deck of a beached junk. Standing waves tower on the left, a torn brocade sail on the right.
function galeStage(g, T, w, h, G, dpr) {
  const cx = w * 0.47, cy = G - 100; sky(g, T, w, h, cx, cy);
  for (const [x, y, s, d] of [[70, 84, 120, 1], [196, 74, 104, -1], [302, 92, 110, 1]]) stat(g, T, dpr, [cloudP(x, y, s, 'blue', d)], { a: 0.72 });
  // rain of the squall: slanted nicks
  g.save(); g.strokeStyle = 'rgba(40,24,40,0.28)'; g.lineWidth = 1; const r = rng(9); for (let i = 0; i < 46; i++) { const x = r() * w, y = 100 + r() * 180; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 14); g.stroke(); } g.restore();
  // the great wave: body of nested scales, a hooked comb of foam
  const crest = (ox, top, s, c, seed) => {
    const body = L([[ox - 90 * s, h + 10, 1], [ox - 90 * s, top + 70 * s], [ox - 52 * s, top + 14 * s], [ox - 6 * s, top], [ox + 34 * s, top + 16 * s], [ox + 48 * s, top + 46 * s], [ox + 34 * s, top + 62 * s, 1], [ox + 26 * s, top + 42 * s], [ox + 4 * s, top + 40 * s], [ox - 4 * s, top + 74 * s], [ox + 14 * s, top + 130 * s], [ox + 56 * s, top + 178 * s], [ox + 110 * s, h + 10, 1]]);
    const foam = band(O([[ox - 66 * s, top + 30 * s], [ox - 36 * s, top + 2 * s], [ox - 2 * s, top - 8 * s], [ox + 34 * s, top + 8 * s], [ox + 52 * s, top + 42 * s], [ox + 38 * s, top + 70 * s]]), (t) => (5 + 7 * Math.sin(Math.PI * t)) * s);
    void seed; return [{ c, poly: body, rim: 2, holes: (q) => { X.scales(q, body, 9 * s, 3); X.border(q, body, 3.6, 7, 4.4, 1.2, (p) => p.y < h - 20); } }, { c: 'white', poly: deco(foam, 'scallop', 9 * s, 4.6 * s), rim: 1.7, holes: (q) => { for (const [a, b, d] of [[-34, 5, 1], [-6, -4, 1], [26, 6, 1], [44, 34, 1]]) M.cloud(q, ox + a * s, top + b * s, 3.6 * s, 0.2, d); } }];
  };
  stat(g, T, dpr, crest(118, 196, 0.62, 'iron', 3), { a: 0.6 }); stat(g, T, dpr, crest(44, 142, 0.92, 'blue', 5), { a: 0.95 });
  // rows of 海水 behind the hull
  [0, 1].forEach((i) => { const y = G - 44 + i * 22, top = []; for (let x = -10; x <= w + 10; x += 3) top.push({ x, y: y - Math.abs(Math.sin((x + i * 22) / 44 * Math.PI)) * 9 }); stat(g, T, dpr, [{ c: i ? 'blue' : 'green', rim: 1.5, poly: [...top, { x: w + 10, y: G + 6 }, { x: -10, y: G + 6 }], holes: (q) => { for (let k = -1; k < 10; k++) for (let j = 0; j < 2; j++) { const X0 = 22 + k * 44 - i * 22, rr = 15 - j * 7; q.moveTo(X0 - rr, y + 13); q.arc(X0, y + 13, rr, Math.PI, 0); q.lineTo(X0 + rr - 3, y + 13); q.arc(X0, y + 13, rr - 3, 0, Math.PI, true); q.closePath(); } } }], { a: i ? 0.8 : 0.6 }); });
  // mast and torn sail of 錦帆
  const mx = w - 24, sail = L([[mx + 6, 92, 1], [mx - 40, 100, 1], [mx - 66, 158], [mx - 80, 232], [mx - 70, 262, 1], [mx - 54, 250, 1], [mx - 40, 270, 1], [mx - 22, 256, 1], [mx + 6, 272, 1]]);
  stat(g, T, dpr, [{ c: 'red', poly: sail, rim: 2.2, holes: (q) => { X.flower(q, mx - 30, 136, 13, 8); X.flower(q, mx - 40, 206, 15, 8); M.cloud(q, mx - 58, 176, 6, 0, 1); X.border(q, sail, 3.6, 7, 4.4, 1.2); q.moveTo(mx - 10, 168); q.lineTo(mx - 4, 184); q.lineTo(mx - 14, 200); q.lineTo(mx - 9, 184); q.closePath(); } }], { a: 0.94 });
  stat(g, T, dpr, [...[122, 158, 194, 230].map((y, i) => ({ c: 'gold', rim: 1.2, poly: L([[mx + 10, y - 2, 1], [mx - 50 - i * 9, y + 4, 1], [mx - 50 - i * 9, y + 7.4, 1], [mx + 10, y + 1.8, 1]]) })), { c: 'brown', rim: 1.8, poly: L([[mx + 3, 60, 1], [mx + 10, 60, 1], [mx + 12, G + 4, 1], [mx + 2, G + 4, 1]]), slits: [[0.8, (q) => { for (let y = 280; y < G; y += 9) { q.moveTo(mx + 4, y); q.lineTo(mx + 10, y + 5); } }]] }]);
  // the bell swings from the yard, small bells along the rope
  g.save(); g.strokeStyle = PAL[T].edge; g.lineWidth = 2; g.beginPath(); g.moveTo(mx + 4, 88); g.quadraticCurveTo(w * 0.62, 96, w * 0.55, 100); g.stroke(); g.restore(); void 0;
  stat(g, T, dpr, bellPlate(w * 0.55, 106, 42));
  // hull: a sweeping gunwale with 雙魚 eye, oar ports and lashings; the sea shows under the keel
  const hull = L([[-14, G + 1, 1], [w + 14, G + 1, 1], [w + 14, G + 40], [w * 0.8, G + 50], [w * 0.5, G + 54], [w * 0.2, G + 50], [-14, G + 36, 1]]), rail = L([[-14, G, 1], [w + 14, G, 1], [w + 14, G + 11, 1], [-14, G + 11, 1]]);
  stat(g, T, dpr, [{ c: 'brown', poly: hull, rim: 2.4, holes: (q) => { for (let i = 0; i < 6; i++) X.flower(q, 104 + i * 46, G + 31, 8.5, 6); M.ruyi(q, 72, G + 30, 6); X.border(q, hull, 3.8, 7, 4.4, 1.1, (p) => p.y > G + 30); }, slits: [[0.9, (q) => { q.moveTo(90, G + 18.6); q.lineTo(w, G + 18.6); q.moveTo(90, G + 43); q.lineTo(w, G + 42); }]] }, { c: 'white', poly: ellipse(38, G + 29, 15, 11, 0, 50), rim: 2 }, { c: 'black', poly: ellipse(41, G + 29, 6.6, 6.6, 0, 40), rim: 1.4, holes: (q) => X.dot(q, 43, G + 27, 1.8) }, { c: 'red', poly: rail, rim: 2, holes: (q) => { for (let x = 8; x < w; x += 21) { X.lozenge(q, x, G + 5.6, 6, 2.8); X.dot(q, x + 10.5, G + 5.6, 1.4); } } }], { op: 'source-over' });
  { const y = h - 14, top = []; for (let x = -10; x <= w + 10; x += 3) top.push({ x, y: y - Math.abs(Math.sin(x / 40 * Math.PI)) * 9 }); stat(g, T, dpr, [{ c: 'blue', rim: 1.6, poly: [...top, { x: w + 10, y: h + 10 }, { x: -10, y: h + 10 }], holes: (q) => { for (let k = 0; k < 10; k++) { const X0 = 20 + k * 40; q.moveTo(X0 - 13, y + 12); q.arc(X0, y + 12, 13, Math.PI, 0); q.lineTo(X0 + 9, y + 12); q.arc(X0, y + 12, 9, 0, Math.PI, true); q.closePath(); } } }]); }
  finish(g, T, w, h, cx, cy);
}

// ---------------------------------------------------------------- HUD + tell -------------------------------------
function label(g, T, s, x, y, px, al = 'left', col) { g.font = font(px); g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.shadowColor = LOOK[T].nameEdge; g.shadowBlur = T === 'A' ? 5 : 0; if (T !== 'A') { g.strokeStyle = LOOK[T].nameEdge; g.lineWidth = 3; g.strokeText(s, x, y); } g.fillStyle = col || LOOK[T].name; g.fillText(s, x, y); g.shadowBlur = 0; }
function hud(g, T, o) {
  const w = SC.w, bw = 138, bh = 13, y = 14, K = PAL[T];
  for (const side of [0, 1]) {
    const x = side ? w - 13 - bw : 13, f = side ? o.boss : o.me, e = side ? -1 : 1, X0 = side ? x + bw : x;
    // a strip of hide with pointed ends; the health is dye held to the lamp
    g.fillStyle = K.edge; g.beginPath(); g.moveTo(x - 7, y + bh / 2); g.lineTo(x - 2, y - 4); g.lineTo(x + bw + 2, y - 4); g.lineTo(x + bw + 7, y + bh / 2); g.lineTo(x + bw + 2, y + bh + 11); g.lineTo(x - 2, y + bh + 11); g.closePath(); g.fill();
    g.strokeStyle = T === 'A' ? '#b0702c' : T === 'B' ? '#e8b45c' : '#f0c25a'; g.lineWidth = 1; g.stroke();
    g.fillStyle = T === 'A' ? '#3a1810' : '#3a2a24'; g.fillRect(x, y, bw, bh); const c = side ? ['#ff7a4a', '#e2301c', '#8e150e'] : ['#7fe0a0', '#1fa262', '#0b5e3a'];
    const fw = bw * f.hp; g.fillStyle = lin(g, 0, y, 0, y + bh, [[0, c[1]], [0.35, c[0]], [0.6, c[1]], [1, c[2]]]); g.fillRect(side ? X0 - fw : X0, y, fw, bh);
    g.fillStyle = K.edge; for (let i = 1; i < 10; i++) { g.beginPath(); const tx = x + bw * i / 10; g.moveTo(tx - 1.6, y + bh); g.lineTo(tx, y + bh - 5); g.lineTo(tx + 1.6, y + bh); g.fill(); }
    const sw = bw * f.st; g.fillStyle = '#3a2416'; g.fillRect(x, y + bh + 3, bw, 4.5); g.fillStyle = '#ffc24a'; g.fillRect(side ? X0 - sw : X0, y + bh + 3, sw, 4.5);
    label(g, T, f.name, side ? x + bw : x, y + 38, 14, side ? 'right' : 'left');
    if (f.stance) { g.font = font(14); const nw = g.measureText(f.name).width, tx = x + bw - nw - 8; g.font = font(12); const q = g.measureText(f.stance).width + 10; g.fillStyle = '#b5241a'; g.beginPath(); g.moveTo(tx - q, y + 29.5); g.lineTo(tx, y + 29.5); g.lineTo(tx - 3, y + 38); g.lineTo(tx, y + 46.5); g.lineTo(tx - q, y + 46.5); g.closePath(); g.fill(); g.fillStyle = '#fff0cd'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.stance, tx - q / 2 - 1, y + 38.4); }
    void e;
  }
  // timer: a small lantern
  const cx = w / 2, cy = y + 12; g.fillStyle = K.edge; g.beginPath(); pathPoly(g, deco(ellipse(cx, cy, 18.5, 18.5, 0, 60), 'scallop', 7.2, 2.4)); g.fill(); g.fillStyle = rad(g, cx, cy, 0, 17, [[0, '#fff8dc'], [0.7, '#ffd98a'], [1, '#e79a3c']]); g.beginPath(); g.arc(cx, cy, 16, 0, TAU); g.fill();
  g.font = font(19); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1c0a05'; g.fillText(o.time, cx, cy + 1);
}
// white glow vanishes on a lit screen, so the warning is a vermilion cut sunburst with the hot core inside it
function burst(g, x, y, r, n = 14) {
  g.save(); g.fillStyle = 'rgba(255,240,190,0.9)'; g.beginPath(); g.arc(x, y, r * 0.98, 0, TAU); g.globalAlpha = 0.55; g.fill(); g.globalAlpha = 1;
  g.fillStyle = '#d81e10'; g.strokeStyle = '#2a0604'; g.lineWidth = 0.9; for (let i = 0; i < n; i++) { const a = i * TAU / n, R = r * (i % 2 ? 1 : 1.42), q = 0.13; g.beginPath(); g.moveTo(x + Math.cos(a - q) * r * 0.46, y + Math.sin(a - q) * r * 0.46); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); g.lineTo(x + Math.cos(a + q) * r * 0.46, y + Math.sin(a + q) * r * 0.46); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = rad(g, x, y, 0, r * 0.5, [[0, '#ffffff'], [0.55, '#fff2a8'], [1, '#ffb52e']]); g.beginPath(); g.arc(x, y, r * 0.44, 0, TAU); g.fill(); g.lineWidth = 1.4; g.stroke();
  g.fillStyle = '#c4160c'; g.beginPath(); g.ellipse(x, y, r * 0.11, r * 0.3, 0, 0, TAU); g.fill(); g.restore();
}

// ---------------------------------------------------------------- 紙燈 deck, unlit until touched --------------------
const ICON = { light: (g, s) => { g.moveTo(-s, 0); g.lineTo(s * 0.7, 0); g.moveTo(s * 0.15, -s * 0.5); g.lineTo(s * 0.75, 0); g.lineTo(s * 0.15, s * 0.5); }, heavy: (g, s) => { g.moveTo(-s * 0.8, -s * 0.5); g.lineTo(0, s * 0.5); g.lineTo(s * 0.8, -s * 0.5); }, guard: (g, s) => { g.moveTo(0, -s * 0.7); g.quadraticCurveTo(s * 0.45, -s * 0.45, s * 0.75, -s * 0.5); g.quadraticCurveTo(s * 0.75, s * 0.35, 0, s * 0.75); g.quadraticCurveTo(-s * 0.75, s * 0.35, -s * 0.75, -s * 0.5); g.quadraticCurveTo(-s * 0.45, -s * 0.45, 0, -s * 0.7); }, dodge: (g, s) => { g.moveTo(-s * 0.9, s * 0.35); g.quadraticCurveTo(-s * 0.1, -s * 0.9, s * 0.8, -s * 0.15); g.moveTo(s * 0.35, -s * 0.5); g.lineTo(s * 0.85, -s * 0.12); g.lineTo(s * 0.3, s * 0.15); }, special: (g, s) => { g.moveTo(-s, s * 0.2); for (let i = 0; i < 5; i++) g.lineTo(-s + (i + 0.5) * s * 0.4, i % 2 ? s * 0.2 : -s * 0.35); g.lineTo(s, s * 0.2); } };
function paperEdge(g, T, y, amp, step, col, ph) {  // one sheet of dark lantern paper with a scalloped cut top
  const K = LOOK[T]; g.save(); g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 9; g.shadowOffsetY = -2; g.fillStyle = col; g.beginPath(); g.moveTo(-10, H + 10); for (let x = -10; x <= W + 10; x += 2) g.lineTo(x, y - Math.abs(Math.sin((x + ph) / step * Math.PI)) * amp); g.lineTo(W + 10, H + 10); g.closePath(); g.fill(); g.restore();
  g.strokeStyle = K.line; g.lineWidth = 1; g.beginPath(); for (let x = -10; x <= W + 10; x += 2) { const yy = y - Math.abs(Math.sin((x + ph) / step * Math.PI)) * amp; x < -8 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke();
}
function deckBody(g, T, o) {
  const K = LOOK[T], D = G0, st = D.status;
  g.fillStyle = lin(g, 0, D.top - 10, 0, H, [[0, K.deck[0]], [0.4, K.deck[1]], [1, K.deck[2]]]); g.fillRect(0, 0, W, H);
  for (const [x, y, r, a] of [[D.cx, D.cy, 120, 0.2], [D.btns[0].x - 56, D.cy, 150, 0.18]]) { g.fillStyle = rad(g, x, y, 0, r, [[0, K.lamp + a + ')'], [1, K.lamp + '0)']]); g.fillRect(0, D.top, W, H - D.top); }
  paperEdge(g, T, D.tray.y + 2, 9, 39, mix(K.sheet, K.deck[1], 0.55), 0); paperEdge(g, T, H - 44, 8, 30, mix(K.sheet, K.deck[2], 0.5), 11); paperEdge(g, T, H - 21, 7, 26, mix(K.sheet, K.deck[2], 0.2), 0);
  for (const [x, y, r, a] of [[D.cx, D.cy, 96, 0.22], [D.btns[0].x - 56, D.cy - 4, 128, 0.18]]) { g.fillStyle = rad(g, x, y, 0, r, [[0, K.lamp + a + ')'], [1, K.lamp + '0)']]); g.fillRect(0, D.tray.y, W, H - D.tray.y - 40); }
  // cut motifs in the lowest sheet: dim light through waves and clouds
  g.fillStyle = K.lamp + '0.42)'; g.beginPath(); X.surf(g, 0, W, H - 3, 9.6); g.fill('evenodd'); g.fillStyle = K.lamp + '0.3)'; g.beginPath(); for (let x = 30; x < W; x += 66) M.cloud(g, x, H - 32, 4.4, 0, (x / 66) % 2 < 1 ? 1 : -1); g.fill('evenodd');
  texture(g, 'cloth', 0, D.top, W, H - D.top, 0.5, 0.7);
  // status row: haptic, oil gauge, pause
  D.pills.forEach((p) => { g.fillStyle = K.sheet; rrP(g, p.x, p.y, p.w, p.h, p.h / 2); g.fill(); g.strokeStyle = K.line; g.lineWidth = 1; g.stroke(); g.font = font(14.5); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = K.glyph; const cx = p.x + p.w / 2, cy = p.y + p.h / 2; if (p.id === 'pause') { g.fillRect(cx - 24, cy - 5.5, 3.6, 11); g.fillRect(cx - 17.6, cy - 5.5, 3.6, 11); g.fillText('暫停', cx + 7, cy + 0.5); } else g.fillText('震動 開', cx, cy + 0.5); });
  const q = D.gauge, bx = q.x + 20, bw = q.w - 20, by = q.y + q.h / 2 - 4.5; g.font = font(15); g.textAlign = 'left'; g.fillStyle = K.glyph; g.fillText('氣', q.x, q.y + q.h / 2 + 0.5); g.fillStyle = '#080403'; rrP(g, bx, by, bw, 9, 4.5); g.fill(); g.strokeStyle = K.line; g.stroke(); g.fillStyle = lin(g, 0, by, 0, by + 9, [[0, '#ffd980'], [0.5, '#e39a2e'], [1, '#8f5210']]); rrP(g, bx + 1, by + 1, (bw - 2) * o.st, 7, 3.5); g.fill();
  const h = D.hint; g.fillStyle = mix(K.sheet, K.deck[2], 0.35); g.beginPath(); pathPoly(g, deco([[h.x + 4, h.y], [h.x + h.w - 4, h.y], [h.x + h.w - 4, h.y + h.h - 4], [h.x + 4, h.y + h.h - 4]].map(([x, y]) => ({ x, y })), 'scallop', 9, 1.6)); g.fill(); g.strokeStyle = K.line; g.stroke();
  g.font = font(15.5); g.textAlign = 'center'; g.fillStyle = K.glyph; g.fillText(o.hint, h.x + h.w / 2, h.y + h.h / 2 - 1);
}
function deckPad(g, T, press) {
  const K = LOOK[T], D = G0, a = D.cell / 2, hf = D.half; g.save(); g.translate(D.cx, D.cy);
  const cross = (k) => { g.beginPath(); const A = a - k, B = hf - k, r = 9; g.moveTo(-A, -B + r); g.quadraticCurveTo(-A, -B, -A + r, -B); g.lineTo(0, -B - 3 + k * 0.3); g.lineTo(A - r, -B); g.quadraticCurveTo(A, -B, A, -B + r); g.lineTo(A, -A); g.lineTo(B - r, -A); g.quadraticCurveTo(B, -A, B, -A + r); g.lineTo(B + 3 - k * 0.3, 0); g.lineTo(B, A - r); g.quadraticCurveTo(B, A, B - r, A); g.lineTo(A, A); g.lineTo(A, B - r); g.quadraticCurveTo(A, B, A - r, B); g.lineTo(0, B + 3 - k * 0.3); g.lineTo(-A + r, B); g.quadraticCurveTo(-A, B, -A, B - r); g.lineTo(-A, A); g.lineTo(-B + r, A); g.quadraticCurveTo(-B, A, -B, A - r); g.lineTo(-B - 3 + k * 0.3, 0); g.lineTo(-B, -A + r); g.quadraticCurveTo(-B, -A, -B + r, -A); g.lineTo(-A, -A); g.closePath(); };
  g.save(); g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = 12; g.shadowOffsetY = 4; g.fillStyle = mix(K.sheet, '#000000', 0.35); cross(0); g.fill(); g.restore();
  g.fillStyle = rad(g, 0, 0, 4, hf, [[0, mix(K.sheet, '#ffb060', 0.24)], [1, K.sheet]]); cross(3); g.fill(); g.strokeStyle = K.line; g.lineWidth = 1.1; g.stroke(); cross(8); g.setLineDash([3, 4]); g.stroke(); g.setLineDash([]);
  g.fillStyle = mix(K.glyph, K.sheet, 0.12); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); if (press === i) { g.fillStyle = rad(g, 0, -hf * 0.66, 0, 36, [[0, 'rgba(255,190,90,0.6)'], [1, 'rgba(255,150,50,0)']]); g.fillRect(-36, -hf - 8, 72, 72); g.fillStyle = '#fff6d8'; } g.beginPath(); g.moveTo(0, -hf + 9); g.quadraticCurveTo(5, -hf + 19, 13, -hf + 25); g.quadraticCurveTo(4, -hf + 24, 0, -hf + 19); g.quadraticCurveTo(-4, -hf + 24, -13, -hf + 25); g.quadraticCurveTo(-5, -hf + 19, 0, -hf + 9); g.closePath(); X.dot(g, 0, -hf + 27, 2); g.fill(); g.restore(); }
  g.fillStyle = K.lamp + '0.6)'; g.beginPath(); X.flower(g, 0, 0, 13, 8); g.fill(); g.restore();
}
function deckButton(g, T, b, lit) {
  const K = LOOK[T], r = b.r, dye = K.dye[b.action]; g.save(); g.translate(b.x, b.y);
  if (lit) { g.fillStyle = rad(g, 0, 0, r * 0.6, r * 1.6, [[0, 'rgba(255,190,90,0.55)'], [1, 'rgba(255,140,40,0)']]); g.beginPath(); g.arc(0, 0, r * 1.6, 0, TAU); g.fill(); }
  g.save(); g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 9; g.shadowOffsetY = lit ? 1 : 3; g.fillStyle = mix(K.sheet, '#000000', 0.45); g.beginPath(); pathPoly(g, deco(ellipse(0, 0, r - 1.4, r - 1.4, 0, 90), 'scallop', TAU * r / 20, 1.8)); g.fill(); g.restore();
  g.fillStyle = lit ? rad(g, 0, 0, 0, r, [[0, '#fff7d4'], [0.5, mix(dye, '#ffd070', 0.66)], [1, mix(dye, '#ff9a40', 0.25)]]) : rad(g, 0, -r * 0.1, 0, r, [[0, mix(dye, '#ffb050', 0.16)], [0.6, mix(dye, '#0a0402', 0.26)], [1, mix(dye, '#0a0402', 0.58)]]); g.beginPath(); g.arc(0, 0, r - 3.2, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(0, 0, r - 3.2, 0, TAU); g.clip(); texture(g, 'hide', -r, -r, r * 2, r * 2, 0.5, 0.9); g.restore();
  g.fillStyle = lit ? 'rgba(255,250,224,0.95)' : mix(dye, '#ffd890', 0.55); g.beginPath(); X.petals(g, 0, 0, r - 8.6, r - 4.4, 22); g.fill();
  g.fillStyle = g.strokeStyle = lit ? '#1c0a05' : K.glyph; if (!lit) { g.shadowColor = 'rgba(255,170,70,0.55)'; g.shadowBlur = 6; } glyph(g, b.label, 0, -r * 0.12, r * 1.0); g.shadowBlur = 0; g.lineWidth = 1.7; g.lineCap = g.lineJoin = 'round'; g.translate(0, r * 0.6); g.beginPath(); ICON[b.action](g, r * 0.17); g.stroke(); g.restore();
}

// ---------------------------------------------------------------- scenes -----------------------------------------
const pose = (o) => [o.lean, o.head, ...o.aF, ...o.aB, ...o.fF, ...o.fB, o.hipH, 0];
const RAISE = pose({ lean: -0.16, head: 0.12, aF: [1.62, 1.86], aB: [2, 0.6], fF: [28, 0], fB: [-30, 0], hipH: 51 });
const GUARD = pose({ lean: 0.04, head: 0.16, aF: [1.15, 1.7], aB: [0.9, 1.7], fF: [20, 0], fB: [-28, 0], hipH: 51 });
const breathe = (p, t, k) => { const q = p.slice(); q[0] += Math.sin(t * 2.4 + k) * 0.018; q[10] += Math.sin(t * 2.4 + k) * 0.8; return q; };
export const SCENES = {
  a: { T: 'A', kind: 'bridge' }, b: { T: 'B', kind: 'bridge' }, c: { T: 'C', kind: 'bridge' }, island: { T: 'A', kind: 'gale' }, title: { T: 'A', kind: 'title' },
};
export function scene(cv, id, dpr = 2) {
  const S = SCENES[id], T = S.T; cv.width = W * dpr; cv.height = H * dpr; const ctx = cv.getContext('2d'), base = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (S.kind === 'title') return titleScene(ctx, dpr, base);
  const gale = S.kind === 'gale', z = gale ? 0.74 : 0.9, G = gale ? 356 : 346, w = SC.w, h = SC.h, K = LOOK[T];
  // bake: stage, deck, plates
  const bg = cvs(w * dpr, h * dpr), bgG = bg.getContext('2d'); bgG.scale(dpr, dpr); (gale ? galeStage : bridgeStage)(bgG, T, w, h, G, dpr);
  const body = cvs(W * dpr, H * dpr), dg = body.getContext('2d'); dg.scale(dpr, dpr);
  const me = { name: '巡者', hp: gale ? 0.64 : 0.82, st: 0.72 }, boss = gale ? { name: '甘興霸', hp: 0.71, st: 0.6 } : { name: '二郎真君', hp: 0.58, st: 0.66, stance: '劈山式' };
  deckBody(dg, T, { st: me.st, hint: gale ? '兩箭連珠 —— 擋下第一箭先別放手' : '天眼一亮就是大招，看準再按「防」' }); deckPad(dg, T, gale ? 1 : -1); G0.btns.forEach((b) => deckButton(dg, T, b, b.action === (gale ? 'dodge' : 'guard')));
  // proscenium: dark reveal round the cloth
  dg.fillStyle = K.trough; dg.fillRect(SC.x - 8, SC.y - 8, w + 16, h + 16); dg.strokeStyle = T === 'A' ? '#6e3216' : T === 'B' ? '#c88a3c' : '#d9b25c'; dg.lineWidth = 1.2; dg.strokeRect(SC.x - 4, SC.y - 4, w + 8, h + 8);
  const bs = gale ? 1.1 : 1.15, pw = bakePuppet(wanderer(), z * dpr, T), pb = bakePuppet(gale ? ganning() : erlang(), z * bs * dpr, T), J1 = newJoints(), J2 = newJoints(), px = gale ? 64 : 92, bx = gale ? 306 : 285;
  return (t = 0) => {
    base(); ctx.drawImage(body, 0, 0, W, H); ctx.save(); ctx.beginPath(); ctx.rect(SC.x, SC.y, w, h); ctx.clip(); ctx.translate(SC.x, SC.y); ctx.drawImage(bg, 0, 0, w, h);
    if (t) { ctx.globalAlpha = 0.04 + 0.03 * Math.sin(t * 7.3) * Math.sin(t * 2.1); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffb050'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    // a pool of clean lamp behind each fighter keeps every stage line out of the silhouette
    for (const [x, r] of [[px, 74], [bx, 88]]) { ctx.fillStyle = rad(ctx, x, G - 66 * z / 0.9, 8, r, [[0, 'rgba(255,248,216,0.88)'], [0.6, 'rgba(255,240,196,0.4)'], [1, 'rgba(255,240,196,0)']]); ctx.fillRect(x - r, G - 160, r * 2, 160); }
    ctx.save(); ctx.scale(z, z);
    ctx.fillStyle = 'rgba(30,8,2,0.42)'; for (const [x, r] of [[px, 38], [bx, 44]]) { ctx.beginPath(); ctx.ellipse(x / z, (G + 2) / z, r, 4.5, 0, 0, TAU); ctx.fill(); }
    solveInto(breathe(GUARD, t, 0), 1, J1); solveInto(breathe(gale ? MOVE_POSES.draw.wind : RAISE, t, 2), bs, J2); if (!gale) gripBack(J2, bs, -22);
    const B1 = drawPuppet(ctx, T, pw, J1, 1, px / z, G / z, 1, z * dpr, { t, rodY: 150 });
    const B2 = drawPuppet(ctx, T, pb, J2, bs, bx / z, G / z, -1, z * dpr, { t, id: 'b', rodY: 150, over: gale ? (g, B) => { const b = B.faF, ca = Math.cos(b.a), sa = Math.sin(b.a), q = (x, y) => [b.x + ca * x - sa * y, b.y + sa * x + ca * y]; g.strokeStyle = '#1c0a05'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(...q(-30, 15)); g.lineTo(B.hB.x, B.hB.y); g.lineTo(...q(32, 15)); g.stroke(); } : null }); void B1;
    ctx.restore();
    if (!gale) { const e = B2.head, a = e.a, lx = 5.2 * 1.08, ly = -13.6 * 1.08; burst(ctx, bx - (e.x + Math.cos(a) * lx - Math.sin(a) * ly) * bs * z, G + (e.y + Math.sin(a) * lx + Math.cos(a) * ly) * bs * z, 8.6 + Math.sin(t * 9) * 0.8, 12); }
    else { arrow(ctx, 160, G - 96 * z, 1); arrow(ctx, 232, G - 96 * z, 0.62); burst(ctx, bx - 58, G - 92 * z, 9, 12); }
    hud(ctx, T, { me, boss, time: gale ? '62' : '74' }); ctx.restore();
  };
}
function arrow(g, x, y, a) { g.save(); g.translate(x, y); g.globalAlpha = a; g.fillStyle = '#d81e10'; g.strokeStyle = '#1c0a05'; g.lineJoin = 'round'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-26, 0); g.lineTo(-12, -6); g.lineTo(-15, -1.6); g.lineTo(16, -1.6); g.lineTo(22, -5.4); g.lineTo(28, -5.4); g.lineTo(23, 0); g.lineTo(28, 5.4); g.lineTo(22, 5.4); g.lineTo(16, 1.6); g.lineTo(-15, 1.6); g.lineTo(-12, 6); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = 'rgba(90,20,6,0.5)'; g.lineWidth = 1; for (const [d, l] of [[-7, 22], [0, 34], [7, 18]]) { g.beginPath(); g.moveTo(34, d); g.lineTo(34 + l, d); g.stroke(); } g.restore(); }

// title: the cloth is the whole phone. Name cut into a hide board, the great bell, two big puppets, seven bells to pick, two buttons.
function titleScene(ctx, dpr, base) {
  const T = 'A', K = LOOK[T], G = 566, bg = cvs(W * dpr, H * dpr), g = bg.getContext('2d'); g.scale(dpr, dpr);
  sky(g, T, W, H, W / 2, 356);
  stat(g, T, dpr, [cloudP(58, 236, 120, 'red', 1)], { a: 0.75 }); stat(g, T, dpr, [cloudP(340, 262, 116, 'green', -1)], { a: 0.7 });
  // islands on the horizon, sea in rows
  stat(g, T, dpr, [{ c: 'iron', rim: 1.2, poly: L([[-20, 500, 1], [10, 452], [36, 470], [66, 436], [98, 486], [130, 520, 1], [-20, 520, 1]]) }, { c: 'iron', rim: 1.2, poly: L([[266, 520, 1], [300, 474], [326, 488], [356, 440], [410, 480, 1], [410, 520, 1]]) }], { a: 0.55 });
  [0, 1, 2].forEach((i) => { const y = 506 + i * 21, top = []; for (let x = -10; x <= W + 10; x += 3) top.push({ x, y: y - Math.abs(Math.sin((x + i * 23) / 46 * Math.PI)) * 9 }); stat(g, T, dpr, [{ c: i === 1 ? 'green' : 'blue', rim: 1.5, poly: [...top, { x: W + 10, y: y + 34 }, { x: -10, y: y + 34 }], holes: (q) => { for (let k = -1; k < 11; k++) for (let j = 0; j < 2; j++) { const X0 = 23 + k * 46 - i * 23, r = 15.5 - j * 7; q.moveTo(X0 - r, y + 13); q.arc(X0, y + 13, r, Math.PI, 0); q.lineTo(X0 + r - 3, y + 13); q.arc(X0, y + 13, r - 3, 0, Math.PI, true); q.closePath(); } } }], { a: 0.75 }); });
  // great bell on a carved beam
  stat(g, T, dpr, [{ c: 'brown', rim: 2, poly: L([[-20, 200, 1], [W + 20, 200, 1], [W + 20, 217, 1], [-20, 217, 1]]), holes: (q) => { for (let x = 14; x < W; x += 26) { X.lozenge(q, x, 208.5, 8, 4); X.dot(q, x + 13, 208.5, 1.7); } } }]);
  stat(g, T, dpr, bellPlate(W / 2, 246, 168), { u: 1.2 });
  // stage edge
  stat(g, T, dpr, [{ c: 'red', rim: 2.2, poly: L([[-20, G, 1], [W + 20, G, 1], [W + 20, G + 15, 1], [-20, G + 15, 1]]), holes: (q) => { for (let x = 6; x < W; x += 24) { M.ruyi(q, x, G + 7, 4); X.dot(q, x + 12, G + 7.5, 1.7); } } }], { op: 'source-over' });
  finish(g, T, W, H, W / 2, 380);
  // lower paper: quiet, unlit
  g.fillStyle = lin(g, 0, G + 12, 0, H, [[0, '#1b0c09'], [1, '#0c0504']]); g.fillRect(0, G + 15, W, H); paperEdge(g, T, G + 24, 7, 30, '#26120d', 4); g.fillStyle = rad(g, W / 2, 716, 0, 210, [[0, K.lamp + '0.26)'], [1, K.lamp + '0)']]); g.fillRect(0, G + 10, W, H); paperEdge(g, T, H - 14, 7, 26, '#2e1710', 0); g.fillStyle = K.lamp + '0.42)'; g.beginPath(); X.surf(g, 0, W, H - 1, 7.8); g.fill('evenodd'); texture(g, 'cloth', 0, G + 15, W, H, 0.5, 0.7);
  // name board: each character is an opening
  const by = 116, plate = deco(L([[18, by - 50, 1], [W / 2, by - 58], [W - 18, by - 50, 1], [W - 12, by], [W - 18, by + 50, 1], [W / 2, by + 57], [18, by + 50, 1], [12, by]]), 'scallop', 13, 3.4);
  { const c = cvs(W * dpr, 240 * dpr), q = c.getContext('2d'); q.scale(dpr, dpr); const im = bake({ pieces: [{ c: 'red', poly: plate, rim: 3, holes: (z) => X.border(z, plate, 7, 9, 5.6, 1.6) }] }, dpr, T, { u: 1.4 }); put(q, im); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(60,4,2,0.4)'; q.fillRect(0, 0, W, 240); q.globalCompositeOperation = 'source-over';
    q.save(); q.shadowColor = 'rgba(255,190,80,0.95)'; q.shadowBlur = 11 * dpr; q.fillStyle = '#ffe9a8'; [...'鳴鐘巡者'].forEach((s, i) => glyph(q, s, 68 + i * 84.6, by + 1, 76)); q.shadowBlur = 0; q.restore(); [...'鳴鐘巡者'].forEach((s, i) => { q.fillStyle = '#1c0603'; glyph(q, s, 68 + i * 84.6, by + 0.2, 76, (s === '鳴' ? 9.5 : s === '鐘' ? 9.5 : 12.5) + 3); q.fillStyle = lin(q, 0, by - 40, 0, by + 40, [[0, '#ffd67a'], [0.5, '#fffbe6'], [1, '#ffd67a']]); glyph(q, s, 68 + i * 84.6, by + 1, 76); });
    g.drawImage(c, 0, 0, W, 240); g.strokeStyle = '#1c0a05'; g.lineWidth = 3; for (const x of [58, W - 58]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, by - 52); g.stroke(); } }
  g.font = font(15); g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = '#ffdf9e'; g.fillText('鐘羽 120', W - 18, 27); g.textAlign = 'left'; g.fillText('已鳴 五 / 七', 18, 27);
  // seven bells on a cord (each a 52 × 62 touch cell); rung ones are lit
  const cells = 7, cw = (W - 18) / cells, y0 = G + 30, sel = 5; g.strokeStyle = '#7a4418'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y0 + 2); g.quadraticCurveTo(W / 2, y0 + 12, W, y0 + 2); g.stroke();
  for (let i = 0; i < cells; i++) { const x = 9 + cw * (i + 0.5), on = i < 5, s = i === sel, y = y0 + 12 - Math.abs(i - 3) * 0.9; if (s) { g.fillStyle = rad(g, x, y + 18, 0, 38, [[0, 'rgba(255,180,80,0.75)'], [1, 'rgba(255,140,40,0)']]); g.fillRect(x - 38, y - 20, 76, 76); }
    g.fillStyle = s ? '#ffe9ae' : on ? '#d18a2a' : '#5a3218'; g.beginPath(); pathPoly(g, bellShape(x, y, s ? 34 : 29, s ? 30 : 26)); g.fill(); g.strokeStyle = '#120604'; g.lineWidth = 1.6; g.stroke(); g.font = font(s ? 16 : 14); g.textAlign = 'center'; g.fillStyle = '#1c0a05'; if (!on && !s) g.fillStyle = '#d9a460'; g.fillText('一二三四五六七'[i], x, y + (s ? 19 : 16.5)); }
  g.font = font(16); g.fillStyle = K.glyph; g.textAlign = 'center'; g.fillText('第六鐘　懸橋島　二郎真君', W / 2, y0 + 70);
  // primary = lit lantern; secondary and help stay dim
  const by1 = y0 + 90, btn = (x, y, w, h, s, lit, px) => { const p = deco([[x + 3, y], [x + w - 3, y], [x + w, y + h / 2], [x + w - 3, y + h], [x + 3, y + h], [x, y + h / 2]].map(([a, b]) => ({ x: a, y: b })), 'scallop', 10, 2); g.save(); if (lit) { g.shadowColor = 'rgba(255,140,40,0.7)'; g.shadowBlur = 22 * dpr / 2; } g.fillStyle = '#120604'; g.beginPath(); pathPoly(g, p); g.fill(); g.restore(); g.fillStyle = lit ? rad(g, x + w / 2, y + h / 2, 0, w * 0.52, [[0, '#ffe08e'], [0.45, '#f08a2c'], [1, '#b8281a']]) : '#331a11'; rrP(g, x + 4, y + 4, w - 8, h - 8, 4); g.fill(); g.save(); g.clip(); texture(g, 'hide', x, y, w, h, 0.6, lit ? 0.3 : 0.18); g.restore(); g.strokeStyle = lit ? '#fff0b8' : K.line; g.lineWidth = 1; g.beginPath(); pathPoly(g, p); g.stroke(); g.font = font(px); g.textAlign = 'center'; g.fillStyle = lit ? '#240a04' : K.glyph; g.fillText(s, x + w / 2, y + h / 2 + 1); };
  btn(45, by1, 300, 60, '鳴　鐘', true, 27); btn(45, by1 + 71, 145, 46, '連續闖關', false, 17); btn(200, by1 + 71, 145, 46, '操作說明', false, 17);
  const z = 1.42, pw = bakePuppet(wanderer(), z * dpr, T), pb = bakePuppet(erlang(), z * dpr, T), J1 = newJoints(), J2 = newJoints(), IDLE = pose({ lean: -0.04, head: -0.12, aF: [1.05, 1.5], aB: [0.35, 1.1], fF: [16, 0], fB: [-20, 0], hipH: 55 }), HOLD = pose({ lean: 0, head: 0.05, aF: [1.2, 1.98], aB: [0.9, 0.9], fF: [18, 0], fB: [-20, 0], hipH: 55 });
  return (t = 0) => { base(); ctx.drawImage(bg, 0, 0, W, H); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, G + 14); ctx.clip(); for (const x of [92, 308]) { ctx.fillStyle = rad(ctx, x, G - 110, 10, 128, [[0, 'rgba(255,240,196,0.62)'], [0.6, 'rgba(255,232,180,0.32)'], [1, 'rgba(255,232,180,0)']]); ctx.fillRect(x - 128, G - 240, 256, 240); }
    ctx.scale(z, z); solveInto(breathe(IDLE, t, 0), 1, J1); solveInto(breathe(HOLD, t, 2), 1, J2); drawPuppet(ctx, T, pw, J1, 1, 88 / z, (G + 1) / z, 1, z * dpr, { t, rodY: 40 }); gripBack(J2, 1, -20); drawPuppet(ctx, T, pb, J2, 1, 316 / z, (G + 1) / z, -1, z * dpr, { t, id: 'b', rodY: 40 }); ctx.restore(); };
}

// ---------------------------------------------------------------- the current game, frozen on the same moment -------
// The real game runs in an iframe; its own renderer draws the frame. Only this frame's memory is posed, nothing is saved.
export function nowFrame(host) {
  const f = document.createElement('iframe'); f.width = W; f.height = H; f.style.cssText = 'border:0;display:block;width:390px;height:844px'; f.src = '../index.html?unlockall=1&stage=6&fight'; host.append(f);
  return new Promise((res) => { const t0 = performance.now(), tick = () => { const w = f.contentWindow, g = w.__game; if (!g?.boss || !g.input) return setTimeout(tick, 60);
    if (!g.input.touchMode) { g.input.touchMode = true; w.dispatchEvent(new w.Event('resize')); w.innerWidth && w.dispatchEvent(new w.Event('orientationchange')); }
    const b = g.boss, p = g.player; if (g.scene === 'fight' && b.moveName === 'heavy' && b.mf >= 12) { g.paused = false; g.update = g.step = g.tick = () => {}; return setTimeout(() => res(f), 300); }
    if (g.scene === 'fight' && b.actionable) { p.x = b.x - 220; g.bossCtrl.pressAt('heavy', g.frame); }
    if (performance.now() - t0 > 14000) return res(f); setTimeout(tick, 8); }; tick(); });
}

// ---------------------------------------------------------------- boot --------------------------------------------
const Q = new URLSearchParams(location.search), one = Q.get('m');
if (one) {
  document.body.className = 'one'; const host = document.getElementById('one');
  if (one === 'now') { await nowFrame(host); document.title = 'ok now'; }
  else { const c = document.createElement('canvas'); host.append(c); const t0 = performance.now(), d = scene(c, one, Math.min(devicePixelRatio, 2)); window.__bakeMs = performance.now() - t0; d(0);
    if (Q.has('live')) { const P = window.__perf = { n: 0, sum: 0, max: 0 }; const loop = (ts) => { const a = performance.now(); d(ts / 1000); const ms = performance.now() - a; P.n++; P.sum += ms; P.max = Math.max(P.max, ms); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
    document.title = 'ok ' + one; }
} else {
  for (const el of document.querySelectorAll('[data-m]')) { if (el.dataset.m === 'now') { nowFrame(el); continue; } const c = document.createElement('canvas'); el.append(c); const d = scene(c, el.dataset.m, 2); d(0); let on = false; c.onclick = () => { on = !on; const loop = (ts) => { if (!on) return; d(ts / 1000); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }; await new Promise((r) => setTimeout(r)); }
  document.title = 'ok 鳴鐘巡者 美術檢討板';
}
