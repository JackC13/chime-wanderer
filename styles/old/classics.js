// The old cut (before the 燈影 re-cut), kept only for the style boards in styles/. The game does not load this file.
// 古典小說 × 皮影 — 2 options each for 巡者 and bosses ①–④, drawn from 水滸傳 / 三國演義 / 西遊記 archetypes
// using only the novels' own descriptions and traditional 皮影 / opera (臉譜) language.
// Readability rules learned from the first board (figures are ~70–90 css px tall in game):
//   · one main dye per plate, at most one or two BIG cut-outs (≥ 4 units) instead of fine lattices
//   · bolder cut edge (1.15 u) and stronger lamp rim, more opaque leather
//   · the board composites each puppet as one layer, so plates of the same puppet no longer multiply into mud
import { spline, ellipse, limb, bellShape, deco, inset, band, pathPoly, below, above, behind, M, SL, mix } from './pkit.js';
import { pc, faceProfile, faceCarve, hollowFace, fist, knuckleRow, dotLine, eyeSlit } from './pkit.js';

const D = { edge: 1.15, alpha: 0.82, hide: 0.16, backK: 0.32 };
const P = (pieces, rivets = [], seed = 1) => ({ pieces, rivets, seed, ...D });
const RV = 2.1;
const L = (pts) => spline(pts);
const O = (pts) => spline(pts, false);

// ---------- part generators ----------
function armU(o) {
  const w = o.w || 4.4, pcs = [pc(limb(25, w, w * 0.86, w, w * 0.86), o.skin, { cut: o.skinCut })];
  if (o.sleeve) { const n = o.len || 14; pcs.push(pc(deco(L([[-6.6, -5], [1, -7.6], [7.6, -3], [8.8, n * 0.5], [9.8, n, 1], [-9.2, n + 1.4, 1], [-7.6, n * 0.45]]), o.hem || 'scallop', 2.8, 1.2, below(n - 2, 2)), o.sleeve, { cut: o.cut })); }
  if (o.guard) pcs.push(...o.guard);
  return P(pcs, [[0, 0, RV]], o.seed || 3);
}
function armF(o) {
  const w = o.w || 4, pcs = [pc(limb(25, w, w * 0.92, w, w * 0.92), o.dye, { cut: o.cut })];
  if (o.bracer) pcs.push(pc(deco(L([[-w - 1.6, 6], [w + 1.6, 6], [w + 1.2, 21], [-w - 1.2, 21]]), 'saw', 2.4, 1.1, (p) => (p.y < 8 || p.y > 19 ? 1 : 0)), o.bracer, { cut: o.bcut }));
  if (o.hand !== 'none') { const s = o.fs || 6.4; pcs.push(pc(fist(0.8, 27.4, s), o.fist || o.dye, { cut: (c) => c.incise(0.75, (g) => knuckleRow(g, 0.8, 27.4, s), 0.65) })); }
  return P(pcs, [[0, 0, RV]], o.seed || 5);
}
function thighP(o) {
  const w = o.w || 7.4, b = o.b || 0, sh = limb(30, w, w * 0.86, w, w * 0.86, { bf: b, bb: b * 0.8, e1: o.e1 });
  return P([pc(sh, o.dye, { cut: o.cut })], [[0, 0, RV + 0.3]], o.seed || 7);
}
function shinP(o) {
  const w = o.w || 5.8, pcs = [pc(limb(29, w, w * 0.66, w, w * 0.66), o.dye)];
  if (o.wrap) {
    const top = o.top ?? 12, sh = deco(L([[-w - 0.4, top], [w + 0.4, top], [w * 0.8, 29], [-w * 0.8, 29]]), o.kind === 'greave' ? 'scallop' : 'saw', 2.2, 1, above(top + 2, 1.5));
    pcs.push(pc(sh, o.wrap, { cut: o.wcut || ((c) => c.incise(0.6, (g) => { for (let y = top + 2.5; y < 28; y += 3.4) { g.moveTo(-w, y); g.lineTo(w, y + 2.4); } }, 0.55)) }));
  }
  return P(pcs, [[0, 0, RV]], o.seed || 9);
}
function footP(kind, dye, cut) {
  const sh = kind === 'up' ? L([[-4.6, -3.6], [3, -3.8], [8.6, -0.8], [13, -4, 1], [11.6, 2], [8.6, 4, 1], [-4.4, 4, 1], [-5.6, 0.4]])
    : kind === 'boot' ? L([[-5.4, -9], [3.4, -9], [4.4, -2], [11.6, -0.4], [12.4, 4, 1], [-5.6, 4, 1]])
      : L([[-5, -3], [5, -3], [12.4, 0.4], [13, 4, 1], [-5.8, 4, 1], [-6.2, 0]]);
  return P([pc(sh, dye, { cut })], [], 11);
}
function panel(o) {
  const n = o.len || 33, sh = deco(L([[-7.6, -6], [5.8, -6.5], [9.6, 8], [11, n * 0.6], [12.4, n + 1, 1], [-5, n - 1, 1], [-8, n * 0.5]]), o.hem || 'scallop', 3, 1.3, below(n - 4, 3));
  return P([pc(sh, o.dye, { cut: o.cut, tint: o.tint })], [], o.seed || 13);
}
// opera-mask paint shapes on the face plate (head frame: face looks +x)
const MASK = {
  eyeLeaf: (g) => pathPoly(g, L([[1.4, -3.2], [5, -5.8], [9.4, -3.8], [8.6, 0.6], [4.6, 1.6], [1.8, 0.2]])),
  browSweep: (g) => pathPoly(g, L([[0.4, -4], [4.6, -7.8], [9.6, -5.6], [9, -4.2], [4.8, -5.6], [1.4, -2.8]])),
  cheek: (g) => pathPoly(g, ellipse(6.2, 3.6, 3, 2.2, 0.3, 24)),
  peach: (g) => pathPoly(g, L([[1, -6.4], [5, -8.2], [9.6, -4.6], [10.6, 1.2], [8.4, 5.4, 1], [4.6, 2], [1.4, 0.6]])),
  forehead: (g) => pathPoly(g, L([[-1, -10.6], [3, -10.4], [4.4, -6.4], [2.4, -4.4], [0, -6.6]])),
};
const ringEye = (c, x = 5.6, y = -1.6, r = 1.7) => c.fill((g) => { M.dot(g, x, y, r); });

