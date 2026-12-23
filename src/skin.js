// The look of everything outside the fight: dark lantern paper, dyed hide plates with a cut edge, lamp-lit openings and
// knife-cut titles. The same recipes serve the canvas screens (src/screens.js: sprites) and the DOM screens (src/ui.css:
// installSkin() hands them over as CSS variables). Nothing is downloaded.
import { deco, spline, pathPoly, makePlate, rgba, mix, bellShape, TAU } from './pkit.js';
import { X } from './cuts.js';
import { texture, glyph, SERIF } from './lampkit.js';

export const INK = '#1c0a05', CREAM = '#ffe7b4', DIM = '#d3b184', LINE = 'rgba(255,190,110,0.42)', PAPER = '#1b0c09';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const box = (x, y, w, h) => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
export const f = (px, w = 700) => `${w} ${px}px ${SERIF}`;

// ---------- plates: kind → face colours. w × h in units, K device px per unit ----------
const FACE = {
  lit: { in: ['#ffe08e', '#f08a2c', '#b8281a'], line: '#fff0b8', ink: '#240a04', glow: 'rgba(255,140,40,0.7)' },   // the lamp is behind it: the one main button, a chosen option
  dim: { in: ['#43230f', '#371b10', '#2b150d'], line: LINE, ink: CREAM },                                              // unlit paper: everything else
  sheet: { in: ['#2c140e', '#221009', '#1b0c09'], line: LINE, ink: CREAM },                                           // a panel
};
const cache = new Map();
export function plate(kind, w, h, K) {
  const key = kind + w.toFixed(1) + 'x' + h.toFixed(1) + '@' + K.toFixed(3); let s = cache.get(key); if (s) return s;
  if (cache.size > 40) cache.clear();
  const F = FACE[kind], m = kind === 'lit' ? 18 : 6, cv = canvas((w + 2 * m) * K, (h + 2 * m) * K), g = cv.getContext('2d'); g.setTransform(K, 0, 0, K, m * K, m * K);
  const P = () => { g.beginPath(); pathPoly(g, deco(box(2, 2, w - 4, h - 4), 'scallop', 10, 2)); };
  g.save(); g.shadowColor = F.glow || 'rgba(0,0,0,0.7)'; g.shadowBlur = (F.glow ? 14 : 5) * K; P(); g.fillStyle = '#120604'; g.fill(); g.restore();
  g.save(); g.beginPath(); g.rect(4.5, 4.5, w - 9, h - 9); g.clip(); const q = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.55); q.addColorStop(0, F.in[0]); q.addColorStop(0.5, F.in[1]); q.addColorStop(1, F.in[2]);
  g.fillStyle = q; g.fillRect(0, 0, w, h); texture(g, 'hide', 0, 0, w, h, 0.6, kind === 'lit' ? 0.3 : 0.2); g.restore();
  g.strokeStyle = F.line; g.lineWidth = 1.1; P(); g.stroke();
  s = { cv, m, w: cv.width / K, h: cv.height / K, ink: F.ink }; cache.set(key, s); return s;
}
export function drawPlate(ctx, kind, x, y, w, h, K) { const s = plate(kind, w, h, K); ctx.drawImage(s.cv, x - s.m, y - s.m, s.w, s.h); return s.ink; }

