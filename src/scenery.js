// Scenery kit for the seven stages (src/backdrops.js): big sheets of dyed, carved hide laid on a lamp-lit cloth, the same
// recipe as the puppets' plates (src/pkit.js) but painted straight into the stage picture and thrown away.
// Everything is in world units (the fighters' own: floor at y 456, stage 0–960), 1 unit ≈ 0.66 css px in 平穩's closest view.
import { spline, ellipse, band, deco, above, pathPoly, bellShape, rng, mix, rgba, makePlate, DYE, SL, TAU } from './pkit.js';
import { X, walk, inside, box } from './cuts.js';
import { texture } from './lampkit.js';

export { X, SL, spline, ellipse, band, deco, above, pathPoly, rng, mix, rgba, inside, box, walk, TAU };
export const L = (p) => spline(p), O = (p) => spline(p, false);
export const poly = (...p) => p.map(([x, y]) => ({ x, y })), rect = (x, y, w, h) => poly([x, y], [x + w, y], [x + w, y + h], [x, y + h]);
export const pc = (c, p, o = {}) => ({ c: DYE[c] || c, poly: p, ...o });
export const INK = '#1c0a05', LIGHT = '#ffdf9c';

// ---------- the sheet being painted on ----------
let g = null, K = 1, V = null, sheet = null, neg = null;
const grow = (c, w, h) => { c = c || document.createElement('canvas'); c.width = w; c.height = h; return c; };
// v: the renderer's view; returns the visible world box { l, r, t, b }
export function begin(ctx, v) {
  g = ctx; K = (v.s || 1) * (v.dpr || 1); V = { l: -v.ox - 4, r: v.w - v.ox + 4, t: -v.oy - 4, b: v.h - v.oy + 4 };
  g.save(); g.translate(v.ox, v.oy); g.lineJoin = g.lineCap = 'round'; return V;
}
export function end() { g.restore(); g = null; for (const c of [sheet, neg]) if (c) c.width = c.height = 1; }   // the work canvases are the size of the stage: let them go