// =====================================================================================================
// 巡者 A 打虎行者 — 武松 (水滸): 景陽岡 bare-fist tiger killer, later travelling as a 行者 with loose hair,
// an iron 戒箍 and a string of 數珠. Heavy fists = 礪岩流.
// =====================================================================================================
function wusong(S) {
  const C = { robe: '#3d5a92', robe2: '#2c4474', collar: '#f2e2b6', skin: '#efbf8c', hair: '#2a2232', gold: '#e0a832', tiger: '#e8922a', wrap: '#f0e2bc', shoe: '#5a3622', bead: '#8a4a22' };
  const torsoPoly = L([[-9.4, -5], [-2, -6.6], [5, -6], [10.4, -2.4], [11.8, 6], [9.2, 20], [7.4, 32], [9.6, 44], [0, 47], [-9.8, 44], [-8.2, 32], [-9.8, 18], [-11.2, 5]]);
  const torso = P([
    pc(torsoPoly, C.robe, { cut: (c) => c.fill((g) => M.ruyi(g, -3.6, 14, 4.6)) }),
    pc(L([[-3.6, -6.6], [1.2, -7], [6.2, 6], [9, 15], [6.6, 16.6, 1], [3, 8], [-1.4, -1.4]]), C.collar),
    // 虎皮 sash (the tiger he killed): orange with bold black stripes
    pc(deco(L([[-10.4, 29], [0, 28], [10.2, 28.6], [10.6, 37], [0, 37.6], [-10.2, 37.2]]), 'saw', 2.6, 0.9, below(36, 1)), C.tiger, { cut: (c) => c.paint('#2a160c', 0.9, (g) => { for (let i = 0; i < 5; i++) { const x = -8 + i * 4.4; pathPoly(g, L([[x, 28.6], [x + 1.8, 31.5], [x + 0.6, 36.8], [x - 0.6, 32]])); } }) }),
  ], [], 201);
  const beads = P([pc(band(O([[-4, -5.6], [0, 2], [5, 8.6], [9.4, 10]].map((p) => [p[0], p[1]])), () => 0.5), C.bead, { noRim: true }),
    ...[[-3.4, -3.6], [-1.6, 0.4], [0.8, 3.6], [3.4, 6.4], [6.2, 8.6], [9, 9.8]].map(([x, y]) => pc(ellipse(x, y, 1.75, 1.75, 0, 16), C.bead, { noRim: true }))], [], 202);
  const head = P([
    pc(deco(L([[-11, -7], [-3, -10.6], [2, -10.4], [-1, -3], [-3, 6], [-8, 16], [-12, 19], [-13, 8]]), 'saw', 2.4, 1.6, behind(-6, 2)), C.hair),
    pc(faceProfile({ nose: 0.4, jaw: 0.6 }), C.skin, { cut: (c) => hollowFace(c, null, C.skin) }),
    pc(band(O([[-11, -3.4], [-2, -8.2], [6.4, -7.6]].map((p) => [p[0], p[1]])), () => 1.5), C.gold, { cut: (c) => c.fill((g) => M.dot(g, -2, -7.6, 0.8)) }),
  ], [[0, 14, RV], [-2, -7.6, 1.2]], 203);
  const bare = (c) => c.incise(0.6, (g) => SL.curve(g, [[2.4, 3], [3.4, 11], [2, 19]]), 0.4);
  return {
    key: 'wusong', role: 'hero', name: '打虎行者', src: '水滸傳 · 武松', S,
    fit: '景陽岡空手打死猛虎 —— 不用兵器、拳拳到肉，正好是礪岩流「重拳硬撐」；行者披髮、戒箍、數珠讓剪影在遠處也認得出。',
    plates: [
      { bone: 'uaB', def: armU({ skin: C.skin, sleeve: C.robe2, len: 8, skinCut: bare }), back: 1 }, { bone: 'faB', def: armF({ dye: C.skin, bracer: C.wrap, fist: C.skin, fs: 6.8 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.robe2 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.robe2, wrap: C.wrap }), back: 1 }, { bone: 'ftB', def: footP('flat', C.shoe), back: 1 },
      { bone: 'thB', def: panel({ dye: C.robe2, cut: (c) => c.fill((g) => M.cloud(g, 2.4, 22, 3, 0, 1)) }), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.robe2 }) }, { bone: 'shF', def: shinP({ dye: C.robe2, wrap: C.wrap }) }, { bone: 'ftF', def: footP('flat', C.shoe) },
      { bone: 'thF', def: panel({ dye: C.robe, cut: (c) => c.fill((g) => M.cloud(g, 2.4, 22, 3, 0, 1)) }) },
      { bone: 'torso', def: beads },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.skin, sleeve: C.robe, len: 8, skinCut: bare }) }, { bone: 'faF', def: armF({ dye: C.skin, bracer: C.wrap, fist: C.skin, fs: 6.8 }) },
    ],
  };
}

// =====================================================================================================
// 巡者 B 石猴行者 — 孫悟空 (西遊記): 花果山 stone-egg birth (石卵 → 礪岩!), 金箍, 虎皮裙, 毛臉雷公嘴.
// Traditional 猴臉 opera language: gold face, red inverted-peach around the eye. No staff — fists of stone.
// =====================================================================================================
function stoneMonkey(S) {
  const C = { shirt: '#c0402a', shirt2: '#922e1e', face: '#e8b43a', fur: '#b8782e', gold: '#f0c040', tiger: '#efa02c', stone: '#9aa4b0', pants: '#e8d6a8', boot: '#4a3020', sash: '#3e7a70' };
  const torsoPoly = L([[-8.8, -5], [-1, -6.6], [5.6, -6], [10, -2.6], [10.8, 7], [8, 20], [6.6, 31], [8.6, 42], [0, 44], [-8.6, 42], [-7.2, 31], [-8.8, 18], [-10, 5]]);
  const torso = P([
    pc(torsoPoly, C.shirt, { cut: (c) => c.fill((g) => { M.cloud(g, -3.2, 10, 3.2, 0, 1); M.cloud(g, -1, 21, 2.6, 0, -1); }) }),
    pc(L([[-9.2, 29], [0, 28.2], [9, 28.8], [9.2, 33.8], [0, 34.2], [-9.2, 33.8]]), C.sash, { cut: (c) => c.fill((g) => M.lozenge(g, 0, 31.4, 2.6, 1.8)) }),
  ], [], 211);
  const kilt = P([pc(deco(L([[-8, -4], [6.6, -5], [10.6, 8], [12, 19, 1], [-6, 18, 1], [-8.6, 8]]), 'tooth', 2.4, 2.2, below(15, 2)), C.tiger,
    { cut: (c) => c.paint('#2a160c', 0.9, (g) => { for (let i = 0; i < 4; i++) { const x = -5 + i * 4.2; pathPoly(g, L([[x, -2], [x + 2, 4], [x + 0.6, 13], [x - 0.6, 5]])); } }) })], [], 212);
  const tail = P([pc(band(O([[0, 0], [-6, 4], [-9, 12], [-6, 19], [-9, 26], [-15, 27]]), (t) => 1.9 * (1 - t * 0.6)), C.fur)], [[0, 0, 1.5]], 213);
  // monkey profile: low brow, jutting 雷公嘴 muzzle, fur fringe
  const faceM = L([[-8, 6], [-9.6, -1], [-7.4, -8.4], [-1, -10.6], [4.6, -8.6], [7.4, -4.6, 1], [8.4, -2.4], [8.2, 0.6], [12.6, 2.4], [13, 4.6, 1], [11.4, 5.4], [12, 7, 1], [9, 8.8], [5, 10.4], [3.4, 18, 1], [-4.6, 18, 1], [-6.4, 10]]);
  const head = P([
    pc(deco(L([[-10.6, 6], [-11.6, -2], [-9, -9.6], [-2, -12.6], [5, -10.4], [7.2, -5], [3, -4], [-3, 2], [-6, 11]]), 'saw', 1.9, 1.5, behind(4, 3)), C.fur),
    pc(faceM, C.face, { cut: (c) => {
      c.paint('#d02a1a', 0.85, (g) => pathPoly(g, L([[1.6, -6.8], [5, -8], [8, -4.2], [8.6, 0.8], [6.4, 4], [3.4, 0.4], [1.4, -2]])));
      c.paint('#fff2d6', 0.85, (g) => pathPoly(g, ellipse(5.4, -2.2, 2.3, 1.6, -0.2, 20)));
      c.fill((g) => eyeSlit(g, 5.6, -2.2, 0.9));
      c.incise(0.6, (g) => { g.moveTo(9, 4.4); g.lineTo(12.2, 4.4); g.moveTo(-2.4, 0); g.arc(-2.4, 0.8, 2.2, -1.4, 2.4); }, 0.7);
    } }),
    pc(band(O([[-10.4, -4.2], [-2, -9], [6.6, -7.6]]), () => 1.4), C.gold, { cut: (c) => c.fill((g) => { M.dot(g, -6, -6.4, 0.7); M.dot(g, 1.6, -8.6, 0.7); }) }),
  ], [[0, 14, RV]], 214);
  return {
    key: 'monkey', role: 'hero', name: '石猴行者', src: '西遊記 · 孫悟空（花果山石卵所生）',
    fit: '從石頭裡蹦出來的行者 —— 「石生」直接接上礪岩流；不拿棒，用石拳；尾巴與虎皮裙在動作時甩動，剪影一眼可辨。', S,
    plates: [
      { bone: 'torso', def: tail, at: [-7, 36], swing: 0.06 },
      { bone: 'uaB', def: armU({ skin: C.fur, sleeve: C.shirt2, len: 12, hem: 'saw' }), back: 1 }, { bone: 'faB', def: armF({ dye: C.fur, bracer: C.gold, fist: C.stone, fs: 6.8 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 7, b: 1.4 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, wrap: C.boot, kind: 'greave', top: 14 }), back: 1 }, { bone: 'ftB', def: footP('boot', C.boot), back: 1 },
      { bone: 'thB', def: kilt, back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 7, b: 1.4 }) }, { bone: 'shF', def: shinP({ dye: C.pants, wrap: C.boot, kind: 'greave', top: 14 }) }, { bone: 'ftF', def: footP('boot', C.boot) },
      { bone: 'thF', def: kilt },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.fur, sleeve: C.shirt, len: 12, hem: 'saw' }) }, { bone: 'faF', def: armF({ dye: C.fur, bracer: C.gold, fist: C.stone, fs: 6.8 }) },
    ],
  };
}

