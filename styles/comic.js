// (F) 美漫網點 — American-comic inking: a heavy black contour around the whole figure, thinner inner ink lines,
// flat print colours with halftone-dot shadows (cached dot patterns per colour), spot blacks, and a panel
// border with a caption box. Hits pop a jagged balloon with onomatopoeia (轟!! / 鏘!) and action lines;
// the boss tell gets a "!" burst. Background is printed halftone, cached once.
import { VIEW, W, GROUND, viewMatrix, primPath, star } from './rig2.js';
import { CONFIG } from '../src/config.js';
const CONF = CONFIG.arena, TAU = Math.PI * 2, INK = '#111014';
const LW = { x: 0.55, y: -0.835 };

// one small dot tile per colour, built once (the shadow tone printed as dots over the flat colour)
const tiles = new Map();
function dots(ctx, col, cell = 4, r = 1.15) {
  const key = col + cell + r;
  let p = tiles.get(key);
  if (!p) {
    const c = Object.assign(document.createElement('canvas'), { width: cell * 2, height: cell * 2 }), g = c.getContext('2d');
    g.fillStyle = col;
    for (const [x, y] of [[cell / 2, cell / 2], [cell * 1.5, cell * 1.5]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    p = ctx.createPattern(c, 'repeat'); tiles.set(key, p);
  }
  return p;
}

export class ComicStyle {
  constructor(canvas) { this.cv = canvas; this.ctx = canvas.getContext('2d'); this.zoom = 1; this.bg = null; }
  set(o) { Object.assign(this, o); this.bg = null; }
  base() { const d = this.cv.width / W, [k, tx, ty] = viewMatrix(this.zoom); return [k * d, tx * d, ty * d, k]; }

  draw(scene) {
    const ctx = this.ctx, [K, TX, TY, k] = this.base();
    if (!this.bg) {
      this.bg = Object.assign(document.createElement('canvas'), { width: this.cv.width, height: this.cv.height });
      const g = this.bg.getContext('2d'); g.setTransform(K, 0, 0, K, TX, TY); paintPanel(g);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.bg, 0, 0);
    ctx.setTransform(K, 0, 0, K, TX, TY);
    this.k = k;
    living(ctx, scene.tAbs);
    ctx.save(); ctx.translate(scene.shake, 0);
    for (const sp of scene.sparks) if (sp.kind === 'hit' && sp.age < 0.3) actionLines(ctx, sp);
    for (const f of scene.order) {
      ctx.fillStyle = dots(ctx, '#2a1a30', 4, 1.3);       // halftone cast shadow
      ctx.beginPath(); ctx.ellipse(VIEW.ox + f.x, GROUND + 3, 40 * f.S, 6.5 * f.S, 0, 0, TAU); ctx.fill();
    }
    for (const f of scene.order) this.fighter(ctx, f, scene.tAbs);
    for (const sp of scene.sparks) spark(ctx, sp);
    for (const f of scene.order) if (f.glow > 0) tell(ctx, f, scene.tAbs);
    ctx.restore();
    border(ctx);
  }

  fighter(ctx, f, t) {
    const P = f.prims, pal = f.pal, J = f.J;
    ctx.save(); ctx.translate(VIEW.ox + f.x, GROUND); ctx.scale(f.facing, 1);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const lx = LW.x * f.facing, ly = LW.y;
    // 1) heavy outer contour: every prim stroked fat in ink, then fills sit on top
    ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.fillStyle = INK;
    ctx.beginPath(); for (const q of P) primPath(ctx, q); ctx.stroke(); ctx.fill();
    for (const q of P) {
      const tone = pal[q.m];
      ctx.fillStyle = f.flash ? '#ffffff' : q.back ? tone[2] : tone[1];
      ctx.beginPath(); primPath(ctx, q); ctx.fill();
      if (f.flash) continue;
      // halftone shadow: the same shape offset away from the light, clipped to the part
      ctx.save(); ctx.beginPath(); primPath(ctx, q); ctx.clip();
      ctx.fillStyle = dots(ctx, shade(tone[2]), 3.4, 1.05);
      const o = (q.k === 'circ' ? q.r : q.k === 'cap' ? Math.min(q.r0, q.r1) : q.sz * 0.6) * 0.75;
      ctx.beginPath(); primPath(ctx, q, lx * o * 1.4, ly * o * 1.4); ctx.rect(-200, -300, 400, 400); ctx.fill('evenodd');
      // spot black on the deepest side of big parts
      if (q.back) { ctx.fillStyle = 'rgba(17,16,20,0.55)'; ctx.fillRect(-200, -300, 400, 400); }
      ctx.restore();
      // thin inner ink line
      ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.beginPath(); primPath(ctx, q); ctx.stroke();
      if (q.hi) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(q.c.x + lx * q.r * 0.4, q.c.y + ly * q.r * 0.4, q.r * 0.22, 0, TAU); ctx.fill(); }
    }
    if (!f.flash) face(ctx, f, t);
    else { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); for (const q of P) primPath(ctx, q); ctx.stroke(); }
    ctx.restore();
  }
}

