// 燈影濃彩 on the glass: the default control deck (theme D of src/deck.js), the fight HUD and the vermilion warning
// sunburst. Warm, dark lantern paper round a lit screen; the only light on the deck is oil in the gauge and whatever
// your thumb is touching. Everything is baked to sprites; per frame it is a handful of drawImage calls.
import { deco, ellipse, pathPoly, mix, M, TAU } from './pkit.js';
import { texture, glyph, petals, flower, surf, SERIF } from './lampkit.js';

export const INK = '#1c0a05', GLYPH = '#ffe7b4', LINE = 'rgba(255,190,110,0.32)', VERMILION = '#d81e10';
const DECK = ['#24120e', '#160a09', '#0e0606'], SHEET = '#3a1d14', LAMP = 'rgba(214,98,32,';
const DYE = { light: '#1f6b45', heavy: '#a02a1c', special: '#a06a12', dodge: '#2f4f9a', guard: '#176f78' };
const rad = (g, x, y, r0, r1, st) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
const lin = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const FN = new Map();
export const serif = (px, w = 900) => { const k = w * 1000 + px; let f = FN.get(k); if (!f) FN.set(k, f = `${w} ${px}px ${SERIF}`); return f; };
const canvas = (w, h, K, draw) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w * K)); cv.height = Math.max(1, Math.ceil(h * K)); const g = cv.getContext('2d'); g.setTransform(K, 0, 0, K, 0, 0); draw(g); return cv; };

// ---------------------------------------------------------------- the deck ----------------------------------------
const ICON = {
  light: (g, s) => { g.moveTo(-s, 0); g.lineTo(s * 0.7, 0); g.moveTo(s * 0.15, -s * 0.5); g.lineTo(s * 0.75, 0); g.lineTo(s * 0.15, s * 0.5); },
  heavy: (g, s) => { g.moveTo(-s * 0.8, -s * 0.5); g.lineTo(0, s * 0.5); g.lineTo(s * 0.8, -s * 0.5); },
  guard: (g, s) => { g.moveTo(0, -s * 0.7); g.quadraticCurveTo(s * 0.45, -s * 0.45, s * 0.75, -s * 0.5); g.quadraticCurveTo(s * 0.75, s * 0.35, 0, s * 0.75); g.quadraticCurveTo(-s * 0.75, s * 0.35, -s * 0.75, -s * 0.5); g.quadraticCurveTo(-s * 0.45, -s * 0.45, 0, -s * 0.7); },
  dodge: (g, s) => { g.moveTo(-s * 0.9, s * 0.35); g.quadraticCurveTo(-s * 0.1, -s * 0.9, s * 0.8, -s * 0.15); g.moveTo(s * 0.35, -s * 0.5); g.lineTo(s * 0.85, -s * 0.12); g.lineTo(s * 0.3, s * 0.15); },
  special: (g, s) => { g.moveTo(-s, s * 0.2); for (let i = 0; i < 5; i++) g.lineTo(-s + (i + 0.5) * s * 0.4, i % 2 ? s * 0.2 : -s * 0.35); g.lineTo(s, s * 0.2); },
};
// one sheet of dark lantern paper with a scalloped cut top
function paperEdge(g, W, H, y, amp, step, col, ph) {
  const at = (x) => y - Math.abs(Math.sin((x + ph) / step * Math.PI)) * amp;
  g.save(); g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 9; g.shadowOffsetY = -2; g.fillStyle = col; g.beginPath(); g.moveTo(-10, H + 10); for (let x = -10; x <= W + 10; x += 2) g.lineTo(x, at(x)); g.lineTo(W + 10, H + 10); g.closePath(); g.fill(); g.restore();
  g.strokeStyle = LINE; g.lineWidth = 1; g.beginPath(); for (let x = -10; x <= W + 10; x += 2) g.lineTo(x, at(x)); g.stroke();
}
const scallopBox = (g, x, y, w, h, s, a) => { g.beginPath(); pathPoly(g, deco([{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }], 'scallop', s, a)); };

