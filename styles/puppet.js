// (E) 剪紙皮影 — paper-cut shadow puppets pressed against a lamp-lit paper screen. Every limb is a separate rigid
// plate of translucent coloured paper (multiply blend, so overlaps deepen), with a dark cut edge, punched
// light-holes, brass rivets at the joints and thin control rods running down out of frame. The stage is
// layered translucent cut paper on a glowing screen; hits are paper bursts and a lamp flare.
import { VIEW, W, H, GROUND, viewMatrix, primSize, star } from './rig2.js';
import { CONFIG } from '../src/config.js';
const CONF = CONFIG.arena, TAU = Math.PI * 2;
const EDGE = '#3a1e10', HOLE = '#fff1c8';

export class PuppetStyle {
  constructor(canvas) { this.cv = canvas; this.ctx = canvas.getContext('2d'); this.zoom = 1; this.bg = null; }
  set(o) { Object.assign(this, o); this.bg = null; }
  base() { const d = this.cv.width / W, [k, tx, ty] = viewMatrix(this.zoom); return [k * d, tx * d, ty * d, k]; }

  draw(scene) {
    const ctx = this.ctx, [K, TX, TY, k] = this.base();
    if (!this.bg) {
      this.bg = Object.assign(document.createElement('canvas'), { width: this.cv.width, height: this.cv.height });
      const g = this.bg.getContext('2d'); g.setTransform(K, 0, 0, K, TX, TY); paintScreen(g);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.bg, 0, 0);
    ctx.setTransform(K, 0, 0, K, TX, TY);
    // lamp flicker + flare on impacts (the light behind the screen surges)
    let flare = 0.04 * Math.sin(scene.tAbs * 9) + 0.03 * Math.sin(scene.tAbs * 23);
    for (const sp of scene.sparks) if (sp.kind === 'hit') flare += Math.max(0, 0.5 - sp.age * 2.2);
    if (flare > 0) {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(VIEW.ox + 480, VIEW.oy + 300, 20, VIEW.ox + 480, VIEW.oy + 300, 520);
      g.addColorStop(0, `rgba(255,220,150,${Math.min(0.6, flare)})`); g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g; ctx.fillRect(VIEW.ox - 200, VIEW.oy - 200, 1400, 900); ctx.globalCompositeOperation = 'source-over';
    }
    living(ctx, scene.tAbs);
    ctx.save(); ctx.translate(scene.shake * 0.6, 0);
    for (const f of scene.order) this.fighter(ctx, f, scene.tAbs);
    for (const sp of scene.sparks) spark(ctx, sp);
    ctx.restore();
    frame(ctx);
  }

  fighter(ctx, f, tAbs) {
    const P = f.prims, pal = f.pal, J = f.J, S = f.S;
    ctx.save(); ctx.translate(VIEW.ox + f.x, GROUND); ctx.scale(f.facing, 1);
    ctx.lineJoin = 'miter'; ctx.lineCap = 'round';
    // control rods (behind the puppet): main rod to the neck, one to each hand
    ctx.strokeStyle = 'rgba(40,20,10,0.75)'; ctx.lineWidth = 1.6;
    for (const [p, dx] of [[J.chest, -10], [J.hF, 30], [J.hB, -40]]) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dx, 140); ctx.stroke(); }
    if (f.glow > 0) {                                   // a lamp pushed up behind the fist
      const h = J.hF, R = (34 + 14 * f.glow) * S;
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, R);
      g.addColorStop(0, `rgba(255,250,220,${0.9 * f.glow})`); g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, h.y, R, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    // lamp light shining through the puppet: a pale backing so the coloured paper reads on any scenery
    ctx.fillStyle = f.flash ? '#ffffff' : '#fff1d2'; ctx.beginPath(); for (const q of P) plate(ctx, q); ctx.fill();
    for (const q of P) {
      const tones = pal[q.m];
      // translucent paper: multiply over the lit screen; flash = light bleaches through
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = f.flash ? 0.25 : q.back ? 0.9 : 0.8;
      ctx.fillStyle = q.back ? tones[1] : tones[0];
      ctx.beginPath(); plate(ctx, q); ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = f.flash ? 0.4 : 1;
      ctx.strokeStyle = EDGE; ctx.lineWidth = 1.3; ctx.stroke();
      if (!f.flash) holes(ctx, q);
      ctx.globalAlpha = 1;
    }
    // profile features cut into the head plate (eye slit) + rivets at the joints
    if (!f.flash) {
      const e = f.face.eye, hero = f.who === 'hero';
      ctx.fillStyle = HOLE; ctx.beginPath(); ctx.ellipse(e.x, e.y, 2.8 * S, 1.1 * S, hero ? -0.15 : 0.1, 0, TAU); ctx.fill();
      ctx.strokeStyle = EDGE; ctx.lineWidth = 0.9; ctx.stroke();
      for (const p of [J.sh, J.eF, J.eB, J.hip, J.kF, J.kB]) {
        ctx.fillStyle = '#c89a4a'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.4 * S, 0, TAU); ctx.fill();
        ctx.strokeStyle = EDGE; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(p.x - 0.6, p.y - 0.6, 0.8 * S, 0, TAU); ctx.fill();
      }
    }
    if (f.glow > 0) {                                   // red cut-paper sunburst on the fist
      const h = J.hF, r = (14 + 8 * f.glow) * S;
      ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#ff7a4a';
      star(ctx, h.x, h.y, r, r * 0.45, 10, tAbs * 1.5); ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = EDGE; ctx.lineWidth = 1.2; ctx.stroke();
    }
    ctx.restore();
  }
}