// ---------- lettering ----------
// a line of serif text; on a lit cloth it always sits on a panel, so it needs no outline
export function say(ctx, t, x, y, px, col = CREAM, w = 700, al = 'center') { ctx.font = f(px, w); ctx.textAlign = al; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(t, x, y); }
// knife-cut characters with the lamp behind them. gap: extra advance; returns the width
const cutW = (t, size, gap) => { let n = 0; for (const c of t) n += c === '.' ? 0.36 : 1; return n * size + ([...t].length - 1) * gap; };
export function cut(g, t, cx, cy, size, { gap = size * 0.1, glow = 1, dark = false, K = 1 } = {}) {
  const W = cutW(t, size, gap); let x = cx - W / 2; const at = []; for (const c of t) { const w = c === '.' ? size * 0.36 : size; at.push([c, x + (c === '.' ? size / 2 : w / 2)]); x += w + gap; }
  g.save(); if (glow && !dark) { g.shadowColor = 'rgba(255,180,70,0.9)'; g.shadowBlur = size * 0.16 * glow * K; g.fillStyle = '#ffe9a8'; for (const [c, q] of at) glyph(g, c, q, cy, size); g.shadowBlur = 0; }
  if (dark) g.fillStyle = INK; else { const q = g.createLinearGradient(0, cy - size / 2, 0, cy + size / 2); q.addColorStop(0, '#ffd67a'); q.addColorStop(0.5, '#fffbe6'); q.addColorStop(1, '#ffd67a'); g.fillStyle = q; }
  for (const [c, q] of at) glyph(g, c, q, cy, size); g.restore(); return W;
}
// a name board: red (or smoke-black) hide with a nicked border, the characters cut through it
const boards = new Map();
export function board(t, size, K, { dye = 'red', pad = size * 0.42 } = {}) {
  const key = t + size + dye + K.toFixed(3); let s = boards.get(key); if (s) return s; if (boards.size > 14) boards.clear();
  const gap = size * 0.12, w = cutW(t, size, gap) + pad * 2, h = size * 1.42, u = size / 76, hw = w / 2, hh = h / 2;
  const p = deco(spline([[-hw, -hh * 0.92, 1], [0, -hh], [hw, -hh * 0.92, 1], [hw + 5 * u, 0], [hw, hh * 0.92, 1], [0, hh], [-hw, hh * 0.92, 1], [-hw - 5 * u, 0]]), 'scallop', 13 * Math.max(0.6, u), 3.4 * Math.max(0.6, u));
  const pl = makePlate({ pieces: [{ c: dye, poly: p, rim: 2.4 * Math.max(0.6, u), holes: (z) => X.border(z, p, 7 * u, 9 * u, 5.6 * u, 1.6 * u) }] }, K);
  const m = 10, cv = canvas((pl.w + 2 * m) * K, (pl.h + 2 * m) * K), g = cv.getContext('2d'); g.setTransform(K, 0, 0, K, (m - pl.x) * K, (m - pl.y) * K);
  g.drawImage(pl.cv, pl.x, pl.y, pl.w, pl.h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(60,4,2,0.4)'; g.fillRect(-w, -h, w * 2, h * 2); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#ffdf9c'; g.beginPath(); pathPoly(g, p); g.fill(); g.globalCompositeOperation = 'source-over';
  cut(g, t, 0, 0, size, { gap, K });
  s = { cv, x: pl.x - m, y: pl.y - m, w: cv.width / K, h: cv.height / K, hw, hh }; boards.set(key, s); return s;
}
export function drawBoard(ctx, t, cx, cy, size, K, o) { const s = board(t, size, K, o); ctx.drawImage(s.cv, cx + s.x, cy + s.y, s.w, s.h); return s; }
// the same boards for the DOM screens
export const boardHTML = (t, size, dye = 'red') => { const s = board(t, size, 2, { dye }); return `<img class="board" alt="${t}" width="${Math.round(s.w)}" height="${Math.round(s.h)}" src="${s.url || (s.url = s.cv.toDataURL())}">`; };

// ---------- text ----------
// Greedy CJK wrap. —— and …… stay whole, numbers stay with their signs, no line starts with a closing mark or ends with an opening one.
const CLOSE = '，。、」』）！？：；…%％', OPEN = '「『（';
const wrapped = new Map();
export function wrapText(ctx, text, maxW, font) {
  const key = text + '|' + Math.round(maxW) + '|' + font; let out = wrapped.get(key); if (out) return out; if (wrapped.size > 120) wrapped.clear();
  ctx.font = font; out = greedy(ctx, text, maxW);
  if (out.length > 1) {                                // same number of lines, but even, and broken at punctuation where it can be
    const good = (t) => t.slice(0, -1).filter((l) => /[，。、」！？：；—…]$/.test(l)).length - t.filter((l) => /^—/.test(l)).length; let best = good(out);
    for (let w = maxW * 0.97; w > maxW * 0.5; w -= maxW * 0.03) { const t = greedy(ctx, text, w); if (t.length > out.length) break; if (good(t) >= best) { best = good(t); out = t; } }
  }
  wrapped.set(key, out); return out;
}
function greedy(ctx, text, maxW) {
  const out = []; let line = '';
  for (const tk of text.match(/——|……|[+−\-]?[0-9A-Za-z.%／/]+|[\s\S]/g) || []) {
    const t = line + tk;
    if (!line || ctx.measureText(t.trimEnd()).width <= maxW || CLOSE.includes(tk)) { line = t; continue; }
    let carry = ''; while (line && OPEN.includes(line[line.length - 1])) { carry = line[line.length - 1] + carry; line = line.slice(0, -1); }
    if (line.trim()) out.push(line.trim()); line = carry + (tk.trim() ? tk : '');
  }
  if (line.trim()) out.push(line.trim()); return out;
}
// a hint in one line, else broken at its dash if both halves fit, else wrapped
export function hintLines(ctx, text, maxW, font) {
  ctx.font = font; if (ctx.measureText(text).width <= maxW) return [text];
  const i = text.indexOf('——'); if (i > 0) { const a = text.slice(0, i + 2).trim(), b = text.slice(i + 2).trim(); if (Math.max(ctx.measureText(a).width, ctx.measureText(b).width) <= maxW) return [a, b]; }
  return wrapText(ctx, text, maxW, font);
}

// ---------- a bell in the row of seven. state: 'rung' | 'open' | 'lock'; sel: the chosen one ----------
export function rowBell(g, x, y, n, state, sel, k = 1) {
  const h = (sel ? 40 : 33) * k, w = h * 0.86; g.save(); g.lineJoin = 'round';
  if (sel) { const q = g.createRadialGradient(x, y + h * 0.5, 0, x, y + h * 0.5, h); q.addColorStop(0, 'rgba(255,180,80,0.8)'); q.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = q; g.fillRect(x - h, y - h * 0.6, h * 2, h * 2.2); }
  g.beginPath(); pathPoly(g, bellShape(x, y, h, w));
  if (state === 'lock') { g.fillStyle = '#1d0d08'; g.fill(); g.strokeStyle = '#a87848'; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]); }
  else { g.fillStyle = sel ? '#ffe9ae' : state === 'rung' ? '#dc962e' : '#7a4a20'; g.fill(); g.strokeStyle = sel ? '#fff6d8' : '#ffcf7a'; g.lineWidth = sel ? 1.8 : 1.1; g.stroke(); }
  if (state === 'lock') {                              // a padlock where the number would be
    g.strokeStyle = '#d9a460'; g.lineWidth = 1.8; g.beginPath(); g.arc(x, y + h * 0.5, 3.8, Math.PI, 0); g.stroke(); g.fillStyle = '#d9a460'; g.fillRect(x - 5.5, y + h * 0.5, 11, 8);
  } else { g.fillStyle = sel || state === 'rung' ? INK : CREAM; glyph(g, '一二三四五六七'[n], x, y + h * 0.56, h * 0.42, 15); }
  if (state === 'rung') { g.strokeStyle = sel ? '#fff0b8' : '#ffcf7a'; g.lineWidth = 1.7; g.lineCap = 'round'; for (const s of [-1, 1]) for (const r of [0.57, 0.68]) { g.beginPath(); const a = s < 0 ? Math.PI : 0; g.arc(x, y + h * 0.66, h * r, a - 0.3, a + 0.3); g.stroke(); } }   // it has sounded
  if (sel) { g.fillStyle = CREAM; g.beginPath(); g.moveTo(x - 6, y + h + 13); g.lineTo(x + 6, y + h + 13); g.lineTo(x, y + h + 6); g.closePath(); g.fill(); }
  g.restore();
}

