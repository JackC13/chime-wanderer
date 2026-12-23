// (C) 平塗卡通風 — flat vector cel shading: one base + one hard shadow tone per material, bold dark
// outlines per body group, tiny specular ticks. Stage repainted as flat colour bands with outlined props.
import { VIEW, W, H, GROUND, CHARS, viewMatrix } from './rig.js';
import { CONFIG } from '../src/config.js';
const CONF = CONFIG.arena;

const TAU = Math.PI * 2;
const LD = (() => { const d = Math.hypot(0.5, -0.78); return { x: 0.5 / d, y: -0.78 / d }; })();

export function primPath(ctx, q, ox = 0, oy = 0) {
  ctx.beginPath();
  if (q.k === 'circ') { ctx.arc(q.c.x + ox, q.c.y + oy, q.r, 0, TAU); return; }
  if (q.k === 'cap') {
    const ax = q.a.x + ox, ay = q.a.y + oy, bx = q.b.x + ox, by = q.b.y + oy;
    const L = Math.hypot(bx - ax, by - ay);
    if (L < Math.abs(q.r0 - q.r1) + 0.01) { ctx.arc(ax, ay, Math.max(q.r0, q.r1), 0, TAU); return; }
    const th = Math.atan2(by - ay, bx - ax), al = Math.acos((q.r0 - q.r1) / L);
    ctx.arc(bx, by, q.r1, th - al, th + al);
    ctx.arc(ax, ay, q.r0, th + al, th - al + TAU);
    ctx.closePath(); return;
  }
  ctx.moveTo(q.pts[0].x + ox, q.pts[0].y + oy);
  for (let i = 1; i < q.pts.length; i++) ctx.lineTo(q.pts[i].x + ox, q.pts[i].y + oy);
  ctx.closePath();
}
const size = (q) => (q.k === 'circ' ? q.r : q.k === 'cap' ? (q.r0 + q.r1) / 2 : (q.hw ? (q.hw[0] + q.hw[1]) / 2 : 6));

export class CelStyle {
  constructor(canvas) { this.cv = canvas; this.ctx = canvas.getContext('2d'); this.zoom = 1; this.bg = null; }
  set(o) { Object.assign(this, o); this.bg = null; }
  base() { const d = this.cv.width / W, [k, tx, ty] = viewMatrix(this.zoom); return [k * d, tx * d, ty * d, k]; }

  draw(scene) {
    const ctx = this.ctx, [K, TX, TY, k] = this.base();
    if (!this.bg) {
      this.bg = Object.assign(document.createElement('canvas'), { width: this.cv.width, height: this.cv.height });
      const g = this.bg.getContext('2d'); g.setTransform(K, 0, 0, K, TX, TY); paintStage(g, VIEW);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.bg, 0, 0);
    ctx.setTransform(K, 0, 0, K, TX, TY);
    living(ctx, scene.tAbs);
    const ol = 2.6 / k;                                    // ~2.6 css px outline at any zoom
    for (const f of scene.fighters) {
      ctx.fillStyle = 'rgba(58,26,40,0.35)'; ctx.beginPath(); ctx.ellipse(VIEW.ox + f.x, GROUND + 3, 38 * f.S, 6.5 * f.S, 0, 0, TAU); ctx.fill();
    }
    ctx.save(); ctx.translate(scene.shake, 0);
    for (const f of scene.order) this.fighter(ctx, f, ol);
    for (const sp of scene.sparks) spark(ctx, sp, ol);
    ctx.restore();
  }

