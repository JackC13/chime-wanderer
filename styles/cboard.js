// 古典小說 × 皮影 board: one section per boss on its own island screen; each section pairs 巡者 option A with
// boss option A and 巡者 option B with boss option B, at game scale + 3× close-up. The loop shows the
// boss's own move and tell: ① 直拳, ② 燈桿/槍 突刺, ③ 射/擲 (projectile → guard), ④ 崩岩 (overhead glow).
// Puppets are composited as one layer each (plates source-over inside the layer, the layer multiplied onto
// the lit screen) so overlapping plates of one puppet stay readable instead of multiplying into mud.
import { POSES, MOVE_POSES, lerpPose } from '../src/poses.js';
import { solveFigure } from '../src/render.js';
import { CONFIG } from '../src/config.js';
import { W, H, VIEW, GROUND, viewMatrix } from './rig.js';
import { makePlate, spline, deco, ellipse, band, bellShape, pathPoly, M, SL, rng, rgba, TAU } from './old/pkit.js';
import { ROSTER } from './old/classics.js';

const dpr = Math.min(devicePixelRatio || 1, 2);
const q = new URLSearchParams(location.search);
const ART = 1.12;                       // puppets drawn 12% larger than the current game figures (camera unchanged)
const SCALE = { hero: CONFIG.player?.scale ?? 1, b1: 1.15, b2: 1.05, b3: 1.0, b4: 1.25 };

// ---------- timeline per boss ----------
const LOOP = 4.4;
const ease = { lin: (t) => t, out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t, io: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)) };
const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
function track(keys, t) {
  for (let i = 1; i < keys.length; i++) { const [t1, p1, e] = keys[i], [t0, p0] = keys[i - 1]; if (t <= t1) return lerpPose(p0, p1, ease[e || 'lin'](Math.min(1, (t - t0) / (t1 - t0 || 1)))); }
  return keys[keys.length - 1][1].slice();
}
const breathe = (p, t, ph) => { const b = Math.sin((t / 2.4) * TAU + ph); p[10] += b * 1.3; p[0] += b * 0.015; p[2] += b * 0.04; p[4] += b * 0.03; return p; };
const MOVE = { b1: 'punch', b2: 'thrust', b3: 'draw', b4: 'heavy' };
const POLE = { b2: 58 };