// Lay sheets on the picture. o: { a: opacity, solid: opaque hide with the lamp behind its openings (near things), else the
// light comes through the dye (multiply); over: a pale sheet that hides what is behind it; u: line weight; lamp: colour in the openings }
export function lay(pieces, o = {}) {
  const u = o.u ?? 1.5;
  for (const p of [pieces].flat()) {
    const b = box(p.poly), m = 3 * u, x0 = Math.max(V.l, b.x0 - m), y0 = Math.max(V.t, b.y0 - m), x1 = Math.min(V.r, b.x1 + m), y1 = Math.min(V.b, b.y1 + m); if (x1 <= x0 || y1 <= y0) continue;
    const w = Math.ceil((x1 - x0) * K), h = Math.ceil((y1 - y0) * K), base = p.c, n = parseInt(base.slice(1), 16), lum = ((n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11) / 255, pale = lum > 0.78, dark = lum < 0.16;
    sheet = grow(sheet, w, h); const q = sheet.getContext('2d'), P = (c = q) => { c.beginPath(); pathPoly(c, p.poly); };
    q.setTransform(K, 0, 0, K, -x0 * K, -y0 * K); q.lineJoin = q.lineCap = 'round';
    P(); q.fillStyle = base; q.fill(); q.globalCompositeOperation = 'source-atop';
    const thin = !o.solid && (o.a ?? 1) < 0.72, deep = mix(base, '#2a0410', 0.62), k = pale ? 0.32 : thin ? 0.3 : 1, lg = q.createLinearGradient(b.x0, b.y0, b.x0 + (b.x1 - b.x0) * 0.35, b.y1);   // 烘染
    lg.addColorStop(0, rgba(deep, 0.5 * k)); lg.addColorStop(0.36, rgba(deep, 0.04 * k)); lg.addColorStop(0.7, rgba('#fff0b4', dark ? 0.06 : 0.22)); lg.addColorStop(1, rgba(deep, 0.36 * k)); q.fillStyle = lg; q.fillRect(x0, y0, x1 - x0, y1 - y0);
    texture(q, 'hide', x0, y0, x1 - x0, y1 - y0, 0.34 * u, thin ? 0.4 : pale ? 0.45 : 0.85);
    q.strokeStyle = rgba(deep, 0.28 * (pale || thin ? 0.4 : 1)); for (const lw of [7, 4.4, 2.4]) { q.lineWidth = lw * u; P(); q.stroke(); }
    if (p.holes || p.slits) {
      q.globalCompositeOperation = 'destination-out'; q.fillStyle = q.strokeStyle = '#000'; if (p.holes) { q.beginPath(); p.holes(q); q.fill('evenodd'); }
      for (const [sw, fn] of p.slits || []) { q.lineWidth = sw; q.beginPath(); fn(q); q.stroke(); }
      q.globalCompositeOperation = 'source-atop';
      neg = grow(neg, w, h); const ng = neg.getContext('2d'); ng.fillStyle = '#000'; ng.fillRect(0, 0, w, h); ng.globalCompositeOperation = 'destination-out'; ng.drawImage(sheet, 0, 0);   // light spilling round the cuts
      q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.shadowColor = dark ? 'rgba(255,130,50,0.5)' : 'rgba(255,226,140,0.8)'; q.shadowBlur = 1.9 * K * u; q.shadowOffsetX = w + 60; q.drawImage(neg, -(w + 60), 0); q.restore();
    }
    q.strokeStyle = INK; if (p.holes) { q.globalAlpha = 0.8; q.lineWidth = 0.6 * u; q.beginPath(); p.holes(q); q.stroke(); }
    q.globalAlpha = 0.95; q.lineWidth = (p.rim ?? 1.6) * u; P(); q.stroke();
    g.save(); g.globalAlpha = o.a ?? 1;
    if (o.solid) { g.fillStyle = o.lamp || LIGHT; P(g); g.fill(); } else if (!o.over) g.globalCompositeOperation = 'multiply';
    g.drawImage(sheet, x0, y0, w / K, h / K); g.restore();
  }
}
const radial = (cx, cy, rx, ry, st) => { g.save(); g.translate(cx, cy); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [o, c] of st) q.addColorStop(o, c); g.fillStyle = q; g.fillRect((V.l - cx) / rx, (V.t - cy) / ry, (V.r - V.l) / rx, (V.b - V.t) / ry); g.restore(); };
// the lit cloth: hot where the fight is, down to dark far away
export function cloth(stops, { x = 480, y = 320, rx = 760, ry = 640 } = {}) { radial(x, y, rx, ry, stops); texture(g, 'cloth', V.l, V.t, V.r - V.l, V.b - V.t, 0.75, 1); }
// The lamp stands behind the fighters: whatever hangs at their height is bleached by it, from wall to wall, so nobody sinks
// into the scenery wherever they stand; strongest in the middle.
export function lamp(col, a, y0 = 214) {
  const q = g.createLinearGradient(0, y0, 0, 456); q.addColorStop(0, rgba(col, 0)); q.addColorStop(0.42, rgba(col, a * 0.66)); q.addColorStop(1, rgba(col, a * 0.8)); g.fillStyle = q; g.fillRect(V.l, y0, V.r - V.l, 456 - y0);
  radial(480, 366, 560, 170, [[0, rgba(col, a * 0.7)], [0.55, rgba(col, a * 0.5)], [1, rgba(col, 0)]]);
}
// the edge everybody stands on: an ink line with a thread of light under it, the same on every stage
export function lip(y = 456, light = '#ffe9b0') { g.fillStyle = INK; g.fillRect(V.l, y - 1, V.r - V.l, 3.4); g.fillStyle = light; g.fillRect(V.l, y + 2.4, V.r - V.l, 2.2); }
export function sink(y0, y1, col, a = 1) { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, rgba(col, 0)); q.addColorStop(1, rgba(col, a)); g.fillStyle = q; g.fillRect(V.l, y0, V.r - V.l, V.b - y0); }
export function rope(pts, w = 3.4, col = '#e0a24c', a = 1) {   // twisted cord
  const c = O(pts), run = () => { g.beginPath(); c.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); };
  g.save(); g.globalAlpha = a; g.strokeStyle = INK; g.lineWidth = w; run(); if (w > 2) { g.strokeStyle = col; g.lineWidth = w * 0.42; g.setLineDash([w * 1.3, w * 1.4]); run(); } g.restore(); return c;
}
export function strokes(w, col, fn) { g.save(); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); fn(g); g.stroke(); g.restore(); }
export function fill(col, fn) { g.save(); g.fillStyle = col; g.beginPath(); fn(g); g.fill('evenodd'); g.restore(); }

