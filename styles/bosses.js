// Boss design board (bosses ②–④, three original 平塗 options each). Board-only code: it reuses the game's
// skeleton (src/poses.js + solveInto) and the finished 巡者 (src/cel.js) but does not touch the game.
import { POSES, MOVE_POSES, lerpPose } from '../src/poses.js';
import { newJoints, solveInto, drawCel, CEL } from './old/cel.js';
import { CONFIG } from '../src/config.js';

const TAU = Math.PI * 2;
const K = 0.72;                                   // world → css px, same fit as a 844×390 phone
const WW = 580, WH = 320, GY = 272;               // world window shown in each cell
const HERO_X = 170, BOSS_X = 420;
const dpr = Math.min(devicePixelRatio || 1, 2);

// ---------- tiny cel kit (allocation is fine on a design board) ----------
const V = (x, y) => ({ x, y });
const lerpV = (a, b, t) => V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
function shadeHex(hex, k) {                        // k < 0 darker, k > 0 lighter
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
const M = (lit, shade) => ({ lit, shade, bl: shade, bs: shadeHex(shade, -0.3) });

function frameOf(J, S) {
  const dx = J.chest.x - J.hip.x, dy = J.chest.y - J.hip.y, d = Math.hypot(dx, dy) || 1, u = V(dx / d, dy / d), n = V(-u.y, u.x);
  const f = V(Math.cos(J.ha), Math.sin(J.ha)), up = V(Math.sin(J.ha), -Math.cos(J.ha));
  return {
    T: (b, fw, uv) => V(b.x + (n.x * fw + u.x * uv) * S, b.y + (n.y * fw + u.y * uv) * S),
    Hd: (fw, uv) => V(J.head.x + (f.x * fw + up.x * uv) * S, J.head.y + (f.y * fw + up.y * uv) * S),
    off: (p, x, y) => V(p.x + x * S, p.y + y * S),
  };
}

function builder(S) {
  const P = []; let g = 0, back = false;
  return {
    P,
    group(b) { g++; back = !!b; },
    cap(a, b, r0, r1, m) { P.push({ k: 'cap', a, b, r0: r0 * S, r1: r1 * S, m, g, back }); },
    circ(c, r, m, hi) { P.push({ k: 'circ', c, r: r * S, m, g, back, hi }); },
    poly(pts, m, sz = 6) { P.push({ k: 'poly', pts, m, g, back, sz: sz * S }); },
  };
}

function path(ctx, q, ox = 0, oy = 0, sh = 0) {
  if (q.k === 'circ') { ctx.moveTo(q.c.x + ox + q.r - sh, q.c.y + oy); ctx.arc(q.c.x + ox, q.c.y + oy, q.r - sh, 0, TAU); return; }
  if (q.k === 'cap') {
    const ax = q.a.x + ox, ay = q.a.y + oy, bx = q.b.x + ox, by = q.b.y + oy, r0 = q.r0 - sh, r1 = q.r1 - sh, L = Math.hypot(bx - ax, by - ay);
    if (L < Math.abs(r0 - r1) + 0.01) { const r = Math.max(r0, r1); ctx.moveTo(ax + r, ay); ctx.arc(ax, ay, r, 0, TAU); return; }
    const th = Math.atan2(by - ay, bx - ax), al = Math.acos((r0 - r1) / L);
    ctx.arc(bx, by, r1, th - al, th + al); ctx.arc(ax, ay, r0, th + al, th - al + TAU); ctx.closePath(); return;
  }
  ctx.moveTo(q.pts[0].x + ox, q.pts[0].y + oy);
  for (let i = 1; i < q.pts.length; i++) ctx.lineTo(q.pts[i].x + ox, q.pts[i].y + oy);
  ctx.closePath();
}

function star(ctx, x, y, R, r, n, rot, fill, line, lw) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + (i / (n * 2)) * TAU, rr = i % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (line) { ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.stroke(); }
}