// =====================================================================================================
// ① A 花和尚 — 魯智深 (水滸): 拳打鎮關西 (three punches), 倒拔垂楊柳; 禪杖 on his back, big 數珠, 落腮鬍, 花繡.
// =====================================================================================================
function luZhishen(S) {
  const C = { robe: '#a8582a', robe2: '#7e3e1e', skin: '#e89a6a', face: '#ec8e6e', beard: '#2a1a14', bead: '#5a2e14', iron: '#9aa6b2', wood: '#8a5a32', cord: '#e8c050', pants: '#e6d0a0', shoe: '#3a2418' };
  const torsoPoly = L([[-12.4, -5], [-2, -8], [8, -7], [14, -2], [16, 10], [17, 24], [13, 38], [12.4, 46, 1], [-12.6, 46, 1], [-12.6, 34], [-15, 18], [-15, 4]]);
  const torso = P([
    pc(torsoPoly, C.robe, { cut: (c) => c.fill((g) => M.ruyi(g, -6.4, 22, 5.2)) }),
    // bare chest + shoulder showing 花繡 (one large peony-like cut)
    pc(L([[2, -6.6], [10, -6], [15.4, 2], [16, 14], [12, 20], [4, 10]]), C.skin, { cut: (c) => c.fill((g) => { M.cloud(g, 10, 6, 2.8, 0, 1); }) }),
    pc(band(O([[-12.6, 33], [0, 34], [16.4, 35]]), () => 1.6), C.cord),
    pc(band(O([[-12, 34], [-14, 42], [-12.4, 48]]), (t) => 1.4 - t * 0.6), C.cord),
  ], [], 221);
  const beads = P([...[[-2, -6], [0, -2.4], [2.4, 0.8], [5.4, 3.4], [8.8, 5], [12.2, 5.4], [14.6, 3.6]].map(([x, y]) => pc(ellipse(x, y, 2.2, 2.2, 0, 18), C.bead, { noRim: true }))], [], 222);
  const staff = P([
    pc(band([{ x: 0, y: -40 }, { x: 0, y: 46 }], () => 1.3), C.wood),
    pc(L([[-8, -50, 1], [-4, -42], [0, -40.4], [4, -42], [8, -50, 1], [5, -45], [0, -44], [-5, -45]]), C.iron), // 月牙 crescent
    pc(L([[-4.6, 44, 1], [4.6, 44, 1], [5.4, 53], [0, 55.6, 1], [-5.4, 53]]), C.iron, { cut: (c) => c.fill((g) => M.dot(g, 0, 49.6, 1.3)) }), // 鏟 spade
    ...[-36, -32].map((y) => pc(ellipse(0, y, 2.4, 2.4, 0, 18), C.iron, { cut: (c) => c.fill((g) => M.dot(g, 0, y, 1.2)) })),
  ], [], 223);
  const head = P([
    pc(faceProfile({ nose: 1.4, jaw: 1.8, crown: 0.6 }), C.face, { cut: (c) => {
      c.paint('#fff4e0', 0.9, MASK.eyeLeaf); c.paint('#1e1010', 0.95, MASK.browSweep); ringEye(c, 5.6, -1.6, 1.4);
      c.paint('#5a1e10', 0.9, (g) => { for (const [x, y] of [[-4, -8.4], [-1, -9.6], [2, -9.2], [-3, -5.6], [0, -6.6]]) M.dot(g, x, y, 0.75); }); // 戒疤
    } }),
    pc(deco(L([[-6.4, 2], [-1, 3.6], [4.4, 5], [9.6, 6.4], [10, 10, 1], [4, 13], [-2, 12], [-6.6, 8]]), 'saw', 1.8, 1.6, below(7, 2)), C.beard),
  ], [[0, 14, RV]], 224);
  const shinWrap = shinP({ dye: C.pants, wrap: C.pants, w: 7, top: 10 });
  return {
    key: 'lu', role: 'b1', name: '花和尚', src: '水滸傳 · 魯智深',
    fit: '「拳打鎮關西」只用三拳 —— 慢、重、前傾才出拳，正是岩伯的直拳預警；禪杖背在身後不擋拳路，光頭戒疤、落腮鬍在小尺寸也清楚。', S,
    plates: [
      { bone: 'torso', def: staff, at: [-4, 18], rot: 0.55 },
      { bone: 'uaB', def: armU({ skin: C.skin, sleeve: C.robe2, len: 15, w: 6.6 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.skin, w: 6, fist: C.skin, fs: 8.6 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.robe2, w: 9, b: 1.2 }), back: 1 }, { bone: 'shB', def: shinWrap, back: 1 }, { bone: 'ftB', def: footP('flat', C.shoe), back: 1 },
      { bone: 'thB', def: panel({ dye: C.robe2, len: 30, hem: 'saw' }), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.robe, w: 9, b: 1.2 }) }, { bone: 'shF', def: shinWrap }, { bone: 'ftF', def: footP('flat', C.shoe) },
      { bone: 'thF', def: panel({ dye: C.robe, len: 30, hem: 'saw', cut: (c) => c.fill((g) => M.lozenge(g, 2.4, 18, 2.4, 3.6)) }) },
      { bone: 'torso', def: beads },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.skin, w: 6.6, skinCut: (c) => c.fill((g) => M.cloud(g, 0, 11, 2.6, 0, 1)) }) }, { bone: 'faF', def: armF({ dye: C.skin, w: 6, fist: C.skin, fs: 8.6 }) },
    ],
  };
}