// ---------- shapes ----------
export const cloud = (c, x, y, w, dir = 1) => {     // 如意雲
  const h = w * 0.3;
  return pc(c, deco(L([[x - w * 0.5, y + h * 0.32], [x - w * 0.34, y - h * 0.1], [x - w * 0.16, y - h * 0.5], [x + w * 0.06, y - h * 0.72], [x + w * 0.24, y - h * 0.3], [x + w * 0.5, y + h * 0.1], [x + w * 0.3, y + h * 0.36]]), 'scallop', w * 0.15, w * 0.035, above(y + h * 0.2, 4)),
    { holes: (q) => { X.cloud(q, x - w * 0.02, y - h * 0.2, w * 0.085, 0, dir); X.cloud(q, x - w * 0.24, y + h * 0.05, w * 0.055, 0, -dir); X.cloud(q, x + w * 0.24, y + h * 0.02, w * 0.055, 0, dir); } });
};
// 海水: a row of standing arcs from x0 to x1, crest line at y, running down to y1
export const sea = (c, x0, x1, y, y1, r = 34, shift = 0, rows = 1) => {
  const top = []; x0 = Math.floor(x0 / (r * 2)) * r * 2 - r * 2 + shift; for (let x = x0; x <= x1 + r * 2; x += 4) top.push({ x, y: y - Math.abs(Math.sin((x - shift) / (r * 2) * Math.PI)) * r * 0.42 });
  return pc(c, [...top, { x: x1 + r * 2, y: y1 }, { x: x0, y: y1 }], { rim: 1.3, holes: (q) => { for (let j = 0; j < rows; j++) for (let x = x0 + r + (j % 2) * r; x < x1 + r; x += r * 2) for (const k of [0.72, 0.36]) { const a = r * k, b = a - r * 0.13, yy = y + r * (0.6 + j * 0.86); q.moveTo(x - a, yy); q.arc(x, yy, a, Math.PI, 0); q.lineTo(x + b, yy); q.arc(x, yy, b, 0, Math.PI, true); q.closePath(); } } });
};
// 皴: rock with chiselled comma cuts and a few curls
export const rock = (c, p, seed, side = 1, step = 21, o = {}) => {
  const b = box(p), r = rng(seed), marks = []; let j = 0;
  for (let y = b.y0 + 24; y < b.y1 - 10; y += step, j++) for (let x = b.x0 + 8 + (j % 2) * step * 0.75; x < b.x1; x += step * 1.5) marks.push([x + r() * 7, y + r() * 6, step * (0.46 + r() * 0.2), r()]);
  return pc(c, p, { rim: 2, ...o, holes: (q) => {
    for (const [x, y, s, k] of marks) {
      if (![[-s, 0], [s, 0], [0, -s], [0, s]].every(([a, d]) => inside(p, x + a, y + d))) continue;
      if (k < 0.26) { X.cloud(q, x, y, s * 0.42, 0, side); continue; }
      const f = (a, d) => [x + a * s * side, y + d * s]; q.moveTo(...f(-1, 0.5)); q.quadraticCurveTo(...f(-0.42, -0.55), ...f(0.12, -0.7)); q.quadraticCurveTo(...f(0.8, -0.35), ...f(1, 0.6)); q.quadraticCurveTo(...f(0.45, -0.12), ...f(0.05, -0.18)); q.quadraticCurveTo(...f(-0.36, -0.05), ...f(-1, 0.5));
    }
  } });
};
export const pine = (x, y, s, dir, c = 'green') => {  // needle fans on a bent trunk
  const tr = band(O([[x, y], [x + dir * s * 0.5, y - s * 0.6], [x + dir * s * 0.35, y - s * 1.1], [x + dir * s * 1.05, y - s * 1.5]]), (t) => s * 0.075 * (1.3 - t));
  const fan = (fx, fy, r) => pc(c, deco(L([[fx - r, fy + r * 0.22], [fx - r * 0.7, fy - r * 0.42], [fx, fy - r * 0.66], [fx + r * 0.7, fy - r * 0.42], [fx + r, fy + r * 0.22], [fx, fy + r * 0.36]]), 'saw', r * 0.2, r * 0.07), { rim: 1.3, slits: [[1.5, (q) => { for (let i = 0; i < 9; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 9; q.moveTo(fx + Math.cos(a) * r * 0.22, fy + r * 0.12 + Math.sin(a) * r * 0.14); q.lineTo(fx + Math.cos(a) * r * 0.78, fy + r * 0.08 + Math.sin(a) * r * 0.5); } }]] });
  return [pc('brown', tr, { rim: 1.2 }), fan(x + dir * s * 0.15, y - s * 0.72, s * 0.42), fan(x + dir * s * 0.75, y - s * 0.98, s * 0.4), fan(x + dir * s * 1.05, y - s * 1.55, s * 0.5), fan(x + dir * s * 0.3, y - s * 1.36, s * 0.38)];
};
// a tiled roof seen from the side: x0, x1 the eave tips, y the eave, h the height of the ridge above it
export const roof = (c, x0, x1, y, h, o = {}) => {
  const w = x1 - x0, cx = (x0 + x1) / 2, rw = o.ridge ?? 0.3, up = o.up ?? 9, yt = (x) => { const k = Math.min(1, Math.abs(x - cx) / (w / 2)); return k < rw ? y - h : y - up * k * k - (h - up) * ((1 - k) / (1 - rw)) ** 1.6; };
  const p = L([[x0, y - up, 1], [x0 + w * 0.12, yt(x0 + w * 0.12)], [x0 + w * 0.24, yt(x0 + w * 0.24)], [cx - w * rw / 2, y - h, 1], [cx + w * rw / 2, y - h, 1], [x1 - w * 0.24, yt(x1 - w * 0.24)], [x1 - w * 0.12, yt(x1 - w * 0.12)], [x1, y - up, 1], [x1 - w * 0.12, y + 2], [cx, y + 6], [x0 + w * 0.12, y + 2]]);
  const st = o.step ?? 11;
  return [pc(c, p, { rim: 1.8, slits: [[1.7, (q) => { for (let x = x0 + w * 0.14; x < x1 - w * 0.13; x += st) { const k = (x - cx) / (w / 2), tx = cx + k * w * (0.5 - (0.5 - rw / 2) * 0.62), yy = Math.max(yt(x), y - h) + 6; if (yy < y - 5) { q.moveTo(x, y - 2); q.lineTo(x + (tx - x) * 0.2, Math.min(y - 6, yy + 4)); } } }]] }),
    pc(o.trim || 'gold', rect(cx - w * rw / 2 - 5, y - h - 5, w * rw + 10, 7), { rim: 1.2 })];
};
export const lattice = (c, x, y, w, h, s) => pc(c, rect(x, y, w, h), { rim: 1.4, holes: (q) => { const nx = Math.max(1, Math.round((w - 6) / s)), ny = Math.max(1, Math.round((h - 6) / s)), sx = (w - 6) / nx, sy = (h - 6) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) q.rect(x + 4.2 + i * sx, y + 4.2 + j * sy, sx - 2.6, sy - 2.6); } });   // 花窗 bars

