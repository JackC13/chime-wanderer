// Art-review kit (board only): one plate description, three ways to make it.
//   A 燈影濃彩 — dyed translucent hide: shaded dye, light spilling round every cut, dark knife edge
//   B 墨影剪紙 — black paper: colour exists only as gel light inside the openings
//   C 年畫彩影 — woodblock colour blocks printed on hide: slipped registration, wood grain, black key line
// A piece = { poly, c: palette key, holes(g), slits: [[w, fn]], lines: [[w, fn, key?]] }. Plates use the same bone
// frames as src/doll.js, so a finished design could move into the game without touching poses or hitboxes.
import { texture, glyph, SERIF } from '../src/lampkit.js';   // shared with the game
export { texture, glyph, SERIF };
import { spline, ellipse, pathPoly, inset, rng, mix, rgba, TAU, M } from './old/pkit.js';

export const PAL = {
  A: { red: '#d8231a', blue: '#1553a0', green: '#0b7d4b', yellow: '#f3ae12', gold: '#eb9a10', black: '#241613', white: '#fff0cd', skin: '#fbdcaa', brown: '#8c3f16', iron: '#6fa0b4', pink: '#dc4a5e', edge: '#1c0a05', ink: '#1c0a05' },
  B: { red: '#f0301c', blue: '#2b86e8', green: '#18b070', yellow: '#ffbe1e', gold: '#ffb01c', black: '#ffe9b4', white: '#fff3d2', skin: '#ffe7b8', brown: '#f08a30', iron: '#a8dcf0', pink: '#ff6a80', edge: '#120a09', ink: '#120a09' },
  C: { red: '#dc2f2a', blue: '#2f62b4', green: '#2f9c55', yellow: '#f6bd2c', gold: '#eda321', black: '#2a2226', white: '#fbefd2', skin: '#fbdcb6', brown: '#a85a2c', iron: '#8fb4c4', pink: '#e4517c', edge: '#1a1214', ink: '#1a1214' },
};
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
export { cvs };

// ---------- outline helpers ----------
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

// ---------- carving patterns (traditional 皮影 cuts). Each adds closed holes; whole motifs only, never clipped ones ----------
export const X = {
  // a row of knife nicks following the edge — the signature border of carved hide
  border(g, poly, d = 2.1, step = 3, len = 1.7, w = 0.95, sel = null) {
    for (const p of walk(inset(poly, d), step)) {
      if (sel && !sel(p)) continue; if (!inside(poly, p.x, p.y)) continue;
      const c = Math.cos(p.a), s = Math.sin(p.a), q = (u, v) => [p.x + u * c - v * s, p.y + u * s + v * c];
      g.moveTo(...q(-len / 2, 0)); g.quadraticCurveTo(...q(0, -w), ...q(len / 2, 0)); g.quadraticCurveTo(...q(0, w), ...q(-len / 2, 0));
    }
  },
  scales(g, poly, r, pad = 1.4) {       // 魚鱗甲
    const b = box(poly); let j = 0;
    for (let y = b.y0; y < b.y1; y += r * 1.12, j++) for (let x = b.x0 - r + (j % 2) * r; x < b.x1 + r; x += r * 2) {
      if (!near(poly, x, y + r * 0.45, r * 0.6 + pad)) continue;
      g.moveTo(x - r * 0.8, y); g.quadraticCurveTo(x - r * 0.66, y + r * 1.02, x, y + r * 1.02); g.quadraticCurveTo(x + r * 0.66, y + r * 1.02, x + r * 0.8, y);
      g.quadraticCurveTo(x + r * 0.42, y + r * 0.52, x, y + r * 0.52); g.quadraticCurveTo(x - r * 0.42, y + r * 0.52, x - r * 0.8, y);
    }
  },
  lattice(g, poly, s, pad = 1.2) {      // 十字錦: four-petal lozenges
    const b = box(poly); let j = 0;
    for (let y = b.y0; y < b.y1; y += s, j++) for (let x = b.x0 + (j % 2) * s; x < b.x1; x += s * 2) if (near(poly, x, y, s * 0.55 + pad)) M.lozenge(g, x, y, s * 0.5, s * 0.72);
  },
  flower(g, x, y, r, n = 6, rot = 0) {  // 雪花 / 梅花 rosette
    for (let i = 0; i < n; i++) { const a = rot + i * TAU / n, w = Math.PI / n * 0.72, q = (k, b) => [x + Math.cos(a + b) * r * k, y + Math.sin(a + b) * r * k]; g.moveTo(...q(0.34, 0)); g.quadraticCurveTo(...q(0.72, -w * 1.5), ...q(1, 0)); g.quadraticCurveTo(...q(0.72, w * 1.5), ...q(0.34, 0)); }
    g.moveTo(x + r * 0.2, y); g.arc(x, y, r * 0.2, 0, TAU);
  },
  petals(g, x, y, r0, r1, n, rot = 0) { for (let i = 0; i < n; i++) { const a = rot + i * TAU / n, w = Math.PI / n * 0.6, q = (k, b) => [x + Math.cos(a + b) * k, y + Math.sin(a + b) * k]; g.moveTo(...q(r0, 0)); g.quadraticCurveTo(...q((r0 + r1) / 2, -w * 1.7), ...q(r1, 0)); g.quadraticCurveTo(...q((r0 + r1) / 2, w * 1.7), ...q(r0, 0)); } },
  surf(g, x0, x1, y, r, rows = 2) {     // 海水: nested arcs along a hem
    for (let x = x0 + r; x <= x1 - r + 0.1; x += r * 2) for (let k = 0; k < rows; k++) { const o = r * (0.86 - k * 0.42), i = o - r * 0.22; if (i <= 0) continue; g.moveTo(x - o, y); g.arc(x, y, o, Math.PI, 0); g.lineTo(x + i, y); g.arc(x, y, i, 0, Math.PI, true); g.closePath(); }
  },
  cloud: M.cloud, dot: M.dot, lozenge: M.lozenge, ruyi: M.ruyi,
};
export function box(poly) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of poly) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); } return { x0, y0, x1, y1 }; }

