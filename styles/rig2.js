// Shared rig for the second style board (D / E / F). Same skeleton, poses and demo timeline as rig.js,
// but the characters are the finished in-game designs (src/cel.js): 巡者 (礪岩流) and the new 石階匠・岩伯
// mason. Parts carry material names; each style maps materials to its own colours / treatment.
import { sample as baseSample, W, H, VIEW, GROUND, viewMatrix, LOOP } from './rig.js';
export { W, H, VIEW, GROUND, viewMatrix, LOOP };

const V = (x, y) => ({ x, y });
const lerpV = (a, b, t) => V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);

// base colours [light, mid, shadow] from the game's cel palette (one extra lighter tone for D)
export const PAL = {
  hero: {
    outline: '#1a1226',
    skin: ['#ffe2c4', '#f6c9a0', '#d39572'], vest: ['#5fd6c8', '#30b5a8', '#1d7f82'], shirt: ['#fffaf0', '#f6edd4', '#cdbf9c'],
    sash: ['#ffe08a', '#f4c14c', '#c98a2a'], flap: ['#3a8a96', '#226c78', '#164a56'], pants: ['#7484c8', '#4b5ba3', '#2f3872'],
    wrap: ['#fffaf0', '#efe4c8', '#c2b190'], stone: ['#d6dbe0', '#aab1b8', '#717884'], boot: ['#a0744f', '#7c5439', '#523525'],
    hair: ['#625486', '#40355a', '#28213c'], bronze: ['#ffd27a', '#eaa94f', '#a86a26'], rope: ['#f2dca4', '#dcbb7c', '#a3804a'],
  },
  boss: {
    outline: '#2a120a',
    skin: ['#ffcaa0', '#eba97a', '#b9714c'], coat: ['#f08a58', '#d2693a', '#98452a'], cuff: ['#fff0cc', '#f1c99c', '#c49468'],
    apron: ['#c99a64', '#a97c4b', '#77532f'], beard: ['#ffffff', '#f7f2ea', '#cbc1b2'], band: ['#6a7fb4', '#4c5f90', '#33416b'],
    pants: ['#a0a690', '#7e8471', '#565b4c'], knee: ['#c09668', '#a07a50', '#6e5236'], gaiter: ['#f0dca4', '#dbc186', '#aa8d57'],
    glove: ['#d8cbb0', '#b5a78b', '#7e725c'], boot: ['#8c6248', '#6c4731', '#462d20'], rope: ['#fff0c0', '#e8d199', '#ae9362'],
    wood: ['#d8aa74', '#bb8b55', '#825a30'], iron: ['#c8d0d8', '#a3acb6', '#66707c'], pad: ['#f0c468', '#d8a84a', '#a6792b'],
  },
};

function frameOf(J, S, hk) {
  const dx = J.chest.x - J.hip.x, dy = J.chest.y - J.hip.y, d = Math.hypot(dx, dy) || 1, u = V(dx / d, dy / d), n = V(-u.y, u.x);
  const f = V(Math.cos(J.ha), Math.sin(J.ha)), up = V(Math.sin(J.ha), -Math.cos(J.ha));
  return {
    u, n, f, up, hk,
    T: (b, fw, uv) => V(b.x + (n.x * fw + u.x * uv) * S, b.y + (n.y * fw + u.y * uv) * S),
    Hd: (fw, uv) => V(J.head.x + (f.x * fw + up.x * uv) * S * hk, J.head.y + (f.y * fw + up.y * uv) * S * hk),
  };
}

function builder(S) {
  const P = []; let g = 0, back = false, hd = 1;
  return {
    P,
    group(name, b, headK = 1) { g = name; back = !!b; hd = headK; },
    cap(a, b, r0, r1, m) { P.push({ k: 'cap', a, b, r0: r0 * S * hd, r1: r1 * S * hd, m, g, back }); },
    circ(c, r, m, hi) { P.push({ k: 'circ', c, r: r * S * hd, m, g, back, hi }); },
    poly(pts, m, sz = 6) { P.push({ k: 'poly', pts, m, g, back, sz: sz * S * hd }); },
  };
}