// ---------- edges for CSS border-image: 60 × 60 px, sliced at 20, so the middle 20 px of every side repeats ----------
function edge(kind) {
  const K = 2, cv = canvas(60 * K, 60 * K), g = cv.getContext('2d'); g.scale(K, K); g.lineJoin = 'round'; g.lineCap = 'round';
  const E = { sheet: ['#1d0d09', LINE], dim: ['#331a11', 'rgba(255,190,110,0.5)'], lit: ['#c23a1e', '#fff0b8'], paper: ['#f5e2b4', '#7a4a20'], rare: ['#a82418', '#ffd08a'], gold: ['#e2a22c', '#5a2606'] }[kind];
  const amp = kind === 'gold' ? 4 : kind === 'paper' ? 0 : 2.2, per = kind === 'rare' ? 10 : kind === 'gold' ? 10 : 10, m = 1.5 + amp;
  const pt = []; const side = (i, t) => { const fr = ((t + 5) % per) / per, o = kind === 'gold' ? (1 - Math.abs(2 * fr - 1)) * amp : Math.sin(Math.PI * fr) * amp, d = m - o; return [[t, d], [60 - d, t], [60 - t, 60 - d], [d, 60 - t]][i]; };
  if (kind === 'paper') { for (const [x, y] of [[11, 1.5], [49, 1.5], [49, 6], [54, 6], [54, 11], [58.5, 11], [58.5, 49], [54, 49], [54, 54], [49, 54], [49, 58.5], [11, 58.5], [11, 54], [6, 54], [6, 49], [1.5, 49], [1.5, 11], [6, 11], [6, 6], [11, 6]]) pt.push([x, y]); }   // plain straight edge, stepped corners
  else for (let i = 0; i < 4; i++) for (let t = 5; t <= 55; t += 0.5) pt.push(side(i, t));
  const P = () => { g.beginPath(); pt.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  P(); g.fillStyle = E[0]; g.fill(); g.strokeStyle = '#120604'; g.lineWidth = 2.4; g.stroke(); g.strokeStyle = E[1]; g.lineWidth = 1; if (kind !== 'paper') g.stroke();
  const each = (fn) => { for (let i = 0; i < 4; i++) { g.save(); g.translate(30, 30); g.rotate(i * Math.PI / 2); g.translate(-30, -30); fn(); g.restore(); } };
  if (kind === 'paper') { g.strokeStyle = E[1]; g.lineWidth = 0.9; each(() => { g.beginPath(); g.moveTo(15, 5.5); g.lineTo(45, 5.5); g.stroke(); }); }
  if (kind === 'rare') { g.fillStyle = '#ffd08a'; each(() => { g.beginPath(); for (let x = 10; x <= 50; x += 10) X.lozenge(g, x, 9, 3.6, 1.7); g.fill(); }); }          // knife nicks, as on the puppets' armour
  if (kind === 'gold') { g.strokeStyle = E[1]; g.lineWidth = 1.2; each(() => { g.beginPath(); g.moveTo(8, 7.4); g.lineTo(52, 7.4); g.moveTo(15, 16.6); g.lineTo(45, 16.6); g.stroke(); g.beginPath(); for (let x = 20; x < 40; x += 10) { g.moveTo(x, 14.4); g.lineTo(x, 9.6); g.lineTo(x + 7.4, 9.6); g.lineTo(x + 7.4, 14.4); g.lineTo(x + 3.4, 14.4); g.lineTo(x + 3.4, 12); } g.stroke(); });   // 回紋 between two lines, sawtooth outside
    g.fillStyle = E[1]; for (const [x, y] of [[13, 13], [47, 13], [47, 47], [13, 47]]) { g.beginPath(); X.flower(g, x, y, 5, 4); g.fill(); } }
  return cv.toDataURL();
}
const tex = (k, a) => { const c = canvas(192, 192), g = c.getContext('2d'); texture(g, k, 0, 0, 192, 192, 1, a); return c.toDataURL(); };
export function installSkin() {
  const st = document.documentElement.style, set = (n, u) => st.setProperty('--' + n, `url(${u})`);
  for (const k of ['sheet', 'dim', 'lit', 'paper', 'rare', 'gold']) set('e-' + k, edge(k));
  set('hide', tex('hide', 0.55)); set('cloth', tex('cloth', 0.8)); st.setProperty('--serif', SERIF);
  // hem of the dark paper: standing arcs, lit from below
  const c = canvas(104, 44), g = c.getContext('2d'); g.scale(2, 2); g.fillStyle = 'rgba(214,98,32,0.5)'; g.beginPath(); X.surf(g, 0, 52, 21, 6.5); g.fill('evenodd'); set('surf', c.toDataURL());
}
export { mix, rgba, TAU };