// same look as drawCel in the game: group outlines, one base + one hard shadow tone, warm halo on the tell
function drawPrims(ctx, P, outline, facing, glow) {
  const lx = 0.55 * facing, ly = -0.835, OL = 3;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (glow > 0) {
    ctx.beginPath(); for (const q of P) path(ctx, q);
    ctx.globalAlpha = 0.25 + 0.3 * glow; ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = OL * 2 + 16; ctx.stroke();
    ctx.globalAlpha = 0.5 + 0.45 * glow; ctx.strokeStyle = '#fff4b8'; ctx.lineWidth = OL * 2 + 8; ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (let i = 0; i < P.length;) {
    let j = i; while (j < P.length && P[j].g === P[i].g) j++;
    ctx.beginPath(); for (let q = i; q < j; q++) path(ctx, P[q]);
    ctx.lineWidth = OL * 2; ctx.strokeStyle = outline; ctx.stroke(); ctx.fillStyle = outline; ctx.fill();
    for (let q = i; q < j; q++) {
      const pr = P[q], m = pr.m, lit = pr.back ? m.bl : m.lit, shade = pr.back ? m.bs : m.shade;
      ctx.fillStyle = shade; ctx.beginPath(); path(ctx, pr); ctx.fill();
      ctx.fillStyle = lit;
      if (pr.k === 'poly') { ctx.save(); ctx.clip(); ctx.beginPath(); path(ctx, pr, lx * pr.sz, ly * pr.sz); ctx.fill(); ctx.restore(); }
      else {
        const r = pr.k === 'circ' ? pr.r : Math.min(pr.r0, pr.r1), d = r * 0.3;
        ctx.beginPath(); path(ctx, pr, lx * d, ly * d, d); ctx.fill();
        if (pr.hi) { ctx.fillStyle = shadeHex(m.lit.startsWith('#') ? m.lit : '#ffffff', 0.55); ctx.beginPath(); ctx.ellipse(pr.c.x + lx * r * 0.45, pr.c.y + ly * r * 0.45, r * 0.3, r * 0.17, -0.6 * facing, 0, TAU); ctx.fill(); }
      }
    }
    i = j;
  }
}

function eye(ctx, p, S, col, big) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(p.x, p.y, (big ? 1.9 : 1.5) * S, (big ? 2.8 : 2.3) * S, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(p.x + 0.1 * S, p.y - 1.8 * S, 0.9 * S, 0.9 * S);
}
function line(ctx, a, b, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }

// shared limbs
const ankleOf = (f, S, up = 4) => V(f.x - 1 * S, f.y - up * S);
const toeOf = (f, S, fw = 9, up = 2) => V(f.x + fw * S, f.y - up * S);
function legStd(b, J, side, S, o) {
  const k = J['k' + side], f = J['f' + side], an = ankleOf(f, S, o.aUp || 4);
  b.cap(J.hip, k, o.th[0], o.th[1], o.pants);
  b.cap(k, an, o.sh[0], o.sh[1], o.shin || o.pants);
  if (o.bind) b.cap(lerpV(k, an, o.bindFrom ?? 0.5), an, o.bindR[0], o.bindR[1], o.bind);
  b.cap(an, toeOf(f, S, o.toe || 9, o.toeUp || 2), o.boot[0], o.boot[1], o.bootM);
}
function armStd(b, J, side, S, o) {
  const e = J['e' + side], h = J['h' + side];
  b.cap(J.sh, e, o.up[0], o.up[1], o.upM);
  if (o.cuff) b.cap(lerpV(J.sh, e, 0.72), e, o.cuff[0], o.cuff[1], o.cuffM);
  b.cap(e, h, o.fo[0], o.fo[1], o.foM);
  if (o.fist) b.circ(h, o.fist, o.fistM, true);
}
const forearmDir = (J, side = 'F') => { const e = J['e' + side], h = J['h' + side], d = Math.hypot(h.x - e.x, h.y - e.y) || 1; return V((h.x - e.x) / d, (h.y - e.y) / d); };

const SKIN = M('#f6c9a0', '#d39572'), SKIN2 = M('#e9b48a', '#b9795a'), SKIN3 = M('#d99a6c', '#a5663f');

// ---------- ② 羽 — the fog-harbour lamplighter: long wick-pole (lunge reach), a lantern that turns pale in 霧構 ----------
function pole(b, J, S, len, m) {             // same geometry as the game: 22 back, `len` (game 50) past the hand
  const u = forearmDir(J), h = J.hF;
  const tip = V(h.x + u.x * len * S, h.y + u.y * len * S);
  b.cap(V(h.x - u.x * 22 * S, h.y - u.y * 22 * S), tip, 2.2, 1.9, m);
  return { tip, u };
}

const YU = [
  {
    id: '羽-A', name: '燈籠漁娘', idea: '芥黃油布斗篷＋兜帽，竹燈桿尖掛鐵鉤，手提紅紙燈籠：三角形剪影，在藍霧裡最搶眼。',
    outline: '#1c2438', S: 1.05,
    mats: { cape: M('#ecb945', '#b07e22'), under: M('#3d5180', '#27365c'), pants: M('#2f3f66', '#1f2a48'), boot: M('#365454', '#203636'),
      bamboo: M('#dcbb72', '#9c7a3c'), iron: M('#8c96a0', '#5a626c'), paper: M('#ff9a4a', '#c8602a'), hair: M('#2a2430', '#1a1620'), rope: M('#e3cf9a', '#a89060') },
    build(b, J, F, S, sw, m) {
      b.group(1); armStd(b, J, 'B', S, { up: [5, 4.5], upM: m.under, fo: [4.2, 4], foM: SKIN, fist: 4.6, fistM: SKIN });
      // paper lantern hanging from the back hand
      b.group(1); const h = J.hB; b.cap(h, F.off(h, 0, 9), 0.9, 0.9, m.rope);
      b.cap(F.off(h, 0, 14), F.off(h, 0, 24), 7.5, 7.5, m.paper); b.cap(F.off(h, -4, 11), F.off(h, 4, 11), 1.6, 1.6, m.iron); b.cap(F.off(h, -4, 27), F.off(h, 4, 27), 1.6, 1.6, m.iron);
      b.group(1); legStd(b, J, 'B', S, { th: [7.5, 6.5], sh: [6.5, 4.6], pants: m.pants, bind: m.boot, bindFrom: 0.35, bindR: [6.4, 5.4], boot: [4.8, 3.6], bootM: m.boot });
      b.group(); b.circ(F.T(J.hip, 0, 3), 9.5, m.pants);
      legStd(b, J, 'F', S, { th: [7.5, 6.5], sh: [6.5, 4.6], pants: m.pants, bind: m.boot, bindFrom: 0.35, bindR: [6.4, 5.4], boot: [4.8, 3.6], bootM: m.boot });
      b.group(); b.poly([F.T(J.hip, -9, 4), F.T(J.hip, 9, 4), F.T(J.chest, 10, -2), F.T(J.chest, -10, 0)], m.under, 9);
      // the oilcloth cape: a wide triangle from the shoulders, hem flutters
      b.poly([F.T(J.chest, -9, 7), F.T(J.chest, 9, 6), F.T(J.chest, 15, -14), F.T(J.hip, 15, 14), F.off(F.T(J.hip, -22, 2), sw * 1.2, 0)], m.cape, 10);
      b.cap(F.T(J.chest, -2, 1), F.T(J.chest, 12, -3), 1.4, 1.4, m.rope);
      b.group(); b.cap(F.T(J.chest, 1, 2), J.head, 4.5, 4.3, SKIN);
      b.poly([F.Hd(9, 7), F.Hd(2, 15), F.Hd(-12, 11), F.Hd(-16, -1), F.Hd(-9, -10), F.Hd(-3, -4)], m.cape, 6);
      b.circ(J.head, 10.4, SKIN);
      b.poly([F.Hd(-4, 11), F.Hd(9, 9), F.Hd(4, 5), F.Hd(-6, 6)], m.hair, 3);
      b.cap(F.Hd(-6, 11.5), F.Hd(9.5, 7), 2.6, 2.4, m.cape);
      b.group(); armStd(b, J, 'F', S, { up: [5, 4.5], upM: m.under, fo: [4.2, 4], foM: SKIN });
      b.group(); const { tip } = pole(b, J, S, 50, m.bamboo);
      b.cap(tip, V(tip.x + 3 * S, tip.y + 7 * S), 1.6, 1.4, m.iron); b.circ(tip, 3.2, m.iron);
      b.group(); b.circ(J.hF, 4.8, SKIN);
      return { tip };
    },
    face(ctx, J, F, S, o) { eye(ctx, F.Hd(6, 1.5), S, o, true); line(ctx, F.Hd(6, -5), F.Hd(8.5, -5), 1.2 * S, '#a86a55'); },
  },
  {
    id: '羽-B', name: '霧笛守', idea: '修長石板藍長大衣、燕尾衣擺隨霧飄、白圍巾遮口、點燈人平頂帽；黃銅鉤頭燈桿＋玻璃風燈：高瘦直線剪影。',
    outline: '#141d2a', S: 1.05,
    mats: { coat: M('#62839f', '#405b76'), scarf: M('#f0eadc', '#c4bba8'), pants: M('#3a3f4a', '#262a33'), cap: M('#33445a', '#212d3c'),
      brass: M('#e8b85c', '#a8782a'), hair: M('#d0d8e0', '#97a3ae'), boot: M('#3a2e2a', '#241c1a'), glass: M('#fff1c2', '#e0b868'), pole: M('#5a4636', '#3a2c22') },
    build(b, J, F, S, sw, m) {
      b.group(1); armStd(b, J, 'B', S, { up: [5.4, 5], upM: m.coat, fo: [5, 4.6], foM: m.coat, fist: 4.4, fistM: SKIN });
      b.group(1); const h = J.hB; b.cap(h, F.off(h, 0, 7), 0.9, 0.9, m.brass);
      b.cap(F.off(h, 0, 11), F.off(h, 0, 23), 5.6, 5.6, m.glass); b.cap(F.off(h, -6, 9), F.off(h, 6, 9), 1.8, 1.8, m.brass); b.cap(F.off(h, -6, 25), F.off(h, 6, 25), 2, 2, m.brass);
      // split coat tails behind the legs
      b.group(1);
      b.poly([F.T(J.hip, -10, 6), F.T(J.hip, -2, 6), F.off(F.T(J.hip, -6, -44), sw * 1.4, 0), F.off(F.T(J.hip, -20, -40), sw * 1.8, 0)], m.coat, 6);
      b.group(1); legStd(b, J, 'B', S, { th: [6.5, 5.8], sh: [5.8, 4.2], pants: m.pants, boot: [4.6, 3.4], bootM: m.boot });
      b.group(); b.circ(F.T(J.hip, 0, 3), 8.8, m.pants);
      legStd(b, J, 'F', S, { th: [6.5, 5.8], sh: [5.8, 4.2], pants: m.pants, boot: [4.6, 3.4], bootM: m.boot });
      b.group(); b.poly([F.T(J.hip, -11, 8), F.T(J.hip, 11, 8), F.T(J.hip, 13, -18), F.T(J.hip, 3, -22), F.T(J.chest, 11, -2), F.T(J.chest, 7, 6), F.T(J.chest, -8, 6), F.T(J.chest, -11, 0)], m.coat, 10);
      for (const k of [0.2, 0.45, 0.7]) b.circ(lerpV(F.T(J.hip, 7, 6), F.T(J.chest, 8, -4), k), 1.5, m.brass);
      b.cap(F.T(J.hip, -11, 8), F.T(J.hip, 11, 8), 2, 2, m.cap);
      b.group(); b.cap(F.T(J.chest, 1, 2), J.head, 4.2, 4, SKIN);
      b.circ(J.head, 10.2, SKIN);
      b.poly([F.Hd(-1, 8), F.Hd(-12, 5), F.Hd(-13, -6), F.Hd(-7, -8), F.Hd(-3, 0)], m.hair, 3);
      // scarf over the mouth + a long tail streaming back
      b.cap(F.Hd(-8, -6), F.Hd(10, -5), 4.6, 4.4, m.scarf);
      b.cap(F.Hd(-8, -6), F.off(F.Hd(-30, -16), sw * 1.5, 0), 3.4, 2.4, m.scarf);
      // lamplighter's flat cap with a short brim
      b.poly([F.Hd(-11, 6), F.Hd(-10, 15), F.Hd(8, 15), F.Hd(9, 7)], m.cap, 4);
      b.cap(F.Hd(-4, 7), F.Hd(15, 6), 1.8, 1.6, m.cap); b.cap(F.Hd(-10, 9.5), F.Hd(8.5, 9.5), 1.2, 1.2, m.brass);
      b.group(); armStd(b, J, 'F', S, { up: [5.4, 5], upM: m.coat, fo: [5, 4.6], foM: m.coat, cuff: [5.6, 5.4], cuffM: m.scarf });
      b.group(); const { tip, u } = pole(b, J, S, 54, m.pole);
      // brass shepherd's hook wick head
      const n = V(-u.y, u.x);
      b.cap(tip, V(tip.x + u.x * 5 * S - n.x * 6 * S, tip.y + u.y * 5 * S - n.y * 6 * S), 1.6, 1.4, m.brass); b.circ(tip, 2.6, m.brass);
      b.group(); b.circ(J.hF, 4.4, SKIN);
      return { tip };
    },
    face(ctx, J, F, S, o) { eye(ctx, F.Hd(6, 1.5), S, o); line(ctx, F.Hd(3, 4.6), F.Hd(9, 4), 1.6 * S, o); },
  },
  {
    id: '羽-C', name: '紙燈舞者', idea: '淡紫交領短上衣＋垂墜長袖、青綠寬褲裙、長辮；燈桿尖吊一串三盞小紙燈：下寬上窄的「鐘形」剪影，動作像舞。',
    outline: '#22203a', S: 1.05,
    mats: { top: M('#bba8e4', '#8670b8'), sleeve: M('#f4efe6', '#c8bfb0'), skirt: M('#3fa09c', '#286e70'), sash: M('#ff8a7a', '#c85a52'),
      hair: M('#4a2c48', '#2c1a2c'), pole: M('#c9a46a', '#8a6a3a'), lamp: M('#ff8a7a', '#c85a52'), shoe: M('#3a2a3a', '#241a24'), cord: M('#f4e0b0', '#b8a070') },
    build(b, J, F, S, sw, m) {
      b.group(1); armStd(b, J, 'B', S, { up: [5, 4.6], upM: m.top, fo: [4.2, 4], foM: SKIN, fist: 4.4, fistM: SKIN });
      b.poly([lerpV(J.eB, J.hB, 0.1), lerpV(J.eB, J.hB, 0.75), F.off(lerpV(J.eB, J.hB, 0.6), sw, 20), F.off(J.eB, sw, 16)], m.sleeve, 5);
      // wide 褲裙: each leg is a flaring capsule (hides the knee), so the bottom of the silhouette is broad
      b.group(1); b.cap(J.hip, J.kB, 9, 11, m.skirt); b.cap(J.kB, ankleOf(J.fB, S, 6), 11, 13.5, m.skirt); b.cap(ankleOf(J.fB, S), toeOf(J.fB, S, 8), 3.8, 3, m.shoe);
      b.group(); b.circ(F.T(J.hip, 0, 3), 11, m.skirt);
      b.cap(J.hip, J.kF, 9, 11, m.skirt); b.cap(J.kF, ankleOf(J.fF, S, 6), 11, 13.5, m.skirt); b.cap(ankleOf(J.fF, S), toeOf(J.fF, S, 8), 3.8, 3, m.shoe);
      b.group(); b.poly([F.T(J.hip, -9, 7), F.T(J.hip, 9, 7), F.T(J.chest, 10, -2), F.T(J.chest, 5, 5), F.T(J.chest, -7, 5), F.T(J.chest, -10, 0)], m.top, 9);
      b.poly([F.T(J.chest, 1, 5), F.T(J.chest, 9, -2), F.T(J.chest, 4, -14)], m.sleeve, 3);
      b.cap(F.T(J.hip, -10, 8), F.T(J.hip, 10, 8), 3.6, 3.6, m.sash);
      b.cap(F.T(J.hip, -10, 8), F.off(F.T(J.hip, -16, -12), sw * 1.2, 0), 2.6, 2, m.sash);
      b.group(); b.cap(F.T(J.chest, 1, 2), J.head, 4.2, 4, SKIN);
      b.circ(F.Hd(-3, 3), 10.6, m.hair); b.circ(J.head, 10.2, SKIN);
      b.poly([F.Hd(-6, 11), F.Hd(8, 10), F.Hd(10, 4), F.Hd(2, 7), F.Hd(-10, 6)], m.hair, 3);
      // long braid with a coral tie
      const b0 = F.Hd(-10, 0), b1 = F.off(b0, -6 + sw, 16), b2 = F.off(b0, -9 + sw * 1.6, 34);
      b.cap(b0, b1, 3.4, 3, m.hair); b.cap(b1, b2, 3, 2.2, m.hair); b.circ(b2, 2.6, m.sash);
      b.group(); armStd(b, J, 'F', S, { up: [5, 4.6], upM: m.top, fo: [4.2, 4], foM: SKIN });
      b.poly([lerpV(J.eF, J.hF, 0.1), lerpV(J.eF, J.hF, 0.75), F.off(lerpV(J.eF, J.hF, 0.6), sw, 20), F.off(J.eF, sw, 16)], m.sleeve, 5);
      b.group(); const { tip } = pole(b, J, S, 50, m.pole);
      // a short string of three paper lanterns hanging off the tip
      b.group(); for (let i = 0; i < 3; i++) { const p = F.off(tip, -5 * i + sw * 0.4 * i, 6 + 8 * i); b.cap(F.off(p, 0, -2.5), F.off(p, 0, 2.5), 3.4, 3.4, m.lamp); }
      b.group(); b.circ(J.hF, 4.4, SKIN);
      return { tip };
    },
    face(ctx, J, F, S, o) { eye(ctx, F.Hd(6, 1.5), S, o, true); ctx.fillStyle = 'rgba(255,120,120,0.45)'; const c = F.Hd(5, -3.5); ctx.beginPath(); ctx.ellipse(c.x, c.y, 2.4 * S, 1.4 * S, 0, 0, TAU); ctx.fill(); },
  },
];

// ---------- ③ 鳴 — the bell-string girl: short bow in the lead hand, string drawn to the cheek, small bells ----------
function bow(b, J, S, L, m, mTip) {
  const u = forearmDir(J), n = V(-u.y, u.x), h = J.hF;
  const a = V(h.x + n.x * L * S - u.x * 6 * S, h.y + n.y * L * S - u.y * 6 * S), c = V(h.x - n.x * L * S - u.x * 6 * S, h.y - n.y * L * S - u.y * 6 * S);
  const mid = (p, k) => V(h.x + (p.x - h.x) * k + u.x * 9 * S, h.y + (p.y - h.y) * k + u.y * 9 * S);
  b.cap(h, mid(a, 0.55), 2.4, 2.2, m); b.cap(mid(a, 0.55), a, 2.2, 1.7, m);
  b.cap(h, mid(c, 0.55), 2.4, 2.2, m); b.cap(mid(c, 0.55), c, 2.2, 1.7, m);
  b.circ(a, 2.4, mTip); b.circ(c, 2.4, mTip);
  return { a, c };
}
function stringOf(ctx, J, S, ends, col) {
  const nock = Math.hypot(J.hB.x - J.hF.x, J.hB.y - J.hF.y) < 80 * S ? J.hB : null;
  ctx.strokeStyle = col; ctx.lineWidth = 1.4 * S; ctx.beginPath(); ctx.moveTo(ends.a.x, ends.a.y); if (nock) ctx.lineTo(nock.x, nock.y); ctx.lineTo(ends.c.x, ends.c.y); ctx.stroke();
}

const MING = [
  {
    id: '鳴-A', name: '鈴鐺學徒', idea: '雙丸子頭各繫一顆小銅鈴、葉綠短罩衫＋掛滿小鈴的腰帶、條紋長襪：矮圓可愛剪影，一動就叮噹。',
    outline: '#13281a', S: 1.0,
    mats: { tunic: M('#6cc06a', '#3f8a46'), shirt: M('#fbf3dc', '#d4c6a2'), sock: M('#f2c14e', '#c08a2a'), shoe: M('#7a4a2e', '#4e2e1c'),
      hair: M('#3a2a3e', '#221826'), brass: M('#f2c45a', '#b07e26'), bow: M('#b07a3e', '#7a5226'), bloom: M('#2f5e48', '#1f4030') },
    build(b, J, F, S, sw, m) {
      b.group(1); armStd(b, J, 'B', S, { up: [4.8, 4.4], upM: m.shirt, fo: [4, 3.8], foM: SKIN, fist: 4.2, fistM: SKIN });
      b.group(1); legStd(b, J, 'B', S, { th: [6.8, 6], sh: [5.4, 4], pants: m.bloom, shin: m.sock, boot: [4.4, 3.4], bootM: m.shoe });
      b.group(); b.circ(F.T(J.hip, 0, 2), 10, m.bloom);
      legStd(b, J, 'F', S, { th: [6.8, 6], sh: [5.4, 4], pants: m.bloom, shin: m.sock, boot: [4.4, 3.4], bootM: m.shoe });
      // short smock flaring into a little skirt
      b.group(); b.poly([F.T(J.hip, -14, -6), F.T(J.hip, 14, -6), F.T(J.chest, 10, -2), F.T(J.chest, 5, 5), F.T(J.chest, -6, 5), F.T(J.chest, -10, 0)], m.tunic, 10);
      b.cap(F.T(J.chest, -4, 4), F.T(J.chest, 6, 4), 2.2, 2.2, m.shirt);
      b.cap(F.T(J.hip, -11, 4), F.T(J.hip, 11, 4), 2.2, 2.2, m.bow);
      for (let i = 0; i < 4; i++) b.circ(F.T(J.hip, -9 + i * 6, 0 + (i % 2) * -1), 2.4, m.brass);
      b.group(); b.cap(F.T(J.chest, 1, 2), J.head, 4.2, 4, SKIN);
      b.circ(F.Hd(-2.5, 2.5), 10.8, m.hair); b.circ(J.head, 10.3, SKIN);
      b.poly([F.Hd(-7, 10), F.Hd(9, 9.5), F.Hd(11, 3), F.Hd(4, 6.5), F.Hd(0, 4), F.Hd(-4, 6)], m.hair, 3);
      // two buns, each with a tiny bell
      for (const [fx, uy] of [[-8, 11], [4, 13.5]]) { const c = F.Hd(fx, uy); b.circ(c, 5.2, m.hair); b.circ(F.off(c, fx < 0 ? -5 : 4, 3 + sw * 0.3), 2.4, m.brass); }
      b.group(); armStd(b, J, 'F', S, { up: [4.8, 4.4], upM: m.shirt, fo: [4, 3.8], foM: SKIN });
      b.group(); const ends = bow(b, J, S, 34, m.bow, m.brass);
      b.group(); b.circ(J.hF, 4.2, SKIN);
      return { ends, str: '#fff4cf' };
    },
    face(ctx, J, F, S, o) { eye(ctx, F.Hd(6, 1.5), S, o, true); ctx.fillStyle = 'rgba(255,120,120,0.45)'; const c = F.Hd(5, -3.5); ctx.beginPath(); ctx.ellipse(c.x, c.y, 2.4 * S, 1.4 * S, 0, 0, TAU); ctx.fill(); },
  },
  {
    id: '鳴-B', name: '塔頂信使', idea: '奶油色護耳針織帽、天藍短夾克、長長紅圍巾順風拖在身後、背上箭筒裝的是小鈴、高筒靴＋反曲弓：俐落、靠風的斜線剪影。',
    outline: '#16223a', S: 1.0,
    mats: { jacket: M('#70b8ea', '#3f7fb4'), scarf: M('#ea5c4a', '#a8352a'), cap: M('#f3e6c8', '#c8b48c'), pants: M('#f0ece2', '#c4bcae'),
      boot: M('#8a5a36', '#5a3820'), hair: M('#5a3a2a', '#3a2418'), bow: M('#3a3446', '#24202e'), brass: M('#f2c45a', '#b07e26'), quiver: M('#a8743a', '#704a22') },
    build(b, J, F, S, sw, m) {
      // the scarf tail streams far behind (wind on the tower top)
      b.group(1); const s0 = F.T(J.chest, -4, 4);
      b.cap(s0, F.off(s0, -22 + sw * 2, 8), 3.4, 3, m.scarf); b.cap(F.off(s0, -22 + sw * 2, 8), F.off(s0, -44 + sw * 3, 4 + sw), 3, 2.2, m.scarf);
      b.group(1); armStd(b, J, 'B', S, { up: [5.4, 5], upM: m.jacket, fo: [4.4, 4], foM: m.jacket, fist: 4.2, fistM: SKIN });
      // quiver of little bells on the back
      b.group(1); const q0 = F.T(J.chest, -9, 6), q1 = F.T(J.hip, -12, 8); b.cap(q0, q1, 4.4, 4, m.quiver); b.circ(F.off(q0, -2, -3), 2.4, m.brass); b.circ(F.off(q0, 2, -4), 2.4, m.brass);
      b.group(1); legStd(b, J, 'B', S, { th: [7, 6], sh: [6, 5], pants: m.pants, bind: m.boot, bindFrom: 0.2, bindR: [6.4, 5.6], boot: [4.8, 3.6], bootM: m.boot });
      b.group(); b.circ(F.T(J.hip, 0, 3), 9.5, m.pants);
      legStd(b, J, 'F', S, { th: [7, 6], sh: [6, 5], pants: m.pants, bind: m.boot, bindFrom: 0.2, bindR: [6.4, 5.6], boot: [4.8, 3.6], bootM: m.boot });
      b.group(); b.poly([F.T(J.hip, -10, 10), F.T(J.hip, 10, 10), F.T(J.chest, 12, -2), F.T(J.chest, 6, 6), F.T(J.chest, -7, 6), F.T(J.chest, -12, 0)], m.jacket, 10);
      b.cap(F.T(J.hip, -10, 10), F.T(J.hip, 10, 10), 2.4, 2.4, m.cap);
      b.cap(F.T(J.chest, 2, 13), F.T(J.chest, -5, 4), 2, 2, m.quiver);
      b.group(); b.cap(F.T(J.chest, 1, 2), J.head, 4.2, 4, SKIN);
      b.circ(J.head, 10.3, SKIN);
      b.cap(F.Hd(-8, -2), F.Hd(9, -5), 5, 4.6, m.scarf);
      // knit cap with ear flaps + pom
      b.poly([F.Hd(-12, 2), F.Hd(-11, 10), F.Hd(-3, 15), F.Hd(6, 14), F.Hd(11, 6), F.Hd(4, 6), F.Hd(-5, 5), F.Hd(-6, -4)], m.cap, 5);
      b.circ(F.Hd(-3, 16.5), 3.4, m.scarf);
      b.poly([F.Hd(5, 6), F.Hd(10, 6), F.Hd(9, 1), F.Hd(4, 3)], m.hair, 2);
      b.group(); armStd(b, J, 'F', S, { up: [5.4, 5], upM: m.jacket, fo: [4.4, 4], foM: m.jacket });
      b.group(); const ends = bow(b, J, S, 38, m.bow, m.brass);
      b.group(); b.circ(J.hF, 4.2, SKIN);
      return { ends, str: '#fff4cf' };
    },
    face(ctx, J, F, S, o) { eye(ctx, F.Hd(6, 1.5), S, o); line(ctx, F.Hd(3, 4.6), F.Hd(9, 4.4), 1.5 * S, o); },
  },
  {
    id: '鳴-C', name: '弦師', idea: '梅紫長袍下擺做成鐘的形狀、象牙色寬領、及腰黑直髮插鈴簪、金漆長弓：高、窄、靜，像一口會走路的鐘。',
    outline: '#22142a', S: 1.0,
    mats: { robe: M('#8e5ea0', '#5e3a6e'), collar: M('#f4ecdc', '#c8bca4'), hair: M('#24182c', '#140c1a'), gold: M('#f0c454', '#b08424'),
      bow: M('#c43c3c', '#8a2424'), shoe: M('#3a2430', '#24161e'), sash: M('#f0c454', '#b08424') },
    build(b, J, F, S, sw, m) {
      // long straight hair falls behind the back
      b.group(1); const h0 = F.Hd(-6, 4); b.poly([h0, F.Hd(-12, 0), F.off(F.T(J.hip, -12, 12), sw, 0), F.off(F.T(J.hip, -2, 16), sw, 0)], m.hair, 4);
      b.group(1); armStd(b, J, 'B', S, { up: [5.4, 5.6], upM: m.robe, fo: [5.6, 6.4], foM: m.robe, fist: 4.2, fistM: SKIN });
      b.group(1); b.cap(ankleOf(J.fB, S), toeOf(J.fB, S, 8), 3.8, 3, m.shoe);
      b.group(); b.cap(ankleOf(J.fF, S), toeOf(J.fF, S, 8), 3.8, 3, m.shoe);
      // the robe: bell-shaped hem spanning both feet
      b.group();
      const fx = Math.max(J.fF.x, J.fB.x), bx = Math.min(J.fF.x, J.fB.x), hemY = Math.max(J.fF.y, J.fB.y) - 7 * S;
      b.poly([F.T(J.chest, -11, 0), F.T(J.chest, 11, -2), F.T(J.hip, 13, 4), V(fx + 14 * S, hemY), V(fx + 16 * S, hemY + 3 * S), V(bx - 16 * S + sw, hemY + 3 * S), V(bx - 14 * S + sw, hemY), F.T(J.hip, -13, 4)], m.robe, 12);
      b.cap(V(bx - 15 * S + sw, hemY + 1.5 * S), V(fx + 15 * S, hemY + 1.5 * S), 2, 2, m.gold);
      b.cap(F.T(J.hip, -12, 8), F.T(J.hip, 12, 8), 3.4, 3.4, m.sash);
      b.poly([F.T(J.chest, -6, 6), F.T(J.chest, 8, 5), F.T(J.chest, 12, -6), F.T(J.chest, 3, -14)], m.collar, 4);
      b.group(); b.cap(F.T(J.chest, 1, 2), J.head, 4, 3.8, SKIN);
      b.circ(F.Hd(-2, 2), 10.8, m.hair); b.circ(J.head, 10, SKIN);
      b.poly([F.Hd(-9, 9), F.Hd(4, 11.5), F.Hd(10.5, 6), F.Hd(11, -1), F.Hd(7, 5), F.Hd(-2, 6)], m.hair, 3);
      // bell hairpin
      b.cap(F.Hd(-4, 9), F.Hd(-14, 15), 1.1, 1.1, m.gold); b.circ(F.off(F.Hd(-14, 15), 0, 3 + sw * 0.3), 2.6, m.gold);
      b.group(); armStd(b, J, 'F', S, { up: [5.4, 5.6], upM: m.robe, fo: [5.6, 6.6], foM: m.robe });
      b.group(); const ends = bow(b, J, S, 44, m.bow, m.gold);
      b.group(); b.circ(J.hF, 4.2, SKIN);
      return { ends, str: '#fff0d0' };
    },
    face(ctx, J, F, S, o) { eye(ctx, F.Hd(6, 1.5), S, o); line(ctx, F.Hd(5.5, -5), F.Hd(8, -5), 1.1 * S, '#a86a55'); },
  },
];

// ---------- ④ 磐山 — full 礪岩: big (scale 1.25), stone fists, the ore on his brow flashes before 崩岩 ----------
function hexFist(b, h, e, r, m) {
  const a = Math.atan2(h.y - e.y, h.x - e.x), c = Math.cos(a), s = Math.sin(a), R = (x, y) => V(h.x + x * c - y * s, h.y + x * s + y * c);
  b.poly([R(-r * 0.8, -r), R(r * 0.9, -r * 0.85), R(r * 1.1, 0), R(r * 0.9, r * 0.85), R(-r * 0.8, r), R(-r * 1.05, 0)], m, r * 0.5);
}

const BANSHAN = [
  {
    id: '磐山-A', name: '礦脈老匠', idea: '石板披肩用麻繩綁在肩上、鏽紅頭巾額前鑲一塊淡藍礦石、石塊拳套、短黑鬍：方正厚重，像一座會走的石牆。',
    outline: '#22180f', S: 1.25,
    mats: { shirt: M('#8a735c', '#5e4c3a'), pants: M('#5e5246', '#3e352c'), wrap: M('#c45c3c', '#86391f'), mantle: M('#a4a296', '#6e6c62'),
      stone: M('#a8a8a0', '#6e6e66'), rope: M('#e0c88e', '#a88e5c'), boot: M('#4a3626', '#2e2016'), beard: M('#3a2a22', '#22160f'), ore: M('#eaf8ff', '#9fd0ea') },
    build(b, J, F, S, sw, m) {
      b.group(1); armStd(b, J, 'B', S, { up: [7.2, 6.6], upM: SKIN3, fo: [6.6, 7.2], foM: SKIN3 }); hexFist(b, J.hB, J.eB, 9 * S, m.stone);
      b.group(1); legStd(b, J, 'B', S, { th: [9.5, 8.5], sh: [8.5, 6.5], pants: m.pants, bind: m.rope, bindFrom: 0.55, bindR: [7.2, 6.6], boot: [6, 4.6], bootM: m.boot, toe: 10, aUp: 5 });
      b.group(); b.circ(F.T(J.hip, 0, 3), 13, m.pants);
      legStd(b, J, 'F', S, { th: [9.5, 8.5], sh: [8.5, 6.5], pants: m.pants, bind: m.rope, bindFrom: 0.55, bindR: [7.2, 6.6], boot: [6, 4.6], bootM: m.boot, toe: 10, aUp: 5 });
      b.group(); b.poly([F.T(J.hip, -14, 4), F.T(J.hip, 14, 4), F.T(J.chest, 15, -3), F.T(J.chest, 9, 6), F.T(J.chest, -9, 7), F.T(J.chest, -15, -1)], m.shirt, 13);
      b.cap(F.T(J.hip, -14, 6), F.T(J.hip, 14, 6), 3.2, 3.2, m.rope);
      // slab-stone mantle over the shoulders
      b.group(); b.poly([F.T(J.chest, -22, -8), F.T(J.chest, -17, 12), F.T(J.chest, 6, 14), F.T(J.chest, 18, 6), F.T(J.chest, 21, -12), F.T(J.chest, 2, -18)], m.mantle, 9);
      b.poly([F.T(J.chest, -4, 10), F.T(J.chest, 10, 9), F.T(J.chest, 8, 2)], M('#c4c2b6', '#8e8c80'), 2);
      b.cap(F.T(J.chest, -6, 9), F.T(J.chest, -9, -12), 1.8, 1.8, m.rope);
      b.group(); b.cap(F.T(J.chest, 2, 2), J.head, 7, 6.4, SKIN3);
      b.circ(J.head, 11.4, SKIN3);
      b.poly([F.Hd(11.5, -2), F.Hd(9, -11), F.Hd(1, -13), F.Hd(-6, -6), F.Hd(-1, -2)], m.beard, 4);
      b.poly([F.Hd(-11, 2), F.Hd(-9, 11), F.Hd(0, 13), F.Hd(10, 9), F.Hd(11.5, 4), F.Hd(0, 6)], m.wrap, 5);
      b.cap(F.Hd(-11, 4), F.off(F.Hd(-21, -2), sw, 0), 2.6, 1.8, m.wrap);
      const ore = F.Hd(6.5, 10);
      b.poly([F.Hd(3.5, 8), F.Hd(5, 14.5), F.Hd(9, 13), F.Hd(9.5, 8.5)], m.ore, 2);
      b.group(); armStd(b, J, 'F', S, { up: [7.2, 6.6], upM: SKIN3, fo: [6.6, 7.4], foM: SKIN3 }); hexFist(b, J.hF, J.eF, 10 * S, m.stone);
      return { ore };
    },
    face(ctx, J, F, S, o) { eye(ctx, F.Hd(6.5, 2), S, o); line(ctx, F.Hd(3, 5.5), F.Hd(10, 5), 2.4 * S, o); },
  },
  {
    id: '磐山-B', name: '坑道巨漢', idea: '圓頂礦工安全帽，頭燈就是那顆礦石（亮了＝要崩岩）、大肚子＋吊帶、捲袖粗前臂、鐵箍大手套：圓滾滾的巨人剪影。',
    outline: '#1e1a14', S: 1.25,
    mats: { helmet: M('#e4aa3a', '#a8761e'), shirt: M('#4a5c98', '#2e3a68'), pants: M('#7a5a3e', '#523c28'), strap: M('#3a2c20', '#241a12'),
      iron: M('#9098a2', '#5c626b'), band: M('#d0a040', '#8e6a22'), boot: M('#3a2c22', '#221810'), ore: M('#eaf8ff', '#9fd0ea'), beard: M('#5a3a26', '#3a2418') },
    build(b, J, F, S, sw, m) {
      const mitt = (side) => { const h = J['h' + side]; b.circ(h, 10.5, m.iron, true); b.cap(lerpV(J['e' + side], h, 0.55), lerpV(J['e' + side], h, 0.62), 7.4, 7.4, m.band); };
      b.group(1); armStd(b, J, 'B', S, { up: [7.6, 7], upM: m.shirt, fo: [7.6, 8.4], foM: SKIN2 }); mitt('B');
      b.group(1); legStd(b, J, 'B', S, { th: [10, 9], sh: [9, 7.5], pants: m.pants, boot: [6.6, 5.2], bootM: m.boot, toe: 10, aUp: 6 });
      b.group(); b.circ(F.T(J.hip, 0, 3), 13.5, m.pants);
      legStd(b, J, 'F', S, { th: [10, 9], sh: [9, 7.5], pants: m.pants, boot: [6.6, 5.2], bootM: m.boot, toe: 10, aUp: 6 });
      // big round belly + suspenders
      b.group(); b.poly([F.T(J.hip, -13, 4), F.T(J.hip, 12, 4), F.T(J.chest, 13, -3), F.T(J.chest, 8, 7), F.T(J.chest, -9, 7), F.T(J.chest, -14, -1)], m.shirt, 12);
      b.circ(F.T(J.hip, 10, 15), 21, m.shirt); b.cap(F.T(J.hip, 4, 2), F.T(J.hip, 22, 10), 1.4, 1.4, m.strap);
      b.cap(F.T(J.chest, 6, 5), F.T(J.hip, 13, 6), 2.2, 2.2, m.strap); b.cap(F.T(J.chest, -6, 6), F.T(J.hip, -9, 6), 2.2, 2.2, m.strap);
      b.cap(F.T(J.hip, -14, 4), F.T(J.hip, 20, 4), 3, 3, m.pants);
      b.group(); b.cap(F.T(J.chest, 2, 2), J.head, 7.4, 6.8, SKIN2);
      b.circ(J.head, 11.4, SKIN2);
      b.poly([F.Hd(11, -1), F.Hd(10, -9), F.Hd(4, -12), F.Hd(-4, -9), F.Hd(-8, -3), F.Hd(-2, 0)], m.beard, 4);
      // dome helmet, brim, ore headlamp
      b.poly([F.Hd(-13, 3), F.Hd(-12, 12), F.Hd(-5, 18), F.Hd(5, 18), F.Hd(12, 12), F.Hd(14, 4)], m.helmet, 6);
      b.cap(F.Hd(-14, 3.5), F.Hd(17, 3), 2.2, 2.2, m.helmet);
      const ore = F.Hd(11, 10);
      b.circ(ore, 4.6, m.band); b.circ(ore, 3.2, m.ore);
      b.group(); armStd(b, J, 'F', S, { up: [7.6, 7], upM: m.shirt, fo: [7.6, 8.6], foM: SKIN2, cuff: [7.8, 7.6], cuffM: m.shirt }); mitt('F');
      return { ore };
    },
    face(ctx, J, F, S, o) { eye(ctx, F.Hd(6.5, 1.5), S, o); line(ctx, F.Hd(3, 5), F.Hd(9.5, 4.6), 2.2 * S, o); },
  },
  {
    id: '磐山-C', name: '晶甲武僧', idea: '赤膊寬肩、肩背長出一叢叢淡紫礦晶、光頭額心嵌晶、石珠項鍊、深青寬褲＋布綁腳：倒三角加尖刺的剪影，最有「礦脈」感。',
    outline: '#1a1428', S: 1.25,
    mats: { pants: M('#30706e', '#1f4a48'), sash: M('#e0c060', '#a8862e'), crystal: M('#e0d6ff', '#9a8ad8'), bead: M('#8a8478', '#5a554c'),
      wrap: M('#efe6d0', '#c2b490'), ore: M('#f4f0ff', '#b8a8f0') },
    build(b, J, F, S, sw, m) {
      // crystal clusters growing from the back shoulder
      b.group(1); const c0 = F.T(J.chest, -10, 2);
      b.poly([F.off(c0, -5, 5), F.off(c0, -20, -26), F.off(c0, -1, -3)], m.crystal, 5);
      b.poly([F.off(c0, 0, 0), F.off(c0, -5, -34), F.off(c0, 8, -5)], m.crystal, 5);
      b.poly([F.off(c0, -7, 10), F.off(c0, -32, -6), F.off(c0, -6, 2)], m.crystal, 5);
      b.poly([F.off(c0, 4, 2), F.off(c0, 14, -22), F.off(c0, 10, 0)], m.crystal, 4);
      b.group(1); armStd(b, J, 'B', S, { up: [7.6, 6.8], upM: SKIN2, fo: [6.8, 7.4], foM: m.wrap, fist: 8.4, fistM: m.bead });
      b.group(1); b.cap(J.hip, J.kB, 10.5, 10.5, m.pants); b.cap(J.kB, ankleOf(J.fB, S, 6), 10.5, 9, m.pants);
      b.cap(lerpV(J.kB, ankleOf(J.fB, S, 6), 0.65), ankleOf(J.fB, S, 6), 6.6, 6, m.wrap); b.cap(ankleOf(J.fB, S), toeOf(J.fB, S, 10, 3), 5, 3.8, SKIN2);
      b.group(); b.circ(F.T(J.hip, 0, 3), 14, m.pants);
      b.cap(J.hip, J.kF, 10.5, 10.5, m.pants); b.cap(J.kF, ankleOf(J.fF, S, 6), 10.5, 9, m.pants);
      b.cap(lerpV(J.kF, ankleOf(J.fF, S, 6), 0.65), ankleOf(J.fF, S, 6), 6.6, 6, m.wrap); b.cap(ankleOf(J.fF, S), toeOf(J.fF, S, 10, 3), 5, 3.8, SKIN2);
      // bare V torso, sash, bead necklace
      b.group(); b.poly([F.T(J.hip, -11, 6), F.T(J.hip, 11, 6), F.T(J.chest, 17, -2), F.T(J.chest, 10, 7), F.T(J.chest, -10, 7), F.T(J.chest, -17, -1)], SKIN2, 13);
      b.cap(F.T(J.hip, -13, 7), F.T(J.hip, 13, 7), 4, 4, m.sash);
      b.cap(F.T(J.hip, -12, 7), F.off(F.T(J.hip, -16, -14), sw, 0), 3, 2.4, m.sash);
      for (let i = 0; i < 6; i++) { const a = i / 5; b.circ(lerpV(F.T(J.chest, -7, 4), F.T(J.chest, 10, 3), a), 2.2, m.bead); }
      b.group(); b.cap(F.T(J.chest, 2, 2), J.head, 7, 6.6, SKIN2);
      b.circ(J.head, 11, SKIN2, true);
      const ore = F.Hd(7, 7);
      b.poly([F.off(ore, -2.5 * 0, -4), F.off(ore, 2.8, 0), F.off(ore, 0, 4), F.off(ore, -2.8, 0)], m.ore, 2);
      b.group(); armStd(b, J, 'F', S, { up: [7.6, 6.8], upM: SKIN2, fo: [6.8, 7.6], foM: m.wrap }); hexFist(b, J.hF, J.eF, 9.6 * S, m.bead);
      b.circ(lerpV(J.eF, J.hF, 0.92), 2.4, m.crystal);
      return { ore };
    },
    face(ctx, J, F, S, o) { eye(ctx, F.Hd(6.5, 1.5), S, o); line(ctx, F.Hd(3, 4.8), F.Hd(10, 4.2), 2.2 * S, o); },
  },
];

// ---------- stage thumbnails (C style, one each). paint(g, w, gy) in world units, view = 0..w ----------
function pill(g, x, y, w, h) { const r = h / 2; g.beginPath(); g.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); g.closePath(); g.fill(); }
function flatBell(g, x, y, s, base, shade, ol) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const p = () => { g.beginPath(); g.moveTo(-20, 14); g.quadraticCurveTo(-26, 30, -30, 70); g.quadraticCurveTo(-36, 92, -50, 98); g.lineTo(50, 98); g.quadraticCurveTo(36, 92, 30, 70); g.quadraticCurveTo(26, 30, 20, 14); g.closePath(); };
  g.strokeStyle = ol; g.lineWidth = 3.5; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, 14); g.stroke();
  p(); g.fillStyle = shade; g.fill(); g.save(); g.clip(); g.fillStyle = base; g.fillRect(-60, 0, 70, 110); g.restore(); p(); g.stroke();
  g.restore();
}
const STAGES = {
  mist(g, W, gy, H) {   // 霧港: blue-hour harbour in fog, stone quay, patina bell under a stone arch, dark quay lamps
    const hz = gy - 120;
    [['#1f2d4a', 0], ['#2f4262', 50], ['#46607e', 95], ['#6a8299', 130], ['#94a8b8', hz - 14]].forEach(([c, y], i, a) => { g.fillStyle = c; g.fillRect(0, y, W, (a[i + 1] ? a[i + 1][1] : hz) - y + 1); });
    g.fillStyle = '#e8eef6'; g.beginPath(); g.arc(W * 0.26, 70, 18, 0, TAU); g.fill();
    for (const [y, c] of [[hz - 4, '#7c8fa3'], [hz + 6, '#62768c']]) {
      g.fillStyle = c;
      for (let i = -1; i < 12; i++) { const x = i * 62 + (y % 30), w = 34 + (i * 13) % 24, h = 14 + (i * 7) % 18; g.fillRect(x, y - h, w, h + 2); g.beginPath(); g.moveTo(x - 3, y - h); g.lineTo(x + w / 2, y - h - 9); g.lineTo(x + w + 3, y - h); g.fill(); if (i % 3 === 0) g.fillRect(x + w + 12, y - 60, 2.5, 60); }
      g.fillStyle = 'rgba(190,205,215,0.55)'; g.fillRect(0, y - 8, W, 12);
    }
    for (const [y, c] of [[0, '#8b9fb0'], [18, '#56708a'], [56, '#34506a']]) { g.fillStyle = c; g.fillRect(0, hz + 6 + y, W, gy - hz - 6 - y); }
    g.fillStyle = '#c9d8e8'; for (let i = 0; i < 6; i++) pill(g, W * 0.18 - 20 + i * 4, hz + 20 + i * 12, 40 - i * 4, 3);
    const ax = W / 2, OL = '#141d2a';
    g.lineWidth = 3; g.strokeStyle = OL;
    for (const x of [ax - 110, ax + 92]) { g.fillStyle = '#8a96a2'; g.fillRect(x, gy - 210, 18, 210); g.fillStyle = '#66727e'; g.fillRect(x + 12, gy - 210, 6, 210); g.strokeRect(x, gy - 210, 18, 210); }
    g.fillStyle = '#9aa6b2'; g.beginPath(); g.moveTo(ax - 120, gy - 205); g.quadraticCurveTo(ax, gy - 270, ax + 120, gy - 205); g.lineTo(ax + 120, gy - 188); g.quadraticCurveTo(ax, gy - 248, ax - 120, gy - 188); g.closePath(); g.fill(); g.stroke();
    flatBell(g, ax, gy - 232, 0.7, '#8fc2ad', '#3f6b62', OL);
    for (const lx of [W * 0.12, W * 0.88]) { g.fillStyle = '#2a3442'; g.fillRect(lx - 2, gy - 90, 4, 90); g.fillRect(lx - 8, gy - 104, 16, 14); g.strokeRect(lx - 8, gy - 104, 16, 14); g.fillStyle = '#56606c'; g.fillRect(lx - 5, gy - 101, 10, 8); }
    for (let row = 0; gy + row * 20 < H; row++) { const y = gy + row * 20; g.fillStyle = row % 2 ? '#7a8490' : '#8a949e'; g.fillRect(0, y, W, 20); g.fillStyle = '#5e6874'; for (let x = (row % 2) * 30; x < W; x += 60) g.fillRect(x, y, 3, 20); g.fillRect(0, y + 17, W, 3); }
    g.fillStyle = OL; g.fillRect(0, gy, W, 3);
  },
  tower(g, W, gy, H) {  // 高塔: tower-top terrace above the clouds, bell in a lattice cupola, string of small bells
    const bands = ['#5fa8d8', '#7ebce2', '#a4d2ec', '#cfe6f2'];
    bands.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 48, W, 49); });
    g.fillStyle = '#cfe6f2'; g.fillRect(0, 192, W, gy - 192);
    g.fillStyle = '#ffffff'; for (const [x, y, w] of [[60, 70, 120], [300, 40, 90], [470, 96, 130], [180, 150, 160], [420, 170, 140]]) { pill(g, x, y, w, 18); pill(g, x + w * 0.2, y - 10, w * 0.5, 18); }
    g.fillStyle = '#e8f3fa'; for (let i = 0; i < 8; i++) pill(g, i * 80 - 30, gy - 40 + (i % 2) * 8, 120, 34);
    const OL = '#1c2a3a', ax = W / 2;
    g.lineWidth = 3; g.strokeStyle = OL;
    g.fillStyle = '#d8c4a0'; g.fillRect(ax - 70, gy - 200, 140, 18); g.strokeRect(ax - 70, gy - 200, 140, 18);
    g.fillStyle = '#3f7a6a'; g.beginPath(); g.moveTo(ax - 84, gy - 198); g.lineTo(ax, gy - 250); g.lineTo(ax + 84, gy - 198); g.closePath(); g.fill(); g.stroke();
    for (const x of [ax - 66, ax + 54]) { g.fillStyle = '#e8d6b4'; g.fillRect(x, gy - 182, 12, 182); g.strokeRect(x, gy - 182, 12, 182); }
    flatBell(g, ax, gy - 178, 0.62, '#f0c25a', '#a8742a', OL);
    g.strokeStyle = '#6a5040'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, gy - 150); g.quadraticCurveTo(W * 0.22, gy - 110, ax - 66, gy - 150); g.moveTo(ax + 66, gy - 150); g.quadraticCurveTo(W * 0.78, gy - 110, W, gy - 150); g.stroke();
    g.fillStyle = '#f2c45a'; for (const k of [0.07, 0.16, 0.84, 0.93]) { g.beginPath(); g.arc(W * k, gy - 128 + Math.abs(k - 0.5) * 6, 4, 0, TAU); g.fill(); }
    g.fillStyle = '#b86a4a'; g.fillRect(0, gy - 34, W, 10); g.strokeStyle = OL; g.lineWidth = 2.5; g.strokeRect(-2, gy - 34, W + 4, 10);
    for (let x = 10; x < W; x += 36) { g.fillStyle = '#e8d6b4'; g.fillRect(x, gy - 24, 7, 24); g.strokeRect(x, gy - 24, 7, 24); }
    for (let row = 0; gy + row * 20 < H; row++) { const y = gy + row * 20; g.fillStyle = row % 2 ? '#c9a07a' : '#d8b088'; g.fillRect(0, y, W, 20); g.fillStyle = '#a07a58'; for (let x = (row % 2) * 24; x < W; x += 48) g.fillRect(x, y, 3, 20); g.fillRect(0, y + 17, W, 3); }
    g.fillStyle = OL; g.fillRect(0, gy, W, 3);
  },
  quarry(g, W, gy, H) { // 採石島: stepped quarry cliffs at dusk, wooden crane holding the bell, ore veins
    [['#f2a65a', 0], ['#f6bc72', 70], ['#fbd28e', 130]].forEach(([c, y], i, a) => { g.fillStyle = c; g.fillRect(0, y, W, (a[i + 1] ? a[i + 1][1] : gy) - y); });
    const OL = '#2a1c12';
    const ter = (y0, c, c2, step) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, gy); let y = y0; for (let x = 0; x <= W; x += step) { g.lineTo(x, y); y += (x / step) % 2 ? -14 : 10; g.lineTo(x + step, y); } g.lineTo(W, gy); g.closePath(); g.fill(); g.lineWidth = 2.5; g.strokeStyle = OL; g.stroke(); g.fillStyle = c2; g.fillRect(0, y0 + 40, W, 8); };
    ter(120, '#c9a27a', '#b08860', 90); ter(170, '#b48a64', '#9a724e', 70);
    g.strokeStyle = '#8fd0ea'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 200); g.lineTo(80, 220); g.lineTo(70, 250); g.moveTo(W - 90, 190); g.lineTo(W - 60, 215); g.stroke();
    const ax = W / 2 + 20;
    g.lineWidth = 3; g.strokeStyle = OL;
    g.fillStyle = '#7a5236'; g.fillRect(ax - 90, gy - 230, 14, 230); g.strokeRect(ax - 90, gy - 230, 14, 230);
    g.save(); g.translate(ax - 83, gy - 228); g.rotate(0.12); g.fillRect(0, -6, 150, 12); g.strokeRect(0, -6, 150, 12); g.restore();
    g.beginPath(); g.moveTo(ax - 83, gy - 150); g.lineTo(ax - 20, gy - 220); g.stroke();
    g.strokeStyle = '#3a2a1e'; g.lineWidth = 2; g.beginPath(); g.moveTo(ax + 55, gy - 212); g.lineTo(ax + 55, gy - 196); g.stroke();
    flatBell(g, ax + 55, gy - 196, 0.55, '#c8a46a', '#7a5a34', OL);
    for (const [x, w, h] of [[40, 50, 26], [W - 120, 70, 34], [W - 60, 40, 20]]) { g.fillStyle = '#a89a86'; g.fillRect(x, gy - h, w, h); g.fillStyle = '#857866'; g.fillRect(x, gy - h * 0.4, w, h * 0.4); g.lineWidth = 2.5; g.strokeStyle = OL; g.strokeRect(x, gy - h, w, h); }
    for (let row = 0; gy + row * 22 < H; row++) { const y = gy + row * 22; g.fillStyle = row % 2 ? '#b8a68c' : '#c8b69a'; g.fillRect(0, y, W, 22); g.fillStyle = '#9a8a72'; for (let x = (row % 2) * 40; x < W; x += 80) g.fillRect(x, y, 3, 22); g.fillRect(0, y + 19, W, 3); }
    g.fillStyle = OL; g.fillRect(0, gy, W, 3);
  },
};

