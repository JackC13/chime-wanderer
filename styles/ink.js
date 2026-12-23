// (B) 水墨剪影風 — the current silhouette look, refined: the same rig parts drawn as rough-edged brush
// shapes in two coloured inks (indigo for 巡者, sepia for 岩伯 — never flat black + glowing dots), ink
// density instead of colour for depth (back limbs are a paler wash, overlaps darken like real ink),
// dry-brush 飛白 streaks on the dark strokes, one accent per fighter. Edges "boil" at 8 fps.
import { VIEW, GROUND, W, CHARS, viewMatrix } from './rig.js';
import { CONFIG } from '../src/config.js';

const TAU = Math.PI * 2, PAPER = '#efe5cf';
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mix = (hex, a) => { const p = [239, 229, 207], c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return `rgb(${c.map((v, i) => Math.round(p[i] + (v - p[i]) * a)).join(',')})`; };
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

// rough outline of a rig primitive
function roughPts(q, R, amt) {
  const pts = [], j = (s) => 1 + (R() - 0.5) * amt * s;
  if (q.k === 'circ') {
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = q.r * j(1); pts.push({ x: q.c.x + Math.cos(a) * r, y: q.c.y + Math.sin(a) * r }); }
    return pts;
  }
  if (q.k === 'cap') {
    const dx = q.b.x - q.a.x, dy = q.b.y - q.a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const S = 6, side = (sg) => { const o = []; for (let i = 0; i <= S; i++) { const t = i / S, r = (q.r0 + (q.r1 - q.r0) * t) * j(1); o.push({ x: q.a.x + dx * t + nx * r * sg, y: q.a.y + dy * t + ny * r * sg }); } return o; };
    const capAt = (c, r, a0) => { const o = []; for (let i = 1; i < 6; i++) { const a = a0 + (i / 6) * Math.PI, rr = r * j(1); o.push({ x: c.x + Math.cos(a) * rr, y: c.y + Math.sin(a) * rr }); } return o; };
    const th = Math.atan2(uy, ux);
    return [...side(1), ...capAt(q.b, q.r1, th + Math.PI / 2 + Math.PI), ...side(-1).reverse(), ...capAt(q.a, q.r0, th + Math.PI / 2)];
  }
  const P = q.pts, sz = q.hw ? (q.hw[0] + q.hw[1]) / 2 : 6;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    for (let k = 0; k < 3; k++) { const t = k / 3; pts.push({ x: a.x + (b.x - a.x) * t + (R() - 0.5) * amt * sz * 0.6, y: a.y + (b.y - a.y) * t + (R() - 0.5) * amt * sz * 0.6 }); }
  }
  return pts;
}
function smoothPath(ctx, pts) {
  ctx.beginPath();
  const n = pts.length, mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  let m = mid(pts[n - 1], pts[0]); ctx.moveTo(m.x, m.y);
  for (let i = 0; i < n; i++) { const p = pts[i], q = mid(p, pts[(i + 1) % n]); ctx.quadraticCurveTo(p.x, p.y, q.x, q.y); }
  ctx.closePath();
}

// A brush stroke along a polyline: swelling width, ragged edge, dry-brush gaps toward the tail.
export function brush(g, line, w, color, alpha, R, dry = true) {
  const pts = [];
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / 4));
    for (let k = 0; k < n; k++) pts.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  pts.push(line[line.length - 1]);
  const N = pts.length, L = [], Rr = [];
  for (let i = 0; i < N; i++) {
    const p = pts[i], q = pts[Math.min(N - 1, i + 1)], o = pts[Math.max(0, i - 1)];
    const dx = q.x - o.x, dy = q.y - o.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, t = i / (N - 1);
    const hw = (w / 2) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95))) * (0.9 + R() * 0.2);
    L.push({ x: p.x + nx * hw, y: p.y + ny * hw }); Rr.push({ x: p.x - nx * hw, y: p.y - ny * hw });
  }
  g.fillStyle = rgba(color, alpha); g.beginPath(); g.moveTo(L[0].x, L[0].y);
  for (const p of L) g.lineTo(p.x, p.y); for (let i = N - 1; i >= 0; i--) g.lineTo(Rr[i].x, Rr[i].y); g.closePath(); g.fill();
  if (dry && w > 5) {                                     // 飛白: paper showing through near the tail
    g.strokeStyle = rgba(PAPER, 0.55); g.lineWidth = Math.max(0.6, w * 0.06);
    for (let s = 0; s < 3; s++) {
      const off = (R() - 0.5) * 0.7, i0 = Math.floor(N * (0.45 + R() * 0.2));
      g.beginPath();
      for (let i = i0; i < N; i++) { const a = L[i], b = Rr[i], t = 0.5 + off; g.lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t); }
      g.stroke();
    }
  }
}