// darker print shade of a colour for the dot screen
const SH = new Map();
function shade(hex) {
  let s = SH.get(hex);
  if (!s) { const n = parseInt(hex.slice(1), 16), r = (n >> 16) * 0.55 | 0, g = ((n >> 8) & 255) * 0.5 | 0, b = (n & 255) * 0.6 | 0; s = `rgb(${r},${g},${b})`; SH.set(hex, s); }
  return s;
}

function face(ctx, f, t) {
  const e = f.face.eye, S = f.S, hero = f.who === 'hero';
  const hurt = !hero && t % 4.4 > 1.38 && t % 4.4 < 1.85, angry = !hero && t % 4.4 > 2.55 && t % 4.4 < 3.1;
  ctx.fillStyle = INK; ctx.strokeStyle = INK;
  if (hurt) {                                      // squeezed shut
    ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(e.x - 3 * S, e.y - 2 * S); ctx.lineTo(e.x + 1.5 * S, e.y); ctx.lineTo(e.x - 3 * S, e.y + 2 * S); ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 2.6 * S, 1.9 * S, 0, 0, TAU); ctx.fill();
    ctx.lineWidth = 1.1; ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(e.x + 0.9 * S, e.y + 0.2 * S, 1 * S, 0, TAU); ctx.fill();
  }
  // heavy brow — angled down hard on the tell
  ctx.lineWidth = 2.2;
  const b0 = { x: e.x - 3.4 * S, y: e.y - (angry ? 2.6 : 3.4) * S }, b1 = { x: e.x + 3.2 * S, y: e.y - (angry ? 1.2 : 3.6) * S };
  ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
  if (f.face.mouth) {
    const [m0, m1] = f.face.mouth, shout = t % 4.4 > 1.25 && t % 4.4 < 1.7;
    ctx.lineWidth = 1.4; ctx.beginPath();
    if (shout) { ctx.fillStyle = INK; ctx.moveTo(m0.x, m0.y - 1); ctx.lineTo(m1.x + 1, m1.y - 1.5); ctx.lineTo(m1.x, m1.y + 2.5); ctx.closePath(); ctx.fill(); }
    else { ctx.moveTo(m0.x, m0.y); ctx.lineTo(m1.x, m1.y); ctx.stroke(); }
  }
}