function leg(b, hip, k, f, S, o) {
  const an = V(f.x - 1 * S, f.y - o.aUp * S);
  b.cap(hip, k, o.th[0], o.th[1], o.pants); b.cap(k, an, o.sh[0], o.sh[1], o.pants);
  b.cap(lerpV(k, an, o.from), an, o.bR[0], o.bR[1], o.bind);
  if (o.knee) b.circ(V(k.x + 1.5 * S, k.y), o.knee, o.kneeM);
  b.cap(an, V(f.x + o.toe * S, f.y - o.toeUp * S), o.boot[0], o.boot[1], o.bootM);
}

// 巡者 — tide-teal vest, saffron sash + home-bell charm, whetstone knuckles + rope-tied shoulder slab
function heroParts(J, S, sw, hk) {
  const F = frameOf(J, S, hk), b = builder(S), hip = J.hip, { T, Hd } = F;
  b.group('aB', 1);
  b.cap(J.sh, J.eB, 5.5, 5, 'skin'); b.cap(J.eB, J.hB, 5.6, 6.2, 'wrap'); b.circ(J.hB, 6.8, 'stone', true);
  b.group('lB', 1); leg(b, hip, J.kB, J.fB, S, { aUp: 4, th: [9, 7.5], sh: [7.5, 4.8], pants: 'pants', from: 0.5, bR: [5.7, 5], bind: 'wrap', boot: [4.6, 3.4], bootM: 'boot', toe: 9, toeUp: 2 });
  b.group('flap', 1); b.poly([T(hip, -3, 6), T(hip, -12, 6), V(T(hip, -19, -19).x + sw * 0.8, T(hip, -19, -19).y), V(T(hip, -8, -21).x + sw * 0.6, T(hip, -8, -21).y)], 'flap', 6);
  b.group('lF'); b.circ(T(hip, 0, 3), 11.5, 'pants');
  leg(b, hip, J.kF, J.fF, S, { aUp: 4, th: [9, 7.5], sh: [7.5, 4.8], pants: 'pants', from: 0.5, bR: [5.7, 5], bind: 'wrap', boot: [4.6, 3.4], bootM: 'boot', toe: 9, toeUp: 2 });
  b.group('body');
  b.poly([T(hip, -10.5, 4), T(hip, 10, 4), T(J.chest, 12, -2), T(J.chest, 6, 5), T(J.chest, -7, 6), T(J.chest, -12.5, 0)], 'vest', 11);
  b.poly([T(J.chest, 3, 5.5), T(J.chest, 11.5, -1), T(J.chest, 7, -15)], 'shirt', 4);
  const k0 = T(hip, -11, 7); b.cap(k0, T(hip, 10.5, 7), 3.6, 3.6, 'sash');
  const ke = V(k0.x - 7 * S + sw * 0.5, k0.y + 13 * S); b.cap(k0, ke, 2.6, 2, 'sash'); b.circ(V(ke.x, ke.y + 3.2 * S), 3.4, 'bronze', true);
  b.group('hd', 0, 1); b.cap(T(J.chest, 1, 2), J.head, 4.8, 4.5, 'skin');
  b.group('hd', 0, hk);
  b.circ(J.head, 11, 'skin');
  b.circ(Hd(-4.6, 3.2), 9.8, 'hair');
  b.poly([Hd(-6, 9), Hd(-20, 6), Hd(-11, 1), Hd(-18, -5), Hd(-8, -6)], 'hair', 5);
  b.poly([Hd(-4, 10.5), Hd(7, 12.5), Hd(6, 8)], 'hair', 3);
  const bb = Hd(-10.5, 3.2); b.cap(bb, Hd(10.2, 4.6), 2.5, 2.3, 'sash');
  b.cap(bb, V(bb.x - 11 * S, bb.y + 4 * S + sw), 2.2, 1.6, 'sash'); b.cap(bb, V(bb.x - 14 * S, bb.y + 10 * S + sw * 1.3), 2, 1.4, 'sash');
  b.group('aF');
  b.cap(J.sh, J.eF, 6, 5.5, 'skin'); b.cap(J.eF, J.hF, 5.6, 6.6, 'wrap'); b.circ(J.hF, 7.6, 'stone', true);
  b.group('slab');
  const d = Math.hypot(J.eF.x - J.sh.x, J.eF.y - J.sh.y) || 1, ax = (J.eF.x - J.sh.x) / d, ay = (J.eF.y - J.sh.y) / d, px = -ay, py = ax, s = J.sh;
  const P = (a, p) => V(s.x + ax * a * S + px * p * S, s.y + ay * a * S + py * p * S);
  b.poly([P(-6, -8), P(-7, 7), P(9, 7.5), P(11, -6.5)], 'stone', 6); b.cap(P(3, -8.4), P(3, 8.2), 1.5, 1.5, 'rope');
  return { P: b.P, F, face: { eye: Hd(6.4, 1.2), brow: [Hd(3, 4.9), Hd(9.4, 4.4)], mouth: [Hd(6, -5.4), Hd(9, -5.2)] } };
}