export class InkStyle {
  constructor(canvas) { this.cv = canvas; this.ctx = canvas.getContext('2d'); this.zoom = 1; this.bg = null; }
  set(o) { Object.assign(this, o); this.bg = null; }
  base() { const d = this.cv.width / W, [k, tx, ty] = viewMatrix(this.zoom); return [k * d, tx * d, ty * d, k]; }

  draw(scene) {
    const ctx = this.ctx, [K, TX, TY, k] = this.base();
    if (!this.bg) {
      this.bg = Object.assign(document.createElement('canvas'), { width: this.cv.width, height: this.cv.height });
      const g = this.bg.getContext('2d');
      g.fillStyle = PAPER; g.fillRect(0, 0, this.bg.width, this.bg.height);
      g.setTransform(K, 0, 0, K, TX, TY); paintStage(g, VIEW);
      paperGrain(g, this.bg.width, this.bg.height);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.bg, 0, 0);
    ctx.setTransform(K, 0, 0, K, TX, TY);
    const boil = Math.floor(scene.tAbs * 8);
    living(ctx, scene.tAbs, boil);
    for (const f of scene.fighters) {
      const x = VIEW.ox + f.x, g = ctx.createRadialGradient(x, GROUND + 2, 4, x, GROUND + 2, 44 * f.S);
      g.addColorStop(0, 'rgba(40,40,50,0.3)'); g.addColorStop(1, 'rgba(40,40,50,0)');
      ctx.fillStyle = g; ctx.save(); ctx.translate(x, GROUND + 2); ctx.scale(1, 0.16); ctx.translate(-x, -GROUND - 2);
      ctx.beginPath(); ctx.arc(x, GROUND + 2, 44 * f.S, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.translate(scene.shake, 0);
    for (const f of scene.order) this.fighter(ctx, f, boil, k);
    for (const sp of scene.sparks) spark(ctx, sp, boil);
    ctx.restore();
  }

  fighter(ctx, f, boil, k) {
    const C = CHARS[f.who], ink = C.ink.ink, acc = C.ink.accent;
    ctx.save(); ctx.translate(VIEW.ox + f.x, GROUND); ctx.scale(f.facing, 1);
    f.prims.forEach((q, i) => {
      const R = rng(i * 7919 + boil * 104729 + (f.who === 'boss' ? 3 : 0)), tone = C.ink.tone[q.m];
      const pts = roughPts(q, R, 0.16);
      smoothPath(ctx, pts);
      if (f.flash) { ctx.fillStyle = PAPER; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = rgba(ink, 0.9); ctx.stroke(); return; }
      if (tone === -1) { ctx.fillStyle = rgba(acc, 0.95); ctx.fill(); return; }
      if (tone === -2) { ctx.fillStyle = PAPER; ctx.fill(); ctx.lineWidth = 0.9; ctx.strokeStyle = rgba(ink, 0.75); ctx.stroke(); return; }
      const a = tone * (q.back ? 0.55 : 1);
      ctx.fillStyle = mix(ink, a); ctx.fill();                                // solid ink-on-paper tone: overlaps don't blotch
      if (tone < 0.45) { ctx.lineWidth = 1.1 / Math.max(0.6, k); ctx.strokeStyle = rgba(ink, q.back ? 0.35 : 0.7); ctx.stroke(); }
      if (q.k === 'cap' && tone >= 0.6 && !q.back) {                         // 飛白 along the limb
        const dx = q.b.x - q.a.x, dy = q.b.y - q.a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, r = (q.r0 + q.r1) / 2;
        ctx.strokeStyle = rgba(PAPER, 0.45); ctx.lineWidth = 0.7;
        for (const o of [-0.35, 0.3]) {
          const t0 = 0.35 + R() * 0.2; ctx.beginPath();
          ctx.moveTo(q.a.x + dx * t0 + nx * r * o, q.a.y + dy * t0 + ny * r * o); ctx.lineTo(q.a.x + dx * 0.95 + nx * r * o * 1.1, q.a.y + dy * 0.95 + ny * r * o * 1.1); ctx.stroke();
        }
      }
    });
    if (!f.flash) {
      const fa = f.face;
      ctx.fillStyle = rgba(ink, 0.95); ctx.beginPath(); ctx.ellipse(fa.eye.x, fa.eye.y, 1.4 * f.S, 2 * f.S, 0, 0, TAU); ctx.fill();
      if (fa.brow) brush(ctx, fa.brow, 2.4, ink, 0.9, rng(boil), false);
      if (f.who === 'boss') { ctx.strokeStyle = rgba(ink, 0.5); ctx.lineWidth = 0.6; for (let i = 0; i < 3; i++) { const e = f.face.eye; ctx.beginPath(); ctx.moveTo(e.x - 1 + i * 2, e.y - 8); ctx.lineTo(e.x - 3 + i * 3, e.y - 22); ctx.stroke(); } }
    }
    if (f.glow > 0) {                                     // tell: a vermilion seal-dab on the fist
      const h = f.J.hF, r = (10 + 5 * f.glow) * f.S;
      smoothPath(ctx, roughPts({ k: 'circ', c: h, r }, rng(boil + 5), 0.25)); ctx.fillStyle = rgba('#c8432a', 0.35 + 0.4 * f.glow); ctx.fill();
    }
    ctx.restore();
  }
}

function spark(ctx, sp, boil) {
  const a = sp.age, R = rng(Math.floor(sp.x) * 31 + (sp.kind === 'hit' ? 1 : 2));
  ctx.save(); ctx.translate(VIEW.ox + sp.x, sp.y);
  if (sp.kind === 'hit') {
    if (a > 0.36) { ctx.restore(); return; }
    const grow = Math.min(1, a / 0.06), fade = 1 - Math.max(0, (a - 0.16) / 0.2);
    // vermilion slash across the impact
    const len = 70 * grow, line = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; line.push({ x: (-0.5 + t) * len * 0.9 * sp.dir, y: (0.5 - t) * len * 0.5 + Math.sin(t * Math.PI) * -8 }); }
    brush(ctx, line, 11, '#c8432a', 0.9 * fade, rng(boil), true);
    // ink splatter flung along the hit
    for (let i = 0; i < 11; i++) {
      const an = (R() - 0.5) * 1.8 + (sp.dir > 0 ? 0 : Math.PI), d = (12 + R() * 40) * (0.3 + grow * 0.9 + a * 2), r = 1 + R() * 4 * (1 - a * 1.5);
      if (r <= 0.2) continue;
      ctx.fillStyle = rgba('#1f2430', 0.85 * fade); ctx.beginPath(); ctx.arc(Math.cos(an) * d, Math.sin(an) * d * 0.7, r, 0, TAU); ctx.fill();
    }
  } else {
    if (a > 0.32) { ctx.restore(); return; }
    // 圓相: a single open brush circle
    const sweep = Math.min(1, a / 0.12) * 5.4, r = 18 + a * 40, line = [];
    for (let i = 0; i <= 18; i++) { const t = -1.9 + (i / 18) * sweep; line.push({ x: Math.cos(t) * r * 0.8, y: Math.sin(t) * r }); }
    brush(ctx, line, 6, '#3b4a6a', 0.75 * (1 - a / 0.32), rng(boil + 9), true);
  }
  ctx.restore();
}

// ---------- 潮腳 in ink ----------
function paintStage(g, v) {
  const R = rng(42), ox = v.ox, oy = v.oy, horizon = oy + 300, ground = oy + GROUND, X0 = -400, X1 = v.w + 400;
  let gr = g.createLinearGradient(0, oy - 200, 0, horizon);
  gr.addColorStop(0, 'rgba(48,58,92,0.30)'); gr.addColorStop(0.55, 'rgba(120,90,110,0.08)'); gr.addColorStop(1, 'rgba(214,140,80,0.22)');
  g.fillStyle = gr; g.fillRect(X0, oy - 400, X1 - X0, horizon - oy + 400);
  // vermilion sun, a slightly ragged disc
  const sx = ox + 650, sy = horizon - 46;
  smoothPath(g, roughPts({ k: 'circ', c: { x: sx, y: sy }, r: 38 }, R, 0.06)); g.fillStyle = rgba('#c8432a', 0.88); g.fill();
  // a few dry cloud strokes
  for (const [cx, cy, w] of [[120, 90, 170], [430, 62, 120], [780, 120, 200], [1000, 70, 140]]) brush(g, [{ x: ox + cx - w / 2, y: oy + cy }, { x: ox + cx + w / 2, y: oy + cy - 6 }], 7, '#5a4a6a', 0.18, R, true);
  // far islands: two wash layers fading into mist at the waterline
  const hill = (x, w, h, a, tower) => {
    g.fillStyle = rgba('#2a3450', a); g.beginPath(); g.moveTo(x - w, horizon + 4);
    g.quadraticCurveTo(x - w * 0.45, horizon - h * 1.1, x - w * 0.05, horizon - h); g.quadraticCurveTo(x + w * 0.2, horizon - h * 1.15, x + w * 0.4, horizon - h * 0.7);
    g.quadraticCurveTo(x + w * 0.7, horizon - h * 0.4, x + w, horizon + 4); g.closePath(); g.fill();
    brush(g, [{ x: x - w * 0.6, y: horizon - h * 0.55 }, { x: x - w * 0.05, y: horizon - h }, { x: x + w * 0.4, y: horizon - h * 0.72 }], 3, '#2a3450', a * 1.6, R, true);
    if (tower) { brush(g, [{ x: x, y: horizon - h - 26 }, { x: x, y: horizon - h + 2 }], 4, '#2a3450', 0.8, R, false); g.fillStyle = rgba('#c8432a', 0.9); g.beginPath(); g.arc(x, horizon - h - 30, 3.2, 0, TAU); g.fill(); }
  };
  hill(ox - 220, 120, 40, 0.12); hill(ox + 1150, 120, 36, 0.12, true); hill(ox + 300, 90, 26, 0.14);
  hill(ox + 90, 130, 46, 0.22, true); hill(ox + 860, 160, 58, 0.24, true);
  gr = g.createLinearGradient(0, horizon - 30, 0, horizon + 10);
  gr.addColorStop(0, 'rgba(239,229,207,0)'); gr.addColorStop(1, 'rgba(239,229,207,0.95)');
  g.fillStyle = gr; g.fillRect(X0, horizon - 30, X1 - X0, 40);
  // sea: pale horizontal strokes, denser toward the pier
  for (let i = 0; i < 46; i++) {
    const y = horizon + 8 + Math.pow(R(), 0.7) * (ground - horizon - 16), x = X0 + R() * (X1 - X0), w = 30 + R() * 110 * (0.4 + (y - horizon) / 160);
    brush(g, [{ x, y }, { x: x + w, y: y + (R() - 0.5) * 2 }], 2 + R() * 3, '#2a3a5a', 0.1 + R() * 0.14, R, false);
  }
  g.fillStyle = rgba('#c8432a', 0.1);
  for (let i = 0; i < 8; i++) { const y = horizon + 10 + i * 15, w = 40 + i * 12; g.fillRect(sx - w / 2, y, w, 2.5); }
  // bell frame: three heavy strokes + a roof
  const bx = ox + 480, top = oy + 150;
  for (const x of [bx - 123, bx + 123]) brush(g, [{ x, y: top - 4 }, { x: x + (R() - 0.5) * 3, y: ground + 6 }], 15, '#2a2420', 0.88, R, true);
  brush(g, [{ x: bx - 158, y: top + 2 }, { x: bx + 160, y: top - 1 }], 15, '#2a2420', 0.92, R, true);
  brush(g, [{ x: bx - 182, y: top - 4 }, { x: bx, y: top - 42 }], 10, '#2a2420', 0.85, R, true);
  brush(g, [{ x: bx, y: top - 42 }, { x: bx + 184, y: top - 2 }], 10, '#2a2420', 0.85, R, true);
  // pier: a thick ground stroke, ochre wash, plank strokes
  g.fillStyle = rgba('#8a5a30', 0.22); g.fillRect(X0, ground, X1 - X0, 400);
  for (let row = 0; row < 9; row++) { const y = ground + 18 + row * 22; for (let x = X0; x < X1; x += 160 + R() * 80) brush(g, [{ x, y }, { x: x + 120 + R() * 80, y: y + (R() - 0.5) * 2 }], 2.5, '#3a2a1e', 0.35, R, true); }
  brush(g, [{ x: X0, y: ground + 2 }, { x: X1, y: ground + 3 }], 9, '#2a2420', 0.9, R, true);
  for (const ax of [CONFIG.arena.left - 8, CONFIG.arena.right + 8]) brush(g, [{ x: ox + ax, y: ground - 50 }, { x: ox + ax, y: ground + 4 }], 11, '#2a2420', 0.85, R, true);
}
function paperGrain(g, w, h) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  const R = rng(7);
  for (let i = 0; i < (w * h) / 220; i++) { g.fillStyle = R() < 0.5 ? 'rgba(90,70,40,0.06)' : 'rgba(255,255,245,0.08)'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1); }
  for (let i = 0; i < 90; i++) { g.strokeStyle = 'rgba(120,96,60,0.07)'; g.lineWidth = 1; const x = R() * w, y = R() * h, a = R() * TAU, L = 8 + R() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + 4, y + Math.sin(a) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.4, w / 2, h / 2, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'rgba(80,60,30,0)'); vg.addColorStop(1, 'rgba(80,60,30,0.16)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
}

