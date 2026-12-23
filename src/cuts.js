// Cut patterns and garment sheets shared by the re-cut puppets (src/doll.js 巡者 + gear, src/lampcast.js bosses).
// Judged at phone size: a fighter is ~88 css px tall at the 平穩 camera's closest, so 1 unit ≈ 0.66 css px. Nothing is cut
// smaller than ~2 units and a sheet carries one or two big motifs plus a sparse border of nicks.
// Bone frames: origin at the parent joint, +y along the bone, +x forward (the face looks at +x).
import { spline, ellipse, limb, band, deco, below, above, behind, pathPoly, bellShape, fist, inset, M, SL, TAU } from './pkit.js';

export const L = (p) => spline(p), O = (p) => spline(p, false), P = (pieces, rivets = []) => ({ pieces, rivets });
// dye: a name from pkit's DYE, or a '#hex'
export const pc = (c, poly, o = {}) => ({ ...(c[0] === '#' ? { col: c } : { c }), poly, ...o });
export const all = (...f) => (g) => f.forEach((q) => q(g));

export function walk(poly, step) {      // evenly spaced points with tangents
  const out = [], n = poly.length; let d = 0;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], l = Math.hypot(b.x - a.x, b.y - a.y); if (!l) continue;
    while (d < l) { const t = d / l; out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, a: Math.atan2(b.y - a.y, b.x - a.x) }); d += step; }
    d -= l;
  }
  return out;
}
export function inside(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; }
const near = (poly, x, y, r) => { for (let i = 0; i < 8; i++) { const a = i * TAU / 8; if (!inside(poly, x + Math.cos(a) * r, y + Math.sin(a) * r)) return false; } return true; };
export function box(poly) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of poly) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); } return { x0, y0, x1, y1 }; }

// ---------- carving patterns: each adds closed holes; whole motifs only, never clipped ones ----------
export const X = {
  border(g, poly, d = 2.9, step = 5.6, len = 3.6, w = 1.7, sel = null) {   // knife nicks following the edge
    for (const p of walk(inset(poly, d), step)) {
      if (sel && !sel(p)) continue; if (!near(poly, p.x, p.y, 1.9)) continue;
      const c = Math.cos(p.a), s = Math.sin(p.a), q = (u, v) => [p.x + u * c - v * s, p.y + u * s + v * c];
      g.moveTo(...q(-len / 2, 0)); g.quadraticCurveTo(...q(0, -w), ...q(len / 2, 0)); g.quadraticCurveTo(...q(0, w), ...q(-len / 2, 0));
    }
  },
  scales(g, poly, r, pad = 1.4) {       // 魚鱗甲
    const b = box(poly); let j = 0;
    for (let y = b.y0; y < b.y1; y += r * 1.18, j++) for (let x = b.x0 - r + (j % 2) * r; x < b.x1 + r; x += r * 2) {
      if (!near(poly, x, y + r * 0.45, r * 0.6 + pad)) continue;
      g.moveTo(x - r * 0.8, y); g.quadraticCurveTo(x - r * 0.66, y + r * 1.02, x, y + r * 1.02); g.quadraticCurveTo(x + r * 0.66, y + r * 1.02, x + r * 0.8, y);
      g.quadraticCurveTo(x + r * 0.42, y + r * 0.46, x, y + r * 0.46); g.quadraticCurveTo(x - r * 0.42, y + r * 0.46, x - r * 0.8, y);
    }
  },
  lattice(g, poly, s, pad = 1.2) {      // 十字錦
    const b = box(poly); let j = 0;
    for (let y = b.y0; y < b.y1; y += s, j++) for (let x = b.x0 + (j % 2) * s; x < b.x1; x += s * 2) if (near(poly, x, y, s * 0.5 + pad)) M.lozenge(g, x, y, s * 0.46, s * 0.68);
  },
  flower(g, x, y, r, n = 6, rot = 0) {  // 雪花 / 梅花
    for (let i = 0; i < n; i++) { const a = rot + i * TAU / n, w = Math.PI / n * 0.72, q = (k, b) => [x + Math.cos(a + b) * r * k, y + Math.sin(a + b) * r * k]; g.moveTo(...q(0.36, 0)); g.quadraticCurveTo(...q(0.72, -w * 1.5), ...q(1, 0)); g.quadraticCurveTo(...q(0.72, w * 1.5), ...q(0.36, 0)); }
    g.moveTo(x + r * 0.2, y); g.arc(x, y, r * 0.2, 0, TAU);
  },
  petals(g, x, y, r0, r1, n, rot = 0) { for (let i = 0; i < n; i++) { const a = rot + i * TAU / n, w = Math.PI / n * 0.6, q = (k, b) => [x + Math.cos(a + b) * k, y + Math.sin(a + b) * k]; g.moveTo(...q(r0, 0)); g.quadraticCurveTo(...q((r0 + r1) / 2, -w * 1.7), ...q(r1, 0)); g.quadraticCurveTo(...q((r0 + r1) / 2, w * 1.7), ...q(r0, 0)); } },
  surf(g, x0, x1, y, r, rows = 1) {     // 海水: arcs along a hem
    for (let x = x0 + r; x <= x1 - r + 0.1; x += r * 2) for (let k = 0; k < rows; k++) { const o = r * (0.86 - k * 0.42), i = o - r * 0.34; if (i <= 0) continue; g.moveTo(x - o, y); g.arc(x, y, o, Math.PI, 0); g.lineTo(x + i, y); g.arc(x, y, i, 0, Math.PI, true); g.closePath(); }
  },
  cloud: M.cloud, dot: M.dot, lozenge: M.lozenge, ruyi: M.ruyi, wave: M.wave,
};
export const nicks = (poly, sel, d, step) => (g) => X.border(g, poly, d, step, undefined, undefined, sel);
export const slats = (x0, x1, y0, y1, step, slope = 0) => (g) => { for (let y = y0; y <= y1; y += step) { g.moveTo(x0, y); g.lineTo(x1, y + slope); } };   // straps, wraps
export const bars = (xs, y0, y1, dx = 0) => (g) => { for (const x of xs) { g.moveTo(x, y0); g.lineTo(x + dx, y1); } };

