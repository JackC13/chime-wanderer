// The old cut (before the 燈影 re-cut), kept only for the style boards in styles/. The game does not load this file.
// 皮影 kit — procedural shapes, decorated leather edges, 鏤空 cut patterns and the plate pre-renderer.
// Every puppet piece is described as smooth spline outlines (plate-local world units) plus cut / incise /
// ink callbacks; makePlate() bakes it ONCE into an offscreen canvas at the target resolution (dye, hide, cut-outs,
// lamp spill, knife edge, joint) plus a small lamp twin. Per frame we only drawImage the baked plates on their
// bones, so detail costs nothing at runtime.
import { texture } from '../../src/lampkit.js';
export const TAU = Math.PI * 2;

export function rng(seed) { let s = (seed >>> 0) % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// ---------- shape builders (all return polylines: arrays of {x,y}) ----------
// Catmull-Rom through control points [x, y, sharp?]; adaptive sampling so outlines stay crisp at any zoom.
export function spline(pts, closed = true) {
  const P = pts.map((p) => ({ x: p[0], y: p[1], c: p[2] })), n = P.length, out = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    const a0 = !closed && i === 0 ? p1 : p0, a3 = !closed && i + 2 >= n ? p2 : p3;
    const t1x = p1.c ? 0 : (p2.x - a0.x) / 2, t1y = p1.c ? 0 : (p2.y - a0.y) / 2;
    const t2x = p2.c ? 0 : (a3.x - p1.x) / 2, t2y = p2.c ? 0 : (a3.y - p1.y) / 2;
    const m = Math.max(2, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) / 0.7));
    for (let k = 0; k < m; k++) {
      const t = k / m, t2 = t * t, t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      out.push({ x: h00 * p1.x + h10 * t1x + h01 * p2.x + h11 * t2x, y: h00 * p1.y + h10 * t1y + h01 * p2.y + h11 * t2y });
    }
  }
  if (!closed) out.push({ x: P[n - 1].x, y: P[n - 1].y });
  return out;
}
export function ellipse(cx, cy, rx, ry, rot = 0, n = 0) {
  n = n || Math.max(24, Math.ceil((rx + ry) * 2.2));
  const c = Math.cos(rot), s = Math.sin(rot), out = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; out.push({ x: cx + x * c - y * s, y: cy + x * s + y * c }); }
  return out;
}
// tapered limb plate along +y (0 → len): fw/bw = front/back half-widths at top and bottom, bulge at the middle
export function limb(len, f0, f1, b0, b1, o = {}) {
  const e0 = o.e0 ?? Math.max(f0, b0) * 0.9, e1 = o.e1 ?? Math.max(f1, b1) * 0.8, bf = o.bf ?? 0, bb = o.bb ?? 0;
  return spline([[0, -e0], [f0, 0], [(f0 + f1) / 2 + bf, len * 0.5], [f1, len], [0, len + e1], [-b1, len], [-(b0 + b1) / 2 - bb, len * 0.5], [-b0, 0]]);
}
// bell silhouette (shoulder at top, flared lip at the bottom)
export function bellShape(cx, top, h, w) {
  return spline([[cx, top - h * 0.06], [cx + w * 0.3, top + h * 0.04], [cx + w * 0.36, top + h * 0.45], [cx + w * 0.48, top + h * 0.86], [cx + w * 0.56, top + h, 1],
    [cx - w * 0.56, top + h, 1], [cx - w * 0.48, top + h * 0.86], [cx - w * 0.36, top + h * 0.45], [cx - w * 0.3, top + h * 0.04]]);
}
export const move = (poly, dx, dy) => poly.map((p) => ({ x: p.x + dx, y: p.y + dy }));
export const flipX = (poly) => poly.map((p) => ({ x: -p.x, y: p.y })).reverse();
export const xf = (poly, a, sx = 1, sy = 1, dx = 0, dy = 0) => { const c = Math.cos(a), s = Math.sin(a); return poly.map((p) => ({ x: dx + (p.x * sx) * c - (p.y * sy) * s, y: dy + (p.x * sx) * s + (p.y * sy) * c })); };