// ---------- timeline ----------
const LOOP = 3.4, T_TELL = 1.3, T_STRIKE = 2.05, T_HOLD = 2.5, T_BACK = 3.0;
const ease = { out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t, io: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)) };
const clamp01 = (t) => Math.max(0, Math.min(1, t));
function bossPose(t, mp) {
  const idle = POSES.idle;
  if (t < T_TELL || t >= T_BACK) { const p = idle.slice(), b = Math.sin(t * 2.6); p[10] += b * 1.5; p[0] += b * 0.02; p[2] += b * 0.04; return p; }
  if (t < T_STRIKE) {
    const u = (t - T_TELL) / (T_STRIKE - T_TELL);
    return u < 0.7 ? lerpPose(idle, mp.wind, ease.out(u / 0.7)) : lerpPose(mp.wind, mp.strike, ease.in((u - 0.7) / 0.3));
  }
  if (t < T_HOLD) return mp.strike.slice();
  return lerpPose(mp.strike, idle, ease.io((t - T_HOLD) / (T_BACK - T_HOLD)));
}
function heroPose(t) {
  const g = clamp01((t - 1.55) / 0.15) * (1 - clamp01((t - 2.75) / 0.25)), p = lerpPose(POSES.idle, POSES.guard, ease.io(g)), b = Math.sin(t * 2.4 + 1);
  p[10] += b * 1.3; p[0] += b * 0.015;
  return p;
}