// ① 石階匠・岩伯 — the new mason: bald, white beard, indigo sweat-band, rust coat with rolled cuffs, apron + chisel,
// rope belt + mallet, quilted carrier pad, knee pads, straw gaiters, work gloves
function masonParts(J, S, sw, hk) {
  const F = frameOf(J, S, hk), b = builder(S), hip = J.hip, { T, Hd } = F;
  const mLeg = { aUp: 5, th: [9.5, 8], sh: [8, 6.5], pants: 'pants', from: 0.45, bR: [7.6, 7], bind: 'gaiter', knee: 4.8 * S, kneeM: 'knee', boot: [5.6, 4.3], bootM: 'boot', toe: 10, toeUp: 3 };
  b.group('aB', 1);
  b.cap(J.sh, J.eB, 7.6, 6.8, 'coat'); b.cap(lerpV(J.sh, J.eB, 0.72), J.eB, 7.8, 7.4, 'cuff'); b.cap(J.eB, J.hB, 6.2, 6.4, 'skin'); b.circ(J.hB, 8, 'glove', true);
  b.group('lB', 1); leg(b, hip, J.kB, J.fB, S, mLeg);
  b.group('mallet', 1); const m0 = T(hip, -15, 6), mh = V(m0.x - 5 * S + sw * 0.4, m0.y + 19 * S);
  b.cap(m0, mh, 1.9, 1.9, 'wood'); b.cap(V(mh.x - 7 * S, mh.y + 1 * S), V(mh.x + 5 * S, mh.y - 1 * S), 4.8, 4.8, 'wood');
  b.group('pad', 1); b.circ(T(J.chest, -10, 1), 9.5, 'pad');
  b.group('lF'); b.circ(T(hip, 0, 3), 13, 'pants'); leg(b, hip, J.kF, J.fF, S, mLeg);
  b.group('body');
  b.poly([T(hip, -14, 2), T(hip, 13, 2), T(J.chest, 15, -4), T(J.chest, 8, 6), T(J.chest, -9, 7), T(J.chest, -16, -2)], 'coat', 13);
  b.circ(T(hip, 7, 17), 14, 'coat');
  b.poly([T(J.chest, 9, -6), T(J.chest, 16, -8), T(hip, 21, 6), T(hip, 20, -16), T(hip, 4, -18), T(hip, 2, 4)], 'apron', 9);
  b.cap(T(hip, 15, -3), T(hip, 18, 11), 1.7, 1.5, 'iron'); b.cap(T(hip, 12, -1), T(hip, 21, -1), 2.4, 2.4, 'apron');
  const r0 = T(hip, -14, 6); b.cap(r0, T(hip, 20, 7), 2.9, 2.9, 'rope'); b.cap(V(r0.x + 1 * S, r0.y), V(r0.x - 3 * S + sw * 0.4, r0.y + 12 * S), 2.2, 1.8, 'rope');
  b.group('hd', 0, 1); b.cap(T(J.chest, 2, 2), J.head, 6.8, 6, 'skin');
  b.group('hd', 0, hk);
  b.circ(J.head, 11, 'skin', true);
  b.poly([Hd(-11.4, 2), Hd(-6, -2), Hd(-5, -8.5), Hd(-10.5, -7)], 'beard', 3);
  b.circ(Hd(11.4, 0.8), 3.2, 'skin');
  b.poly([Hd(11, -1.5), Hd(9, -14), V(Hd(5, -24).x + sw * 0.3, Hd(5, -24).y), Hd(1, -17), V(Hd(-4, -20).x + sw * 0.4, Hd(-4, -20).y), Hd(-5.5, -6), Hd(-1, -1)], 'beard', 6);
  b.cap(Hd(2, 4.6), Hd(11.4, 3.4), 2.6, 2.1, 'beard');
  const w0 = Hd(-10.4, 6.6); b.cap(w0, Hd(7.6, 8.8), 2.5, 2.5, 'band');
  b.cap(w0, V(w0.x - 8 * S, w0.y + 6 * S + sw), 2.3, 1.5, 'band'); b.cap(w0, V(w0.x - 10 * S, w0.y + 1 * S + sw * 0.7), 2.1, 1.4, 'band');
  b.group('aF');
  b.circ(J.sh, 8.6, 'coat'); b.cap(J.sh, J.eF, 7.6, 6.8, 'coat'); b.cap(lerpV(J.sh, J.eF, 0.72), J.eF, 7.8, 7.4, 'cuff');
  b.cap(J.eF, J.hF, 6.2, 6.6, 'skin'); b.circ(J.hF, 8.8, 'glove', true);
  return { P: b.P, F, face: { eye: Hd(6.4, 1.6), brow: null, mouth: null } };
}