function area(poly) { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p.x * q.y - q.x * p.y; } return a; }
function resample(poly, step) {
  const out = [], n = poly.length; let carry = 0;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], L = Math.hypot(b.x - a.x, b.y - a.y);
    let d = carry;
    while (d < L) { const t = d / L; out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); d += step; }
    carry = d - L;
  }
  return out;
}
// Decorated leather edge: displaces a stretch of the outline (fraction from → to of its length) along the
// outward normal. kinds: scallop (half-moons), saw (triangle teeth), tooth (sharp spikes / fringe), wave.
export function deco(poly, kind, step, depth, sel = null) {
  const R = resample(poly, step / 8), n = R.length, sg = area(poly) > 0 ? 1 : -1, out = [];
  for (let i = 0; i < n; i++) {
    const p = R[i], a = R[(i - 1 + n) % n], b = R[(i + 1) % n];
    let tx = b.x - a.x, ty = b.y - a.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const nx = ty * sg, ny = -tx * sg, wgt = sel ? sel(p) : 1;
    let o = 0;
    if (wgt > 0) {
      const ph = i / 8, fr = ph - Math.floor(ph), tri = 1 - Math.abs(2 * fr - 1);
      o = kind === 'scallop' ? Math.sin(Math.PI * fr) : kind === 'saw' ? tri : kind === 'tooth' ? Math.pow(tri, 3) : kind === 'wave' ? Math.sin(TAU * fr) * 0.5 + 0.5 : 0;
      o *= depth * Math.min(1, wgt);
    }
    out.push({ x: p.x + nx * o, y: p.y + ny * o });
  }
  return out;
}
// smooth selector helpers for deco(): weight ramps in over `soft` units
export const below = (y, soft = 2) => (p) => Math.max(0, Math.min(1, (p.y - y) / soft));
export const above = (y, soft = 2) => (p) => Math.max(0, Math.min(1, (y - p.y) / soft));
export const behind = (x, soft = 2) => (p) => Math.max(0, Math.min(1, (x - p.x) / soft));
// shrink a polyline toward its centroid by d (for inset pattern panels)
export function inset(poly, d) {
  const R = resample(poly, 0.6), n = R.length, sg = area(poly) > 0 ? 1 : -1;
  return R.map((p, i) => { const a = R[(i - 1 + n) % n], b = R[(i + 1) % n]; let tx = b.x - a.x, ty = b.y - a.y; const l = Math.hypot(tx, ty) || 1; return { x: p.x - (ty / l) * sg * d, y: p.y + (tx / l) * sg * d }; });
}
export function pathPoly(g, poly) { g.moveTo(poly[0].x, poly[0].y); for (let i = 1; i < poly.length; i++) g.lineTo(poly[i].x, poly[i].y); g.closePath(); }

// band of varying width along a centre polyline (for cloud curls, wave tongues, slits). w(t) half-width, t∈[0,1]
export function band(center, w) {
  const n = center.length, L = [], Rr = [];
  for (let i = 0; i < n; i++) {
    const a = center[Math.max(0, i - 1)], b = center[Math.min(n - 1, i + 1)], p = center[i];
    let tx = b.x - a.x, ty = b.y - a.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const h = w(i / (n - 1)); L.push({ x: p.x - ty * h, y: p.y + tx * h }); Rr.push({ x: p.x + ty * h, y: p.y - tx * h });
  }
  return L.concat(Rr.reverse());
}
// spiral centreline: starts at angle a0 radius r0, winds `turns` inward (dir ±1)
export function spiral(cx, cy, r0, a0, turns, dir = 1, shrink = 0.82) {
  const out = [], N = Math.ceil(turns * 48);
  for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + dir * t * turns * TAU, r = r0 * (1 - shrink * t); out.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }); }
  return out;
}