// =====================================================================================================
// ① B 虎痴 — 許褚 (三國演義): 曹操's guard, wrestled a bull by the tail, fought 馬超 裸衣 (stripped bare).
// Half armour: 獸面吞肩 beast-face shoulder, bare chest, scale 甲裙, helmet with a 纓 tuft.
// =====================================================================================================
function xuChu(S) {
  const C = { skin: '#dca070', face: '#f0dcc0', armor: '#6c7e90', armor2: '#4e5e70', gold: '#e0a838', red: '#c83a2a', pants: '#3e4a3a', boot: '#3a2a20', beard: '#2a1a14' };
  const torsoPoly = L([[-13, -5], [-2, -8], [9, -7], [14.4, -2], [15.6, 10], [15, 24], [12, 38], [12, 46, 1], [-12.6, 46, 1], [-12, 34], [-14.4, 18], [-15, 4]]);
  const torso = P([
    pc(torsoPoly, C.skin, { cut: (c) => c.incise(0.8, (g) => { SL.curve(g, [[3, 2], [8, 6], [14, 4]]); SL.curve(g, [[4, 16], [9, 19], [14, 17]]); SL.curve(g, [[5, 24], [9, 27], [13, 25]]); }, 0.5) }),
    pc(deco(L([[-13.4, 30], [0, 29], [13.6, 30], [14, 50, 1], [-13.6, 50, 1]]), 'scallop', 3.2, 1.3, below(47, 2)), C.armor, { cut: (c) => c.fill((g) => { for (let i = 0; i < 4; i++) M.lozenge(g, -9 + i * 6.4, 43, 2, 3); }) }),
    pc(L([[-13.6, 29], [0, 28], [13.8, 29], [13.8, 33.6], [0, 33], [-13.6, 33.6]]), C.gold, { cut: (c) => c.fill((g) => M.ruyi(g, 1, 30.6, 2.6)) }),
  ], [], 231);
  const beastShoulder = P([pc(deco(L([[-9.4, -7], [0, -10.6], [9.6, -7], [11, 4], [7, 12, 1], [-7, 12, 1], [-11, 4]]), 'saw', 2.2, 1.1, below(9, 1)), C.armor, { cut: (c) => {
    c.fill((g) => { M.dot(g, -3.6, -2, 2.2); M.dot(g, 3.6, -2, 2.2); }); // the beast's eyes
    c.slit(1, (g) => { g.moveTo(-5, 6); g.quadraticCurveTo(0, 9, 5, 6); });
  } })], [[0, -7, 1.6], [0, 0, RV]], 232);
  const head = P([
    pc(faceProfile({ nose: 0.8, jaw: 2 }), C.face, { cut: (c) => { c.paint('#1e1010', 0.95, MASK.browSweep); c.paint('#c83a2a', 0.6, MASK.cheek); ringEye(c, 5.6, -1.6, 1.5); } }),
    pc(deco(L([[-1, 4.6], [5, 6], [10, 6.4], [9, 10, 1], [3, 12], [-3, 9]]), 'saw', 1.6, 1.4, below(7, 1)), C.beard),
    pc(L([[-11, -2, 1], [-10, -10], [-2, -14.6], [7, -11.4], [8.8, -5, 1], [0, -6.4], [-6, -4]]), C.armor2, { cut: (c) => c.fill((g) => M.ruyi(g, -2, -9.6, 2.6)) }),
    pc(L([[-2.6, -14.4], [-1, -21], [2.6, -21.6], [2.6, -14.4]]), C.red),
  ], [[0, 14, RV]], 233);
  return {
    key: 'xu', role: 'b1', name: '虎痴', src: '三國演義 · 許褚',
    fit: '曹營最笨重的力士 —— 半身甲 + 獸面吞肩，硬、慢、出拳前先沉肩；赤膊的胸口讓「被打中」的閃白最明顯，很適合當教學關的靶子。', S,
    plates: [
      { bone: 'uaB', def: armU({ skin: C.skin, w: 6.8 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.skin, w: 6.2, bracer: C.armor2, fist: C.skin, fs: 8.6 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 9.4, b: 1.6 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, w: 7.4, wrap: C.armor2, kind: 'greave', top: 6 }), back: 1 }, { bone: 'ftB', def: footP('boot', C.boot), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 9.4, b: 1.6 }) }, { bone: 'shF', def: shinP({ dye: C.pants, w: 7.4, wrap: C.armor, kind: 'greave', top: 6 }) }, { bone: 'ftF', def: footP('boot', C.boot) },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.skin, w: 6.8 }) }, { bone: 'faF', def: armF({ dye: C.skin, w: 6.2, bracer: C.armor, fist: C.skin, fs: 8.6 }) },
      { bone: 'uaF', def: beastShoulder, at: [0, 1] },
    ],
  };
}

// ---------- lantern / pole shared by ② ----------
const lantern = (body, cap) => P([
  pc(band([{ x: 0, y: 0 }, { x: 0, y: 4 }], () => 0.45), cap, { noRim: true }),
  pc(L([[-2.8, 4, 1], [2.8, 4, 1], [3.4, 6, 1], [-3.4, 6, 1]]), cap),
  pc(ellipse(0, 12, 6.2, 6.6, 0, 40), body, { cut: (c) => { c.fill((g) => M.ruyi(g, 0, 11.4, 3)); c.incise(0.6, (g) => { g.moveTo(-3, 6.2); g.quadraticCurveTo(-5.6, 12, -3, 17.8); g.moveTo(3, 6.2); g.quadraticCurveTo(5.6, 12, 3, 17.8); }, 0.5); } }),
  pc(L([[-3.4, 18, 1], [3.4, 18, 1], [2.8, 20, 1], [-2.8, 20, 1]]), cap),
  pc(deco(L([[-1.2, 20], [1.2, 20], [1.6, 26, 1], [-1.6, 26, 1]]), 'tooth', 0.9, 0.8, below(24, 1)), body),
], [[0, 0, 1.2]], 241);
const poleP = (dye, tip, tassel) => P([
  pc(band([{ x: 0, y: 3 }, { x: 0, y: 66 }], () => 0.95), dye),
  pc(tip === 'spear' ? L([[0, 64], [2.2, 68], [0, 78, 1], [-2.2, 68]]) : L([[-1.8, 64], [1.8, 64], [1.4, 70, 1], [-1.4, 70, 1]]), tip === 'spear' ? '#c8d0d8' : dye),
  ...(tassel ? [pc(deco(L([[-1, 63], [1, 63], [3.6, 58], [0, 55, 1], [-3.6, 58]]), 'tooth', 0.9, 1, above(60, 1)), tassel)] : []),
], [], 242);