// capsules become lozenge plates (pointed where they overlap the next joint), circles stay discs
function plate(ctx, q) {
  if (q.k === 'circ') { ctx.moveTo(q.c.x + q.r, q.c.y); ctx.arc(q.c.x, q.c.y, q.r, 0, TAU); return; }
  if (q.k === 'poly') { ctx.moveTo(q.pts[0].x, q.pts[0].y); for (let i = 1; i < q.pts.length; i++) ctx.lineTo(q.pts[i].x, q.pts[i].y); ctx.closePath(); return; }
  const dx = q.b.x - q.a.x, dy = q.b.y - q.a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const a = q.a, b = q.b, r0 = q.r0, r1 = q.r1;
  ctx.moveTo(a.x - ux * r0 * 0.9, a.y - uy * r0 * 0.9);
  ctx.lineTo(a.x + nx * r0, a.y + ny * r0); ctx.lineTo(b.x + nx * r1, b.y + ny * r1);
  ctx.lineTo(b.x + ux * r1 * 0.9, b.y + uy * r1 * 0.9);
  ctx.lineTo(b.x - nx * r1, b.y - ny * r1); ctx.lineTo(a.x - nx * r0, a.y - ny * r0); ctx.closePath();
}

// punched decoration: a dotted line down long plates, a small diamond lattice on big ones
function holes(ctx, q) {
  ctx.fillStyle = HOLE;
  if (q.k === 'cap') {
    const L = Math.hypot(q.b.x - q.a.x, q.b.y - q.a.y), n = Math.floor(L / 7), r = Math.min(q.r0, q.r1);
    if (r < 4 || n < 2) return;
    for (let i = 1; i < n; i++) { const t = i / n; ctx.beginPath(); ctx.arc(q.a.x + (q.b.x - q.a.x) * t, q.a.y + (q.b.y - q.a.y) * t, 0.9, 0, TAU); ctx.fill(); }
  } else if (q.k === 'poly' && q.sz >= 8) {
    const c = q.pts.reduce((s, p) => ({ x: s.x + p.x / q.pts.length, y: s.y + p.y / q.pts.length }), { x: 0, y: 0 });
    for (const [dx, dy] of [[0, -6], [0, 0], [0, 6], [-4, -3], [4, -3], [-4, 3], [4, 3]]) {
      const x = c.x + dx, y = c.y + dy; ctx.beginPath(); ctx.moveTo(x, y - 1.8); ctx.lineTo(x + 1.2, y); ctx.lineTo(x, y + 1.8); ctx.lineTo(x - 1.2, y); ctx.closePath(); ctx.fill();
    }
  } else if (q.k === 'circ' && q.r >= 9) {
    for (let i = 0; i < 6; i++) { const an = i * TAU / 6; ctx.beginPath(); ctx.arc(q.c.x + Math.cos(an) * q.r * 0.55, q.c.y + Math.sin(an) * q.r * 0.55, 0.8, 0, TAU); ctx.fill(); }
  }
}