export const LANTERN = {     // 燈影
  ink: { label: GLYPH, gauge: ['#ffc24a', '#8f5210'], trough: '#080403', text: GLYPH },
  font: SERIF, bloom: 'rgba(255,200,110,0.9)',
  body(g, L) {
    const W = L.W, H = L.H, S = L.screen, bx = (L.btns[0].x + L.btns[2].x) / 2, low = H - Math.max(...L.btns.map((b) => b.y + b.r));
    g.fillStyle = DECK[0]; g.fillRect(0, 0, W, H);
    g.fillStyle = lin(g, 0, L.top - 10, 0, H, [[0, DECK[0]], [0.4, DECK[1]], [1, DECK[2]]]); g.fillRect(0, L.top - 10, W, H);
    const pool = (k, y0, y1) => { for (const [x, r, a] of [[L.cx, 118, 0.2], [bx, 148, 0.18]]) { g.fillStyle = rad(g, x, L.cy, 0, r * L.u * k, [[0, LAMP + a + ')'], [1, LAMP + '0)']]); g.fillRect(0, y0, W, y1 - y0); } };
    pool(1, L.top, H);
    paperEdge(g, W, H, L.tray.y + 2, 9, W / 10, mix(SHEET, DECK[1], 0.55), 0);
    if (low > 56) paperEdge(g, W, H, H - 44, 8, W / 13, mix(SHEET, DECK[2], 0.5), 11);
    if (low > 26) paperEdge(g, W, H, H - 21, 7, W / 15, mix(SHEET, DECK[2], 0.2), 0);
    pool(0.85, L.tray.y, H);
    // cut motifs in the lowest sheets: dim light through waves and clouds
    if (low > 26) { g.fillStyle = LAMP + '0.42)'; g.beginPath(); surf(g, 0, W, H - 3, W / 40); g.fill('evenodd'); }
    if (low > 56) { g.fillStyle = LAMP + '0.3)'; g.beginPath(); for (let x = 30, i = 0; x < W; x += 66, i++) M.cloud(g, x, H - 32, 4.4, 0, i % 2 ? -1 : 1); g.fill('evenodd'); }
    texture(g, 'cloth', 0, L.top, W, H - L.top, 0.5, 0.7);
    // the fight screen sits in a thin lacquer frame with one lit line
    g.strokeStyle = '#6a3018'; g.lineWidth = 2; g.strokeRect(S.x - 3, S.y - 3, S.w + 6, S.h + 6);
    g.strokeStyle = 'rgba(0,0,0,0.8)'; g.lineWidth = 2; g.strokeRect(S.x - 1, S.y - 1, S.w + 2, S.h + 2);
    const h = L.hint; g.fillStyle = mix(SHEET, DECK[2], 0.35); scallopBox(g, h.x + 4, h.y, h.w - 8, h.h - 4, 9, 1.6); g.fill(); g.strokeStyle = LINE; g.lineWidth = 1; g.stroke();
  },
  pad(g, L) {
    const a = L.cell / 2, hf = L.half;
    const cross = (k) => { g.beginPath(); const A = a - k, B = hf - k, r = 9, t = 3 - k * 0.3; for (let i = 0; i < 4; i++) { const c = [1, 0, -1, 0][i], s = [0, 1, 0, -1][i], p = (x, y) => [x * c - y * s, x * s + y * c]; g.lineTo(...p(-A, -B + r)); g.quadraticCurveTo(...p(-A, -B), ...p(-A + r, -B)); g.lineTo(...p(0, -B - t)); g.lineTo(...p(A - r, -B)); g.quadraticCurveTo(...p(A, -B), ...p(A, -B + r)); g.lineTo(...p(A, -A)); } g.closePath(); };
    g.save(); g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = 12; g.shadowOffsetY = 4; g.fillStyle = mix(SHEET, '#000000', 0.35); cross(0); g.fill(); g.restore();
    g.fillStyle = rad(g, 0, 0, 4, hf, [[0, mix(SHEET, '#ffb060', 0.24)], [1, SHEET]]); cross(3); g.fill(); g.strokeStyle = LINE; g.lineWidth = 1.1; g.stroke(); cross(8); g.setLineDash([3, 4]); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); chevron(g, hf, mix(GLYPH, SHEET, 0.12)); g.restore(); }
    g.fillStyle = LAMP + '0.6)'; g.beginPath(); flower(g, 0, 0, 13, 8); g.fill();
  },
  arm(g, L) {                 // the pressed arm lights up from behind
    const hf = L.half, a = L.cell / 2;
    g.save(); rr(g, -a + 3, -hf + 2, a * 2 - 6, hf - a + 8, 7); g.clip();
    g.fillStyle = rad(g, 0, -hf * 0.68, 0, a * 1.7, [[0, 'rgba(255,214,120,0.95)'], [0.5, 'rgba(255,164,62,0.75)'], [1, 'rgba(255,130,30,0)']]); g.fillRect(-hf, -hf - 8, hf * 2, hf * 1.4); g.restore();
    g.fillStyle = rad(g, 0, -hf * 0.7, a * 0.5, a * 2, [[0, 'rgba(255,170,70,0.35)'], [1, 'rgba(255,140,40,0)']]); g.fillRect(-hf, -hf - 16, hf * 2, hf * 1.5);
    chevron(g, hf, INK);
  },
  button(g, b, down) { buttonFace(g, b, down); },
  pill(g, p, on, down) {
    g.fillStyle = down ? '#c8792c' : SHEET; rr(g, p.x, p.y, p.w, p.h, p.h / 2); g.fill();
    g.strokeStyle = on ? 'rgba(255,200,120,0.75)' : LINE; g.lineWidth = on ? 1.4 : 1; g.stroke();
    return down ? INK : on || p.id === 'pause' ? GLYPH : 'rgba(255,231,180,0.62)';
  },
};
function chevron(g, hf, col) {
  g.fillStyle = col; g.beginPath(); g.moveTo(0, -hf + 9); g.quadraticCurveTo(5, -hf + 19, 13, -hf + 25); g.quadraticCurveTo(4, -hf + 24, 0, -hf + 19); g.quadraticCurveTo(-4, -hf + 24, -13, -hf + 25); g.quadraticCurveTo(-5, -hf + 19, 0, -hf + 9); g.closePath(); M.dot(g, 0, -hf + 27, 2); g.fill();
}
// a dyed hide disc with a cut ring and a knife-cut character; held, the lamp comes up behind it (centre at 0,0)
export function buttonFace(g, b, lit) {
  const r = b.r, dye = DYE[b.action] || DYE.light, q = r / 31; g.save();
  if (lit) { g.fillStyle = rad(g, 0, 0, r * 0.6, r + 13, [[0, 'rgba(255,190,90,0.75)'], [0.55, 'rgba(255,165,60,0.6)'], [1, 'rgba(255,140,40,0)']]); g.beginPath(); g.arc(0, 0, r + 13, 0, TAU); g.fill(); }
  g.save(); g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 9; g.shadowOffsetY = lit ? 1 : 3; g.fillStyle = mix(SHEET, '#000000', 0.45); g.beginPath(); pathPoly(g, deco(ellipse(0, 0, r - 1.4 * q, r - 1.4 * q, 0, 90), 'scallop', TAU * r / 20, 1.8 * q)); g.fill(); g.restore();
  g.fillStyle = lit ? rad(g, 0, 0, 0, r, [[0, '#fff7d4'], [0.5, mix(dye, '#ffd070', 0.66)], [1, mix(dye, '#ff9a40', 0.25)]]) : rad(g, 0, -r * 0.1, 0, r, [[0, mix(dye, '#ffb050', 0.16)], [0.6, mix(dye, '#0a0402', 0.26)], [1, mix(dye, '#0a0402', 0.58)]]);
  g.beginPath(); g.arc(0, 0, r - 3.2 * q, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(0, 0, r - 3.2 * q, 0, TAU); g.clip(); texture(g, 'hide', -r, -r, r * 2, r * 2, 0.5, 0.9); g.restore();
  g.fillStyle = lit ? 'rgba(255,250,224,0.95)' : mix(dye, '#ffd890', 0.55); g.beginPath(); petals(g, 0, 0, r - 8.6 * q, r - 4.4 * q, 22); g.fill();
  g.fillStyle = g.strokeStyle = lit ? INK : GLYPH; if (!lit) { g.shadowColor = 'rgba(255,170,70,0.55)'; g.shadowBlur = 6; }
  glyph(g, b.label, 0, -r * 0.12, r); g.shadowBlur = 0;
  g.lineWidth = 1.7 * q; g.lineCap = g.lineJoin = 'round'; g.translate(0, r * 0.6); g.beginPath(); ICON[b.action]?.(g, r * 0.17); g.stroke(); g.restore();
}
const faces = new Map();
export function buttonSprite(b, K, lit) {       // for the landscape overlay (b.r in view units, K device px per unit)
  const key = b.action + b.r + (lit ? '+' : '-') + K.toFixed(3); let s = faces.get(key);
  if (!s) { if (faces.size > 24) faces.clear(); const h = b.r + 14; s = { h, cv: canvas(h * 2, h * 2, K, (g) => { g.translate(h, h); buttonFace(g, b, lit); }) }; faces.set(key, s); }
  return s;
}

// ---------------------------------------------------------------- warnings ----------------------------------------
// White light vanishes on a lit screen, so every telegraph is a vermilion cut sunburst with the hot core inside it.
//   ring  — a coloured collar round the core (二郎's stance colour)
//   bang  — cannot be blocked: twice the rays, a black collar and a "!" cut through the core
//   spark — the small hot point on the striking part itself (the sunburst stands behind the puppet)
//   flash — a white ring, for the first frames of any warning
//   eye   — 二郎's third eye, open
const bursts = new Map(), BR = 80, BH = 164;
export function burstSprite(kind, ring) {
  const key = kind + '|' + (ring || ''); let cv = bursts.get(key); if (cv) return cv;
  const bang = kind === 'bang', n = bang ? 20 : 16, r = BR;
  cv = canvas(BH * 2, BH * 2, 1, (g) => {
    g.translate(BH, BH); g.lineJoin = 'round';
    if (kind === 'spark') {                              // eight hot rays, vermilion edge
      const star = (R, q) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, d = i % 2 ? R * q : i % 4 ? R * 0.72 : R; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); };
      star(r * 1.72, 0.5); g.strokeStyle = '#fff3c4'; g.lineWidth = 26; g.stroke(); g.fillStyle = ring || VERMILION; g.strokeStyle = '#2a0604'; g.lineWidth = 13; g.stroke(); g.fill(); star(r * 1.3, 0.56); g.fillStyle = '#ffd24a'; g.fill(); star(r * 1.02, 0.62); g.fillStyle = '#ffffff'; g.fill(); return;
    }
    if (kind === 'eye') {                                // an upright eye: gold lids, white-hot, red iris
      const lid = (w, h) => { g.beginPath(); g.moveTo(0, -h); g.quadraticCurveTo(w * 1.5, 0, 0, h); g.quadraticCurveTo(-w * 1.5, 0, 0, -h); g.closePath(); };
      lid(r * 0.86, r * 1.5); g.fillStyle = ring || '#ffb52e'; g.strokeStyle = '#2a0604'; g.lineWidth = 14; g.stroke(); g.fill(); lid(r * 0.6, r * 1.12); g.fillStyle = '#fffbe0'; g.fill();
      g.fillStyle = '#c4160c'; g.beginPath(); g.arc(0, 0, r * 0.36, 0, TAU); g.fill(); return;
    }
    if (kind === 'flash') {                              // the first frames of a warning: a white ring snapping open
      g.fillStyle = rad(g, 0, 0, r * 0.2, r * 1.2, [[0, 'rgba(255,255,240,0.55)'], [0.7, 'rgba(255,250,215,0.75)'], [1, 'rgba(255,240,180,0)']]); g.beginPath(); g.arc(0, 0, r * 1.2, 0, TAU); g.fill();
      for (const [w, c] of [[20, '#2a0604'], [13, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } return;
    }
    // long rays between short ones. Each has a pale rim outside its ink edge, so red still parts from red dye behind it.
    const halo = r * (bang ? 1.2 : 1.35);
    g.fillStyle = rad(g, 0, 0, r * 0.3, halo, [[0, 'rgba(255,246,200,0.95)'], [0.65, 'rgba(255,232,160,0.7)'], [1, 'rgba(255,225,150,0)']]); g.beginPath(); g.arc(0, 0, halo, 0, TAU); g.fill();
    const rays = () => { g.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n - Math.PI / 2, R = r * (i % 2 ? (bang ? 1.12 : 1.22) : bang ? 1.58 : 1.84), q = bang ? 0.15 : i % 2 ? 0.17 : 0.24, b = r * 0.5; g.moveTo(Math.cos(a - q) * b, Math.sin(a - q) * b); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.lineTo(Math.cos(a + q) * b, Math.sin(a + q) * b); g.closePath(); } };
    g.lineJoin = 'round';
    for (const [w, c] of [[15, '#fff3c4'], [7, '#2a0604']]) { g.strokeStyle = c; g.lineWidth = w; rays(); g.stroke(); } g.fillStyle = VERMILION; rays(); g.fill();
    g.strokeStyle = '#2a0604'; g.lineWidth = 3;
    if (!bang) { g.fillStyle = '#ffb52e'; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, R = i % 2 ? r * 0.62 : r * (i % 4 ? 0.8 : 1.02); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.closePath(); g.fill(); }   // flame at the root of the rays
    if (ring || bang) { g.fillStyle = bang ? '#2a0604' : ring; g.beginPath(); g.arc(0, 0, r * 0.68, 0, TAU); g.fill(); g.stroke(); }
    const c = r * (bang ? 0.54 : 0.56); g.fillStyle = rad(g, 0, 0, 0, c, [[0, '#ffffff'], [0.7, '#fffbe0'], [1, '#ffe070']]); g.beginPath(); g.arc(0, 0, c, 0, TAU); g.fill(); g.stroke();
    if (bang) { g.fillStyle = '#c4160c'; g.beginPath(); g.moveTo(-9, -32); g.lineTo(9, -32); g.lineTo(5, 9); g.lineTo(-5, 9); g.closePath(); g.moveTo(8, 23); g.arc(0, 23, 8, 0, TAU); g.fill(); }
  });
  bursts.set(key, cv); return cv;
}
// r: the ray circle's radius (long rays reach 1.4 r); rot turns the rays
export function drawBurst(ctx, x, y, r, kind = '', ring = null, rot = 0) {
  const h = r * BH / BR; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.drawImage(burstSprite(kind, ring), -h, -h, h * 2, h * 2); ctx.restore();
}