// ---------- 空臉: only the profile, brow and eye stay as hide; the lamp is the skin ----------
const FACE = L([[-7, 8], [-9, -1], [-7, -9], [0, -12], [7.4, -9.6], [8.4, -4, 1], [12.4, 2.2, 1], [9.6, 3.6, 1], [11, 5, 1], [9.5, 6.1, 1], [10.5, 7.6], [8.4, 11.6], [3.6, 12], [3.2, 19, 1], [-5.4, 19, 1], [-6, 11]]);
export function face({ brow = 1.7, mouth = 'red', beard, cheek, tilt = 0 } = {}) {
  return pc('skin', FACE, { rim: 2.4, lines: [
    [brow, (g) => { g.moveTo(1.4, -4.8 - tilt); g.quadraticCurveTo(5, -8.2, 9.2, -6.2 + tilt); }],
    [1.15, (g) => { g.moveTo(1, -1.2); g.quadraticCurveTo(5.2, -4.4, 9.4, -1.5); g.moveTo(1, -1.2); g.lineTo(-2, -2.6); }],
    [0.7, (g) => { g.arc(-3.4, 1.4, 2.5, -2.2, 2); }],
    ...(beard ? [[1, beard]] : []),
  ], fills: [[(g) => g.ellipse(6, -1.5, 1.7, 1.35, 0, 0, TAU), 'ink'], [(g) => { g.moveTo(7.6, 6.1); g.quadraticCurveTo(9.6, 4.1, 11.2, 5.1); g.quadraticCurveTo(10.8, 7.8, 7.6, 6.1); }, mouth], ...(cheek ? [[(g) => g.ellipse(5, 4.6, 2.3, 1.6, 0.3, 0, TAU), cheek]] : [])] });
}
export const pompom = (x, y, r, c) => pc(c, deco(ellipse(x, y, r, r, 0, 40), 'scallop', r * 0.7, r * 0.22), { rim: 1.4, holes: (g) => X.dot(g, x, y, r * 0.36) });
export const ribbon = (pts, w, c, slit = 1) => { const q = O(pts), poly = band(q, (t) => w * (0.75 + 0.5 * Math.sin(t * 7)) * (1 - t * 0.35)); return pc(c, poly, { rim: 1.5, slits: slit ? [[0.8, (g) => { for (let i = 7; i < q.length - 7; i += 13) { g.moveTo(q[i].x, q[i].y); g.lineTo(q[i + 6].x, q[i + 6].y); } }]] : null }); };

