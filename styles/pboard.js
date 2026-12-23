// 皮影 redesign board driver: bakes each design's plates once per resolution, then per frame places them on
// the game skeleton (same demo loop as the style boards: idle → 巡者 崩岩 hits → 岩伯 直拳 → 巡者 guards).
import { sample, W, H, VIEW, GROUND, viewMatrix } from './rig.js';
import { makePlate, spline, deco, ellipse, band, bellShape, pathPoly, M, SL, rng, rgba, mix, below, TAU } from './old/pkit.js';
import { HEROES, BOSSES } from './pdesigns.js';
import { CONFIG } from '../src/config.js';

const dpr = Math.min(devicePixelRatio || 1, 2);
const q = new URLSearchParams(location.search);
window.__errors = window.__errors || [];

// ---------- design instances: plates baked at a given device-px-per-unit ----------
const cache = new Map();
function baked(design, R) {
  const k = design.key + '@' + R.toFixed(3);
  if (cache.has(k)) return cache.get(k);
  const defs = new Map(), out = [];
  for (const p of design.plates) {
    const id = (p.back ? 'b' : 'f');
    let m = defs.get(p.def); if (!m) defs.set(p.def, (m = {}));
    if (!m[id]) m[id] = makePlate(p.def, R * design.S, !!p.back);
    out.push({ ...p, img: m[id] });
  }
  cache.set(k, out);
  return out;
}

// bone frames from the solved joints (divided by S → plate units)
function bones(J, S) {
  const k = 1 / S, P = (p) => ({ x: p.x * k, y: p.y * k });
  const chest = P(J.chest), hip = P(J.hip), head = P(J.head), sh = P(J.sh);
  const eF = P(J.eF), hF = P(J.hF), eB = P(J.eB), hB = P(J.hB), kF = P(J.kF), kB = P(J.kB);
  const aF = { x: J.fF.x * k - 1, y: J.fF.y * k - 4 }, aB = { x: J.fB.x * k - 1, y: J.fB.y * k - 4 };
  const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
  const tA = ang(chest, hip);
  return {
    torso: { x: chest.x, y: chest.y, a: tA }, head: { x: head.x, y: head.y, a: J.ha },
    uaF: { x: sh.x, y: sh.y, a: ang(sh, eF) }, faF: { x: eF.x, y: eF.y, a: ang(eF, hF) },
    uaB: { x: sh.x, y: sh.y, a: ang(sh, eB) }, faB: { x: eB.x, y: eB.y, a: ang(eB, hB) },
    thF: { x: hip.x, y: hip.y, a: ang(hip, kF) }, shF: { x: kF.x, y: kF.y, a: ang(kF, aF) }, ftF: { x: aF.x, y: aF.y, a: 0 },
    thB: { x: hip.x, y: hip.y, a: ang(hip, kB) }, shB: { x: kB.x, y: kB.y, a: ang(kB, aB) }, ftB: { x: aB.x, y: aB.y, a: 0 },
    hF, hB, neck: { x: (chest.x + head.x) / 2, y: (chest.y + head.y) / 2 },
  };
}

let glowSprite = null;
function glow() {
  if (glowSprite) return glowSprite;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.35, 'rgba(255,220,140,0.6)'); gr.addColorStop(1, 'rgba(255,190,110,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return (glowSprite = c);
}