// ---------- 鏤空 motifs: each adds closed sub-paths to the current path (fill evenodd → holes) ----------
export const M = {
  dot(g, x, y, r) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); },
  poly(g, p) { pathPoly(g, p); },
  // 雲 cloud curl: a tapering band wound into a spiral with a sweeping tail
  cloud(g, x, y, s, rot = 0, dir = 1) {
    const center = [{ x: dir * s * 2.2, y: s * 0.75 }, { x: dir * s * 1.2, y: s * 1.0 }, ...spiral(0, 0, s, Math.PI * 0.5, 1.15, dir, 0.8)];
    pathPoly(g, xf(band(spline(center.map((p) => [p.x, p.y]), false), (t) => s * 0.26 * (1 - t * 0.75) + 0.12), rot, 1, 1, x, y));
  },
  // 如意 three-lobed cloud head
  ruyi(g, x, y, s, rot = 0) {
    const p = [];
    for (let i = 0; i <= 60; i++) { const a = Math.PI * (1.05 + 0.9 * (i / 60)) + Math.PI * 0.5, r = s * (0.62 + 0.38 * Math.abs(Math.cos((i / 60) * Math.PI * 1.5))); p.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.85 - s * 0.1 }); }
    p.push({ x: 0, y: s * 0.95 });
    pathPoly(g, xf(p, rot, 1, 1, x, y));
  },
  // 浪 wave crest: curling tongue
  wave(g, x, y, s, rot = 0, dir = 1) {
    const center = spline([[-dir * s * 1.6, s * 0.6], [-dir * s * 0.6, s * 0.15], [dir * s * 0.2, -s * 0.55], [dir * s * 0.9, -s * 0.3], [dir * s * 0.75, s * 0.25], [dir * s * 0.3, s * 0.2]], false);
    pathPoly(g, xf(band(center, (t) => s * 0.22 * Math.sin(Math.PI * Math.min(1, t * 1.08)) + 0.1), rot, 1, 1, x, y));
  },
  // 鐘 bell silhouette with a ring hole (evenodd keeps the ring as a bridge)
  bell(g, x, y, s) {
    pathPoly(g, bellShape(x, y - s * 0.5, s, s * 0.9));
    const r = ellipse(x, y + s * 0.18, s * 0.17, s * 0.17, 0, 18); pathPoly(g, r);
  },
  // 錢 astroid star between imagined overlapping coins
  astroid(g, x, y, s) { const p = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU; p.push({ x: x + s * Math.pow(Math.cos(a), 3), y: y + s * Math.pow(Math.sin(a), 3) }); } pathPoly(g, p); },
  lozenge(g, x, y, w, h, rot = 0) { pathPoly(g, xf([{ x: 0, y: -h }, { x: w, y: 0 }, { x: 0, y: h }, { x: -w, y: 0 }], rot, 1, 1, x, y)); },
  // 冰裂 / rock crackle: jittered lattice, each cell shrunk → walls of leather between irregular holes
  crackle(g, x0, y0, x1, y1, cell, gap, seed) {
    cell *= 1.45; gap *= 1.5;
    const r = rng(seed), nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1, P = [];
    for (let j = 0; j <= ny; j++) { P.push([]); for (let i = 0; i <= nx; i++) P[j].push({ x: x0 + i * cell + (r() - 0.5) * cell * 0.7 + (j % 2) * cell * 0.5, y: y0 + j * cell + (r() - 0.5) * cell * 0.7 }); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]];
      const tri = r() < 0.5 ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] : [[q[0], q[1], q[3]], [q[1], q[2], q[3]]];
      for (const t of (r() < 0.55 ? tri : [q])) {
        const cx = t.reduce((s, p) => s + p.x, 0) / t.length, cy = t.reduce((s, p) => s + p.y, 0) / t.length;
        const sh = t.map((p) => { const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 1, k = Math.max(0, d - gap) / d; return { x: cx + dx * k, y: cy + dy * k }; });
        pathPoly(g, sh);
      }
    }
  },
};
// stroke-cut motifs (sub-paths to be stroked as slits)
export const SL = {
  // 回紋 square meander along a line
  fret(g, x0, y, x1, s) {
    for (let x = x0; x + s <= x1 + 0.01; x += s) {
      g.moveTo(x, y + s * 0.5); g.lineTo(x, y - s * 0.5); g.lineTo(x + s * 0.75, y - s * 0.5); g.lineTo(x + s * 0.75, y + s * 0.2); g.lineTo(x + s * 0.3, y + s * 0.2); g.lineTo(x + s * 0.3, y - s * 0.15);
    }
  },
  // 青海波 scale waves: rows of concentric arcs
  scales(g, x0, y0, x1, y1, r, rings = 3) {
    for (let j = 0, y = y0; y <= y1 + r; j++, y += r * 0.5) for (let x = x0 + (j % 2) * r; x <= x1 + r; x += r * 2) for (let k = 1; k <= rings; k++) {
      const rr = (r * k) / rings - 0.3; g.moveTo(x + rr, y); g.arc(x, y, rr, 0, Math.PI, true);
    }
  },
  rays(g, cx, cy, r0, r1, n, a0 = 0, a1 = TAU) { for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / n; g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); } },
  line(g, pts) { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); },
  curve(g, pts) { const p = spline(pts, false); g.moveTo(p[0].x, p[0].y); for (const q of p) g.lineTo(q.x, q.y); },
  ring(g, x, y, r) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); },
};