// ---------- garment sheets ----------
export const RV = 2;
export const sleeve = (c, trim, pat, { n = 19, w = 1 } = {}) => {
  const s = deco(L([[-7.4 * w, -5], [0, -8.4], [8.4 * w, -4], [9.4 * w, n * 0.45], [10.2 * w, n, 1], [-9.6 * w, n + 1.4, 1], [-8.4 * w, n * 0.4]]), 'scallop', 3.4, 1, below(n - 3, 2));
  return P([pc(c, s, { holes: pat }), ...(trim ? [pc(trim, L([[-9.6 * w, n - 3.4, 1], [10 * w, n - 4.4, 1], [10.6 * w, n + 0.6, 1], [-10 * w, n + 2, 1]]), { rim: 1.5 })] : [])], [[0, 0, RV]]);
};
export const hand = (x, y, s, c = 'skin') => pc(c, fist(x, y, s), { rim: 1.9, lines: [[0.95, (g) => { for (let i = 0; i < 3; i++) { g.moveTo(x + s * 0.95, y - s * 0.55 + i * s * 0.52); g.lineTo(x + s * 0.3, y - s * 0.5 + i * s * 0.5); } }]] });
export const bracer = (c, sl, pat, hs = 6.2) => { const w = deco(L([[-6.8, 5], [6.8, 5], [5.6, 22], [-5.6, 22]]), 'saw', 3, 1.2, (p) => (p.y < 7 ? 1 : 0)); return P([pc(sl, limb(25, 5, 4.2, 5, 4.2)), hand(0.8, 27.6, hs), pc(c, w, { rim: 1.9, holes: (g) => pat(g, w) })], [[0, 0, RV]]); };
export const thigh = (c, w, pat, o = {}) => { const s = limb(30, w, w * 0.84, w, w * 0.84, { bf: 1.6, bb: 1.4 }); return P([pc(c, s, { holes: pat && ((g) => pat(g, s)), ...o })], [[0, 0, RV + 0.1]]); };
export const bootShin = (c, top, trim, pat) => {
  const s = deco(L([[-7.4, 2], [7.4, 2], [6.8, 14], [5.2, 29], [-5.2, 29], [-6.8, 14]]), 'scallop', 3.2, 1.2, above(4, 1));
  return P([pc(top, limb(20, 6.6, 6, 6.6, 6)), pc(c, s, { holes: pat || ((g) => { X.cloud(g, 0, 15.6, 3.3, 0, 1); X.lozenge(g, 0, 24, 1.3, 2.3); }) }), pc(trim, L([[-7, 2, 1], [7, 2, 1], [6.8, 6.4, 1], [-6.8, 6.4, 1]]), { rim: 1.4 })], [[0, 0, RV]]);
};
export const cloudBoot = (c, sole) => P([pc(c, L([[-5.4, -9, 1], [4, -9, 1], [4.8, -3], [10, -2.6], [15, -7, 1], [14.6, 0], [12, 3, 1], [-5.6, 3, 1]]), { holes: (g) => X.lozenge(g, 6, 0, 2.4, 1.1) }), pc(sole, L([[-6, 1.8, 1], [13, 1.8, 1], [11.6, 5.6, 1], [-5.4, 5.6, 1]]), { rim: 1.4 })]);
// a sheet that hangs from the hip over a thigh; the hem is a band of another dye
export const skirt = (c, trim, n, w, pat, surf = true) => {
  const s = L([[-8, -7], [7, -7.4], [w, 10], [w + 3.4, n, 1], [2, n + 2.4], [-w + 2, n, 1], [-w + 0.6, 10]]), h = L([[-w + 1.6, n - 7, 1], [2, n - 4.8], [w + 2, n - 7, 1], [w + 3.8, n + 0.6, 1], [2, n + 3], [-w + 1.4, n + 0.6, 1]]);
  return P([pc(c, s, { holes: pat && ((g) => pat(g, s)) }), pc(trim, h, { rim: 1.8, holes: surf ? (g) => X.surf(g, -w + 2.6, w + 3, n + 0.4, 4.4) : null })]);
};
export const bell = (x, y, s, c = 'gold') => pc(c, bellShape(x, y, s, s * 0.92), { rim: 1.5, holes: (g) => X.dot(g, x, y + s * 0.62, s * 0.15) });
export { spline, ellipse, limb, band, deco, below, above, behind, pathPoly, bellShape, fist, inset, M, SL, TAU };