// =====================================================================================================
// ② A 浪子燕青 — 燕青 (水滸): 一身好花繡 (whole-body tattoos), 相撲 master who beat 任原 by slipping his
// charges, slipped into 東京 during the 元宵 lantern festival. Lantern pole + paper lantern.
// =====================================================================================================
function yanQing(S) {
  const C = { jacket: '#5a9ec4', jacket2: '#3e7aa0', skin: '#f2c89a', ink: '#2e4a7a', cap: '#2e3a5a', flower: '#e8506a', pants: '#f0e2c0', boot: '#2a2a3a', pole: '#a87a48', lant: '#e2502e', lcap: '#5a2e18' };
  const torsoPoly = L([[-8, -5], [-1, -6.4], [5, -6], [9.4, -2.4], [9.8, 7], [7.4, 20], [6, 31], [8, 42], [0, 44], [-8, 42], [-6.8, 31], [-8.2, 18], [-9.4, 5]]);
  const torso = P([
    pc(torsoPoly, C.jacket, { cut: (c) => c.fill((g) => { M.wave(g, -2, 13, 3.6, 0, 1); M.wave(g, -1, 23, 3.2, 0, -1); }) }),
    pc(L([[-2.6, -6.4], [1.4, -6.6], [5.6, 5], [8, 13], [5.8, 14.4, 1], [2.4, 7], [-1, -1]]), C.skin, { cut: (c) => c.fill((g) => M.cloud(g, 4, 6, 1.6, 0, 1)) }),
    pc(L([[-8.6, 29], [0, 28.4], [8.4, 29], [8.6, 33.6], [0, 34], [-8.6, 33.6]]), C.cap),
  ], [], 251);
  const tattooArm = (c) => c.fill((g) => { M.cloud(g, 0, 9, 2.4, 0, 1); M.cloud(g, 0, 17, 2.2, 0, -1); });
  const head = P([
    pc(faceProfile({ nose: 0.1 }), C.skin, { cut: (c) => hollowFace(c, null, C.skin) }),
    pc(L([[-10.6, 2], [-11, -7], [-4, -12], [4, -11.4], [7.6, -6.6, 1], [0, -6.2], [-6, -2]]), C.cap),
    pc(band(O([[-9.6, -3], [-14, 2], [-16, 9]]), (t) => 1.6 - t * 0.6), C.cap),
    ...[0, 1, 2, 3, 4].map((i) => pc(ellipse(-6.6 + Math.cos(i * 1.256) * 2.2, -9 + Math.sin(i * 1.256) * 2.2, 1.6, 1.6, 0, 14), C.flower, { noRim: true })), // 簪花
  ], [[0, 14, RV], [-6.6, -9, 1]], 252);
  return {
    key: 'yan', role: 'b2', name: '浪子燕青', src: '水滸傳 · 燕青',
    fit: '相撲時只閃不硬接、等對手撲空再反摔 —— 就是羽的「霧構後撤 → 回身刺」；元宵夜提燈進東京，燈籠成了他的招牌，燈桿突刺前燈先亮。', S,
    plates: [
      { bone: 'uaB', def: armU({ skin: C.skin, skinCut: tattooArm, w: 4.2 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.skin, cut: tattooArm, bracer: C.cap, fist: C.skin, fs: 5.8, w: 3.8 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 6.8 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, w: 5.2, wrap: C.boot, kind: 'greave', top: 10 }), back: 1 }, { bone: 'ftB', def: footP('boot', C.boot), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 6.8 }) }, { bone: 'shF', def: shinP({ dye: C.pants, w: 5.2, wrap: C.boot, kind: 'greave', top: 10 }) }, { bone: 'ftF', def: footP('boot', C.boot) },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.skin, skinCut: tattooArm, w: 4.2 }) },
      { bone: 'faF', def: poleP(C.pole, 'cap', null) },
      { bone: 'faF', def: armF({ dye: C.skin, cut: tattooArm, bracer: C.cap, fist: C.skin, fs: 5.8, w: 3.8 }) },
      { bone: 'faB', def: lantern(C.lant, C.lcap), at: [0.4, 27], hang: 1, swing: 0.08 },
    ],
  };
}

// =====================================================================================================
// ② B 常山趙子龍 — 趙雲 (三國演義): 長坂坡 七進七出 — cuts in, slips out, never trapped. 白袍銀甲, spear with a
// red 纓; a war lantern for the night fog of 霧港.
// =====================================================================================================
function zhaoYun(S) {
  const C = { robe: '#e6ecf2', armor: '#a8b8c8', armor2: '#7a8ea4', red: '#d23a2a', skin: '#f2cba0', helm: '#c8d2dc', pants: '#dfe6ee', boot: '#2e3442', pole: '#6a4a2e', lant: '#f0b040', lcap: '#3a2a1e' };
  const torsoPoly = L([[-9.4, -5], [-1, -7], [6, -6.4], [10.6, -2.4], [11.4, 7], [8.6, 20], [7, 31], [9, 43], [0, 46], [-9, 43], [-7.6, 31], [-9.4, 18], [-10.8, 5]]);
  const torso = P([
    pc(torsoPoly, C.robe),
    pc(deco(L([[-10.4, -1], [0, -3], [11, -1], [10.4, 22], [-9.4, 23]]), 'scallop', 3.4, 1.2, below(20, 2)), C.armor, { cut: (c) => c.fill((g) => { for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) M.lozenge(g, -5.6 + i * 6 + r * 3, 6 + r * 8, 1.8, 2.8); }) }),
    pc(ellipse(5, 9, 4.4, 4.4, 0, 30), C.armor2, { cut: (c) => c.fill((g) => M.ruyi(g, 5, 9, 2.6)) }), // 護心鏡
    pc(L([[-9.4, 29], [0, 28.4], [9.2, 29], [9.4, 34], [0, 34.4], [-9.4, 34]]), C.red),
  ], [], 261);
  const skirt = panel({ dye: C.armor, len: 22, hem: 'scallop', cut: (c) => c.fill((g) => M.lozenge(g, 2, 10, 2, 3)) });
  const head = P([
    pc(faceProfile({ nose: 0 }), C.skin, { cut: (c) => hollowFace(c, null, C.skin) }),
    pc(L([[-11, 4, 1], [-11.4, -6], [-5, -12.4], [4, -12], [8.4, -6, 1], [7, -4.6], [0, -6], [-6.4, -2], [-8, 6]]), C.helm, { cut: (c) => c.fill((g) => M.cloud(g, -3.4, -7.4, 2.2, 0, 1)) }),
    pc(band([{ x: -1, y: -12.6 }, { x: -1, y: -17 }], () => 0.8), C.helm),
    pc(deco(ellipse(-1, -19.6, 3.4, 3.4, 0, 30), 'tooth', 1.1, 1, null), C.red),
  ], [[0, 14, RV]], 262);
  return {
    key: 'zhao', role: 'b2', name: '常山趙子龍', src: '三國演義 · 趙雲',
    fit: '長坂坡七進七出：衝進去、刺一槍、退出來 —— 羽的後撤 + 回身刺換成「槍」更直觀；紅纓在槍頭與盔頂，預警亮光一閃就看得到。', S,
    plates: [
      { bone: 'uaB', def: armU({ skin: C.robe, sleeve: C.armor2, len: 11 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.robe, bracer: C.armor2, fist: C.skin, fs: 5.8 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, wrap: C.boot, kind: 'greave', top: 8 }), back: 1 }, { bone: 'ftB', def: footP('boot', C.boot), back: 1 },
      { bone: 'thB', def: skirt, back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants }) }, { bone: 'shF', def: shinP({ dye: C.pants, wrap: C.boot, kind: 'greave', top: 8 }) }, { bone: 'ftF', def: footP('boot', C.boot) },
      { bone: 'thF', def: skirt },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.robe, sleeve: C.armor, len: 11 }) },
      { bone: 'faF', def: poleP(C.pole, 'spear', C.red) },
      { bone: 'faF', def: armF({ dye: C.robe, bracer: C.armor, fist: C.skin, fs: 5.8 }) },
      { bone: 'faB', def: lantern(C.lant, C.lcap), at: [0.4, 27], hang: 1, swing: 0.08 },
    ],
  };
}

// ---------- bow with bells (③) ----------
const bowP = (wood, bell) => P([
  pc(band(O([[-19, 16], [-11, 23.4], [0, 25.6], [11, 23.4], [19, 16]]), (t) => 1.5 - Math.abs(t - 0.5) * 1.4), wood),
  ...[[-19, 16], [19, 16]].map(([x, y]) => pc(bellShape(x, y + 0.6, 4.2, 3.8), bell, { cut: (c) => c.fill((g) => M.dot(g, x, y + 3.2, 0.6)) })),
], [], 271);