// ---------- hung things that move: baked as plates, drawn on a pivot ----------
export const bellDef = (h, c, kind = 0, trim = 'brown') => { const w = h * 0.86, y = h * 0.16, p = bellShape(0, y, h, w); return { pieces: [
  { c: DYE[trim] ? trim : undefined, col: DYE[trim] ? undefined : trim, poly: L([[-h * 0.1, -h * 0.03], [0, -h * 0.07], [h * 0.1, -h * 0.03], [h * 0.09, y + h * 0.05], [-h * 0.09, y + h * 0.05]]), rim: 1.8, holes: (q) => X.dot(q, 0, h * 0.045, h * 0.03) },
  { ...(DYE[c] ? { c } : { col: c }), poly: p, rim: 2.6, holes: (q) => {
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) X.dot(q, s * h * (0.1 + i * 0.11), y + h * (0.2 + j * 0.1), h * 0.026);
    if (kind === 0) X.ruyi(q, 0, y + h * 0.65, h * 0.1); else if (kind === 1) X.flower(q, 0, y + h * 0.66, h * 0.11); else X.wave(q, 0, y + h * 0.67, h * 0.12, 0, 1);
    X.cloud(q, -h * 0.25, y + h * 0.69, h * 0.052, 0, 1); X.cloud(q, h * 0.25, y + h * 0.69, h * 0.052, 0, -1); X.surf(q, -h * 0.42, h * 0.42, y + h * 0.95, h * 0.07);
  }, slits: [[h * 0.012 + 0.6, (q) => { for (const k of [0.13, 0.52, 0.8]) { const a = h * (0.27 + k * 0.17); q.moveTo(-a, y + h * k); q.quadraticCurveTo(0, y + h * (k + 0.03), a, y + h * k); } }]] }] }; };