// jagged balloon + onomatopoeia
function balloon(ctx, x, y, R, fill, rot) {
  ctx.beginPath();
  for (let i = 0; i < 26; i++) { const a = rot + i / 26 * TAU, r = i % 2 ? R * 0.68 : R * (0.95 + 0.12 * Math.sin(i * 2.7)); ctx.lineTo(x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 0.9); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
}
function word(ctx, txt, x, y, size, fill, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.font = `900 ${size}px "PingFang TC","Noto Sans TC","Heiti TC",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = size * 0.22; ctx.strokeText(txt, 0, 0);
  ctx.fillStyle = fill; ctx.fillText(txt, 0, 0);
  ctx.restore();
}
function spark(ctx, sp) {
  const a = sp.age, x = VIEW.ox + sp.x, y = sp.y;
  if (sp.kind === 'hit') {
    if (a > 0.6) return;
    const pop = a < 0.05 ? 0.6 + a * 8 : 1;
    balloon(ctx, x, y, 22 * pop, '#ffe23a', 0.2);
    ctx.fillStyle = '#ff4a2a'; star(ctx, x, y, 12 * pop, 6 * pop, 8, 0.1); ctx.fill();
    word(ctx, '轟!!', x + sp.dir * 64, y - 78 - a * 20, 40 * pop, '#ff5a2a', -0.18 * sp.dir);
  } else {
    if (a > 0.45) return;
    balloon(ctx, x, y, 14, '#ffffff', 0.5);
    balloon(ctx, x, y, 9, dots(ctx, '#3a8ad8', 3, 1.1), 0.5);
    word(ctx, '鏘!', x - sp.dir * 10, y - 36 - a * 18, 22, '#8ad8ff', 0.12);
  }
}
function actionLines(ctx, sp) {
  const x = VIEW.ox + sp.x, y = sp.y, a = sp.age;
  ctx.strokeStyle = INK; ctx.lineCap = 'butt';
  for (let i = 0; i < 26; i++) {
    const an = i / 26 * TAU + (i % 3) * 0.05, r0 = 60 + (i * 37 % 40), r1 = 420;
    ctx.lineWidth = 1 + (i % 4) * 0.8 * (1 - a * 3);
    ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0 * 0.8); ctx.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1 * 0.8); ctx.stroke();
  }
}
function tell(ctx, f, t) {
  const h = f.J.hF, x = VIEW.ox + f.x + h.x * f.facing, y = GROUND + h.y, g = f.glow;
  ctx.fillStyle = '#ffe23a'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  star(ctx, x, y, (18 + 10 * g) * f.S, (9 + 4 * g) * f.S, 9, t * 3); ctx.fill(); ctx.stroke();
  // motion streaks behind the fist + "!" balloon over the head
  ctx.lineWidth = 1.6;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x - f.facing * 14, y + i * 5); ctx.lineTo(x - f.facing * (40 + Math.abs(i) * -6), y + i * 6); ctx.stroke(); }
  const hx = VIEW.ox + f.x + f.J.head.x * f.facing, hy = GROUND + f.J.head.y - 34;
  balloon(ctx, hx, hy, 12 + 3 * g, '#ffffff', t * 0.5);
  word(ctx, '!', hx, hy + 1, 22, '#ff3a2a', 0);
}

// ---------- printed panel: halftone dusk, flat sea, inked frame ----------
function screen(g, col, x0, y0, x1, y1, step, rFn) {
  g.fillStyle = col;
  for (let y = y0, row = 0; y < y1; y += step, row++) for (let x = x0 + (row % 2 ? step / 2 : 0); x < x1; x += step) {
    const r = rFn(x, y); if (r > 0.15) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  }
}
function paintPanel(g) {
  const v = VIEW, ox = v.ox, oy = v.oy, L = -200, R = v.w + 200, horizon = oy + 300, ground = oy + GROUND;
  g.fillStyle = '#ffd890'; g.fillRect(L, oy - 300, R - L, v.h + 600);
  // sky: magenta dots growing toward the top, orange dots toward the sun
  const sx = ox + 650, sy = horizon - 34;
  screen(g, '#e0508a', L, oy - 20, R, horizon, 7, (x, y) => 3.1 * (1 - (y - oy) / 300) ** 1.2);
  screen(g, '#ff8a2a', L, oy + 100, R, horizon, 7, (x, y) => Math.max(0, 2.6 - Math.hypot(x - sx, y - sy) / 110));
  g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(sx, sy, 40, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  // clouds: inked shapes, flat lilac
  for (const [cx, cy, w] of [[150, 96, 170], [450, 60, 120], [800, 120, 180], [1010, 70, 120], [-40, 150, 120]]) {
    const x = ox + cx, y = oy + cy;
    g.beginPath(); g.ellipse(x, y, w / 2, 14, 0, 0, TAU); g.moveTo(x + w * 0.1 + 20, y - 8); g.arc(x + w * 0.1, y - 8, 20, 0, TAU); g.moveTo(x - w * 0.22 + 15, y - 5); g.arc(x - w * 0.22, y - 5, 15, 0, TAU);
    g.fillStyle = '#c6a6e8'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke();
    g.save(); g.clip(); screen(g, '#6a4a9a', x - w, y, x + w, y + 20, 4, () => 1.1); g.restore();
  }
  // islands, solid black silhouettes with a white rim (spot black)
  for (const [x, w, h] of [[90, 110, 34], [300, 70, 20], [860, 140, 44], [1150, 90, 26], [-120, 90, 30]]) {
    g.beginPath(); g.moveTo(ox + x - w, horizon + 4); g.quadraticCurveTo(ox + x - w * 0.4, horizon - h, ox + x, horizon - h * 0.9); g.quadraticCurveTo(ox + x + w * 0.5, horizon - h * 0.7, ox + x + w, horizon + 4); g.closePath();
    g.fillStyle = '#3a2050'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
  }
  // sea: flat cyan + blue dot gradient + inked wave ticks
  g.fillStyle = '#4ac0e0'; g.fillRect(L, horizon, R - L, ground - horizon);
  screen(g, '#1a4a9a', L, horizon + 4, R, ground, 6, (x, y) => 0.6 + 1.9 * (y - horizon) / (ground - horizon));
  g.fillStyle = '#fff4c0'; g.fillRect(sx - 40, horizon + 4, 80, 6); g.fillRect(sx - 26, horizon + 18, 52, 5); g.fillRect(sx - 14, horizon + 32, 28, 4);
  g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(L, horizon); g.lineTo(R, horizon); g.stroke();
  g.lineWidth = 1.6;
  for (let i = 0; i < 40; i++) { const x = L + (i * 97) % (R - L), y = horizon + 18 + (i * 53) % (ground - horizon - 30); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 5, x + 16, y); g.stroke(); }
  // bell frame — inked timber with hatching on the shadow side
  const bx = ox + 480, top = oy + 150;
  g.lineWidth = 2.6;
  for (const x of [bx - 132, bx + 114]) {
    g.fillStyle = '#b0683a'; g.fillRect(x, top, 18, ground - top); g.strokeRect(x, top, 18, ground - top);
    g.lineWidth = 1; for (let y = top + 4; y < ground; y += 5) { g.beginPath(); g.moveTo(x + 11, y); g.lineTo(x + 17, y - 4); g.stroke(); } g.lineWidth = 2.6;
  }
  g.fillStyle = '#7a3a22'; g.beginPath(); g.moveTo(bx - 176, top - 4); g.lineTo(bx, top - 44); g.lineTo(bx + 176, top - 4); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#c8804a'; g.fillRect(bx - 156, top - 6, 312, 16); g.strokeRect(bx - 156, top - 6, 312, 16);
  // deck: planks with dot-screen shading and bold seams
  g.fillStyle = '#d89a5a'; g.fillRect(L, ground, R - L, v.h - ground + 300);
  screen(g, '#7a4422', L, ground + 4, R, oy + v.h + 20, 5, (x, y) => 0.5 + 1.4 * (y - ground) / 90);
  g.lineWidth = 3; g.beginPath(); g.moveTo(L, ground); g.lineTo(R, ground); g.stroke();
  g.lineWidth = 1.6; for (let y = ground + 22; y < oy + v.h + 20; y += 22) { g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); }
  for (const ax of [CONF.left - 14, CONF.right + 2]) { g.fillStyle = '#7a3a22'; g.lineWidth = 2.4; g.fillRect(ox + ax, ground - 46, 12, 50); g.strokeRect(ox + ax, ground - 46, 12, 50); g.fillRect(ox + ax - 2, ground - 52, 16, 7); g.strokeRect(ox + ax - 2, ground - 52, 16, 7); }
}

function living(ctx, t) {
  const bx = VIEW.ox + 480, top = VIEW.oy + 160;
  ctx.save(); ctx.translate(bx, top); ctx.rotate(Math.sin(t * 0.7) * 0.02);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-20, 14); ctx.quadraticCurveTo(-26, 30, -30, 70); ctx.quadraticCurveTo(-36, 92, -50, 98);
  ctx.lineTo(50, 98); ctx.quadraticCurveTo(36, 92, 30, 70); ctx.quadraticCurveTo(26, 30, 20, 14); ctx.closePath();
  ctx.fillStyle = '#f0b040'; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = dots(ctx, '#8a4a10', 4, 1.4); ctx.fillRect(4, 10, 60, 100); ctx.fillStyle = '#ffffff'; ctx.fillRect(-18, 24, 5, 56); ctx.restore();
  ctx.stroke();
  ctx.restore();
}

function border(ctx) {
  const v = VIEW, m = 8;
  ctx.fillStyle = '#f6f0e2';
  ctx.fillRect(-400, -400, v.w + 800, 400 + m); ctx.fillRect(-400, v.h - m, v.w + 800, 400 + m);
  ctx.fillRect(-400, -400, 400 + m, v.h + 800); ctx.fillRect(v.w - m, -400, 400 + m, v.h + 800);
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(m, m, v.w - 2 * m, v.h - 2 * m);
  // caption box
  ctx.fillStyle = '#ffe23a'; ctx.fillRect(m, m, 168, 30); ctx.lineWidth = 3; ctx.strokeRect(m, m, 168, 30);
  ctx.fillStyle = INK; ctx.font = '900 17px "PingFang TC","Noto Sans TC",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('潮腳・黃昏——', m + 10, m + 16);
}