// =====================================================================================================
// ③ A 小李廣 — 花榮 (水滸): the band's archer, shot a wild goose from a flying skein on command; 白面.
// Bells on the bow tips (鳴弦), quiver on the back, geese cut into the robe.
// =====================================================================================================
function huaRong(S) {
  const C = { robe: '#3e8a5a', robe2: '#2c6a44', silver: '#c8d4de', skin: '#f2cba0', cap: '#2e3a4a', red: '#d03a2a', bow: '#8a4a22', bell: '#e8a838', pants: '#efe2c2', boot: '#2e2a2a', quiver: '#9a5a2a' };
  const torsoPoly = L([[-8.6, -5], [-1, -6.6], [5.4, -6], [9.8, -2.4], [10.4, 7], [7.8, 20], [6.4, 31], [8.4, 43], [0, 45], [-8.4, 43], [-7, 31], [-8.6, 18], [-9.8, 5]]);
  const goose = (g, x, y, s) => pathPoly(g, L([[x - s, y + s * 0.2], [x - s * 0.2, y - s * 0.1], [x + s * 0.3, y - s * 0.8], [x + s * 0.4, y - s * 0.1], [x + s, y - s * 0.3], [x + s * 0.5, y + s * 0.3], [x - s * 0.2, y + s * 0.4]]));
  const torso = P([
    pc(torsoPoly, C.robe, { cut: (c) => c.fill((g) => { goose(g, -3, 13, 3.6); goose(g, -1, 22, 3); }) }),
    pc(L([[-1, -2], [8.6, -2.4], [9.4, 12], [3, 14]]), C.silver, { cut: (c) => c.fill((g) => M.dot(g, 6, 6, 1.4)) }),
    pc(L([[-9, 29], [0, 28.4], [8.8, 29], [9, 33.6], [0, 34], [-9, 33.6]]), C.red),
  ], [], 281);
  const quiver = P([
    pc(L([[-3.4, 0, 1], [3.4, 0, 1], [3, 24, 1], [-3, 24, 1]]), C.quiver, { cut: (c) => c.fill((g) => M.ruyi(g, 0, 12, 2.4)) }),
    ...[-2, 0, 2].map((x) => pc(L([[x - 1, -1, 1], [x + 1, -1, 1], [x + 1.4, -6], [x, -8, 1], [x - 1.4, -6]]), '#f0e6d0', { noRim: true })),
  ], [], 282);
  const head = P([
    pc(faceProfile({ nose: 0 }), C.skin, { cut: (c) => hollowFace(c, null, C.skin) }),
    pc(L([[-10.6, 3], [-11, -6], [-4, -11.6], [4, -11], [7.6, -6, 1], [0, -6], [-6, -2]]), C.cap),
    pc(band(O([[-9.4, -6], [-14, -2], [-18, 3]]), (t) => 1.6 - t * 0.7), C.red),
  ], [[0, 14, RV]], 283);
  return {
    key: 'hua', role: 'b3', name: '小李廣', src: '水滸傳 · 花榮',
    fit: '梁山第一神箭，一箭射下雁陣中指定的那隻雁 —— 鳴的「輕弦 / 連弦」直接是他；弓梢掛鈴，拉弦時手亮、鈴響，遠距壓制與「貼近才有破綻」都很好讀。', S, shot: 'arrow',
    plates: [
      { bone: 'torso', def: quiver, at: [-9, -2], rot: 0.45 },
      { bone: 'uaB', def: armU({ skin: C.robe2, sleeve: C.robe2, len: 12 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.skin, bracer: C.silver, fist: C.skin, fs: 5.6 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 6.8 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, w: 5.2, wrap: C.boot, kind: 'greave', top: 9 }), back: 1 }, { bone: 'ftB', def: footP('boot', C.boot), back: 1 },
      { bone: 'thB', def: panel({ dye: C.robe2, len: 26 }), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 6.8 }) }, { bone: 'shF', def: shinP({ dye: C.pants, w: 5.2, wrap: C.boot, kind: 'greave', top: 9 }) }, { bone: 'ftF', def: footP('boot', C.boot) },
      { bone: 'thF', def: panel({ dye: C.robe, len: 26, cut: (c) => c.fill((g) => goose(g, 2, 15, 3.4)) }) },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.robe, sleeve: C.robe, len: 12 }) }, { bone: 'faF', def: armF({ dye: C.skin, bracer: C.silver, fist: C.skin, fs: 5.6 }) },
      { bone: 'faF', def: bowP(C.bow, C.bell) },
    ],
    bow: true,
  };
}

// =====================================================================================================
// ③ B 瓊英飛石 — 瓊英 (水滸, 田虎 arc): a young woman general who fells riders with thrown stones (飛石).
// Opera 女將 language: helmet with two long 雉雞翎 pheasant plumes, 雲肩, stone pouch; keeps 鳴's girl identity.
// =====================================================================================================
function qiongYing(S) {
  const C = { robe: '#c8486a', robe2: '#9a3450', gold: '#eab040', skin: '#f6d2a8', plume: '#e8b860', helm: '#d8a040', pants: '#f2e4c8', boot: '#3a2430', pouch: '#7a5a3a', stone: '#9aa4b0', ball: '#e8402a' };
  const torsoPoly = L([[-8, -5], [-1, -6.4], [5, -6], [9, -2.4], [9.4, 7], [7, 20], [5.8, 31], [8.6, 43], [0, 45], [-8.6, 43], [-6.6, 31], [-8, 18], [-9.2, 5]]);
  const torso = P([
    pc(torsoPoly, C.robe, { cut: (c) => c.fill((g) => M.bell(g, -2.6, 20, 6.4)) }),
    pc(deco(L([[-10, -4], [-3, -8.4], [5, -8], [10.6, -3], [9, 4], [3, 7], [-3, 6], [-9, 4]]), 'scallop', 2.6, 1.1), C.gold, { cut: (c) => c.fill((g) => M.ruyi(g, 0.4, -1.6, 2.6)) }), // 雲肩
    pc(L([[-8.6, 29], [0, 28.4], [8.4, 29], [8.6, 33.4], [0, 33.8], [-8.6, 33.4]]), C.gold),
  ], [], 291);
  const pouch = P([pc(L([[-4, 0], [4, 0], [5, 7], [0, 10, 1], [-5, 7]]), C.pouch, { cut: (c) => c.fill((g) => { M.dot(g, -1.6, 4.4, 1.2); M.dot(g, 1.8, 4.6, 1.2); }) })], [[0, 0, 1.2]], 292);
  const plume = (len) => P([pc(band(O([[0, 0], [-6, -8], [-16, -13], [-28, -11], [-len, -4]]), (t) => 1.3 * (1 - t) + 0.35), C.plume, { cut: (c) => c.slit(0.4, (g) => SL.curve(g, [[-3, -4], [-15, -11.6], [-28, -9.6]])) })], [[0, 0, 1]], 293);
  const head = P([
    pc(spline([[-10.4, -2], [-4, -9], [-1, -2], [-4, 8], [-10, 13], [-12, 4]]), '#2a1e2e'),
    pc(faceProfile({ nose: -0.6, jaw: -0.4 }), C.skin, { cut: (c) => hollowFace(c, null, C.skin) }),
    pc(L([[-10.6, 0], [-10.6, -7], [-4, -12.6], [4, -12], [7.6, -6.4, 1], [0, -6.4], [-6, -3]]), C.helm, { cut: (c) => c.fill((g) => M.cloud(g, -3, -7.6, 2, 0, 1)) }),
    ...[[-7.4, -7.6], [-9, -4]].map(([x, y]) => pc(ellipse(x, y, 2, 2, 0, 16), C.ball, { noRim: true })), // 絨球
  ], [[0, 14, RV]], 294);
  const stoneHand = P([pc(fist(0.8, 27.2, 5.4), C.skin), pc(ellipse(4.6, 25, 3, 2.6, 0.3, 24), C.stone)], [[0, 0, RV]], 295);
  return {
    key: 'qiong', role: 'b3', name: '瓊英飛石', src: '水滸傳 · 瓊英',
    fit: '用手擲石、百發百中的少女將軍 —— 保留「鈴弦少女」的女性身份；輕弦換成飛石（直線、胸口高度），腰上石袋與鈴繩就是繫鈴；兩根長雉雞翎是全遊戲最好認的剪影。', S, shot: 'stone',
    plates: [
      { bone: 'head', def: plume(40), at: [-4, -11], swing: 0.05 }, { bone: 'head', def: plume(34), at: [-2, -12], swing: 0.07 },
      { bone: 'uaB', def: armU({ skin: C.robe2, sleeve: C.robe2, len: 13, w: 4 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.skin, w: 3.6, bracer: C.gold, fist: C.skin, fs: 5.2 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 6.6 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, w: 5, wrap: C.boot, kind: 'greave', top: 10 }), back: 1 }, { bone: 'ftB', def: footP('up', C.boot), back: 1 },
      { bone: 'thB', def: panel({ dye: C.robe2, len: 30 }), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 6.6 }) }, { bone: 'shF', def: shinP({ dye: C.pants, w: 5, wrap: C.boot, kind: 'greave', top: 10 }) }, { bone: 'ftF', def: footP('up', C.boot) },
      { bone: 'thF', def: panel({ dye: C.robe, len: 30, cut: (c) => c.fill((g) => M.cloud(g, 2, 20, 2.8, 0, 1)) }) },
      { bone: 'torso', def: pouch, at: [-8, 34], swing: 0.05 },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.robe, sleeve: C.robe, len: 13, w: 4 }) },
      { bone: 'faF', def: P([pc(limb(25, 3.6, 3.3, 3.6, 3.3), C.skin), pc(deco(L([[-5.2, 6], [5.2, 6], [4.8, 21], [-4.8, 21]]), 'saw', 2.4, 1.1, (p) => (p.y < 8 || p.y > 19 ? 1 : 0)), C.gold)], [[0, 0, RV]], 296) },
      { bone: 'faF', def: stoneHand, at: [0, 0] },
    ],
  };
}