// ---------- the baker ----------
// R = device px per plate unit; u = unit weight for line widths (scenery plates are drawn in css px → u ≈ 1)
export function bake(def, R, T, { back = false, u = 1 } = {}) {
  const pal = PAL[T], b = def.pieces.reduce((a, p) => { const q = box(p.poly); return { x0: Math.min(a.x0, q.x0), y0: Math.min(a.y0, q.y0), x1: Math.max(a.x1, q.x1), y1: Math.max(a.y1, q.y1) }; }, { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
  const m = 4 * u, x0 = b.x0 - m, y0 = b.y0 - m, w = b.x1 - b.x0 + 2 * m, h = b.y1 - b.y0 + 2 * m;
  const W = Math.ceil(w * R), H = Math.ceil(h * R), out = cvs(W, H), og = out.getContext('2d');
  const setup = (c) => { const g = c.getContext('2d'); g.setTransform(R, 0, 0, R, -x0 * R, -y0 * R); g.lineJoin = 'round'; g.lineCap = 'round'; return g; };
  setup(out);
  for (const p of def.pieces) {
    const key = p.c, base = p.col || pal[key], q = box(p.poly), c = cvs(W, H), g = setup(c);
    const P = () => { g.beginPath(); pathPoly(g, p.poly); };
    const cut = (extra = 0) => {
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.strokeStyle = '#000';
      if (p.holes) { g.beginPath(); p.holes(g); g.fill('evenodd'); if (extra) { g.lineWidth = extra; g.stroke(); } }
      for (const [sw, fn] of p.slits || []) { g.lineWidth = sw + extra * 0.6; g.beginPath(); fn(g); g.stroke(); }
      g.globalCompositeOperation = 'source-atop';
    };
    if (T === 'A') {
      P(); g.fillStyle = back ? mix(base, '#2a1020', 0.34) : base; g.fill(); g.globalCompositeOperation = 'source-atop';
      // 烘染: dye laid on wet, deep at one end, thin at the other
      const lg = g.createLinearGradient(q.x0, q.y0, q.x0 + (q.x1 - q.x0) * 0.35, q.y1), deep = mix(base, '#3a0410', 0.62);
      const pale = key === 'white' || key === 'skin', q0 = pale ? 0.32 : 1;   // undyed hide is scraped thin: almost all lamp
      lg.addColorStop(0, rgba(deep, 0.6 * q0)); lg.addColorStop(0.4, rgba(deep, 0.06 * q0)); lg.addColorStop(0.72, rgba('#fff0b4', key === 'black' ? 0.05 : 0.24)); lg.addColorStop(1, rgba(deep, 0.4 * q0)); g.fillStyle = lg; g.fillRect(x0, y0, w, h);
      texture(g, 'hide', x0, y0, w, h, 0.32 * u, pale ? 0.45 : 0.85);
      // dye pools against the edge
      g.strokeStyle = rgba(deep, 0.3 * (pale ? 0.5 : 1)); for (const lw of [7, 4.4, 2.6]) { g.lineWidth = lw * u; P(); g.stroke(); }
      cut();
      // lamp light spilling round each opening and the rim
      const inv = cvs(W, H), ig = inv.getContext('2d'); ig.fillStyle = '#000'; ig.fillRect(0, 0, W, H); ig.globalCompositeOperation = 'destination-out'; ig.drawImage(c, 0, 0);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.shadowColor = key === 'black' ? 'rgba(255,120,40,0.55)' : 'rgba(255,226,140,0.85)'; g.shadowBlur = 1.9 * R * u; g.shadowOffsetX = W + 50; g.drawImage(inv, -(W + 50), 0); g.restore();
      // knife edge, darkened by smoke and ink
      g.strokeStyle = pal.edge; if (p.holes) { g.globalAlpha = 0.8; g.lineWidth = 0.7 * u; g.beginPath(); p.holes(g); g.stroke(); }
      g.globalAlpha = 0.95; g.lineWidth = (p.rim ?? 2) * u; P(); g.stroke(); g.globalAlpha = 1;
    } else if (T === 'B') {
      P(); g.fillStyle = back ? '#2a1c1a' : pal.edge; g.fill(); g.globalCompositeOperation = 'source-atop'; texture(g, 'hide', x0, y0, w, h, 0.3 * u, 0.5);
      if (p.lamp) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; P(); g.fill(); g.globalCompositeOperation = 'source-atop'; } else cut(0.7 * u);
      if (!p.open) {                   // dyed tissue pasted behind the openings
        g.globalCompositeOperation = 'destination-over'; const r = Math.hypot(q.x1 - q.x0, q.y1 - q.y0) / 2, gr = g.createRadialGradient((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, 0, (q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, r);
        gr.addColorStop(0, mix(base, '#fff6c8', 0.22)); gr.addColorStop(1, back ? mix(base, '#3a1010', 0.3) : base); g.fillStyle = gr; g.globalAlpha = 0.96; P(); g.fill(); g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-atop'; g.strokeStyle = pal.edge; g.lineWidth = (p.lamp ? 2.9 : 2.2) * u; P(); g.stroke();
      }
    } else {
      g.save(); g.translate(0.55 * u, 0.45 * u); P(); g.fillStyle = back ? mix(base, '#4a3040', 0.26) : base; g.fill(); g.restore();   // colour block, slipped
      g.globalCompositeOperation = 'source-atop'; texture(g, 'wood', x0, y0, w, h, 0.36 * u, key === 'white' || key === 'skin' ? 0.25 : 0.8);
      {                                // 暈色 wash at the foot of the block, then engraved hatching cut into the key block
        const lg = g.createLinearGradient(0, q.y0, 0, q.y1), deep = mix(base, '#7a1030', 0.6); lg.addColorStop(0, rgba('#fff4d0', 0.3)); lg.addColorStop(0.45, rgba(deep, 0)); lg.addColorStop(1, rgba(deep, key === 'white' || key === 'skin' ? 0.22 : 0.55)); g.fillStyle = lg; g.fillRect(x0, y0, w, h);
        if (!p.lamp && Math.min(q.x1 - q.x0, q.y1 - q.y0) > 9 * u) { g.fillStyle = pal.edge; g.beginPath(); const len = Math.min(5, (q.x1 - q.x0) / u * 0.24) * u; for (const e of walk(p.poly, 1.55 * u)) { const cx = (q.x0 + q.x1) / 2, cy = (q.y0 + q.y1) / 2; if (e.x > cx - 0.05 * (q.x1 - q.x0) && e.y < q.y1 - 3 * u) continue; const d = Math.hypot(cx - e.x, cy - e.y) || 1, nx = (cx - e.x) / d, ny = (cy - e.y) / d * 0.4 + 0.25; g.moveTo(e.x - ny * 0.42 * u, e.y + nx * 0.42 * u); g.lineTo(e.x + nx * len, e.y + ny * len); g.lineTo(e.x + ny * 0.42 * u, e.y - nx * 0.42 * u); } g.fill(); }
      }
      if (p.c2) { g.fillStyle = pal[p.c2]; g.beginPath(); p.holes?.(g); g.fill('evenodd'); }
      else if (p.holes) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); p.holes(g); g.fill('evenodd'); }
      g.globalCompositeOperation = 'source-over'; g.strokeStyle = pal.edge;
      if (p.holes) { g.lineWidth = 0.55 * u; g.beginPath(); p.holes(g); g.stroke(); }
      for (const [sw, fn] of p.slits || []) { g.lineWidth = Math.min(0.62 * u, sw); g.beginPath(); fn(g); g.stroke(); }
      g.lineWidth = (p.rim ? p.rim * 0.5 : 1.15) * u; P(); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    for (const [lw, fn, col] of p.lines || []) { g.lineWidth = lw; g.strokeStyle = col ? (T === 'B' && col === 'ink' ? pal.ink : pal[col]) : pal.ink; g.beginPath(); fn(g); g.stroke(); }
    for (const [fn, col] of p.fills || []) { g.fillStyle = pal[col]; g.beginPath(); fn(g); g.fill(); }
    og.globalCompositeOperation = 'destination-out'; og.beginPath(); pathPoly(og, p.poly); og.fill();   // one sheet: an opening goes right through
    og.globalCompositeOperation = 'source-over'; og.save(); og.setTransform(1, 0, 0, 1, 0, 0); og.drawImage(c, 0, 0); og.restore();
  }
  for (const [x, y, r = 1.6] of def.rivets || []) {      // knotted joint: thread through a stitched eyelet
    og.fillStyle = pal.edge; og.beginPath(); og.arc(x, y, r * 1.25, 0, TAU); og.fill();
    og.fillStyle = T === 'B' ? '#ffe9b4' : '#f6cf7c'; og.beginPath(); og.arc(x, y, r * 0.72, 0, TAU); og.fill();
    og.strokeStyle = pal.edge; og.lineWidth = r * 0.34; og.beginPath(); og.moveTo(x - r * 0.5, y - r * 0.5); og.lineTo(x + r * 0.5, y + r * 0.5); og.moveTo(x + r * 0.5, y - r * 0.5); og.lineTo(x - r * 0.5, y + r * 0.5); og.stroke();
  }
  // knock: the outline grown a little. Drawn as destination-out first, it opens a hairline of light round overlapping plates
  const knock = cvs(W, H), kg = setup(knock); kg.fillStyle = kg.strokeStyle = '#000'; kg.lineWidth = (T === 'B' ? 1.9 : T === 'C' ? 0.5 : 0.7) * u;
  for (const p of def.pieces) { kg.beginPath(); pathPoly(kg, p.poly); kg.fill(); kg.stroke(); }
  return { cv: out, knock, x: x0, y: y0, w: W / R, h: H / R };
}
export const put = (g, im) => g.drawImage(im.cv, im.x, im.y, im.w, im.h);

// ---------- puppets on the game skeleton ----------
export function bones(J, S) {
  const k = 1 / S, P = (p) => ({ x: p.x * k, y: p.y * k }), chest = P(J.chest), hip = P(J.hip), head = P(J.head), sh = P(J.sh), eF = P(J.eF), hF = P(J.hF), eB = P(J.eB), hB = P(J.hB), kF = P(J.kF), kB = P(J.kB);
  const aF = { x: J.fF.x * k - 1, y: J.fF.y * k - 4 }, aB = { x: J.fB.x * k - 1, y: J.fB.y * k - 4 }, ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
  return { torso: { ...chest, a: ang(chest, hip) }, hip: { ...hip, a: 0 }, head: { ...head, a: J.ha }, uaF: { ...sh, a: ang(sh, eF) }, faF: { ...eF, a: ang(eF, hF) }, uaB: { ...sh, a: ang(sh, eB) }, faB: { ...eB, a: ang(eB, hB) },
    thF: { ...hip, a: ang(hip, kF) }, shF: { ...kF, a: ang(kF, aF) }, ftF: { ...aF, a: 0 }, thB: { ...hip, a: ang(hip, kB) }, shB: { ...kB, a: ang(kB, aB) }, ftB: { ...aB, a: 0 }, hF, hB, chest };
}
export function gripBack(J, S, along, rot = 0) {   // back hand onto a two-handed shaft (same idea as gripInto in src/doll.js)
  const a = Math.atan2(J.hF.y - J.eF.y, J.hF.x - J.eF.x) - Math.PI / 2, r = a + rot, ox = J.hF.x - along * Math.sin(r) * S, oy = J.hF.y + along * Math.cos(r) * S;
  let dx = ox - J.sh.x, dy = oy - J.sh.y, d = Math.hypot(dx, dy); const L = 25 * S, mx = 2 * L * 0.985; if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; }
  const h = Math.sqrt(Math.max(0, L * L - d * d / 4)), nx = -dy / d, ny = dx / d, s = ny >= 0 ? 1 : -1;
  J.eB.x = J.sh.x + dx / 2 + nx * h * s; J.eB.y = J.sh.y + dy / 2 + ny * h * s; J.hB.x = J.sh.x + dx; J.hB.y = J.sh.y + dy;
}
const LX = 175, LY = 285, LW = 350, LH = 310;
const layers = new Map();
export function bakePuppet(design, R, T) { const memo = new Map(); return design.map((p) => { const k = p.back ? 'b' : 'f'; let m = memo.get(p.def); if (!m) memo.set(p.def, m = {}); m[k] ||= bake(p.def, R, T, { back: !!p.back }); return { ...p, im: m[k] }; }); }
// K = device px per world unit. The finished puppet is one layer, multiplied onto the lit cloth.
export function drawPuppet(ctx, T, plates, J, S, x, gy, face, K, o = {}) {
  const key = Math.round(K * 100) + (o.id || ''); let L = layers.get(key); if (!L) { const cv = cvs(LW * K, LH * K), sm = cvs(LW * K / 5, LH * K / 5); L = { cv, g: cv.getContext('2d'), sm, sg: sm.getContext('2d') }; layers.set(key, L); }
  const g = L.g, B = bones(J, S), t = o.t || 0;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, L.cv.width, L.cv.height); g.setTransform(K * S, 0, 0, K * S, LX * K, LY * K);
  for (const p of plates) {
    const b = B[p.bone]; g.save(); g.translate(b.x, b.y); g.rotate(b.a); if (p.bone === 'head') g.scale(1.08, 1.08); if (p.at) g.translate(p.at[0], p.at[1]); if (p.hang) g.rotate(-b.a * p.hang); if (p.rot) g.rotate(p.rot); if (p.swing) g.rotate(p.swing * Math.sin(t * 2.3 + p.at?.[0]));
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = T === 'A' ? 0.9 : 1; g.drawImage(p.im.knock, p.im.x, p.im.y, p.im.w, p.im.h);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; put(g, p.im); g.restore();
  }
  if (o.over) { g.save(); o.over(g, B); g.restore(); }
  ctx.save(); ctx.translate(x, gy); ctx.scale(face, 1);
  // rods run down out of the screen from collar and wrists, behind the hide
  if (o.rods !== false) { ctx.save(); ctx.scale(S, S); ctx.lineCap = 'round'; for (const [p, dx] of [[B.torso, -20], [B.hF, 34], [B.hB, -44]]) { const gr = ctx.createLinearGradient(p.x, p.y, p.x + dx, 150); gr.addColorStop(0, 'rgba(36,14,4,0.6)'); gr.addColorStop(0.45, 'rgba(36,14,4,0.34)'); gr.addColorStop(0.8, 'rgba(36,14,4,0)'); ctx.strokeStyle = gr; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dx, o.rodY || 118); ctx.stroke(); } ctx.restore(); }
  L.sg.setTransform(1, 0, 0, 1, 0, 0); L.sg.clearRect(0, 0, L.sm.width, L.sm.height); L.sg.drawImage(L.cv, 0, 0, L.sm.width, L.sm.height);
  ctx.imageSmoothingQuality = 'high';
  // penumbra: the hide stands a finger off the cloth, so a soft second edge falls beside it
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.24; ctx.drawImage(L.sm, -LX - 2.5, -LY + 1.5, LW, LH);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = T === 'A' ? 'multiply' : 'source-over'; if (T === 'C') { ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(L.cv, -LX, -LY, LW, LH); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.6; } ctx.drawImage(L.cv, -LX, -LY, LW, LH);
  if (T === 'A') { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.22; ctx.drawImage(L.cv, -LX, -LY, LW, LH); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.5; ctx.drawImage(L.sm, -LX, -LY, LW, LH); }
  ctx.restore(); return B;
}

export { spline, ellipse, TAU };