const BOSSES = [
  { key: 'yu', title: '② 霧中燈夫・羽', sub: '霧港・閃避與完美閃避', stage: 'mist', opts: YU, move: MOVE_POSES.thrust, advance: 70, glowAt: 'tip' },
  { key: 'ming', title: '③ 鈴弦少女・鳴', sub: '高塔・遠程壓力與接近', stage: 'tower', opts: MING, move: MOVE_POSES.draw, advance: 0, glowAt: 'hand', bolt: true },
  { key: 'banshan', title: '④ 礦脈師・磐山', sub: '採石島・讀預警與完美格擋（崩岩）', stage: 'quarry', opts: BANSHAN, move: MOVE_POSES.heavy, advance: 14, glowAt: 'ore' },
];

// ---------- page ----------
const board = document.getElementById('board');
const cells = [];
for (const B of BOSSES) {
  const sec = document.createElement('section');
  sec.innerHTML = `<div class="head"><h2>${B.title}</h2><p>${B.sub}<br>遊戲比例 ${CONFIG.bosses[B.key].scale}×</p><div class="stage">舞台縮圖（平塗）<canvas></canvas></div></div><div class="row"></div>`;
  board.appendChild(sec);
  // stage thumbnail
  const th = sec.querySelector('.stage canvas'), tw = 200, thh = 110;
  th.width = tw * dpr; th.height = thh * dpr; th.style.width = tw + 'px'; th.style.height = thh + 'px';
  const tg = th.getContext('2d'); tg.setTransform(dpr * tw / WW, 0, 0, dpr * tw / WW, 0, 0); STAGES[B.stage](tg, WW, GY, WH);
  for (const opt of B.opts) {
    const fig = document.createElement('figure');
    fig.innerHTML = `<canvas></canvas><figcaption><div class="name"><b>${opt.id}</b>${opt.name}</div><p class="note">${opt.idea}</p></figcaption>`;
    sec.querySelector('.row').appendChild(fig);
    const cv = fig.querySelector('canvas'), cw = WW * K, ch = WH * K;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    const bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
    const bgg = bg.getContext('2d'); bgg.setTransform(K * dpr, 0, 0, K * dpr, 0, 0); STAGES[B.stage](bgg, WW, GY, WH);
    bgg.fillStyle = 'rgba(20,12,30,0.18)'; bgg.fillRect(0, 0, WW, WH);           // push the backdrop back a touch
    cells.push({ B, opt, ctx: cv.getContext('2d'), bg, J: newJoints(), HJ: newJoints() });
  }
}