// ---------------------------------------------------------------- HUD ----------------------------------------------
const BH0 = 13, Y = 14, GAP = 98;               // bar height, top, and what the two bars leave for ends + lantern (HUD px)
const strips = new Map();
const strip = (c) => { let s = strips.get(c[0]); if (!s) strips.set(c[0], s = canvas(1, 32, 1, (g) => { g.fillStyle = lin(g, 0, 0, 0, 32, [[0, c[1]], [0.35, c[0]], [0.6, c[1]], [1, c[2]]]); g.fillRect(0, 0, 1, 32); })); return s; };
const GREEN = ['#7fe0a0', '#1fa262', '#0b5e3a'], RED = ['#ff7a4a', '#e2301c', '#8e150e'], EMBER = ['#fff0a0', '#ff9a1e', '#c23a0a'];
const NUM = Array.from({ length: 100 }, (_, i) => String(i));
const meas = canvas(1, 1, 1, () => {}).getContext('2d');
const wide = (t, px) => { meas.font = serif(px); return meas.measureText(t).width; };
// full name when it fits, else without the epithet (it is on the intro card)
const names = new Map();
function nameOf(def, boss, w) {
  const full = boss ? def.name : `${def.name}・${def.style}`, room = w - (def.stances ? 58 : 0), k = full + '|' + room; let n = names.get(k);
  if (n === undefined) names.set(k, n = wide(full, 14) <= room ? full : boss ? def.name.split('·').pop().trim() : def.name);
  return n;
}
let frame = null;
function hudFrame(W, bw, l, K, a, b) {
  const key = `${W.toFixed(1)}|${bw.toFixed(1)}|${l}|${K}|${a}|${b}`; if (frame?.key === key) return frame;
  const H = 84;
  return (frame = { key, H, cv: canvas(W, H, K, (g) => {
    // the lamp does not reach the top of the screen: the names sit in the dark
    g.fillStyle = lin(g, 0, 0, 0, H, [[0, 'rgba(14,4,2,0.9)'], [0.6, 'rgba(14,4,2,0.55)'], [1, 'rgba(14,4,2,0)']]); g.fillRect(0, 0, W, H);
    for (const x of [l, l + bw + GAP - 26]) {
      g.fillStyle = INK; g.beginPath(); g.moveTo(x - 7, Y + BH0 / 2); g.lineTo(x - 2, Y - 4); g.lineTo(x + bw + 2, Y - 4); g.lineTo(x + bw + 7, Y + BH0 / 2); g.lineTo(x + bw + 2, Y + BH0 + 11); g.lineTo(x - 2, Y + BH0 + 11); g.closePath(); g.fill(); g.strokeStyle = '#b0702c'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#3a1810'; g.fillRect(x, Y, bw, BH0); g.fillStyle = '#3a2416'; g.fillRect(x, Y + BH0 + 3, bw, 4.5);
    }
    const cx = l + bw + (GAP - 26) / 2, cy = Y + 12; g.fillStyle = INK; g.beginPath(); pathPoly(g, deco(ellipse(cx, cy, 18.5, 18.5, 0, 60), 'scallop', 7.2, 2.4)); g.fill();
    g.fillStyle = rad(g, cx, cy, 0, 17, [[0, '#fff8dc'], [0.7, '#ffd98a'], [1, '#e79a3c']]); g.beginPath(); g.arc(cx, cy, 16, 0, TAU); g.fill();
    g.font = serif(14); g.textBaseline = 'middle'; g.fillStyle = '#ffe9bd'; g.shadowColor = 'rgba(20,6,2,0.95)'; g.shadowBlur = 5 * K;
    for (let i = 0; i < 2; i++) { g.textAlign = 'left'; g.fillText(a, l, Y + 38); g.textAlign = 'right'; g.fillText(b, l + bw * 2 + GAP - 26, Y + 38); }
  }) });
}
// ctx is already in HUD px (1 px on a phone) with 0,0 at the screen's corner. l / r: free margins, W: full width.
// ov (?show=1): { trail, cap, fill, beat }, its own way of showing lost blood and the last ten seconds
export function drawLanternHud(ctx, game, W, l, r, K, maxBar = 999, ov = null) {
  const p = game.player, b = game.boss, free = W - l - r - (GAP - 26), bw = Math.min(maxBar, free / 2), x0 = l + (free - bw * 2) / 2;
  const nb = nameOf(b.def, true, bw), F = hudFrame(W, bw, x0, K, nameOf(p.def, false, bw), nb), x1 = x0 + bw + GAP - 26;
  ctx.drawImage(F.cv, 0, 0, W, F.H);
  for (let i = 0; i < 2; i++) {
    const f = i ? b : p, x = i ? x1 : x0, max = f.def.hp, w = bw * Math.max(0, Math.min(1, f.hp / max)) * (ov ? ov.fill : 1), t = bw * (ov ? ov.trail[i] * ov.fill : Math.max(0, Math.min(1, f.hpTrail / max))), low = f.hp / max < 0.3;
    if (t > w) { ctx.fillStyle = ov && !(ov.cap[i] > 0) ? '#f0a01c' : '#fff0cd'; ctx.fillRect(i ? x + bw - t : x, Y, t, BH0); }
    if (w > 0) ctx.drawImage(strip(low ? EMBER : i ? RED : GREEN), i ? x + bw - w : x, Y, w, BH0);
    ctx.fillStyle = INK; ctx.beginPath(); for (let k = 1; k < 10; k++) { const q = x + bw * k / 10; ctx.moveTo(q - 1.6, Y + BH0); ctx.lineTo(q, Y + BH0 - 5); ctx.lineTo(q + 1.6, Y + BH0); } ctx.fill();
    const ex = f.state === 'exhausted', warn = f.lowStaminaFlash > 0 && Math.floor(game.time * 12) % 2, sw = bw * Math.max(0, Math.min(1, f.stamina / f.staminaMax));
    ctx.fillStyle = ex ? '#9a8a78' : warn ? '#ff5a3a' : '#ffc24a'; ctx.fillRect(i ? x + bw - sw : x, Y + BH0 + 3, sw, 4.5);
  }
  ctx.textBaseline = 'middle';
  // 二郎 / 大聖: a flag in the stance's own colour beside the name (gone while he switches)
  const st = b.stanceKey && b.def.stances?.[b.stanceKey];
  if (st && !(b.switchT > 0)) {
    const tx = x1 + bw - wide(nb, 14) - 7, q = wide(st.label, 12) + 11;
    ctx.fillStyle = st.color; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tx - q, Y + 29.5); ctx.lineTo(tx, Y + 29.5); ctx.lineTo(tx - 3, Y + 38); ctx.lineTo(tx, Y + 46.5); ctx.lineTo(tx - q, Y + 46.5); ctx.closePath(); ctx.stroke(); ctx.fill();
    ctx.font = serif(12); ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText(st.label, tx - q / 2 - 1, Y + 38.4);
  }
  const s = Math.min(99, Math.max(0, Math.ceil(game.timer / 60)));
  ctx.font = serif(ov ? 19 + Math.round(6 * ov.beat) : 19); ctx.textAlign = 'center'; ctx.fillStyle = s <= 10 ? '#b8160a' : INK; ctx.fillText(NUM[s], x0 + bw + (GAP - 26) / 2, Y + 13);
  return x0;
}
// one-line hint over the landscape fight