  fighter(ctx, f, ol) {
    const C = CHARS[f.who], P = f.prims;
    ctx.save(); ctx.translate(VIEW.ox + f.x, GROUND); ctx.scale(f.facing, 1);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const outline = f.flash ? '#c8d4f0' : C.outline;
    for (let i = 0; i < P.length;) {
      let j = i; while (j < P.length && P[j].g === P[i].g) j++;
      for (let q = i; q < j; q++) { primPath(ctx, P[q]); ctx.lineWidth = ol * 2; ctx.strokeStyle = outline; ctx.stroke(); ctx.fillStyle = outline; ctx.fill(); }
      for (let q = i; q < j; q++) {
        const pr = P[q], r = C.ramps[pr.m], back = pr.back ? 1 : 0;
        const lit = f.flash ? '#ffffff' : r[1 + back], dark = f.flash ? '#e4ecff' : r[2 + back];
        primPath(ctx, pr); ctx.fillStyle = dark; ctx.fill();
        ctx.save(); ctx.clip();
        const sz = size(pr) * 0.55; primPath(ctx, pr, LD.x * sz, LD.y * sz); ctx.fillStyle = lit; ctx.fill();
        ctx.restore();
        if (!f.flash && pr.k === 'circ' && (pr.m === 'stone' || pr.m === 'glove' || (pr.m === 'skin' && pr.r > 9))) {
          ctx.fillStyle = r[0]; ctx.beginPath();
          ctx.ellipse(pr.c.x + LD.x * pr.r * 0.45, pr.c.y + LD.y * pr.r * 0.45, pr.r * 0.28, pr.r * 0.16, -0.6, 0, TAU); ctx.fill();
        }
      }
      i = j;
    }
    if (!f.flash) {
      const fa = f.face;
      ctx.fillStyle = C.outline; ctx.beginPath(); ctx.ellipse(fa.eye.x, fa.eye.y, 1.5 * f.S, 2.3 * f.S, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(fa.eye.x + 0.2, fa.eye.y - 1.6, 0.8, 0.8);
      if (fa.brow) { ctx.strokeStyle = C.outline; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(fa.brow[0].x, fa.brow[0].y); ctx.lineTo(fa.brow[1].x, fa.brow[1].y); ctx.stroke(); }
      if (fa.mouth) { ctx.strokeStyle = C.ramps.skin[3]; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(fa.mouth.x - 3, fa.mouth.y); ctx.lineTo(fa.mouth.x, fa.mouth.y); ctx.stroke(); }
    }
    if (f.glow > 0) {                                      // 岩伯's tell: a flat yellow burst on the fist
      const h = f.J.hF, r = (13 + 6 * f.glow) * f.S;
      ctx.globalAlpha = 0.85; star(ctx, h.x, h.y, r, r * 0.62, 8, f.glow * 0.6, '#ffe27a', C.outline, ol * 0.8); ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff8d8'; ctx.beginPath(); ctx.arc(h.x, h.y, r * 0.35, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}

function star(ctx, x, y, R, r, n, rot, fill, line, lw) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + (i / (n * 2)) * TAU, rr = i % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (line) { ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.stroke(); }
}

function spark(ctx, sp, ol) {
  const a = sp.age;
  ctx.save(); ctx.translate(VIEW.ox + sp.x, sp.y); ctx.lineJoin = 'round';
  if (sp.kind === 'hit') {
    if (a > 0.3) { ctx.restore(); return; }
    const grow = Math.min(1, a / 0.05), fade = 1 - Math.max(0, (a - 0.12) / 0.18), R = 34 * grow * (0.7 + 0.3 * fade);
    ctx.globalAlpha = Math.max(0, fade);
    for (let i = 0; i < 5; i++) {                          // speed wedges
      const an = (i - 2) * 0.32 + (sp.dir > 0 ? 0 : Math.PI), L0 = R * 0.9, L1 = R * (1.9 + (i % 2) * 0.5);
      ctx.beginPath(); ctx.moveTo(Math.cos(an - 0.06) * L0, Math.sin(an - 0.06) * L0); ctx.lineTo(Math.cos(an) * L1, Math.sin(an) * L1);
      ctx.lineTo(Math.cos(an + 0.06) * L0, Math.sin(an + 0.06) * L0); ctx.closePath();
      ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = ol * 0.7; ctx.strokeStyle = '#2a120a'; ctx.stroke();
    }
    star(ctx, 0, 0, R, R * 0.5, 7, a * 3, '#ffb03a', '#2a120a', ol);
    star(ctx, 0, 0, R * 0.62, R * 0.32, 7, a * 3 + 0.2, '#fff27a', null);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, R * 0.22, 0, TAU); ctx.fill();
  } else {
    if (a > 0.26) { ctx.restore(); return; }
    const R = 8 + a * 110, fade = 1 - a / 0.26;
    ctx.globalAlpha = fade;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const an = (i / 6) * TAU + 0.5; ctx.lineTo(Math.cos(an) * R * 0.75, Math.sin(an) * R); }
    ctx.closePath(); ctx.lineWidth = ol * 3.2; ctx.strokeStyle = '#1c2a48'; ctx.stroke(); ctx.lineWidth = ol * 1.6; ctx.strokeStyle = '#9fd8ff'; ctx.stroke();
    ctx.fillStyle = 'rgba(220,245,255,0.5)'; ctx.fill();
  }
  ctx.restore();
}

// ---------- flat 潮腳 ----------
function paintStage(g, v) {
  const ox = v.ox, oy = v.oy, Wd = v.w, horizon = oy + 300, ground = oy + GROUND, Hd = v.h;
  const L = -400, R = Wd + 400;                          // overdraw for zoomed-out edges
  const bands = [['#3d2c63', 0], ['#5e3770', 70], ['#8e4a78', 130], ['#c45a70', 185], ['#ee8460', 235], ['#ffb877', 275]];
  for (let i = 0; i < bands.length; i++) { g.fillStyle = bands[i][0]; g.fillRect(L, oy + bands[i][1] - (i ? 0 : 400), R - L, horizon - (oy + bands[i][1] - (i ? 0 : 400)) + 1); }
  // sun with flat halo rings
  const sx = ox + 650, sy = horizon - 8;
  for (const [r, c] of [[120, '#ffc787'], [84, '#ffd697'], [56, '#ffe6b4']]) { g.fillStyle = c; g.beginPath(); g.arc(sx, sy, r, Math.PI, 0); g.fill(); }
  g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(sx, sy, 40, Math.PI, 0); g.fill();
  // clouds: flat pills with a darker belly
  for (const [cx, cy, w] of [[120, 90, 150], [420, 60, 110], [760, 120, 170], [990, 74, 130], [-60, 150, 110]]) {
    const x = ox + cx, y = oy + cy;
    g.fillStyle = '#b8607e'; pill(g, x - w / 2, y - 6, w, 18);
    g.fillStyle = '#f3a3ae'; pill(g, x - w / 2, y - 12, w, 16); pill(g, x - w * 0.1, y - 24, w * 0.5, 18);
  }
  // sea: three flat bands
  for (const [y0, c] of [[0, '#7a5f9a'], [26, '#4f6aa0'], [80, '#2f5f88']]) { g.fillStyle = c; g.fillRect(L, horizon + y0, R - L, ground - horizon - y0); }
  // islands
  const island = (x, w, h, tower) => {
    g.fillStyle = '#5f4878'; g.strokeStyle = '#3d2c63'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x - w, horizon + 2); g.quadraticCurveTo(x - w * 0.4, horizon - h, x, horizon - h * 0.9);
    g.quadraticCurveTo(x + w * 0.5, horizon - h * 0.7, x + w, horizon + 2); g.closePath(); g.fill(); g.stroke();
    if (tower) { g.fillStyle = '#efe2d0'; g.fillRect(x - 3, horizon - h * 0.9 - 26, 6, 26); g.strokeRect(x - 3, horizon - h * 0.9 - 26, 6, 26);
      g.fillStyle = '#ffd25a'; g.beginPath(); g.arc(x, horizon - h * 0.9 - 30, 4.5, 0, TAU); g.fill(); g.stroke(); }
  };
  island(ox + 90, 110, 34, true); island(ox + 300, 70, 20, false); island(ox + 860, 140, 44, true); island(ox + 1150, 90, 26, true); island(ox - 220, 90, 30, true);
  g.fillStyle = '#ffd89a';
  for (let i = 0; i < 7; i++) { const y = horizon + 10 + i * 18, w = 50 + i * 16; pill(g, sx - w / 2, y, w, 4); }
  // bell frame
  const bx = ox + 480, top = oy + 150, OL = '#2a1a12';
  g.lineWidth = 3.5; g.strokeStyle = OL; g.lineJoin = 'round';
  for (const x of [bx - 130, bx + 116]) { g.fillStyle = '#7d5239'; g.fillRect(x, top, 14, ground - top); g.fillStyle = '#5a3826'; g.fillRect(x + 9, top, 5, ground - top); g.strokeRect(x, top, 14, ground - top); }
  g.fillStyle = '#5a3a28'; g.beginPath(); g.moveTo(bx - 172, top - 6); g.lineTo(bx, top - 42); g.lineTo(bx + 172, top - 6); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#9a6a48'; g.fillRect(bx - 150, top - 6, 300, 16); g.strokeRect(bx - 150, top - 6, 300, 16);
  // deck: flat planks with seams
  for (let row = 0; row * 22 < Hd - ground + 400; row++) {
    const y = ground + 4 + row * 22;
    g.fillStyle = row % 2 ? '#93603e' : '#a46d48'; g.fillRect(L, y, R - L, 22);
    g.fillStyle = '#7a4c32'; g.fillRect(L, y + 18, R - L, 4);
    for (let x = (ox % 70) - 70 + (row % 2 ? 35 : 0) - 420; x < R; x += 70) { g.fillStyle = '#5a3826'; g.fillRect(x, y, 3, 18); }
  }
  g.fillStyle = '#e0a874'; g.fillRect(L, ground, R - L, 5);
  g.fillStyle = OL; g.fillRect(L, ground + 5, R - L, 2.5);
  for (const ax of [CONF.left - 14, CONF.right + 2]) {
    g.fillStyle = '#5a3a28'; g.fillRect(ox + ax, ground - 46, 12, 50); g.strokeRect(ox + ax, ground - 46, 12, 50);
    g.fillStyle = '#f0c088'; g.fillRect(ox + ax - 2, ground - 52, 16, 7); g.strokeRect(ox + ax - 2, ground - 52, 16, 7);
  }
}
function pill(g, x, y, w, h) { const r = h / 2; g.beginPath(); g.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); g.closePath(); g.fill(); }