// draw one puppet. base transform on ctx = world units; (x, groundY) = feet
function drawPuppet(ctx, plates, design, f, x, groundY, tAbs) {
  const S = design.S, B = bones(f.J, S), sway = f.sway || 0;
  const place = (p) => {
    const b = B[p.bone]; ctx.translate(b.x, b.y); ctx.rotate(b.a);
    if (p.bone === 'head' && design.headK) ctx.scale(design.headK, design.headK);
    if (p.at) ctx.translate(p.at[0], p.at[1]);
    if (p.rot) ctx.rotate(p.rot);
    if (p.swing) ctx.rotate(p.swing * (sway + Math.sin(tAbs * 2.3 + p.at[0]) * 1.2) * (p.bone === 'head' ? 1 : 1));
  };
  // cast shadow: the puppet hangs a finger's width off the screen → soft offset silhouette
  ctx.save(); ctx.translate(x + 4.2, groundY + 2.4); ctx.scale(f.facing * S, S);
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = f.flash ? 0.1 : 0.26;
  for (const p of plates) { ctx.save(); place(p); const im = p.img; ctx.drawImage(im.sh, im.x, im.y, im.w, im.h); ctx.restore(); }
  ctx.restore();
  ctx.save(); ctx.translate(x, groundY); ctx.scale(f.facing * S, S);
  if (f.glow > 0) {                                   // the lamp pushed up behind the fist (game's tell)
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, f.glow);
    const r = 26 + 10 * f.glow; ctx.drawImage(glow(), B.hF.x - r, B.hF.y - r, r * 2, r * 2);
  }
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = f.flash ? 0.3 : 1;
  for (const p of plates) { ctx.save(); place(p); const im = p.img; ctx.drawImage(im.cv, im.x, im.y, im.w, im.h); ctx.restore(); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  // control rods: a neck rod and two hand rods, thin bamboo running down off the screen
  ctx.lineCap = 'round';
  for (const [p, dx] of [[B.neck, -16], [B.hF, 26], [B.hB, -34]]) {
    ctx.strokeStyle = 'rgba(48,24,10,0.42)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dx, 120); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,230,170,0.25)'; ctx.lineWidth = 0.25;
    ctx.beginPath(); ctx.moveTo(p.x + 0.3, p.y); ctx.lineTo(p.x + dx + 0.3, 120); ctx.stroke();
    ctx.fillStyle = 'rgba(48,24,10,0.8)'; ctx.beginPath(); ctx.arc(p.x, p.y, 0.9, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------- the backlit paper screen + cut-paper 潮腳 (baked once per canvas) ----------
const EDGE = '#3a1e10', HOLE = 'rgba(255,246,220,1)';
function cutPaper(g, col, alpha, pathFn, holes) {
  // a scenery cut-out: a translucent paper layer with its own holes, baked in a scratch canvas
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha; g.fillStyle = col; g.beginPath(); pathFn(); g.fill('evenodd'); g.restore();
  if (holes) { g.save(); g.beginPath(); pathFn(); g.clip(); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(255,240,205,0.85)'; g.beginPath(); holes(); g.fill('evenodd'); g.restore(); }
  g.save(); g.strokeStyle = rgba('#3a1e10', 0.75); g.lineWidth = 1; g.beginPath(); pathFn(); g.stroke(); g.restore();
}
function paintScreen(g, closeup) {
  const v = VIEW, ox = v.ox, oy = v.oy, L = -500, Rr = v.w + 500, horizon = oy + 300, ground = oy + GROUND;
  const lamp = g.createRadialGradient(ox + 480, oy + 260, 20, ox + 480, oy + 260, 700);
  lamp.addColorStop(0, '#fff7e0'); lamp.addColorStop(0.35, '#fbe2b0'); lamp.addColorStop(0.75, '#d99c5e'); lamp.addColorStop(1, '#8a5030');
  g.fillStyle = lamp; g.fillRect(L, oy - 500, Rr - L, v.h + 1000);
  const r = rng(7);
  g.lineWidth = 0.7;                                     // paper fibres + panel seams of the screen
  for (let i = 0; i < 1400; i++) { const x = L + r() * (Rr - L), y = oy - 80 + r() * (v.h + 160), a = r() * TAU, l = 3 + r() * 9; g.strokeStyle = r() < 0.7 ? 'rgba(130,70,30,0.07)' : 'rgba(255,255,240,0.12)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.strokeStyle = 'rgba(120,70,30,0.12)'; g.lineWidth = 1.5; for (let x = ox - 160; x < Rr; x += 240) { g.beginPath(); g.moveTo(x, oy - 100); g.lineTo(x, oy + v.h + 100); g.stroke(); }
  if (closeup) return;
  // sun: layered red paper with radiating cuts
  const sx = ox + 690, sy = horizon - 40;
  cutPaper(g, '#ff9a6a', 0.6, () => { for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU, rr = i % 2 ? 46 : 60; i ? g.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr) : g.moveTo(sx + rr, sy); } g.closePath(); });
  cutPaper(g, '#ff6a40', 0.5, () => { g.arc(sx, sy, 34, 0, TAU); }, () => { for (let i = 0; i < 12; i++) M.cloud(g, sx + Math.cos(i / 12 * TAU) * 22, sy + Math.sin(i / 12 * TAU) * 22, 3.4, i / 12 * TAU, 1); M.dot(g, sx, sy, 6); });
  // cloud bands: violet paper with cut curls
  for (const [cx, cy, w] of [[150, 96, 180], [460, 60, 120], [820, 120, 170], [1040, 74, 120], [-90, 140, 120]]) {
    const x = ox + cx, y = oy + cy;
    const poly = deco(spline([[x - w / 2, y + 6], [x - w * 0.3, y - 8], [x - w * 0.05, y - 18], [x + w * 0.2, y - 10], [x + w / 2, y + 4], [x + w * 0.2, y + 12], [x - w * 0.3, y + 12]]), 'scallop', 9, 3);
    cutPaper(g, '#c9a4d8', 0.55, () => pathPoly(g, poly), () => { for (let i = 0; i < Math.floor(w / 40); i++) M.cloud(g, x - w * 0.3 + i * 34, y - 1, 5, 0, i % 2 ? -1 : 1); });
  }
  // distant islands: cut-paper with crackle rock holes, a bell tower on one
  for (const [x, w, h, s] of [[80, 120, 40, 1], [320, 80, 22, 2], [880, 150, 50, 3], [1160, 100, 30, 4], [-230, 100, 34, 5]]) {
    const poly = spline([[ox + x - w, horizon + 6], [ox + x - w * 0.45, horizon - h * 0.8], [ox + x, horizon - h], [ox + x + w * 0.5, horizon - h * 0.7], [ox + x + w, horizon + 6]]);
    cutPaper(g, '#8c6ca8', 0.6, () => pathPoly(g, poly), () => { g.save(); g.beginPath(); pathPoly(g, poly); g.clip(); g.beginPath(); M.crackle(g, ox + x - w, horizon - h, ox + x + w, horizon, 9, 1.6, s); g.restore(); });
  }
  const tx = ox + 880, ty = horizon - 50;
  cutPaper(g, '#6c4c88', 0.7, () => { g.rect(tx - 7, ty - 54, 14, 54); g.moveTo(tx - 16, ty - 54); g.lineTo(tx, ty - 74); g.lineTo(tx + 16, ty - 54); g.closePath(); }, () => { pathPoly(g, bellShape(tx, ty - 50, 12, 10)); });
  // sea: overlapping blue paper strips with wave-cut tops and 青海波 slits
  [['#b4cce6', 0, 0.42], ['#9ab8e0', 42, 0.36], ['#88a8d8', 98, 0.32]].forEach(([c, y0, a], i) => {
    const y = horizon + y0;
    const top = []; for (let x = L; x <= Rr; x += 4) top.push([x, y - 5 * Math.sin((x + i * 40) / 26) - 3 * Math.sin((x + i * 13) / 9)]);
    const poly = [...top.map(([x, yy]) => ({ x, y: yy })), { x: Rr, y: ground + 6 }, { x: L, y: ground + 6 }];
    cutPaper(g, c, a, () => pathPoly(g, poly), () => { for (let x = L + 40 + i * 30; x < Rr; x += 150) M.wave(g, x, y + 14, 8, 0, 1); });
    g.save(); g.beginPath(); pathPoly(g, poly); g.clip(); if (i === 0) { g.strokeStyle = 'rgba(255,245,220,0.4)'; g.lineWidth = 1; g.beginPath(); SL.scales(g, L, y + 22, Rr, y + 34, 12, 2); g.stroke(); } g.restore();
  });
  // bell frame: dark paper posts and roof with a fret band; the bell itself swings (drawn live)
  const bx = ox + 480, top = oy + 150;
  for (const x of [bx - 132, bx + 118]) cutPaper(g, '#6a3a20', 0.88, () => g.rect(x, top, 14, ground - top), () => { for (let i = 0; i < 6; i++) M.lozenge(g, x + 7, top + 26 + i * 44, 2.6, 6); });
  cutPaper(g, '#5a2e18', 0.9, () => { g.moveTo(bx - 176, top - 4); g.quadraticCurveTo(bx - 90, top - 20, bx, top - 46); g.quadraticCurveTo(bx + 90, top - 20, bx + 176, top - 4); g.lineTo(bx + 160, top + 4); g.lineTo(bx - 160, top + 4); g.closePath(); },
    () => { for (let i = -5; i <= 5; i++) M.cloud(g, bx + i * 24, top - 10 - (5 - Math.abs(i)) * 3, 3.6, 0, i < 0 ? -1 : 1); });
  cutPaper(g, '#7a4426', 0.9, () => g.rect(bx - 152, top + 2, 304, 15), () => { g.save(); g.lineWidth = 1.4; g.strokeStyle = '#000'; g.restore(); for (let x = bx - 144; x < bx + 140; x += 12) M.lozenge(g, x + 6, top + 9.5, 3, 4); });
  // deck: brown paper planks with cut slits + arena posts
  cutPaper(g, '#8a5a34', 0.82, () => g.rect(L, ground, Rr - L, v.h - ground + 500), () => { for (let row = 0; row < 6; row++) for (let x = L + (row % 2 ? 35 : 0); x < Rr; x += 70) g.rect(x + 8, ground + 10 + row * 22, 46, 2.4); });
  const CONF = CONFIG.arena;
  for (const ax of [CONF.left - 14, CONF.right + 2]) cutPaper(g, '#5a2e18', 0.9, () => { g.rect(ox + ax, ground - 46, 12, 50); g.rect(ox + ax - 2, ground - 52, 16, 7); }, () => M.bell(g, ox + ax + 6, ground - 28, 7));
  const pool = g.createRadialGradient(ox + 480, ground - 70, 10, ox + 480, ground - 70, 330);
  pool.addColorStop(0, 'rgba(255,248,225,0.75)'); pool.addColorStop(1, 'rgba(255,248,225,0)');
  g.fillStyle = pool; g.fillRect(L, oy - 500, Rr - L, v.h + 1000);
  // lamp falloff toward the edges of the screen
  const vg = g.createRadialGradient(ox + 480, oy + 270, 260, ox + 480, oy + 270, 760);
  vg.addColorStop(0, 'rgba(60,20,0,0)'); vg.addColorStop(1, 'rgba(60,20,0,0.45)');
  g.fillStyle = vg; g.fillRect(L, oy - 500, Rr - L, v.h + 1000);
  void HOLE; void EDGE;
}

let bellPlate = null;
function liveBell(ctx, t, K) {
  if (!bellPlate) bellPlate = makePlate({ pieces: [
    { poly: band([{ x: 0, y: -14 }, { x: 0, y: 0 }], () => 0.9), dye: '#5a2e18', noRim: true },
    { poly: bellShape(0, 0, 80, 74), dye: '#e09a3c', a: 0.78, cut: (c) => {
      c.fill((g) => { M.ruyi(g, 0, 30, 9); for (let i = 0; i < 6; i++) M.dot(g, -25 + i * 10, 52, 2.2); M.cloud(g, -16, 66, 4, 0, -1); M.cloud(g, 16, 66, 4, 0, 1); });
      c.slit(1, (g) => { g.moveTo(-34, 72); g.lineTo(34, 72); g.moveTo(-22, 14); g.lineTo(22, 14); });
    } },
  ], rivets: [[0, -12, 2.2]], seed: 5 }, K);
  const v = VIEW; ctx.save(); ctx.translate(v.ox + 480, v.oy + 164); ctx.rotate(Math.sin(t * 0.7) * 0.025);
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(bellPlate.cv, bellPlate.x, bellPlate.y, bellPlate.w, bellPlate.h); ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}

function frame(ctx) {
  const v = VIEW;
  ctx.fillStyle = '#2a140c'; ctx.fillRect(-500, -500, v.w + 1000, 512); ctx.fillRect(-500, v.h - 10, v.w + 1000, 520);
  ctx.fillStyle = '#9a2a20'; ctx.fillRect(-500, 10, v.w + 1000, 13);
  ctx.fillStyle = '#e0b040'; for (let x = 20; x < v.w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 23); ctx.quadraticCurveTo(x - 7, 30, x, 37); ctx.quadraticCurveTo(x + 7, 30, x, 23); ctx.fill(); }
}

function spark(ctx, sp) {
  const a = sp.age, x = VIEW.ox + sp.x, y = sp.y;
  if (a > 0.34) return;
  ctx.save();
  if (sp.kind === 'hit') {
    const k = Math.min(1, a / 0.05), R = 30 * k;
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#ff6a3a';
    ctx.beginPath(); for (let i = 0; i < 24; i++) { const an = a * 2 + (i / 24) * TAU, rr = i % 2 ? R * 0.42 : R; ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd04a'; ctx.beginPath(); ctx.arc(x, y, R * 0.35, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = EDGE; ctx.lineWidth = 1; ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const an = (sp.dir > 0 ? 0 : Math.PI) + (i - 4) * 0.36, d = 18 + a * 300, px = x + Math.cos(an) * d, py = y + Math.sin(an) * d + a * a * 600;
      ctx.save(); ctx.translate(px, py); ctx.rotate(a * 12 + i); ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = ['#ff6a3a', '#ffd04a', '#5aa0d8'][i % 3]; ctx.beginPath(); M.lozenge(ctx, 0, 0, 2.2, 4); ctx.fill(); ctx.restore();
    }
  } else {
    const R = 10 + a * 110; ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 1 - a / 0.34; ctx.fillStyle = '#6ab8e8';
    ctx.beginPath(); for (let i = 0; i < 16; i++) { const an = (i / 16) * TAU, rr = i % 2 ? R * 0.75 : R; ctx.lineTo(x + Math.cos(an) * rr * 0.7, y + Math.sin(an) * rr); } ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ---------- boards ----------
class Stage {
  constructor(canvas, hero, boss, closeup) {
    this.cv = canvas; this.ctx = canvas.getContext('2d', q.has('bench') ? { willReadFrequently: true } : undefined); this.hero = hero; this.boss = boss; this.closeup = closeup;
    this.cssW = W; this.cssH = closeup ? 400 : H;
    canvas.width = Math.round(this.cssW * dpr); canvas.height = Math.round(this.cssH * dpr);
    canvas.style.width = this.cssW + 'px'; canvas.style.height = this.cssH + 'px';
    // closeup: 3× the game's framing
    const [k, tx, ty] = viewMatrix(1);
    this.zoom = closeup ? 3 : 1; this.K = k * this.zoom * dpr; this.TX = tx * dpr; this.TY = ty * dpr;
    this.hp = baked(hero, this.K); this.bp = baked(boss, this.K); this.ms = 0;
    this.bg = document.createElement('canvas'); this.bg.width = canvas.width; this.bg.height = canvas.height;
    const g = this.bg.getContext('2d');
    if (closeup) { g.setTransform(this.K / 3, 0, 0, this.K / 3, 0, -60 * dpr); paintScreen(g, true); g.setTransform(1, 0, 0, 1, 0, 0); this.closeLabels(g); }
    else { g.setTransform(this.K, 0, 0, this.K, this.TX, this.TY); paintScreen(g, false); }
  }
  closeLabels(g) {
    g.fillStyle = 'rgba(60,24,8,0.65)'; g.font = `${13 * dpr}px system-ui, "PingFang TC", sans-serif`;
    g.fillText('3× 近看 · ' + this.hero.name, 14 * dpr, 22 * dpr); g.fillText(this.boss.name, (W - 150) * dpr, 22 * dpr);
  }
  draw(s) {
    const ctx = this.ctx, [hero, boss] = s.fighters;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.bg, 0, 0);
    if (this.closeup) {
      const k = this.K, gy = (this.cssH - 22) * dpr;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      drawPuppet(ctx, this.hp, this.hero, hero, (230 * dpr) / k, gy / k, s.tAbs);
      drawPuppet(ctx, this.bp, this.boss, boss, (640 * dpr) / k, gy / k, s.tAbs);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      return;
    }
    ctx.setTransform(this.K, 0, 0, this.K, this.TX, this.TY);
    let flare = 0.05 * Math.sin(s.tAbs * 9) + 0.03 * Math.sin(s.tAbs * 23);
    for (const sp of s.sparks) if (sp.kind === 'hit') flare += Math.max(0, 0.5 - sp.age * 2.2);
    if (flare > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.55, flare); ctx.drawImage(glow(), VIEW.ox - 40, VIEW.oy - 160, 1040, 900); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    liveBell(ctx, s.tAbs, this.K);
    ctx.save(); ctx.translate(s.shake * 0.6, 0);
    const order = s.t < 2.45 ? [boss, hero] : [hero, boss];
    for (const f of order) drawPuppet(ctx, f === hero ? this.hp : this.bp, f === hero ? this.hero : this.boss, f, VIEW.ox + f.x, GROUND, s.tAbs);
    for (const sp of s.sparks) spark(ctx, sp);
    ctx.restore();
    frame(ctx);
  }
}

// ---------- page ----------
const heroes = HEROES.map((f) => f()), bosses = BOSSES.map((f) => f());
const boards = [];
const root = document.getElementById('board');
const tags = ['一', '二', '三'];
heroes.forEach((h, i) => {
  const b = bosses[i];
  const sec = document.createElement('section');
  sec.innerHTML = `<h2>方案${tags[i]}　<span class="h">巡者 · ${h.name}</span>　vs　<span class="b">岩伯 · ${b.name}</span></h2>
    <div class="row"><figure><canvas></canvas><figcaption>遊戲實際比例（844×390）</figcaption></figure>
    <figure><canvas></canvas><figcaption>3× 近看（同一套烘好的皮片，看得到鏤空、鉚釘、皮紋與燈透邊光）</figcaption></figure></div>
    <div class="ideas"><p><b class="h">巡者 · ${h.name}</b>　${h.idea}</p><p><b class="b">岩伯 · ${b.name}</b>　${b.idea}</p></div>
    <div class="meter">每幀繪製：遊戲畫面 ≈ <span data-ms="${i}a">–</span> ms（兩隻偶 + 舞台）· 近看 ≈ <span data-ms="${i}b">–</span> ms　· 烘片 <span data-bake="${i}">–</span> ms（只做一次）</div>`;
  root.appendChild(sec);
  const [c1, c2] = sec.querySelectorAll('canvas');
  const t0 = performance.now();
  const st = new Stage(c1, h, b, false), cu = new Stage(c2, h, b, true);
  sec.querySelector(`[data-bake="${i}"]`).textContent = (performance.now() - t0).toFixed(0);
  boards.push({ st, cu, a: sec.querySelector(`[data-ms="${i}a"]`), b: sec.querySelector(`[data-ms="${i}b"]`), msA: 0, msB: 0 });
});

let speed = 1, paused = q.has('pause'), t = q.has('t') ? +q.get('t') : 0, last = performance.now(), n = 0;
const pauseBtn = document.getElementById('pause'), speedBtn = document.getElementById('speed');
pauseBtn.onclick = () => { paused = !paused; pauseBtn.textContent = paused ? '▶ 播放' : '❚❚ 暫停'; };
speedBtn.onclick = () => { speed = speed === 1 ? 0.25 : 1; speedBtn.textContent = speed === 1 ? '速度：1×' : '速度：0.25×'; };
document.getElementById('hitframe').onclick = () => { paused = true; t = 1.41; pauseBtn.textContent = '▶ 播放'; };
document.getElementById('guardframe').onclick = () => { paused = true; t = 3.05; pauseBtn.textContent = '▶ 播放'; };
if (paused) pauseBtn.textContent = '▶ 播放';
function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!paused) t += dt * speed;
  const s = sample(t);
  for (const bd of boards) {
    let t0 = performance.now(); bd.st.draw(s); let d = performance.now() - t0; bd.msA = bd.msA ? bd.msA * 0.95 + d * 0.05 : d;
    t0 = performance.now(); bd.cu.draw(s); d = performance.now() - t0; bd.msB = bd.msB ? bd.msB * 0.95 + d * 0.05 : d;
  }
  if (++n % 20 === 0) for (const bd of boards) { bd.a.textContent = bd.msA.toFixed(2); bd.b.textContent = bd.msB.toFixed(2); }
  window.__perf = boards.map((bd) => [+bd.msA.toFixed(2), +bd.msB.toFixed(2)]);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.__boards = boards; window.__sample = sample;
void H; void ellipse; void mix; void below;

// ?bench: CPU-rasterised canvases (willReadFrequently) so every draw completes synchronously; times 60 frames per board.
// Pessimistic upper bound (no GPU) — headless browsers don't run rAF, and GPU readback stalls there.
if (q.has('bench')) {
  for (const bd of boards) {
    for (const [cv, key, out] of [[bd.st, 'msA', bd.a], [bd.cu, 'msB', bd.b]]) {
      const t0 = performance.now(); for (let i = 0; i < 60; i++) cv.draw(sample(i / 30)); bd[key] = (performance.now() - t0) / 60; out.textContent = bd[key].toFixed(2);
    }
  }
  document.body.dataset.bench = boards.map((bd) => bd.msA.toFixed(2) + '/' + bd.msB.toFixed(2)).join(' ');
}