function living(ctx, t, boil) {
  const v = VIEW, horizon = v.oy + 300, ground = v.oy + GROUND, R = rng(boil);
  for (let i = 0; i < 6; i++) {
    const y = horizon + 30 + ((i * 41) % (ground - horizon - 50)), x = ((i * 211 + t * (10 + (i % 3) * 5)) % (v.w + 120)) - 60;
    brush(ctx, [{ x, y }, { x: x + 40 + (i % 3) * 14, y }], 2.2, '#2a3a5a', 0.22, R, false);
  }
  const bx = v.ox + 480, top = v.oy + 160;
  ctx.save(); ctx.translate(bx, top); ctx.rotate(Math.sin(t * 0.7) * 0.012);
  const shape = () => { ctx.beginPath(); ctx.moveTo(-20, 14); ctx.quadraticCurveTo(-26, 30, -30, 70); ctx.quadraticCurveTo(-36, 92, -50, 98); ctx.lineTo(50, 98); ctx.quadraticCurveTo(36, 92, 30, 70); ctx.quadraticCurveTo(26, 30, 20, 14); ctx.closePath(); };
  shape(); ctx.fillStyle = rgba('#7a5a2a', 0.28); ctx.fill();
  ctx.save(); shape(); ctx.clip(); ctx.fillStyle = rgba('#4a6a5a', 0.25); ctx.fillRect(10, 0, 50, 110); ctx.restore();
  brush(ctx, [{ x: -20, y: 14 }, { x: -28, y: 50 }, { x: -32, y: 80 }, { x: -50, y: 98 }], 5, '#2a2420', 0.85, R, true);
  brush(ctx, [{ x: 20, y: 14 }, { x: 28, y: 50 }, { x: 32, y: 80 }, { x: 50, y: 98 }], 5, '#2a2420', 0.85, R, true);
  brush(ctx, [{ x: -54, y: 98 }, { x: 54, y: 97 }], 6, '#2a2420', 0.9, R, true);
  brush(ctx, [{ x: -22, y: 12 }, { x: 22, y: 12 }], 5, '#2a2420', 0.9, R, false);
  brush(ctx, [{ x: 0, y: -2 }, { x: 0, y: 13 }], 4, '#2a2420', 0.9, R, false);
  brush(ctx, [{ x: -32, y: 82 }, { x: 32, y: 82 }], 2, '#2a2420', 0.6, R, false);
  ctx.restore();
}