function spark(ctx, sp) {
  const a = sp.age, x = VIEW.ox + sp.x, y = sp.y;
  if (a > 0.34) return;
  ctx.save();
  if (sp.kind === 'hit') {
    const k = Math.min(1, a / 0.05), R = 30 * k;
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#ff6a3a';
    star(ctx, x, y, R, R * 0.42, 12, a * 2); ctx.fill();
    ctx.fillStyle = '#ffd04a'; star(ctx, x, y, R * 0.6, R * 0.3, 12, a * 2 + 0.2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = EDGE; ctx.lineWidth = 1.2; star(ctx, x, y, R, R * 0.42, 12, a * 2); ctx.stroke();
    // paper confetti strips
    for (let i = 0; i < 8; i++) {
      const an = (sp.dir > 0 ? 0 : Math.PI) + (i - 3.5) * 0.4, d = 20 + a * 300, px = x + Math.cos(an) * d, py = y + Math.sin(an) * d + a * a * 600;
      ctx.save(); ctx.translate(px, py); ctx.rotate(a * 12 + i); ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = ['#ff6a3a', '#ffd04a', '#5aa0d8'][i % 3]; ctx.fillRect(-4, -1.5, 8, 3); ctx.restore();
    }
  } else {
    const R = 10 + a * 110;
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 1 - a / 0.34; ctx.fillStyle = '#6ab8e8';
    ctx.beginPath(); for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; ctx.lineTo(x + Math.cos(an) * R * 0.7, y + Math.sin(an) * R); } ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = EDGE; ctx.lineWidth = 1.2; ctx.stroke();
  }
  ctx.restore();
}

// ---------- the lit paper screen + cut-paper 潮腳 ----------
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function cutPaper(g, col, alpha, pathFn) {
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha; g.fillStyle = col; g.beginPath(); pathFn(); g.fill();
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.strokeStyle = EDGE; g.lineWidth = 1.2; g.stroke();
}
function paintScreen(g) {
  const v = VIEW, ox = v.ox, oy = v.oy, L = -400, R = v.w + 400, horizon = oy + 300, ground = oy + GROUND;
  g.fillStyle = '#e8b878'; g.fillRect(L, oy - 400, R - L, v.h + 800);
  const lamp = g.createRadialGradient(ox + 520, oy + 250, 30, ox + 520, oy + 250, 640);
  lamp.addColorStop(0, '#fff6dc'); lamp.addColorStop(0.45, '#f8d8a0'); lamp.addColorStop(1, '#b87a48');
  g.fillStyle = lamp; g.fillRect(L, oy - 400, R - L, v.h + 800);
  seed = 7; g.strokeStyle = 'rgba(120,70,30,0.08)'; g.lineWidth = 0.8;   // paper fibres
  for (let i = 0; i < 700; i++) { const x = L + rnd() * (R - L), y = oy - 60 + rnd() * (v.h + 120), a = rnd() * TAU, l = 4 + rnd() * 10; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  // sun: red paper disc with cut rays
  const sx = ox + 650, sy = horizon - 30;
  cutPaper(g, '#ff8a5a', 0.75, () => { star(g, sx, sy, 62, 46, 16, 0); });
  cutPaper(g, '#ff5a3a', 0.6, () => { g.arc(sx, sy, 36, 0, TAU); });
  g.fillStyle = HOLE; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.arc(sx + Math.cos(a) * 22, sy + Math.sin(a) * 22, 3, 0, TAU); g.fill(); }
  // clouds: pale violet paper with cut swirl
  for (const [cx, cy, w] of [[130, 100, 150], [430, 64, 110], [790, 124, 160], [1000, 80, 120], [-60, 150, 110]]) {
    const x = ox + cx, y = oy + cy;
    cutPaper(g, '#c8a0d8', 0.6, () => { g.ellipse(x, y, w / 2, 13, 0, 0, TAU); g.moveTo(x + w * 0.1 + 18, y - 8); g.arc(x + w * 0.1, y - 8, 18, 0, TAU); g.moveTo(x - w * 0.2 + 14, y - 5); g.arc(x - w * 0.2, y - 5, 14, 0, TAU); });
    g.strokeStyle = HOLE; g.lineWidth = 2; g.beginPath(); g.arc(x + w * 0.1, y - 6, 7, 0.4, TAU - 0.8); g.stroke();
  }
  // islands + towers
  for (const [x, w, h] of [[90, 110, 34], [300, 70, 20], [860, 140, 44], [1150, 90, 26], [-220, 90, 30]]) {
    cutPaper(g, '#8a6aa8', 0.7, () => { g.moveTo(ox + x - w, horizon + 4); g.quadraticCurveTo(ox + x - w * 0.4, horizon - h, ox + x, horizon - h * 0.9); g.quadraticCurveTo(ox + x + w * 0.5, horizon - h * 0.7, ox + x + w, horizon + 4); g.closePath(); });
  }
  // sea: three overlapping strips of blue paper with scalloped tops
  [['#9ab8e0', 0], ['#7aa0d8', 40], ['#5a88c8', 96]].forEach(([c, y0]) => {
    cutPaper(g, c, 0.62, () => {
      const y = horizon + y0; g.moveTo(L, ground + 4); g.lineTo(L, y);
      for (let x = L; x < R; x += 36) g.quadraticCurveTo(x + 18, y - 9, x + 36, y);
      g.lineTo(R, ground + 4); g.closePath();
    });
  });
  // bell frame: dark paper with a cut diamond band
  const bx = ox + 480, top = oy + 150;
  for (const x of [bx - 130, bx + 116]) cutPaper(g, '#6a3a20', 0.9, () => g.rect(x, top, 14, ground - top));
  cutPaper(g, '#5a2e18', 0.9, () => { g.moveTo(bx - 172, top - 6); g.lineTo(bx, top - 42); g.lineTo(bx + 172, top - 6); g.closePath(); });
  cutPaper(g, '#7a4426', 0.9, () => g.rect(bx - 150, top - 6, 300, 16));
  g.fillStyle = HOLE; for (let x = bx - 140; x < bx + 140; x += 14) { g.beginPath(); g.moveTo(x, top + 2); g.lineTo(x + 4, top - 2); g.lineTo(x + 8, top + 2); g.lineTo(x + 4, top + 6); g.closePath(); g.fill(); }
  for (let i = 0; i < 5; i++) { const y = top + 30 + i * 50; for (const x of [bx - 123, bx + 123]) { g.beginPath(); g.arc(x, y, 2.5, 0, TAU); g.fill(); } }
  // deck: brown paper with cut slits; arena posts
  cutPaper(g, '#8a5a34', 0.85, () => g.rect(L, ground, R - L, v.h - ground + 400));
  g.fillStyle = HOLE; g.globalAlpha = 0.55;
  for (let row = 0; row < 6; row++) for (let x = (ox % 70) - 490 + (row % 2 ? 35 : 0); x < R; x += 70) g.fillRect(x + 8, ground + 10 + row * 22, 46, 2.5);
  g.globalAlpha = 1;
  for (const ax of [CONF.left - 14, CONF.right + 2]) cutPaper(g, '#5a2e18', 0.9, () => { g.rect(ox + ax, ground - 46, 12, 50); g.rect(ox + ax - 2, ground - 52, 16, 7); });
}