function makeTimeline(role, hS, bS) {
  const P = POSES, Mv = MOVE_POSES, mv = Mv[MOVE[role]], ranged = role === 'b3';
  const tImpact = ranged ? 3.22 : 3.02;
  const HERO_KEYS = [[0, P.idle], [1.0, P.idle], [1.3, Mv.heavy.wind, 'out'], [1.38, Mv.heavy.strike, 'in'], [1.8, Mv.heavy.strike], [2.3, P.idle, 'io'], [2.62, P.idle],
    [2.74, P.guard, 'out'], [tImpact, P.guard], [tImpact + 0.05, P.blockstun, 'out'], [tImpact + 0.28, P.guard, 'io'], [3.6, P.guard], [3.9, P.idle, 'io'], [LOOP, P.idle]];
  const BOSS_KEYS = [[0, P.idle], [1.38, P.idle], [1.42, P.hit, 'out'], [1.8, P.hit], [2.2, P.idle, 'io'], [2.6, P.idle],
    [2.92, mv.wind, 'out'], [3.02, mv.strike, 'in'], [3.38, mv.strike], [3.85, P.idle, 'io'], [LOOP, P.idle]];
  const HERO_X = 380, HERO_STEP = 18;
  const reachHeavy = solveFigure(Mv.heavy.strike, hS).hF.x;
  const BOSS_X = HERO_X + HERO_STEP + reachHeavy + 16 * bS;
  const strikeJ = solveFigure(mv.strike, bS);
  let reach = strikeJ.hF.x;
  if (POLE[role]) { const dx = strikeJ.hF.x - strikeJ.eF.x, dy = strikeJ.hF.y - strikeJ.eF.y, d = Math.hypot(dx, dy); reach += (dx / d) * (POLE[role] - 22) * bS; }
  const guardHand = solveFigure(P.guard, hS).hF.x;
  const STEP = ranged ? -46 : Math.max(0, BOSS_X - reach - (HERO_X + guardHand + 4));
  return (tAbs) => {
    const t = ((tAbs % LOOP) + LOOP) % LOOP;
    const hp = breathe(track(HERO_KEYS, t), tAbs, 0), bp = breathe(track(BOSS_KEYS, t), tAbs, 1.7);
    const heroX = HERO_X + HERO_STEP * (ramp(t, 1.02, 1.36) - ramp(t, 1.85, 2.4)) - 5 * (ramp(t, tImpact, tImpact + 0.06) - ramp(t, tImpact + 0.13, 3.7));
    const kb = 14 * (ease.out(ramp(t, 1.38, 1.56)) - ease.io(ramp(t, 1.8, 2.5)));
    const bossX = BOSS_X + kb - STEP * (ease.out(ramp(t, 2.3, 2.9)) - ease.io(ramp(t, 3.5, 4.1)));
    const tell = t > 2.62 && t < 3.02 ? 0.55 + 0.45 * Math.sin((t - 2.62) * 26) : 0;
    const hero = { who: 'hero', x: heroX, facing: 1, pose: hp, flash: 0, glow: 0, sway: Math.sin(tAbs * 6) * 2 - ramp(t, 1.2, 1.4) * 3, S: hS };
    const boss = { who: 'boss', x: bossX, facing: -1, pose: bp, flash: t >= 1.38 && t < 1.43 ? 1 : 0, glow: tell, glowAt: role === 'b4' ? 'head' : 'hF', sway: Math.sin(tAbs * 5) * 1.5, S: bS };
    for (const f of [hero, boss]) { f.J = solveFigure(f.pose, f.S); f.world = (p) => ({ x: f.x + p.x * f.facing, y: GROUND + p.y }); }
    const sparks = []; let shake = 0, shot = null;
    if (ranged && t >= 3.02 && t < tImpact) {
      const a = boss.world(boss.J.hF), b = hero.world(hero.J.hF), k = (t - 3.02) / (tImpact - 3.02);
      shot = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dir: -1, k };
    }
    for (const im of [{ t: 1.38, kind: 'hit', amp: 6 }, { t: tImpact, kind: 'block', amp: 3 }]) {
      const age = t - im.t; if (age < 0 || age > 0.42) continue;
      let at;
      if (im.kind === 'hit') at = hero.world(hero.J.hF);
      else { const a = hero.world(hero.J.hF); const b = ranged ? a : boss.world(boss.J.hF); at = { x: ranged ? a.x + 6 : (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
      sparks.push({ kind: im.kind, age, x: at.x, y: at.y, dir: im.kind === 'hit' ? 1 : -1 });
      shake += im.amp * Math.exp(-age / 0.05) * (Math.floor(age * 60) % 2 ? -1 : 1);
    }
    return { t, tAbs, fighters: [hero, boss], sparks, shake, shot };
  };
}

// ---------- puppet drawing ----------
function bones(J, S) {
  const k = 1 / S, P = (p) => ({ x: p.x * k, y: p.y * k });
  const chest = P(J.chest), hip = P(J.hip), head = P(J.head), sh = P(J.sh);
  const eF = P(J.eF), hF = P(J.hF), eB = P(J.eB), hB = P(J.hB), kF = P(J.kF), kB = P(J.kB);
  const aF = { x: J.fF.x * k - 1, y: J.fF.y * k - 4 }, aB = { x: J.fB.x * k - 1, y: J.fB.y * k - 4 };
  const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
  return {
    torso: { x: chest.x, y: chest.y, a: ang(chest, hip) }, head: { x: head.x, y: head.y, a: J.ha },
    uaF: { x: sh.x, y: sh.y, a: ang(sh, eF) }, faF: { x: eF.x, y: eF.y, a: ang(eF, hF) },
    uaB: { x: sh.x, y: sh.y, a: ang(sh, eB) }, faB: { x: eB.x, y: eB.y, a: ang(eB, hB) },
    thF: { x: hip.x, y: hip.y, a: ang(hip, kF) }, shF: { x: kF.x, y: kF.y, a: ang(kF, aF) }, ftF: { x: aF.x, y: aF.y, a: 0 },
    thB: { x: hip.x, y: hip.y, a: ang(hip, kB) }, shB: { x: kB.x, y: kB.y, a: ang(kB, aB) }, ftB: { x: aB.x, y: aB.y, a: 0 },
    hF, hB, head0: head, neck: { x: (chest.x + head.x) / 2, y: (chest.y + head.y) / 2 },
  };
}
const toW = (b, lx, ly) => ({ x: b.x + Math.cos(b.a) * lx - Math.sin(b.a) * ly, y: b.y + Math.sin(b.a) * lx + Math.cos(b.a) * ly });

const cache = new Map();
function baked(design, R) {
  const key = design.key + '@' + R.toFixed(3);
  if (cache.has(key)) return cache.get(key);
  const defs = new Map(), out = [];
  for (const p of design.plates) {
    const id = p.back ? 'b' : 'f'; let m = defs.get(p.def); if (!m) defs.set(p.def, (m = {}));
    if (!m[id]) m[id] = makePlate(p.def, R * design.S, !!p.back);
    out.push({ ...p, img: m[id] });
  }
  cache.set(key, out); return out;
}
let glowSprite = null;
function glow() {
  if (glowSprite) return glowSprite;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,252,230,1)'); gr.addColorStop(0.35, 'rgba(255,224,150,0.65)'); gr.addColorStop(1, 'rgba(255,190,110,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return (glowSprite = c);
}
// layer box in world units around the feet
const LW = 320, LH = 280, LX = 160, LY = 250;
function makeLayer(K) { const c = document.createElement('canvas'); c.width = Math.ceil(LW * K); c.height = Math.ceil(LH * K); return { cv: c, g: c.getContext('2d'), K }; }

function drawPuppet(ctx, layer, plates, design, f, x, groundY, tAbs) {
  const S = design.S, B = bones(f.J, S), sway = f.sway || 0;
  const place = (c, p) => {
    const b = B[p.bone]; c.translate(b.x, b.y); c.rotate(b.a);
    if (p.bone === 'head') c.scale(0.92, 0.92);
    if (p.at) c.translate(p.at[0], p.at[1]);
    if (p.hang) c.rotate(-b.a);
    if (p.rot) c.rotate(p.rot);
    if (p.swing) c.rotate(p.swing * (sway + Math.sin(tAbs * 2.3 + (p.at ? p.at[0] : 0)) * 1.2));
  };
  // 1. soft cast shadow straight onto the screen
  ctx.save(); ctx.translate(x + 4.4, groundY + 2.4); ctx.scale(f.facing * S, S);
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = f.flash ? 0.1 : 0.3;
  for (const p of plates) { ctx.save(); place(ctx, p); const im = p.img; ctx.drawImage(im.sh, im.x, im.y, im.w, im.h); ctx.restore(); }
  ctx.restore();
  // 2. the puppet into its own layer: plates stack like real leather (front covers back)
  const g = layer.g, K = layer.K;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, layer.cv.width, layer.cv.height);
  g.setTransform(K, 0, 0, K, LX * K, LY * K); g.scale(f.facing * S, S);
  for (const p of plates) { g.save(); place(g, p); const im = p.img; g.drawImage(im.cv, im.x, im.y, im.w, im.h); g.restore(); }
  if (design.bow) {                                   // bow string: straight, or pulled to the drawing hand
    const b = B.faF, t1 = toW(b, -19, 16), t2 = toW(b, 19, 16), mid = { x: (t1.x + t2.x) / 2, y: (t1.y + t2.y) / 2 };
    const pull = Math.hypot(B.hB.x - mid.x, B.hB.y - mid.y) < 26 ? B.hB : mid;
    g.strokeStyle = 'rgba(60,30,10,0.9)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(t1.x, t1.y); g.lineTo(pull.x, pull.y); g.lineTo(t2.x, t2.y); g.stroke();
  }
  // 3. composite the layer onto the lit screen
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = f.flash ? 0.3 : 1;
  ctx.drawImage(layer.cv, x - LX, groundY - LY, LW, LH); ctx.restore();
  // 4. tell: a lamp pushed up behind the fist (or above the head for ④'s 崩岩)
  ctx.save(); ctx.translate(x, groundY); ctx.scale(f.facing * S, S);
  if (f.glow > 0) {
    const at = f.glowAt === 'head' ? { x: B.head0.x, y: B.head0.y - 18 } : B.hF, r = (f.glowAt === 'head' ? 34 : 26) + 10 * f.glow;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, f.glow); ctx.drawImage(glow(), at.x - r, at.y - r, r * 2, r * 2);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  // 5. control rods
  ctx.lineCap = 'round';
  for (const [p, dx] of [[B.neck, -16], [B.hF, 26], [B.hB, -34]]) {
    ctx.strokeStyle = 'rgba(48,24,10,0.4)'; ctx.lineWidth = 0.75; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dx, 130); ctx.stroke();
    ctx.fillStyle = 'rgba(48,24,10,0.7)'; ctx.beginPath(); ctx.arc(p.x, p.y, 0.9, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------- island screens (baked once) ----------
const EDGE = '#3a1e10';
function cutPaper(g, col, alpha, pathFn, holes) {
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha; g.fillStyle = col; g.beginPath(); pathFn(); g.fill('evenodd'); g.restore();
  if (holes) { g.save(); g.beginPath(); pathFn(); g.clip(); g.fillStyle = 'rgba(255,242,212,0.85)'; g.beginPath(); holes(); g.fill('evenodd'); g.restore(); }
  g.save(); g.strokeStyle = rgba(EDGE, 0.7); g.lineWidth = 1; g.beginPath(); pathFn(); g.stroke(); g.restore();
}
function screenBase(g, tint, hot) {
  const v = VIEW, ox = v.ox, oy = v.oy, L = -500, R = v.w + 500;
  const lamp = g.createRadialGradient(ox + 480, oy + 250, 20, ox + 480, oy + 250, 720);
  lamp.addColorStop(0, hot); lamp.addColorStop(0.4, tint[0]); lamp.addColorStop(0.8, tint[1]); lamp.addColorStop(1, tint[2]);
  g.fillStyle = lamp; g.fillRect(L, oy - 500, R - L, v.h + 1000);
  const r = rng(7); g.lineWidth = 0.7;
  for (let i = 0; i < 1300; i++) { const x = L + r() * (R - L), y = oy - 80 + r() * (v.h + 160), a = r() * TAU, l = 3 + r() * 9; g.strokeStyle = r() < 0.7 ? 'rgba(120,70,30,0.07)' : 'rgba(255,255,240,0.12)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.strokeStyle = 'rgba(120,70,30,0.1)'; g.lineWidth = 1.5; for (let x = ox - 160; x < R; x += 240) { g.beginPath(); g.moveTo(x, oy - 100); g.lineTo(x, oy + v.h + 100); g.stroke(); }
}
function screenFinish(g, deck) {
  const v = VIEW, ox = v.ox, oy = v.oy, L = -500, R = v.w + 500, ground = oy + GROUND;
  cutPaper(g, deck, 0.82, () => g.rect(L, ground, R - L, v.h - ground + 500), () => { for (let row = 0; row < 6; row++) for (let x = L + (row % 2 ? 35 : 0); x < R; x += 70) g.rect(x + 8, ground + 10 + row * 22, 46, 2.4); });
  const pool = g.createRadialGradient(ox + 480, ground - 80, 10, ox + 480, ground - 80, 340);
  pool.addColorStop(0, 'rgba(255,248,228,0.8)'); pool.addColorStop(1, 'rgba(255,248,228,0)');
  g.fillStyle = pool; g.fillRect(L, oy - 500, R - L, v.h + 1000);
  const vg = g.createRadialGradient(ox + 480, oy + 270, 260, ox + 480, oy + 270, 760);
  vg.addColorStop(0, 'rgba(60,20,0,0)'); vg.addColorStop(1, 'rgba(60,20,0,0.45)'); g.fillStyle = vg; g.fillRect(L, oy - 500, R - L, v.h + 1000);
}
const waveStrip = (g, L, R, y, i, col, a, ground) => {
  const top = []; for (let x = L; x <= R; x += 4) top.push({ x, y: y - 5 * Math.sin((x + i * 40) / 26) - 3 * Math.sin((x + i * 13) / 9) });
  const poly = [...top, { x: R, y: ground + 6 }, { x: L, y: ground + 6 }];
  cutPaper(g, col, a, () => pathPoly(g, poly), () => { for (let x = L + 40 + i * 30; x < R; x += 170) M.wave(g, x, y + 16, 9, 0, 1); });
};
const STAGES = {
  // ① 潮腳 — dusk pier, sun, bell frame
  dusk(g) {
    const v = VIEW, ox = v.ox, oy = v.oy, L = -500, R = v.w + 500, horizon = oy + 300, ground = oy + GROUND;
    screenBase(g, ['#fbe2b0', '#d99c5e', '#8a5030'], '#fff7e0');
    const sx = ox + 700, sy = horizon - 44;
    cutPaper(g, '#ff9a6a', 0.55, () => { for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU, rr = i % 2 ? 46 : 60; i ? g.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr) : g.moveTo(sx + rr, sy); } g.closePath(); });
    cutPaper(g, '#ff6a40', 0.45, () => g.arc(sx, sy, 34, 0, TAU), () => { M.ruyi(g, sx, sy, 16); });
    for (const [cx, cy, w] of [[150, 96, 180], [820, 120, 170], [-90, 140, 120]]) { const x = ox + cx, y = oy + cy; cutPaper(g, '#c9a4d8', 0.5, () => pathPoly(g, deco(spline([[x - w / 2, y + 6], [x - w * 0.3, y - 8], [x, y - 18], [x + w * 0.25, y - 10], [x + w / 2, y + 4], [x + w * 0.2, y + 12], [x - w * 0.3, y + 12]]), 'scallop', 12, 3.4)), () => M.cloud(g, x, y, 7, 0, 1)); }
    for (const [x, w, h] of [[80, 120, 40], [890, 150, 50]]) cutPaper(g, '#8c6ca8', 0.5, () => pathPoly(g, spline([[ox + x - w, horizon + 6], [ox + x - w * 0.45, horizon - h * 0.8], [ox + x, horizon - h], [ox + x + w * 0.5, horizon - h * 0.7], [ox + x + w, horizon + 6]])));
    [['#b4cce6', 0, 0.42], ['#9ab8e0', 46, 0.34], ['#88a8d8', 104, 0.3]].forEach(([c, y0, a], i) => waveStrip(g, L, R, horizon + y0, i, c, a, ground));
    const bx = ox + 480, top = oy + 150;
    for (const x of [bx - 132, bx + 118]) cutPaper(g, '#6a3a20', 0.85, () => g.rect(x, top, 14, ground - top));
    cutPaper(g, '#5a2e18', 0.88, () => { g.moveTo(bx - 176, top - 4); g.quadraticCurveTo(bx - 90, top - 20, bx, top - 46); g.quadraticCurveTo(bx + 90, top - 20, bx + 176, top - 4); g.lineTo(bx + 160, top + 4); g.lineTo(bx - 160, top + 4); g.closePath(); }, () => { for (let i = -2; i <= 2; i++) M.cloud(g, bx + i * 44, top - 14 - (2 - Math.abs(i)) * 6, 5, 0, i < 0 ? -1 : 1); });
    cutPaper(g, '#e09a3c', 0.7, () => pathPoly(g, bellShape(bx, top + 14, 80, 74)), () => M.ruyi(g, bx, top + 44, 10));
    screenFinish(g, '#8a5a34');
  },
  // ② 霧港 — night harbour in fog: moored boat, a row of paper lanterns, fog bands
  mist(g) {
    const v = VIEW, ox = v.ox, oy = v.oy, L = -500, R = v.w + 500, horizon = oy + 310, ground = oy + GROUND;
    screenBase(g, ['#e4e6dc', '#a8b4b8', '#4e5c68'], '#fbf6e6');
    cutPaper(g, '#f2e4b0', 0.5, () => g.arc(ox + 230, oy + 110, 34, 0, TAU), () => { M.cloud(g, ox + 220, oy + 112, 9, 0, 1); });
    for (const [x, w, h] of [[120, 170, 60], [760, 190, 76], [1060, 120, 40]]) cutPaper(g, '#7e8ea0', 0.42, () => pathPoly(g, spline([[ox + x - w, horizon + 6], [ox + x - w * 0.4, horizon - h * 0.9], [ox + x, horizon - h], [ox + x + w * 0.5, horizon - h * 0.6], [ox + x + w, horizon + 6]])));
    // moored junk with a battened sail
    const bx = ox + 760, by = horizon + 24;
    cutPaper(g, '#4e4a52', 0.7, () => { g.moveTo(bx - 110, by - 14); g.quadraticCurveTo(bx, by + 20, bx + 120, by - 22); g.lineTo(bx + 100, by + 6); g.lineTo(bx - 90, by + 8); g.closePath(); }, () => { for (let i = 0; i < 6; i++) M.dot(g, bx - 70 + i * 28, by - 2, 3); });
    cutPaper(g, '#a87a5a', 0.55, () => { g.moveTo(bx - 6, by - 16); g.lineTo(bx - 70, by - 150); g.lineTo(bx + 40, by - 160); g.lineTo(bx + 30, by - 16); g.closePath(); }, () => { for (let i = 1; i < 6; i++) { const y = by - 16 - i * 26; g.rect(bx - 6 - i * 11 + 4, y - 2.5, 34 + i * 12, 4); } });
    [['#b8c6cc', 0, 0.4], ['#98aab4', 52, 0.32]].forEach(([c, y0, a], i) => waveStrip(g, L, R, horizon + y0, i, c, a, ground));
    // fog bands: pale scalloped paper strips
    for (const [y, a] of [[oy + 250, 0.35], [oy + 330, 0.3]]) cutPaper(g, '#f4f2ea', a, () => pathPoly(g, deco(spline([[L, y + 18], [L, y], [R, y - 4], [R, y + 18]]), 'scallop', 40, 10)));
    // lantern line across the dock
    const ly = oy + 120; g.strokeStyle = rgba(EDGE, 0.7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(ox - 40, ly - 20); g.quadraticCurveTo(ox + 480, ly + 50, ox + 1000, ly - 20); g.stroke();
    for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7, x = ox - 40 + t * 1040, y = (1 - t) * (1 - t) * (ly - 20) + 2 * (1 - t) * t * (ly + 50) + t * t * (ly - 20); cutPaper(g, '#e2502e', 0.6, () => pathPoly(g, ellipse(x, y + 20, 13, 15, 0, 30)), () => M.ruyi(g, x, y + 19, 6)); }
    for (const x of [ox + 40, ox + 920]) cutPaper(g, '#4a3a34', 0.8, () => g.rect(x - 7, oy + 260, 14, ground - oy - 260));
    screenFinish(g, '#6a6054');
  },
  // ③ 高塔 — high terrace by a many-eaved bell tower, geese crossing the sky
  tower(g) {
    const v = VIEW, ox = v.ox, oy = v.oy, R = v.w + 500, L = -500, ground = oy + GROUND;
    screenBase(g, ['#f6e4c4', '#d8b48a', '#7a5a4a'], '#fffaf0');
    for (const [cx, cy, w] of [[200, 90, 200], [700, 70, 160]]) { const x = ox + cx, y = oy + cy; cutPaper(g, '#d8b8a0', 0.45, () => pathPoly(g, deco(spline([[x - w / 2, y + 6], [x - w * 0.2, y - 16], [x + w * 0.25, y - 10], [x + w / 2, y + 4], [x, y + 12]]), 'scallop', 12, 3.4)), () => M.cloud(g, x, y, 7, 0, 1)); }
    // geese skein (V) — a nod to 花榮
    for (let i = 0; i < 7; i++) { const x = ox + 470 + (i - 3) * 26, y = oy + 70 + Math.abs(i - 3) * 13; cutPaper(g, '#4e3e4a', 0.6, () => { g.moveTo(x - 9, y); g.quadraticCurveTo(x, y - 6, x + 9, y - 2); g.quadraticCurveTo(x, y - 1, x - 9, y); }); }
    // the tower: stacked eaves with bells
    const tx = ox + 820;
    for (let k = 0; k < 5; k++) {
      const y = oy + 80 + k * 70, w = 70 + k * 12;
      cutPaper(g, '#7a3a2a', 0.65, () => g.rect(tx - w * 0.35, y, w * 0.7, 70), () => { g.rect(tx - 8, y + 18, 16, 30); });
      cutPaper(g, '#4e2a22', 0.8, () => { g.moveTo(tx - w, y + 6); g.quadraticCurveTo(tx - w * 0.4, y - 2, tx, y - 22); g.quadraticCurveTo(tx + w * 0.4, y - 2, tx + w, y + 6); g.lineTo(tx + w * 0.8, y + 10); g.lineTo(tx - w * 0.8, y + 10); g.closePath(); });
      for (const s of [-1, 1]) cutPaper(g, '#e0a040', 0.7, () => pathPoly(g, bellShape(tx + s * w * 0.95, y + 10, 14, 12)));
    }
    // terrace balustrade
    cutPaper(g, '#8a4a30', 0.7, () => g.rect(L, ground - 56, R - L, 8), () => { for (let x = L; x < R; x += 34) M.lozenge(g, x, ground - 52, 4, 2.4); });
    for (let x = ox - 60; x < ox + 1020; x += 68) cutPaper(g, '#8a4a30', 0.7, () => g.rect(x, ground - 48, 8, 48), () => M.dot(g, x + 4, ground - 24, 2));
    screenFinish(g, '#7a4a32');
  },
  // ④ 採石島 — terraced quarry cliffs with crackle-cut rock, stacked blocks, a stone bell
  quarry(g) {
    const v = VIEW, ox = v.ox, oy = v.oy, L = -500, R = v.w + 500, ground = oy + GROUND;
    screenBase(g, ['#f6dcb0', '#d49a5a', '#7a4a2a'], '#fff4dc');
    const terr = (y, col, a, seed) => { const poly = [{ x: L, y: ground + 4 }]; let x = L, yy = y; const r = rng(seed); while (x < R) { poly.push({ x, y: yy }); x += 60 + r() * 80; poly.push({ x, y: yy }); yy = y + (r() - 0.5) * 50; } poly.push({ x: R, y: yy }, { x: R, y: ground + 4 });
      cutPaper(g, col, a, () => pathPoly(g, poly), () => { for (let x = L + (seed * 37) % 160; x < R; x += 190) { M.crackle(g, x, y - 26, x + 60, y + 4, 16, 2.6, seed + x); } }); };
    terr(oy + 170, '#c49268', 0.4, 3); terr(oy + 250, '#b07c54', 0.34, 5); terr(oy + 330, '#9a6a46', 0.3, 9);
    // stacked stone blocks + a stone bell on a frame
    for (const [x, y, w, h] of [[60, 380, 70, 40], [80, 345, 50, 35], [880, 390, 80, 40], [895, 352, 50, 38]]) cutPaper(g, '#7e7468', 0.7, () => g.rect(ox + x, oy + y, w, h), () => M.dot(g, ox + x + w / 2, oy + y + h / 2, 3));
    const bx = ox + 480, top = oy + 150;
    cutPaper(g, '#5a3a24', 0.8, () => { g.rect(bx - 120, top, 12, ground - top); g.rect(bx + 108, top, 12, ground - top); g.rect(bx - 140, top - 10, 280, 12); });
    cutPaper(g, '#8a8a8a', 0.6, () => pathPoly(g, bellShape(bx, top + 4, 74, 66)), () => { M.crackle(g, bx - 30, top + 20, bx + 30, top + 70, 14, 2.4, 4); });
    screenFinish(g, '#6e4a2e');
  },
};
const STAGE_OF = { b1: 'dusk', b2: 'mist', b3: 'tower', b4: 'quarry' };

function frame(ctx) {
  const v = VIEW;
  ctx.fillStyle = '#2a140c'; ctx.fillRect(-500, -500, v.w + 1000, 512); ctx.fillRect(-500, v.h - 10, v.w + 1000, 520);
  ctx.fillStyle = '#9a2a20'; ctx.fillRect(-500, 10, v.w + 1000, 13);
  ctx.fillStyle = '#e0b040'; for (let x = 20; x < v.w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 23); ctx.quadraticCurveTo(x - 7, 30, x, 37); ctx.quadraticCurveTo(x + 7, 30, x, 23); ctx.fill(); }
}
function spark(ctx, sp) {
  const a = sp.age, x = VIEW.ox + sp.x, y = sp.y; if (a > 0.34) return;
  ctx.save();
  if (sp.kind === 'hit') {
    const R = 32 * Math.min(1, a / 0.05);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#ff6a3a';
    ctx.beginPath(); for (let i = 0; i < 24; i++) { const an = a * 2 + (i / 24) * TAU, rr = i % 2 ? R * 0.42 : R; ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd04a'; ctx.beginPath(); ctx.arc(x, y, R * 0.35, 0, TAU); ctx.fill();
    for (let i = 0; i < 9; i++) { const an = (sp.dir > 0 ? 0 : Math.PI) + (i - 4) * 0.36, d = 18 + a * 300; ctx.save(); ctx.translate(x + Math.cos(an) * d, y + Math.sin(an) * d + a * a * 600); ctx.rotate(a * 12 + i); ctx.fillStyle = ['#ff6a3a', '#ffd04a', '#5aa0d8'][i % 3]; ctx.beginPath(); M.lozenge(ctx, 0, 0, 2.4, 4.2); ctx.fill(); ctx.restore(); }
  } else {
    const R = 10 + a * 110; ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 1 - a / 0.34; ctx.fillStyle = '#6ab8e8';
    ctx.beginPath(); for (let i = 0; i < 16; i++) { const an = (i / 16) * TAU, rr = i % 2 ? R * 0.75 : R; ctx.lineTo(x + Math.cos(an) * rr * 0.7, y + Math.sin(an) * rr); } ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawShot(ctx, s, kind) {
  if (!s.shot) return;
  const x = VIEW.ox + s.shot.x, y = s.shot.y; ctx.save(); ctx.globalCompositeOperation = 'multiply';
  if (kind === 'arrow') { ctx.strokeStyle = '#3a2010'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 34, y); ctx.stroke(); ctx.fillStyle = '#4a4a52'; ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + 1, y - 3); ctx.lineTo(x + 1, y + 3); ctx.fill(); ctx.fillStyle = '#d23a2a'; ctx.beginPath(); ctx.moveTo(x + 28, y); ctx.lineTo(x + 36, y - 4); ctx.lineTo(x + 36, y + 4); ctx.fill(); }
  else { ctx.fillStyle = '#8a929a'; ctx.beginPath(); ctx.ellipse(x, y, 5, 4.2, s.tAbs * 9, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(80,80,90,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 6, y); ctx.lineTo(x + 30, y); ctx.stroke(); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.9; ctx.fillStyle = 'rgba(255,250,220,0.8)'; ctx.beginPath(); ctx.arc(x, y, 2, 0, TAU); ctx.fill();
  ctx.restore();
}

class Board {
  constructor(canvas, hero, boss, role, closeup) {
    this.cv = canvas; this.ctx = canvas.getContext('2d', q.has('bench') ? { willReadFrequently: true } : undefined);
    this.hero = hero; this.boss = boss; this.closeup = closeup;
    this.cssH = closeup ? 470 : H; canvas.width = Math.round(W * dpr); canvas.height = Math.round(this.cssH * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = this.cssH + 'px';
    const [k, tx, ty] = viewMatrix(1); this.K = k * (closeup ? 3 : 1) * dpr; this.TX = tx * dpr; this.TY = ty * dpr;
    this.hp = baked(hero, this.K); this.bp = baked(boss, this.K);
    this.layer = makeLayer(this.K);
    this.bg = document.createElement('canvas'); this.bg.width = canvas.width; this.bg.height = canvas.height;
    const g = this.bg.getContext('2d');
    if (closeup) {
      g.setTransform(k * dpr, 0, 0, k * dpr, 0, -40 * dpr); screenBase(g, ['#fbe8c4', '#e2b47e', '#9a6a44'], '#fffaea');
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(60,24,8,0.7)'; g.font = `${13 * dpr}px system-ui, "PingFang TC", sans-serif`;
      g.fillText(`3× 近看 · 巡者 ${hero.name}`, 14 * dpr, 22 * dpr); const t = `${boss.name}`; g.fillText(t, (W - 14) * dpr - g.measureText(t).width, 22 * dpr);
    } else { g.setTransform(this.K, 0, 0, this.K, this.TX, this.TY); STAGES[STAGE_OF[role]](g); }
    this.ms = 0;
  }
  draw(s) {
    const ctx = this.ctx, [hero, boss] = s.fighters;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.bg, 0, 0);
    if (this.closeup) {
      const k = this.K, gy = (this.cssH - 18) * dpr;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      drawPuppet(ctx, this.layer, this.hp, this.hero, hero, (200 * dpr) / k, gy / k, s.tAbs);
      drawPuppet(ctx, this.layer, this.bp, this.boss, boss, (650 * dpr) / k, gy / k, s.tAbs);
      return;
    }
    ctx.setTransform(this.K, 0, 0, this.K, this.TX, this.TY);
    let flare = 0.05 * Math.sin(s.tAbs * 9) + 0.03 * Math.sin(s.tAbs * 23);
    for (const sp of s.sparks) if (sp.kind === 'hit') flare += Math.max(0, 0.5 - sp.age * 2.2);
    if (flare > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.55, flare); ctx.drawImage(glow(), VIEW.ox - 40, VIEW.oy - 160, 1040, 900); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    ctx.save(); ctx.translate(s.shake * 0.6, 0);
    const order = s.t < 2.45 ? [boss, hero] : [hero, boss];
    for (const f of order) drawPuppet(ctx, this.layer, f === hero ? this.hp : this.bp, f === hero ? this.hero : this.boss, f, VIEW.ox + f.x, GROUND, s.tAbs);
    drawShot(ctx, s, this.boss.shot);
    for (const sp of s.sparks) spark(ctx, sp);
    ctx.restore();
    frame(ctx);
  }
}

// ---------- page ----------
const build = (role, i) => ROSTER[role][i](SCALE[role] * ART);
const heroes = [build('hero', 0), build('hero', 1)];
const ROLE_INFO = {
  b1: ['① 石階匠・岩伯 的位置', '潮腳', '慢、重、前傾才出直拳（預警亮拳）、掃腿'],
  b2: ['② 霧中燈夫・羽 的位置', '霧港', '霧構後撤閃避 → 回身刺；燈桿突刺前燈先亮'],
  b3: ['③ 鈴弦少女・鳴 的位置', '高塔', '遠程輕弦 / 連弦、繫鈴減速圈；貼近才有破綻'],
  b4: ['④ 礦脈師・磐山 的位置', '採石島', '崩岩（頭頂白光、護體）、震地衝擊波、二連拳'],
};
const boards = [], root = document.getElementById('board');
const heroInfo = document.getElementById('heroes');
heroInfo.innerHTML = heroes.map((h, i) => `<p><b class="h">巡者 ${'AB'[i]} · ${h.name}</b> <span class="src">取材：${h.src}</span><br>${h.fit}</p>`).join('');
for (const role of ['b1', 'b2', 'b3', 'b4']) {
  const bs = [build(role, 0), build(role, 1)], [title, island, moves] = ROLE_INFO[role];
  const sec = document.createElement('section');
  sec.innerHTML = `<h2>${title} <small>（${island}・招式：${moves}）</small></h2>
    <div class="row">${bs.map((b, i) => `<figure><canvas data-k="${role}${i}a"></canvas><figcaption><b>${'AB'[i]}</b>　巡者 ${heroes[i].name} vs <span class="b">${b.name}</span>　遊戲實際比例（人物 ×1.12）</figcaption></figure>`).join('')}</div>
    <div class="row">${bs.map((b, i) => `<figure><canvas data-k="${role}${i}b"></canvas></figure>`).join('')}</div>
    <div class="ideas">${bs.map((b, i) => `<p><b class="b">${'AB'[i]} · ${b.name}</b> <span class="src">取材：${b.src}</span><br>${b.fit}</p>`).join('')}</div>
    <div class="meter">每幀繪製（遊戲畫面 / 近看）：A <span data-ms="${role}0">–</span> ms · B <span data-ms="${role}1">–</span> ms</div>`;
  root.appendChild(sec);
  bs.forEach((b, i) => {
    const tl = makeTimeline(role, heroes[i].S, b.S);
    boards.push({ tl, st: new Board(sec.querySelector(`[data-k="${role}${i}a"]`), heroes[i], b, role, false), cu: new Board(sec.querySelector(`[data-k="${role}${i}b"]`), heroes[i], b, role, true), out: sec.querySelector(`[data-ms="${role}${i}"]`), a: 0, b: 0 });
  });
}

let speed = 1, paused = q.has('pause'), t = q.has('t') ? +q.get('t') : 0, last = performance.now(), n = 0;
const pauseBtn = document.getElementById('pause'), speedBtn = document.getElementById('speed');
pauseBtn.onclick = () => { paused = !paused; pauseBtn.textContent = paused ? '▶ 播放' : '❚❚ 暫停'; };
speedBtn.onclick = () => { speed = speed === 1 ? 0.25 : 1; speedBtn.textContent = speed === 1 ? '速度：1×' : '速度：0.25×'; };
document.getElementById('hitframe').onclick = () => { paused = true; t = 1.41; pauseBtn.textContent = '▶ 播放'; };
document.getElementById('tellframe').onclick = () => { paused = true; t = 2.85; pauseBtn.textContent = '▶ 播放'; };
if (paused) pauseBtn.textContent = '▶ 播放';
function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!paused) t += dt * speed;
  for (const bd of boards) {
    const s = bd.tl(t);
    let t0 = performance.now(); bd.st.draw(s); bd.a = bd.a ? bd.a * 0.95 + (performance.now() - t0) * 0.05 : performance.now() - t0;
    t0 = performance.now(); bd.cu.draw(s); bd.b = bd.b ? bd.b * 0.95 + (performance.now() - t0) * 0.05 : performance.now() - t0;
  }
  if (++n % 20 === 0) for (const bd of boards) bd.out.textContent = `${bd.a.toFixed(2)} / ${bd.b.toFixed(2)}`;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.__boards = boards;
void band; void SL;