// The demo scene (same timeline as the first board), with the new characters' parts. headK enlarges heads (D).
export function sample(t, headK = 1) {
  const s = baseSample(t);
  for (const f of s.fighters) {
    const r = (f.who === 'hero' ? heroParts : masonParts)(f.J, f.S, f.sway || 0, headK);
    f.prims = r.P; f.HF = r.F; f.face = r.face; f.pal = PAL[f.who];
  }
  s.order = s.t < 2.45 ? [s.fighters[1], s.fighters[0]] : [s.fighters[0], s.fighters[1]];
  return s;
}

// shared path builder (local fighter coords)
const TAU = Math.PI * 2;
export function primPath(ctx, q, ox = 0, oy = 0, sh = 0) {
  if (q.k === 'circ') { const r = Math.max(0.1, q.r - sh); ctx.moveTo(q.c.x + ox + r, q.c.y + oy); ctx.arc(q.c.x + ox, q.c.y + oy, r, 0, TAU); return; }
  if (q.k === 'cap') {
    const ax = q.a.x + ox, ay = q.a.y + oy, bx = q.b.x + ox, by = q.b.y + oy, r0 = Math.max(0.1, q.r0 - sh), r1 = Math.max(0.1, q.r1 - sh), L = Math.hypot(bx - ax, by - ay);
    if (L < Math.abs(r0 - r1) + 0.01) { const r = Math.max(r0, r1); ctx.moveTo(ax + r, ay); ctx.arc(ax, ay, r, 0, TAU); return; }
    const th = Math.atan2(by - ay, bx - ax), al = Math.acos((r0 - r1) / L);
    ctx.arc(bx, by, r1, th - al, th + al); ctx.arc(ax, ay, r0, th + al, th - al + TAU); ctx.closePath(); return;
  }
  ctx.moveTo(q.pts[0].x + ox, q.pts[0].y + oy);
  for (let i = 1; i < q.pts.length; i++) ctx.lineTo(q.pts[i].x + ox, q.pts[i].y + oy);
  ctx.closePath();
}
export const primSize = (q) => (q.k === 'circ' ? q.r : q.k === 'cap' ? Math.min(q.r0, q.r1) : q.sz);
export function star(ctx, x, y, R, r, n, rot) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + (i / (n * 2)) * TAU, rr = i % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath();
}