function living(ctx, t) {
  const v = VIEW, bx = v.ox + 480, top = v.oy + 160;
  ctx.save(); ctx.translate(bx, top); ctx.rotate(Math.sin(t * 0.7) * 0.02);
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 14); ctx.stroke();
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.8; ctx.fillStyle = '#e8a040';
  ctx.beginPath(); ctx.moveTo(-20, 14); ctx.quadraticCurveTo(-26, 30, -30, 70); ctx.quadraticCurveTo(-36, 92, -50, 98);
  ctx.lineTo(50, 98); ctx.quadraticCurveTo(36, 92, 30, 70); ctx.quadraticCurveTo(26, 30, 20, 14); ctx.closePath(); ctx.fill();
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.strokeStyle = EDGE; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = HOLE; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-24 + i * 12, 58, 2.6, 0, TAU); ctx.fill(); }
  ctx.fillRect(-36, 84, 72, 2.5);
  ctx.restore();
  // little paper waves bobbing
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#5a8ad0';
  for (let i = 0; i < 8; i++) { const x = ((i * 157 + t * 14) % (v.w + 60)) - 30, y = v.oy + 340 + (i % 4) * 26 + Math.sin(t * 2 + i) * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10, y - 7, x + 20, y); ctx.closePath(); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over';
}

// lacquered screen frame + red valance (drawn in view space, unaffected by shake)
function frame(ctx) {
  const v = VIEW;
  ctx.fillStyle = '#2a140c'; ctx.fillRect(-500, -500, v.w + 1000, 512); ctx.fillRect(-500, v.h - 10, v.w + 1000, 520);
  ctx.fillStyle = '#9a2a20'; ctx.fillRect(-500, 10, v.w + 1000, 14);
  ctx.fillStyle = '#e0b040'; for (let x = 20; x < v.w; x += 60) { ctx.beginPath(); ctx.moveTo(x, 24); ctx.lineTo(x - 5, 36); ctx.lineTo(x + 5, 36); ctx.closePath(); ctx.fill(); }
}
void H;