// =====================================================================================================
// ④ A 大力牛魔王 — 牛魔王 (西遊記): 平天大聖, 混鐵棍, a bull who stamps mountains. Traditional bull-head
// puppet head (horns, nose ring), gold scale armour, cloak.
// =====================================================================================================
function bullKing(S) {
  const C = { armor: '#d8a03a', armor2: '#a8762a', face: '#3e6a7a', horn: '#f2e2b8', ring: '#f0c040', cloak: '#6a2a3a', pants: '#3a3448', boot: '#2a1e1e', iron: '#5e6874', skin: '#4a7a88' };
  const torsoPoly = L([[-13.6, -5], [-2, -9], [9, -8], [15, -2], [16.4, 10], [15, 24], [12, 38], [12.6, 46, 1], [-12.6, 46, 1], [-12, 34], [-15, 18], [-15.6, 4]]);
  const torso = P([
    pc(torsoPoly, C.armor, { cut: (c) => { c.clip(inset(torsoPoly, 2.4), () => c.fill((g) => { for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) M.lozenge(g, -10 + i * 7 + (r % 2) * 3.5, 2 + r * 8, 2, 2.8); })); } }),
    // 獸面 belt buckle
    pc(ellipse(3, 33, 6.4, 5.4, 0, 36), C.armor2, { cut: (c) => { c.fill((g) => { M.dot(g, 0.6, 31.4, 1.4); M.dot(g, 5.4, 31.4, 1.4); }); c.slit(0.9, (g) => { g.moveTo(-0.6, 35.6); g.quadraticCurveTo(3, 37.8, 6.6, 35.6); }); } }),
  ], [], 301);
  const cloak = P([pc(deco(L([[-4, -8], [2, -6], [0, 14], [-6, 36], [-26, 44, 1], [-22, 26], [-14, 6]]), 'scallop', 3.6, 1.4, (p) => (p.x < -8 && p.y > 20 ? 1 : 0)), C.cloak, { cut: (c) => c.fill((g) => { M.cloud(g, -12, 20, 3.4, 0, -1); M.cloud(g, -17, 34, 3, 0, 1); }) })], [[-2, -6, 1.6]], 302);
  const club = P([pc(band([{ x: 0, y: -44 }, { x: 0, y: 40 }], (t) => 1.4 + t * 1), C.iron, { cut: (c) => c.slit(0.6, (g) => { for (let y = -36; y < 36; y += 10) { g.moveTo(-2, y); g.lineTo(2, y); } }) }),
    pc(L([[-3.4, 36, 1], [3.4, 36, 1], [3.8, 46, 1], [-3.8, 46, 1]]), C.ring)], [], 303);
  const bullHead = L([[-8, 6], [-9.6, -1], [-7, -8.6], [-1, -11], [5, -8.6], [8.2, -4.4], [12.6, 0], [15.4, 4.6, 1], [14.2, 8.4], [10, 9.6], [5, 10.4], [3.4, 18, 1], [-4.6, 18, 1], [-6.4, 10]]);
  const head = P([
    pc(L([[-4, -8], [-12, -12], [-17, -20], [-14.6, -24, 1], [-12, -18], [-5, -13]]), C.horn, { a: 0.7 }), // far horn
    pc(bullHead, C.face, { cut: (c) => {
      c.paint('#f6ead0', 0.85, MASK.eyeLeaf); c.paint('#1a1414', 0.9, MASK.browSweep); ringEye(c, 5.6, -1.6, 1.4);
      c.fill((g) => M.dot(g, 13.2, 3.4, 0.8)); c.paint('#c83a2a', 0.7, (g) => pathPoly(g, ellipse(11, 6, 3, 2, 0.2, 20)));
    } }),
    pc(L([[-2, -9.6], [2, -14], [9, -18], [16, -24], [17.6, -21, 1], [11, -14], [4, -8.6]]), C.horn, { cut: (c) => c.incise(0.6, (g) => { for (let i = 0; i < 3; i++) { g.moveTo(3 + i * 3.6, -10 - i * 2.6); g.lineTo(5 + i * 3.6, -13 - i * 2.6); } }, 0.5) }), // near horn
    pc(L([[-4, -2], [-10, -2], [-13, 2, 1], [-8, 3]]), C.face), // ear
  ], [[0, 14, RV]], 304);
  const ring = P([pc(ellipse(0, 3, 2.8, 3, 0, 24), C.ring, { cut: (c) => c.fill((g) => pathPoly(g, ellipse(0, 3, 1.6, 1.8, 0, 20))) })], [], 305);
  return {
    key: 'bull', role: 'b4', name: '大力牛魔王', src: '西遊記 · 牛魔王',
    fit: '最後一關的「大個子」：全身金鱗甲（護體）、一跺腳地動山搖 = 震地；崩岩前牛角上頂的白光就是預警，牛頭 + 雙角剪影遠看也不會跟別人搞混。', S,
    plates: [
      { bone: 'torso', def: club, at: [-6, 18], rot: -0.55 },
      { bone: 'torso', def: cloak, at: [-4, 0], swing: 0.04 },
      { bone: 'uaB', def: armU({ skin: C.skin, w: 7, guard: [pc(deco(L([[-8.6, -6], [0, -9.6], [8.6, -6], [9.4, 8], [-9.4, 8]]), 'scallop', 3, 1.2, below(6, 1)), C.armor2)] }), back: 1 },
      { bone: 'faB', def: armF({ dye: C.skin, w: 6.4, bracer: C.armor2, fist: C.skin, fs: 9 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 9.6, b: 2 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, w: 7.6, wrap: C.armor2, kind: 'greave', top: 4 }), back: 1 }, { bone: 'ftB', def: footP('boot', C.boot), back: 1 },
      { bone: 'thB', def: panel({ dye: C.armor2, len: 24, hem: 'scallop' }), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 9.6, b: 2 }) }, { bone: 'shF', def: shinP({ dye: C.pants, w: 7.6, wrap: C.armor, kind: 'greave', top: 4 }) }, { bone: 'ftF', def: footP('boot', C.boot) },
      { bone: 'thF', def: panel({ dye: C.armor, len: 24, hem: 'scallop', cut: (c) => c.fill((g) => M.lozenge(g, 2, 11, 2.4, 3.4)) }) },
      { bone: 'head', def: head }, { bone: 'head', def: ring, at: [11.4, 7], swing: 0.06 },
      { bone: 'uaF', def: armU({ skin: C.skin, w: 7, guard: [pc(deco(L([[-8.6, -6], [0, -9.6], [8.6, -6], [9.4, 8], [-9.4, 8]]), 'scallop', 3, 1.2, below(6, 1)), C.armor, { cut: (c) => c.fill((g) => M.cloud(g, 0, -1, 2.6, 0, 1)) })] }) },
      { bone: 'faF', def: armF({ dye: C.skin, w: 6.4, bracer: C.armor, fist: C.skin, fs: 9 }) },
    ],
  };
}