function living(ctx, t) {
  const v = VIEW, horizon = v.oy + 300, ground = v.oy + GROUND;
  ctx.fillStyle = '#c9d8f0';
  for (let i = 0; i < 12; i++) {
    const y = horizon + 34 + ((i * 37) % (ground - horizon - 50)), x = ((i * 173 + t * (12 + (i % 3) * 6)) % (v.w + 80)) - 40;
    pill(ctx, x, y, 16 + (i % 4) * 6, 3);
  }
  const bx = v.ox + 480, top = v.oy + 160;
  ctx.save(); ctx.translate(bx, top); ctx.rotate(Math.sin(t * 0.7) * 0.012);
  ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 14); ctx.stroke();
  const bell = () => { ctx.beginPath(); ctx.moveTo(-20, 14); ctx.quadraticCurveTo(-26, 30, -30, 70); ctx.quadraticCurveTo(-36, 92, -50, 98); ctx.lineTo(50, 98); ctx.quadraticCurveTo(36, 92, 30, 70); ctx.quadraticCurveTo(26, 30, 20, 14); ctx.closePath(); };
  bell(); ctx.fillStyle = '#9a6228'; ctx.fill();
  ctx.save(); bell(); ctx.clip(); ctx.fillStyle = '#e4a850'; ctx.fillRect(-60, 0, 66, 110); ctx.fillStyle = '#fff0b0'; ctx.fillRect(-22, 20, 5, 70); ctx.restore();
  bell(); ctx.stroke();
  ctx.fillStyle = '#6a3e18'; ctx.fillRect(-36, 80, 72, 4);
  ctx.restore();
}