// ---------- dyes ----------
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export const mix = (c, d, t) => { const a = hex(c), b = hex(d); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const rgba = (c, a) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };
export const EDGE = '#2a1308';

// ---------- plate baking (燈影濃彩: dyed translucent hide in front of a lamp) ----------
// def: { pieces, rivets: [[x, y, r]] }. A piece is cut in one of two ways:
//   new  { c: dye name | col: '#hex', poly, holes(g), slits: [[w, fn]], lines: [[w, fn, dye?]], fills: [[fn, dye]], rim, lamp }
//   old  { dye: '#hex', poly, a, tint, cut(c), ink(c), noRim }   (puppets not re-cut yet; same light, same edges)
// Each sheet is opaque in its own canvas and an opening goes through to the sheet behind it or to the lamp: drawDoll lays
// the lamp (`lit`, the outline grown a little, warm white) behind the finished puppet, so cuts glow on any backdrop and a
// hairline of light runs round every overlap.
export const DYE = { red: '#d8231a', blue: '#1553a0', green: '#0b7d4b', yellow: '#f3ae12', gold: '#eb9a10', black: '#241613', white: '#fff0cd', skin: '#fbdcaa', brown: '#8c3f16', iron: '#6fa0b4', pink: '#dc4a5e', edge: '#1c0a05', ink: '#1c0a05' };
export const LAMP = '#fff0c0';
const hsl = (c) => { const [r, g, b] = hex(c).map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l]; const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d / (1 - Math.abs(2 * l - 1)), l]; };
const unhsl = (h, s, l) => { const k = (n) => (n + h / 30) % 12, q = s * Math.min(l, 1 - l), f = (n) => Math.round(255 * (l - q * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0'); return '#' + f(0) + f(8) + f(4); };
// a dull old dye laid on again: same hue, richer
const vivid = (c) => { const [h, s, l] = hsl(c); return s < 0.1 ? c : unhsl(h, Math.min(0.92, s * 1.3 + 0.1), l > 0.72 ? Math.min(0.9, l + 0.03) : l); };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
let sheet = null, neg = null;                                      // two work canvases, reused by every bake
const work = (c, w, h) => { c = c || canvas(w, h); c.width = w; c.height = h; return c; };
export const BAKED = { plates: 0, bytes: 0, ms: 0 };              // running totals (tools/puppet-check.mjs)

export function makePlate(def, R, back = false) {
  const t0 = performance.now();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const q of def.pieces) for (const p of q.poly) { if (p.x < x0) x0 = p.x; if (p.y < y0) y0 = p.y; if (p.x > x1) x1 = p.x; if (p.y > y1) y1 = p.y; }
  const m = 2.5; x0 -= m; y0 -= m; x1 += m; y1 += m;
  const w = Math.ceil((x1 - x0) * R), h = Math.ceil((y1 - y0) * R), out = canvas(w, h);
  const setup = (c, k = R) => { const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); g.lineJoin = 'round'; g.lineCap = 'round'; return g; };
  const og = setup(out);
  const shade = (c) => (back ? mix(c, '#2a1020', 0.34) : c);      // the far side of the body sits deeper in the shade
  sheet = work(sheet, w, h); neg = work(neg, w, h);
  for (const p of def.pieces) {
    const raw = p.col || DYE[p.c] || vivid(p.dye), base = shade(raw), [, sat, lum] = hsl(raw), pale = lum > 0.78 || (lum > 0.6 && sat < 0.35), dark = lum < 0.2;
    let px0 = 1e9, py0 = 1e9, px1 = -1e9, py1 = -1e9; for (const q of p.poly) { px0 = Math.min(px0, q.x); py0 = Math.min(py0, q.y); px1 = Math.max(px1, q.x); py1 = Math.max(py1, q.y); }
    const g = setup(sheet), P = () => { g.beginPath(); pathPoly(g, p.poly); };
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.restore();
    P(); g.fillStyle = base; g.fill(); g.globalCompositeOperation = 'source-atop';
    for (const [poly, col, a] of p.tint || []) { g.beginPath(); pathPoly(g, poly); g.fillStyle = rgba(shade(vivid(col)), a ?? 0.6); g.fill(); }
    // 烘染: dye laid on wet, deep at one end, thin at the other (undyed hide is scraped thin: almost all lamp)
    const deep = mix(raw, '#3a0410', 0.62), k = pale ? 0.32 : 1, lg = g.createLinearGradient(px0, py0, px0 + (px1 - px0) * 0.35, py1);
    lg.addColorStop(0, rgba(deep, 0.5 * k)); lg.addColorStop(0.36, rgba(deep, 0.04 * k)); lg.addColorStop(0.7, rgba('#fff0b4', dark ? 0.06 : 0.26)); lg.addColorStop(1, rgba(deep, 0.36 * k));
    g.fillStyle = lg; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    texture(g, 'hide', x0, y0, x1 - x0, y1 - y0, 0.32, pale ? 0.45 : 0.8);
    g.strokeStyle = rgba(deep, 0.26 * (pale ? 0.5 : 1)); for (const lw of [6.4, 4, 2.4]) { g.lineWidth = lw; P(); g.stroke(); }     // dye pools against the edge
    // carving
    const open = () => { g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.strokeStyle = '#000'; };
    const over = () => { g.globalCompositeOperation = 'source-atop'; };
    if (p.holes || p.slits) {
      open(); if (p.holes) { g.beginPath(); p.holes(g); g.fill('evenodd'); }
      for (const [sw, fn] of p.slits || []) { g.lineWidth = sw; g.beginPath(); fn(g); g.stroke(); }
      over();
    }
    if (p.cut) p.cut({
      g,
      fill(fn) { open(); g.beginPath(); fn(g); g.fill('evenodd'); over(); g.strokeStyle = 'rgba(28,10,5,0.75)'; g.lineWidth = 0.7; g.stroke(); },
      slit(sw, fn) { open(); g.beginPath(); fn(g); g.lineWidth = Math.max(0.7, sw); g.stroke(); over(); },
      incise(sw, fn, alpha = 0.5) { over(); g.beginPath(); fn(g); g.strokeStyle = `rgba(28,10,5,${Math.min(1, alpha * 1.35)})`; g.lineWidth = sw * 1.15; g.stroke(); },
      paint(col, a, fn) { over(); g.beginPath(); fn(g); g.fillStyle = rgba(shade(vivid(col)), a); g.fill('evenodd'); },
      ink(sw, fn, col = EDGE) { g.globalCompositeOperation = 'source-over'; g.beginPath(); fn(g); g.strokeStyle = col; g.lineWidth = sw; g.stroke(); over(); },
      clip(poly, fn) { g.save(); g.beginPath(); pathPoly(g, poly); g.clip(); fn(); g.restore(); },
    });
    // the lamp spills round every opening and the rim
    const ig = neg.getContext('2d'); ig.setTransform(1, 0, 0, 1, 0, 0); ig.globalCompositeOperation = 'copy'; ig.fillStyle = '#000'; ig.fillRect(0, 0, w, h); ig.globalCompositeOperation = 'destination-out'; ig.drawImage(sheet, 0, 0);
    over(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.shadowColor = dark ? 'rgba(255,130,50,0.5)' : `rgba(255,226,140,${back ? 0.45 : 0.8})`; g.shadowBlur = 1.8 * R; g.shadowOffsetX = w + 50; g.drawImage(neg, -(w + 50), 0); g.restore();
    // knife edge, darkened by smoke and ink
    g.strokeStyle = DYE.edge; if (p.holes) { g.globalAlpha = 0.85; g.lineWidth = 0.7; g.beginPath(); p.holes(g); g.stroke(); }
    g.globalAlpha = 0.95; g.lineWidth = p.rim ?? (p.noRim ? 1 : 2.3); P(); g.stroke(); g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    for (const [lw, fn, col] of p.lines || []) { g.lineWidth = lw; g.strokeStyle = DYE[col || 'ink'] || col; g.beginPath(); fn(g); g.stroke(); }
    for (const [fn, col] of p.fills || []) { g.fillStyle = DYE[col] || col; g.beginPath(); fn(g); g.fill(); }
    if (p.ink) p.ink({ g, ink(sw, fn, col = EDGE) { g.beginPath(); fn(g); g.strokeStyle = col; g.lineWidth = sw; g.stroke(); } });
    const thin = p.a !== undefined && p.a < 0.75;                 // water, dust: a wash, not a sheet
    if (!thin) { og.globalCompositeOperation = 'destination-out'; og.fillStyle = '#000'; og.beginPath(); pathPoly(og, p.poly); og.fill(); }
    og.globalCompositeOperation = 'source-over'; og.save(); og.setTransform(1, 0, 0, 1, 0, 0); og.globalAlpha = thin ? p.a : 1; og.drawImage(sheet, 0, 0); og.restore();
  }
  for (const [x, y, r = 1.7] of def.rivets || []) rivet(og, x, y, r);
  // lit: the outline grown by a hair, warm white. Rubbed out of what lies behind the plate (→ the hairline of light), and laid
  // behind everything as the lamp. Half resolution is enough for both.
  const k = R / 2, lit = canvas(w / 2, h / 2), kg = setup(lit, k); kg.fillStyle = kg.strokeStyle = LAMP; kg.lineWidth = 1.1;
  for (const p of def.pieces) { kg.beginPath(); pathPoly(kg, p.poly); kg.fill(); kg.stroke(); }
  const bytes = (w * h + lit.width * lit.height) * 4; BAKED.plates++; BAKED.bytes += bytes; BAKED.ms += performance.now() - t0;
  return { cv: out, lit, sh: lit, x: x0, y: y0, w: w / R, h: h / R, lw: lit.width / k, lh: lit.height / k, bytes };
}
// knotted joint: a thread through a stitched eyelet
export function rivet(g, x, y, r) {
  g.fillStyle = DYE.edge; g.beginPath(); g.arc(x, y, r * 1.25, 0, TAU); g.fill();
  g.fillStyle = '#f6cf7c'; g.beginPath(); g.arc(x, y, r * 0.74, 0, TAU); g.fill();
  g.strokeStyle = DYE.edge; g.lineWidth = r * 0.34; g.beginPath(); g.moveTo(x - r * 0.5, y - r * 0.5); g.lineTo(x + r * 0.5, y + r * 0.5); g.moveTo(x + r * 0.5, y - r * 0.5); g.lineTo(x - r * 0.5, y + r * 0.5); g.stroke();
}

// ---------- shared puppet parts (faces, fists) ----------
export const pc = (poly, dye, o = {}) => ({ poly, dye, ...o });
// stylised profile: long brow line, straight or hooked nose, small lips, defined chin; the neck stub tucks into the collar
export function faceProfile(o = {}) {
  const n = o.nose || 0, j = o.jaw || 0, c = o.crown || 0;
  return spline([
    [-8, 6 + j * 0.3], [-9.4, -1], [-7.2, -8.5 - c], [-1, -11.2 - c], [5.2, -9.4 - c * 0.5], [8.2, -4.6, 1], [9.1, -3.4],
    [11.4 + n, 1.8 + n * 0.25, 1], [9.4, 3.3, 1], [10.1, 4.8], [9.2, 5.8, 1], [9.8, 6.9], [8.6 + j * 0.4, 9.4 + j * 0.3, 1], [4.6, 10.4 + j * 0.5],
    [3.4, 18, 1], [-4.6, 18, 1], [-6.4, 10],
  ]);
}
export const eyeSlit = (g, x = 5.4, y = -1.4, L = 1) => { g.moveTo(x - 2.2 * L, y + 0.25); g.quadraticCurveTo(x, y - 1.25, x + 2.4 * L, y - 0.15); g.quadraticCurveTo(x, y + 0.55, x - 2.2 * L, y + 0.25); };
export function faceCarve(c, o = {}) {
  // phoenix eye cut with a long tail line, brow, ear spiral, nostril, lip line
  c.fill((g) => eyeSlit(g, o.ex ?? 5.4, o.ey ?? -1.4, o.eL ?? 1));
  c.incise(0.55, (g) => { g.moveTo((o.ex ?? 5.4) - 2.2, (o.ey ?? -1.4) + 0.3); g.quadraticCurveTo((o.ex ?? 5.4) - 4.5, (o.ey ?? -1.4) + 0.2, (o.ex ?? 5.4) - 6, (o.ey ?? -1.4) - 1.2); }, 0.6);
  c.incise(o.browW ?? 0.8, (g) => { g.moveTo(2.2, -3.6 + (o.browDrop || 0)); g.quadraticCurveTo(5.5, -5.6, 8.6, -4.2 + (o.browTilt || 0)); }, 0.75);
  c.incise(0.45, (g) => { g.arc(-2.2, 0.8, 2.3, -1.6, 2.4); g.moveTo(-1.4, 0.4); g.arc(-2.2, 0.8, 0.9, -0.4, 3.6); }, 0.55);
  c.incise(0.4, (g) => { g.moveTo(9.4, 1.6); g.quadraticCurveTo(8.6, 2.6, 9.6, 3.0); g.moveTo(9.9, 5.6); g.lineTo(8.4, 5.9); }, 0.6);
}
export const fist = (cx, cy, r) => spline([[cx - r * 0.8, cy - r * 0.7], [cx + r * 0.5, cy - r * 0.9], [cx + r * 1.05, cy - r * 0.1], [cx + r * 0.85, cy + r * 0.8], [cx - r * 0.2, cy + r * 1.0], [cx - r * 0.95, cy + r * 0.3]]);
export const knuckleRow = (g, cx, cy, r) => { for (let i = 0; i < 3; i++) { g.moveTo(cx + r * 0.95, cy - r * 0.6 + i * r * 0.55); g.lineTo(cx + r * 0.35, cy - r * 0.55 + i * r * 0.55); } };
export const dotLine = (g, x0, y0, x1, y1, n, r) => { for (let i = 0; i <= n; i++) { const t = i / n; M.dot(g, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r); } };
// 空臉 hollow face: the face is cut away leaving only the profile line, the eye and brow as leather bridges
export function hollowFace(c, face, dye) {
  const front = spline([[1.2, -9.5], [7.4, -5.2], [9.4, 1.4], [8.4, 3.4], [8.8, 5.8], [7.6, 8.8], [3, 9.2], [1, 2]]);
  c.fill((g) => pathPoly(g, front));
  const br = mix(dye, '#3a1606', 0.45);
  c.ink(0.85, (g) => { g.moveTo(2.2, -3.8); g.quadraticCurveTo(5.4, -5.8, 8.6, -4.3); }, br);
  c.ink(0.6, (g) => { eyeSlit(g, 5.5, -1.3, 1.05); g.moveTo(3.3, -1.1); g.quadraticCurveTo(1.6, -1.2, 0.8, -2.4); }, br);
  c.ink(0.5, (g) => { g.moveTo(7.2, 6.0); g.lineTo(9.2, 5.8); }, br);
  c.ink(0.6, (g) => { g.moveTo(1.0, 2.0); g.lineTo(1.2, -9.4); }, br);
  void face;
}