// =====================================================================================================
// ④ B 燕人張翼德 — 張飛 (三國演義): 豹頭環眼、燕頷虎鬚; at 長坂橋 one roar broke the bridge and turned
// Cao's army — the ground wave. Opera 黑臉 with white butterfly eye-shapes, 丈八蛇矛 on his back.
// =====================================================================================================
function zhangFei(S) {
  const C = { armor: '#3a3a44', armor2: '#2a2a32', gold: '#e8b040', face: '#2a2224', beard: '#1a1414', robe: '#2e6a4a', pants: '#3e3428', boot: '#1e1a1a', iron: '#b8c4cc', wood: '#5a3a22', red: '#d23a2a' };
  const torsoPoly = L([[-13.4, -5], [-2, -9], [9, -8], [15, -2], [16, 10], [15.4, 24], [12, 38], [12.6, 46, 1], [-12.6, 46, 1], [-12, 34], [-14.6, 18], [-15.4, 4]]);
  const torso = P([
    pc(torsoPoly, C.robe),
    pc(deco(L([[-14, -3], [0, -6], [15, -2], [15, 26], [-13.6, 27]]), 'scallop', 4, 1.4, below(24, 2)), C.armor, { cut: (c) => c.fill((g) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) M.lozenge(g, -9 + i * 7 + (r % 2) * 3.5, 3 + r * 7.4, 2, 2.6); }) }),
    pc(L([[-13.4, 30], [0, 29], [13.6, 30], [13.8, 35], [0, 34.4], [-13.4, 35]]), C.gold, { cut: (c) => c.fill((g) => M.ruyi(g, 2, 31.6, 2.6)) }),
  ], [[-8, 32.4, 1.4], [10, 32.4, 1.4]], 311);
  const spear = P([
    pc(band([{ x: 0, y: -40 }, { x: 0, y: 46 }], () => 1.1), C.wood),
    pc(band(O([[0, -40], [1.8, -44], [-1.8, -48], [1.8, -52], [0, -58]]), (t) => 1.8 * (1 - t) + 0.2), C.iron), // 蛇矛 serpent blade
    pc(deco(L([[-1, -38], [1, -38], [3.6, -33], [0, -30, 1], [-3.6, -33]]), 'tooth', 0.9, 1, null), C.red),
  ], [], 312);
  const head = P([
    pc(deco(L([[-11, 6], [-11.6, -3], [-8, -10.4], [-1, -12.6], [4, -11], [2, -6], [-4, 0], [-8, 8]]), 'saw', 2.2, 1.8, behind(2, 2)), C.beard), // 豹頭 bristle hair
    pc(faceProfile({ nose: 0.6, jaw: 2.4 }), C.face, { cut: (c) => {
      c.paint('#f6f0e4', 0.95, (g) => pathPoly(g, L([[1, -5.6], [4.6, -7.6], [8.6, -5.8], [9.6, -1.8], [7.2, 1], [3.2, 1.6], [1, -1]]))); // white butterfly
      c.paint('#f6f0e4', 0.95, (g) => pathPoly(g, L([[-0.4, -10], [2.4, -10.8], [3, -8], [0.8, -7.4]])));
      c.fill((g) => M.dot(g, 5.6, -2.4, 1.8)); // 環眼
      c.paint('#d23a2a', 0.85, (g) => pathPoly(g, ellipse(9.4, 5.6, 1.6, 0.9, 0, 12)));
    } }),
    pc(deco(L([[-2, 3.6], [4, 5], [10.4, 5.4], [14, 9], [9, 14], [2, 13], [-4, 10]]), 'tooth', 1.6, 2.6, (p) => (p.y > 6 ? 1 : 0)), C.beard), // 虎鬚
    pc(L([[-11, -3], [-9.4, -10.4], [-2, -13.6], [6, -11], [8, -6.6, 1], [0, -8], [-6, -4]]), C.armor2, { cut: (c) => c.fill((g) => M.dot(g, -2.4, -9.6, 1.4)) }),
  ], [[0, 14, RV]], 313);
  const beastShoulder = P([pc(deco(L([[-9.4, -7], [0, -10.6], [9.6, -7], [11, 4], [7, 12, 1], [-7, 12, 1], [-11, 4]]), 'saw', 2.2, 1.1, below(9, 1)), C.gold, { cut: (c) => {
    c.fill((g) => { M.dot(g, -3.6, -2, 2.2); M.dot(g, 3.6, -2, 2.2); }); c.slit(1, (g) => { g.moveTo(-5, 6); g.quadraticCurveTo(0, 9, 5, 6); });
  } })], [[0, -7, 1.6], [0, 0, RV]], 314);
  return {
    key: 'zhang', role: 'b4', name: '燕人張翼德', src: '三國演義 · 張飛',
    fit: '長坂橋上一聲大喝喝斷橋樑 —— 震地衝擊波有了典故；黑臉白蝶眼的臉譜、環眼、虎鬚在 60px 也讀得出來，崩岩前大吼（頭頂白光）是天然預警。', S,
    plates: [
      { bone: 'torso', def: spear, at: [-6, 18], rot: 0.5 },
      { bone: 'uaB', def: armU({ skin: C.robe, sleeve: C.armor2, len: 12, w: 7 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.face, w: 6.4, bracer: C.armor2, fist: C.face, fs: 9 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 9.6, b: 2 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, w: 7.6, wrap: C.armor2, kind: 'greave', top: 4 }), back: 1 }, { bone: 'ftB', def: footP('boot', C.boot), back: 1 },
      { bone: 'thB', def: panel({ dye: C.armor2, len: 24 }), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 9.6, b: 2 }) }, { bone: 'shF', def: shinP({ dye: C.pants, w: 7.6, wrap: C.armor, kind: 'greave', top: 4 }) }, { bone: 'ftF', def: footP('boot', C.boot) },
      { bone: 'thF', def: panel({ dye: C.armor, len: 24, cut: (c) => c.fill((g) => M.lozenge(g, 2, 11, 2.4, 3.4)) }) },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.robe, sleeve: C.armor, len: 12, w: 7 }) }, { bone: 'faF', def: armF({ dye: C.face, w: 6.4, bracer: C.armor, fist: C.face, fs: 9 }) },
      { bone: 'uaF', def: beastShoulder, at: [0, 1] },
    ],
  };
}

export const ROSTER = {
  hero: [wusong, stoneMonkey],
  b1: [luZhishen, xuChu],
  b2: [yanQing, zhaoYun],
  b3: [huaRong, qiongYing],
  b4: [bullKing, zhangFei],
};
void dotLine; void faceCarve; void MASK; void mix;
// part generators reused by the 小兵 puppets (src/minions.js)
export { armU, armF, thighP, shinP, footP, panel, lantern, poleP, MASK };