const HERO_OPTS = { facing: 1, flash: false, tint: null, glow: 0, glowAt: null, alpha: 1, sway: 0 };
function drawCell(c, t) {
  const { ctx, B, opt } = c, S = opt.S;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c.bg, 0, 0);
  ctx.setTransform(K * dpr, 0, 0, K * dpr, 0, 0);
  // boss position (lunge forward on the strike)
  const adv = B.advance * (ease.out(clamp01((t - T_STRIKE + 0.08) / 0.12)) - ease.io(clamp01((t - T_HOLD) / (T_BACK - T_HOLD))));
  const bx = BOSS_X - adv;
  // shadows
  ctx.fillStyle = 'rgba(40,20,40,0.38)';
  for (const [x, s] of [[HERO_X, 1], [bx, S]]) { ctx.beginPath(); ctx.ellipse(x, GY + 2, 36 * s, 7, 0, 0, TAU); ctx.fill(); }
  const telling = t >= T_TELL && t <= T_STRIKE;
  const glow = telling ? (t - T_TELL < 0.07 ? 1 : 0.55 + 0.45 * Math.sin((t - T_TELL) * 30)) : 0;
  // hero
  ctx.save(); ctx.translate(HERO_X, GY);
  HERO_OPTS.sway = Math.sin(t * 6) * 2;
  drawCel(ctx, solveInto(heroPose(t), 1, c.HJ), CEL.hero, 1, HERO_OPTS);
  ctx.restore();
  // boss
  const J = solveInto(bossPose(t, B.move), S, c.J), F = frameOf(J, S), b = builder(S);
  const sw = Math.sin(t * 5) * 2;
  ctx.save(); ctx.translate(bx, GY); ctx.scale(-1, 1);
  const extra = opt.build(b, J, F, S, sw, opt.mats);
  drawPrims(ctx, b.P, opt.outline, -1, glow);
  opt.face(ctx, J, F, S, opt.outline);
  if (extra.ends) stringOf(ctx, J, S, extra.ends, extra.str);
  // telegraph burst on the game's glow point
  if (glow > 0) {
    const p = B.glowAt === 'tip' ? extra.tip : B.glowAt === 'ore' ? extra.ore : J.hF;
    const big = B.glowAt === 'ore' ? 0.85 : 1, r = (15 + 9 * glow) * S * big;
    ctx.globalAlpha = 0.92;
    star(ctx, p.x, p.y, r, r * 0.6, 8, glow * 0.7, B.glowAt === 'ore' ? '#e8f6ff' : '#ffd84d', opt.outline, 2.2);
    ctx.globalAlpha = 1; ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.38, 0, TAU); ctx.fill();
  }
  // 鳴's bolt after the release
  if (B.bolt && t > T_STRIKE && t < T_STRIKE + 0.45) {
    const k = (t - T_STRIKE) / 0.45, x0 = J.hF.x + 10, x1 = BOSS_X - HERO_X - 10, x = x0 + (x1 - x0) * k, y = J.hF.y;
    ctx.lineCap = 'round';
    ctx.strokeStyle = opt.outline; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x - 30, y); ctx.lineTo(x, y); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#f3d27a'; ctx.strokeStyle = opt.outline; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 9, y); ctx.lineTo(x - 2, y - 5); ctx.lineTo(x - 2, y + 5); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  // tell label
  if (telling) {
    ctx.font = '800 15px "PingFang TC","Noto Sans TC",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1a1020';
    const txt = B.key === 'yu' ? '預警：燈桿尖亮' : B.key === 'ming' ? '預警：持弓手亮' : '預警：額頭礦石閃白';
    ctx.strokeText(txt, WW / 2 + 40, 28); ctx.fillStyle = '#ffe680'; ctx.fillText(txt, WW / 2 + 40, 28);
  }
}

let t = 0, last = performance.now(), speed = 1, paused = false;
const q = new URLSearchParams(location.search);
if (q.has('t')) { t = +q.get('t'); paused = true; }
// ?fit → scale the whole board to the window width (overview / screenshot)
if (q.has('fit')) { const z = Math.min(1, innerWidth / 1560); document.body.style.zoom = z; }
document.getElementById('pause').onclick = (e) => { paused = !paused; e.target.textContent = paused ? '▶ 播放' : '❚❚ 暫停'; };
document.getElementById('slow').onclick = (e) => { speed = speed === 1 ? 0.25 : 1; e.target.textContent = `速度：${speed === 1 ? '1' : '0.25'}×`; };
document.getElementById('tell').onclick = () => { paused = true; t = 1.85; document.getElementById('pause').textContent = '▶ 播放'; };
function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!paused) t += dt * speed;
  const lt = ((t % LOOP) + LOOP) % LOOP;
  for (const c of cells) drawCell(c, lt);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.__bossBoard = { cells, set t(v) { t = v; } };