export const lanternDef = () => ({ pieces: [{ c: 'gold', poly: rect(-5, 6, 10, 5), rim: 1.4 }, { c: 'red', poly: L([[-6, 10], [-14, 18], [-14, 28], [-6, 36], [6, 36], [14, 28], [14, 18], [6, 10]]), rim: 2, slits: [[1.6, (q) => { for (const x of [-7, 0, 7]) { q.moveTo(x * 0.6, 13); q.quadraticCurveTo(x * 1.25, 23, x * 0.6, 33); } }]] }, { c: 'gold', poly: rect(-5, 35, 10, 5), rim: 1.4 }, { c: 'red', poly: poly([-3, 40], [3, 40], [4.4, 54], [-4.4, 54]), rim: 1.3, slits: [[1, (q) => { q.moveTo(-1.2, 43); q.lineTo(-1.6, 53); q.moveTo(1.2, 43); q.lineTo(1.6, 53); }]] }] });
export const cloudDef = (w, c, dir) => { const p = cloud(DYE[c] || c, 0, 0, w, dir); return { pieces: [{ col: p.c, poly: p.poly, holes: p.holes, rim: 1.8 }] }; };

const live = new Map(); let liveKey = '';
// plates of the stage on show; the ones of the stage before are dropped
export function setLive(key, defs, v) { const k = key + '@' + ((v.s || 1) * (v.dpr || 1)).toFixed(3); if (k === liveKey) return; liveKey = k; live.clear(); for (const n in defs) live.set(n, makePlate(defs[n], (v.s || 1) * (v.dpr || 1))); }
export const liveBytes = () => { let n = 0; for (const p of live.values()) n += p.bytes; return n; };
export function hung(ctx, n, x, y, rot = 0, glow = 0, sx = 1, a = 1) {
  const p = live.get(n); if (!p) return; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (sx !== 1) ctx.scale(sx, 1); ctx.globalAlpha = a;
  if (a === 1) ctx.drawImage(p.lit, p.x, p.y, p.lw, p.lh); ctx.drawImage(p.cv, p.x, p.y, p.w, p.h);
  if (glow > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, glow) * 0.42; ctx.drawImage(p.lit, p.x, p.y, p.lw, p.lh); }
  ctx.restore();
}
