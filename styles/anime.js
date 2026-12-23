// (D) 日系動畫厚塗 — anime "thick paint": every part gets a 3-tone gradient (highlight / mid / shadow) along the
// light, a warm rim light on the sun side, thin coloured line art, bigger heads (×1.22) with expressive eyes.
// Hits: radial speed lines, additive light burst, shard sparks. Stage: painterly dusk gradients + sea glitter.
import { VIEW, W, GROUND, viewMatrix, primPath, primSize, star } from './rig2.js';
import { CONFIG } from '../src/config.js';
const CONF = CONFIG.arena, TAU = Math.PI * 2;
export const HEAD_K = 1.22;
const LW = { x: 0.55, y: -0.835 };                 // sun low on the right

export class AnimeStyle {
  constructor(canvas) { this.cv = canvas; this.ctx = canvas.getContext('2d'); this.zoom = 1; this.bg = null; }
  set(o) { Object.assign(this, o); this.bg = null; }
  base() { const d = this.cv.width / W, [k, tx, ty] = viewMatrix(this.zoom); return [k * d, tx * d, ty * d, k]; }

  draw(scene) {
    const ctx = this.ctx, [K, TX, TY, k] = this.base();
    if (!this.bg) {
      this.bg = Object.assign(document.createElement('canvas'), { width: this.cv.width, height: this.cv.height });
      const g = this.bg.getContext('2d'); g.setTransform(K, 0, 0, K, TX, TY); paintStage(g);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.bg, 0, 0);
    ctx.setTransform(K, 0, 0, K, TX, TY);
    living(ctx, scene.tAbs);
    const ol = 1.5 / k;
    const hero = scene.fighters[0], t = scene.t;
    // hero's 崩岩: horizontal speed lines behind the fighters while the hammer comes down
    if (t > 1.22 && t < 1.5) speedLines(ctx, hero, (t - 1.22) / 0.28);
    for (const f of scene.fighters) {
      const g = ctx.createRadialGradient(VIEW.ox + f.x, GROUND + 3, 4, VIEW.ox + f.x, GROUND + 3, 46 * f.S);
      g.addColorStop(0, 'rgba(60,20,50,0.5)'); g.addColorStop(1, 'rgba(60,20,50,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(VIEW.ox + f.x, GROUND + 3, 46 * f.S, 9, 0, 0, TAU); ctx.fill();
    }
    ctx.save(); ctx.translate(scene.shake, 0);
    for (const sp of scene.sparks) if (sp.kind === 'hit' && sp.age < 0.22) focusLines(ctx, sp);
    for (const f of scene.order) this.fighter(ctx, f, ol, t);
    for (const sp of scene.sparks) spark(ctx, sp);
    ctx.restore();
  }

  fighter(ctx, f, ol, t) {
    const P = f.prims, pal = f.pal, lx = LW.x * f.facing, ly = LW.y;
    ctx.save(); ctx.translate(VIEW.ox + f.x, GROUND); ctx.scale(f.facing, 1);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (f.glow > 0) {                                   // tell: soft warm aura (additive)
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 * f.glow;
      ctx.strokeStyle = '#ffb860'; ctx.lineWidth = 14;
      ctx.beginPath(); for (const q of P) primPath(ctx, q); ctx.stroke();
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    const line = f.flash ? '#8090c0' : shadeHex(pal.outline, 0.15);
    for (let i = 0; i < P.length;) {
      let j = i; while (j < P.length && P[j].g === P[i].g) j++;
      ctx.beginPath(); for (let q = i; q < j; q++) primPath(ctx, P[q]);
      ctx.lineWidth = ol * 2; ctx.strokeStyle = line; ctx.stroke(); ctx.fillStyle = line; ctx.fill();
      for (let q = i; q < j; q++) {
        const pr = P[q], tones = pal[pr.m], back = pr.back;
        const c = center(pr), r = primSize(pr) * (pr.k === 'poly' ? 1.3 : 1.05);
        let fill;
        if (f.flash) fill = '#ffffff';
        else {
          fill = ctx.createLinearGradient(c.x + lx * r, c.y + ly * r, c.x - lx * r, c.y - ly * r);
          fill.addColorStop(0, back ? tones[1] : tones[0]); fill.addColorStop(0.42, back ? shadeHex(tones[1], -0.12) : tones[1]);
          fill.addColorStop(0.58, back ? shadeHex(tones[2], -0.15) : tones[2]); fill.addColorStop(1, shadeHex(tones[2], back ? -0.3 : -0.12));
        }
        ctx.fillStyle = fill; ctx.beginPath(); primPath(ctx, pr); ctx.fill();
        if (pr.hi && !f.flash) {                        // glossy specular
          ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath();
          ctx.ellipse(c.x + lx * r * 0.45, c.y + ly * r * 0.45, r * 0.32, r * 0.15, -0.6 * f.facing, 0, TAU); ctx.fill();
        }
      }
      // rim light: a thin warm crescent on the sun-facing edge of each part (part minus itself shifted off the light)
      if (!f.flash) {
        ctx.fillStyle = '#ffe9b8';
        for (let q = i; q < j; q++) {
          const pr = P[q]; if (primSize(pr) < 3) continue;
          ctx.globalAlpha = pr.back ? 0.3 : 0.75;
          ctx.save(); ctx.beginPath(); primPath(ctx, pr); ctx.clip();
          ctx.beginPath(); primPath(ctx, pr, -lx * 1.8, -ly * 1.8); ctx.rect(-300, -400, 600, 500); ctx.fill('evenodd');
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      i = j;
    }
    if (!f.flash) face(ctx, f, t);
    if (f.glow > 0) {                                   // fist tell: light bloom + rotating rays
      const h = f.J.hF, R = (22 + 12 * f.glow) * f.S;
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, R);
      g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(0.3, 'rgba(255,200,90,0.8)'); g.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, h.y, R, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,190,0.7)';
      for (let i = 0; i < 6; i++) { const a = t * 3 + i * TAU / 6; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.x + Math.cos(a - 0.06) * R * 1.6, h.y + Math.sin(a - 0.06) * R * 1.6); ctx.lineTo(h.x + Math.cos(a + 0.06) * R * 1.6, h.y + Math.sin(a + 0.06) * R * 1.6); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }
}

const center = (q) => (q.k === 'circ' ? q.c : q.k === 'cap' ? { x: (q.a.x + q.b.x) / 2, y: (q.a.y + q.b.y) / 2 }
  : { x: q.pts.reduce((s, p) => s + p.x, 0) / q.pts.length, y: q.pts.reduce((s, p) => s + p.y, 0) / q.pts.length });

function shadeHex(hex, k) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

// big expressive anime eye + brows + mouth; changes with the moment in the loop
function face(ctx, f, t) {
  const { Hd } = f.HF, S = f.S * HEAD_K, hero = f.who === 'hero';
  const e = hero ? Hd(6.2, 1.4) : Hd(6.6, 2);
  const hurt = !hero && t > 1.38 && t < 1.85, shout = hero && t > 1.25 && t < 1.7, fierce = !hero && t > 2.6 && t < 3.1;
  if (hurt) {                                          // squeezed-shut ">" eye
    ctx.strokeStyle = '#3a1a10'; ctx.lineWidth = 1.6 * S; ctx.beginPath();
    ctx.moveTo(e.x - 2.5 * S, e.y - 2.4 * S); ctx.lineTo(e.x + 1.5 * S, e.y); ctx.lineTo(e.x - 2.5 * S, e.y + 2.4 * S); ctx.stroke();
  } else {
    const ew = (hero ? 2.6 : 2.1) * S, eh = (hero ? 3.8 : 2.6) * S;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(e.x, e.y, ew, eh, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = hero ? '#1f8f8a' : '#5a3a26'; ctx.beginPath(); ctx.ellipse(e.x + 0.6 * S, e.y + 0.2 * S, ew * 0.72, eh * 0.78, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#10161e'; ctx.beginPath(); ctx.ellipse(e.x + 0.8 * S, e.y + 0.3 * S, ew * 0.38, eh * 0.45, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(e.x + 1.4 * S, e.y - 1.2 * S, 0.9 * S, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(e.x - 0.2 * S, e.y + 1.4 * S, 0.45 * S, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1a1020'; ctx.lineWidth = 1.3 * S; ctx.beginPath(); ctx.moveTo(e.x - ew - 0.4 * S, e.y - eh * 0.5); ctx.quadraticCurveTo(e.x, e.y - eh * 1.25, e.x + ew + 0.8 * S, e.y - eh * 0.6); ctx.stroke();
    if (fierce) { ctx.fillStyle = 'rgba(255,240,180,0.9)'; star(ctx, e.x + 1.2 * S, e.y - 1 * S, 3 * S, 0.8 * S, 4, t * 4); ctx.fill(); }
  }
  // brows
  ctx.strokeStyle = hero ? '#28213c' : '#e8e0d4'; ctx.lineWidth = (hero ? 1.4 : 2.6) * S; ctx.beginPath();
  const b0 = Hd(2.2, hero ? 5.6 : 5.2), b1 = Hd(9.4, hero ? (shout ? 4 : 5) : (fierce ? 3.6 : 4.8));
  ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
  if (hero) {                                          // mouth: shout on the heavy, set line otherwise
    const m = Hd(7.6, -5.4);
    if (shout) { ctx.fillStyle = '#5a1a24'; ctx.beginPath(); ctx.ellipse(m.x, m.y, 1.8 * S, 1.4 * S, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff8a8a'; ctx.beginPath(); ctx.ellipse(m.x, m.y + 0.6 * S, 1 * S, 0.5 * S, 0, 0, TAU); ctx.fill(); }
    else { ctx.strokeStyle = '#a05a48'; ctx.lineWidth = 0.9 * S; ctx.beginPath(); ctx.moveTo(m.x - 1.6 * S, m.y); ctx.lineTo(m.x + 1.2 * S, m.y - 0.3 * S); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,120,120,0.35)'; const c = Hd(4, -2.4); ctx.beginPath(); ctx.ellipse(c.x, c.y, 2.2 * S, 1 * S, 0, 0, TAU); ctx.fill();
  }
}

function speedLines(ctx, f, k) {
  ctx.save(); ctx.globalAlpha = 0.55 * Math.sin(k * Math.PI);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 14; i++) {
    const y = GROUND - 30 - ((i * 37) % 170), len = 80 + ((i * 53) % 120), x = VIEW.ox + f.x - 60 - ((i * 71 + k * 400) % 260);
    ctx.beginPath(); ctx.moveTo(x, y - 1.2); ctx.lineTo(x + len, y); ctx.lineTo(x, y + 1.2); ctx.fill();
  }
  ctx.restore();
}

function focusLines(ctx, sp) {                      // 集中線 radiating from the impact
  const x = VIEW.ox + sp.x, y = sp.y, a = 1 - sp.age / 0.22;
  ctx.save(); ctx.globalAlpha = 0.6 * a; ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 28; i++) {
    const an = i * TAU / 28 + (i % 3) * 0.05, r0 = 70 + (i % 4) * 14, r1 = 420;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0);
    ctx.lineTo(x + Math.cos(an + 0.012) * r1, y + Math.sin(an + 0.012) * r1); ctx.lineTo(x + Math.cos(an - 0.012) * r1, y + Math.sin(an - 0.012) * r1); ctx.fill();
  }
  ctx.restore();
}

function spark(ctx, sp) {
  const a = sp.age, x = VIEW.ox + sp.x, y = sp.y;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (sp.kind === 'hit') {
    if (a > 0.32) { ctx.restore(); return; }
    const k = Math.min(1, a / 0.04), fade = 1 - Math.max(0, (a - 0.08) / 0.24), R = 60 * k;
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, `rgba(255,255,255,${fade})`); g.addColorStop(0.25, `rgba(255,220,120,${0.9 * fade})`); g.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
    ctx.globalAlpha = fade; ctx.fillStyle = '#fffbe8';
    for (let i = 0; i < 9; i++) {                       // sharp shards flying along the blow
      const an = (sp.dir > 0 ? 0 : Math.PI) + (i - 4) * 0.28, L = R * (0.9 + (i % 3) * 0.45) + a * 260;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * L * 0.35, y + Math.sin(an) * L * 0.35);
      ctx.lineTo(x + Math.cos(an + 0.04) * L, y + Math.sin(an + 0.04) * L); ctx.lineTo(x + Math.cos(an) * L * 1.12, y + Math.sin(an) * L * 1.12); ctx.fill();
    }
    ctx.strokeStyle = `rgba(255,230,160,${fade})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 20 + a * 260, 0, TAU); ctx.stroke();
  } else {
    if (a > 0.26) { ctx.restore(); return; }
    const fade = 1 - a / 0.26, R = 10 + a * 140;
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, `rgba(220,250,255,${fade})`); g.addColorStop(1, 'rgba(80,170,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(170,230,255,${fade})`; ctx.lineWidth = 3;
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + 0.5; ctx.lineTo(x + Math.cos(an) * R * 0.7, y + Math.sin(an) * R); } ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
}

// ---------- painterly 潮腳 ----------
function paintStage(g) {
  const v = VIEW, ox = v.ox, oy = v.oy, horizon = oy + 300, ground = oy + GROUND, L = -400, R = v.w + 400;
  const sky = g.createLinearGradient(0, oy - 200, 0, horizon);
  sky.addColorStop(0, '#1e1a4a'); sky.addColorStop(0.35, '#5a3478'); sky.addColorStop(0.62, '#c8507a'); sky.addColorStop(0.85, '#ff8a5a'); sky.addColorStop(1, '#ffd08a');
  g.fillStyle = sky; g.fillRect(L, oy - 400, R - L, horizon - oy + 401);
  // stars at the top
  g.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 40; i++) g.fillRect(ox + ((i * 97) % 1100) - 70, oy + ((i * 53) % 90) - 20, 1.6, 1.6);
  const sx = ox + 650, sy = horizon - 6;
  let gg = g.createRadialGradient(sx, sy, 10, sx, sy, 260);
  gg.addColorStop(0, 'rgba(255,250,220,1)'); gg.addColorStop(0.15, 'rgba(255,220,150,0.8)'); gg.addColorStop(0.5, 'rgba(255,150,100,0.25)'); gg.addColorStop(1, 'rgba(255,120,100,0)');
  g.fillStyle = gg; g.fillRect(sx - 260, sy - 260, 520, 520);
  // long anime clouds: dark violet bodies, bright pink-gold undersides lit by the sun below
  for (const [cx, cy, w] of [[120, 92, 210], [440, 58, 150], [780, 128, 230], [1010, 80, 170], [-90, 150, 160]]) {
    const x = ox + cx, y = oy + cy;
    const cg = g.createLinearGradient(0, y - 22, 0, y + 12);
    cg.addColorStop(0, '#6a3c7e'); cg.addColorStop(0.6, '#b05a86'); cg.addColorStop(1, '#ffc0a0');
    g.fillStyle = cg;
    g.beginPath(); g.ellipse(x, y, w / 2, 11, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(x - w * 0.12, y - 9, w * 0.24, 11, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(x + w * 0.16, y - 6, w * 0.2, 9, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,230,190,0.85)'; g.fillRect(x - w * 0.42, y + 8, w * 0.84, 2);
  }
  const sea = g.createLinearGradient(0, horizon, 0, ground);
  sea.addColorStop(0, '#9a6a9e'); sea.addColorStop(0.25, '#4e5c9a'); sea.addColorStop(1, '#1e3a66');
  g.fillStyle = sea; g.fillRect(L, horizon, R - L, ground - horizon);
  for (const [x, w, h] of [[90, 110, 34], [300, 70, 20], [860, 140, 44], [1150, 90, 26], [-220, 90, 30]]) {
    const ig = g.createLinearGradient(0, horizon - h, 0, horizon);
    ig.addColorStop(0, '#7a5a96'); ig.addColorStop(1, '#a07aa8');
    g.fillStyle = ig; g.beginPath(); g.moveTo(ox + x - w, horizon + 1); g.quadraticCurveTo(ox + x - w * 0.4, horizon - h, ox + x, horizon - h * 0.9); g.quadraticCurveTo(ox + x + w * 0.5, horizon - h * 0.7, ox + x + w, horizon + 1); g.fill();
  }
  gg = g.createLinearGradient(sx - 90, 0, sx + 90, 0);
  gg.addColorStop(0, 'rgba(255,210,150,0)'); gg.addColorStop(0.5, 'rgba(255,230,170,0.55)'); gg.addColorStop(1, 'rgba(255,210,150,0)');
  g.fillStyle = gg; g.fillRect(sx - 90, horizon, 180, ground - horizon);
  // bell frame: painted wood with warm light on the right faces
  const bx = ox + 480, top = oy + 150;
  for (const x of [bx - 130, bx + 116]) {
    const wg = g.createLinearGradient(x, 0, x + 14, 0); wg.addColorStop(0, '#3a2218'); wg.addColorStop(0.6, '#6a4228'); wg.addColorStop(1, '#d08a54');
    g.fillStyle = wg; g.fillRect(x, top, 14, ground - top);
  }
  const rg = g.createLinearGradient(0, top - 42, 0, top + 10); rg.addColorStop(0, '#6a3e2a'); rg.addColorStop(1, '#2e1a12');
  g.fillStyle = rg; g.beginPath(); g.moveTo(bx - 172, top - 6); g.lineTo(bx, top - 42); g.lineTo(bx + 172, top - 6); g.closePath(); g.fill();
  g.fillStyle = '#ffb070'; g.fillRect(bx, top - 42, 172, 2);
  const bg2 = g.createLinearGradient(0, top - 6, 0, top + 10); bg2.addColorStop(0, '#b07a50'); bg2.addColorStop(1, '#5a3622');
  g.fillStyle = bg2; g.fillRect(bx - 150, top - 6, 300, 16);
  // deck with perspective-ish gradient + glossy edges
  const dg = g.createLinearGradient(0, ground, 0, v.h + 300); dg.addColorStop(0, '#b07a52'); dg.addColorStop(0.4, '#6e4430'); dg.addColorStop(1, '#2a1810');
  g.fillStyle = dg; g.fillRect(L, ground, R - L, v.h - ground + 400);
  for (let row = 0; row < 12; row++) {
    const y = ground + 6 + row * 22;
    g.fillStyle = 'rgba(30,14,8,0.45)'; g.fillRect(L, y + 18, R - L, 3);
    g.fillStyle = 'rgba(255,210,160,0.18)'; g.fillRect(L, y, R - L, 2);
    for (let x = (ox % 70) - 490 + (row % 2 ? 35 : 0); x < R; x += 70) { g.fillStyle = 'rgba(30,14,8,0.35)'; g.fillRect(x, y, 2, 18); }
  }
  gg = g.createLinearGradient(0, ground - 2, 0, ground + 6); gg.addColorStop(0, '#ffd0a0'); gg.addColorStop(1, '#a06a44');
  g.fillStyle = gg; g.fillRect(L, ground, R - L, 6);
  for (const ax of [CONF.left - 14, CONF.right + 2]) {
    const pg = g.createLinearGradient(ox + ax, 0, ox + ax + 12, 0); pg.addColorStop(0, '#2a180e'); pg.addColorStop(1, '#a06a44');
    g.fillStyle = pg; g.fillRect(ox + ax, ground - 46, 12, 50); g.fillStyle = '#ffd0a0'; g.fillRect(ox + ax - 2, ground - 52, 16, 6);
  }
}

function living(ctx, t) {
  const v = VIEW, horizon = v.oy + 300, ground = v.oy + GROUND, sx = v.ox + 650;
  // glitter on the water: twinkling crosses near the sun path, softer streaks elsewhere
  for (let i = 0; i < 26; i++) {
    const x = sx - 110 + ((i * 47) % 220) + Math.sin(t * 0.8 + i) * 6, y = horizon + 8 + ((i * 29) % (ground - horizon - 20)), a = 0.5 + 0.5 * Math.sin(t * 5 + i * 1.7);
    ctx.fillStyle = `rgba(255,240,200,${0.8 * a})`; ctx.fillRect(x - 4 * a, y, 8 * a, 1.2); ctx.fillRect(x - 0.6, y - 2.5 * a, 1.2, 5 * a);
  }
  ctx.fillStyle = 'rgba(200,220,255,0.35)';
  for (let i = 0; i < 10; i++) { const y = horizon + 30 + ((i * 37) % (ground - horizon - 40)), x = ((i * 173 + t * 16) % (v.w + 80)) - 40; ctx.fillRect(x, y, 22, 1.5); }
  // the bell: metallic gradient with a hot specular streak
  const bx = v.ox + 480, top = v.oy + 160;
  ctx.save(); ctx.translate(bx, top); ctx.rotate(Math.sin(t * 0.7) * 0.012);
  ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 14); ctx.stroke();
  const bg = ctx.createLinearGradient(-50, 0, 50, 0);
  bg.addColorStop(0, '#5a3414'); bg.addColorStop(0.35, '#b07830'); bg.addColorStop(0.62, '#ffe0a0'); bg.addColorStop(0.72, '#e0a050'); bg.addColorStop(1, '#6a3e18');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(-20, 14); ctx.quadraticCurveTo(-26, 30, -30, 70); ctx.quadraticCurveTo(-36, 92, -50, 98);
  ctx.lineTo(50, 98); ctx.quadraticCurveTo(36, 92, 30, 70); ctx.quadraticCurveTo(26, 30, 20, 14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,20,10,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,240,0.8)'; ctx.fillRect(10, 24, 3, 62);
  ctx.restore();
}
