// Art-review puppets: the same cast, re-cut for a figure twice as large on screen, in 皮影 language —
// hollow opera-profile faces, openwork borders on every sheet, scale / flower / cloud cuts, pompoms, ribbons.
import { spline, ellipse, limb, band, deco, below, above, pathPoly, bellShape, fist, M, SL, TAU } from './old/pkit.js';
import { X, walk } from './arkit.js';
const L = (p) => spline(p), O = (p) => spline(p, false), P = (pieces, rivets = []) => ({ pieces, rivets });
const pc = (c, poly, o = {}) => ({ c, poly, ...o });
const nicks = (poly, d, step, sel, len, w) => (g) => X.border(g, poly, d, step, len, w, sel);
const all = (...f) => (g) => f.forEach((q) => q(g));

// ---------- 空臉: only the profile, brow and eye stay as hide; the lamp is the skin ----------
const FACE = L([[-7, 8], [-9, -1], [-7, -9], [0, -12], [7.4, -9.6], [8.4, -4, 1], [12.2, 2.2, 1], [9.6, 3.6, 1], [11, 5, 1], [9.5, 6.1, 1], [10.5, 7.6], [8.4, 11.6], [3.6, 12], [3.2, 19, 1], [-5.4, 19, 1], [-6, 11]]);
function face({ eye = 1, brow = 1.5, mouth = 'red', beard, cheek } = {}) {
  return pc('skin', FACE, { rim: 2.3, lamp: 1, lines: [
    [brow, (g) => { g.moveTo(1.6, -4.6); g.quadraticCurveTo(5, -8, 9.2, -6.2); }],
    [0.95, (g) => { g.moveTo(1, -1.3); g.quadraticCurveTo(5.2, -4.4, 9.4, -1.6); g.quadraticCurveTo(5.4, 0.7, 1, -1.3); g.lineTo(-1.6, -2.4); }],
    [0.6, (g) => { g.moveTo(9.8, 2.9); g.quadraticCurveTo(8.2, 2.2, 8.6, 1); g.moveTo(2, 9.6); g.quadraticCurveTo(-1.6, 8, -2.8, 4); }],
    [0.7, (g) => { g.arc(-3.4, 1.4, 2.5, -2.2, 2); g.moveTo(-3.2, 0.2); g.arc(-3.4, 1.2, 1.1, -1.2, 2.4); }],
    ...(beard ? [[0.7, beard]] : []),
  ], fills: [[(g) => g.arc(6.1 * eye, -1.7, 1.15, 0, TAU), 'ink'], [(g) => { g.moveTo(8, 6.1); g.quadraticCurveTo(9.6, 4.4, 11, 5.2); g.quadraticCurveTo(10.6, 7.4, 8, 6.1); }, mouth], ...(cheek ? [[(g) => g.ellipse(5, 5, 2.2, 1.5, 0.3, 0, TAU), cheek]] : [])] });
}
const pompom = (x, y, r, c) => pc(c, deco(ellipse(x, y, r, r, 0, 40), 'scallop', r * 0.62, r * 0.2), { rim: 1.2, holes: (g) => X.petals(g, x, y, r * 0.3, r * 0.82, 6) });
const ribbon = (pts, w, c) => { const q = O(pts), poly = band(q, (t) => w * (0.75 + 0.5 * Math.sin(t * 7)) * (1 - t * 0.35)); return pc(c, poly, { rim: 1.3, slits: [[0.65, (g) => { for (let i = 6; i < q.length - 5; i += 9) { g.moveTo(q[i].x, q[i].y); g.lineTo(q[i + 4].x, q[i + 4].y); } }]] }); };

// ---------- garment sheets ----------
const sleeveU = (c, trim, pat) => { const s = deco(L([[-7.4, -5], [0, -8.4], [8.4, -4], [9.6, 8], [10.4, 19, 1], [-9.8, 20.5, 1], [-8.4, 7]]), 'scallop', 3.2, 1, below(16, 2)); return P([pc(c, s, { holes: all((g) => pat(g), nicks(s, 2, 3, (p) => p.y < 14 && p.y > -4)) }), pc(trim, L([[-9.7, 16.4, 1], [10.2, 15.2, 1], [10.6, 19.4, 1], [-10, 20.8, 1]]), { rim: 1.2, slits: [[0.75, (g) => { for (let x = -8; x < 9; x += 2.4) { g.moveTo(x, 19.4); g.lineTo(x + 0.9, 17); } }]] })], [[0, 0, 1.9]]); };
const hand = (x, y, s) => pc('skin', fist(x, y, s), { rim: 1.7, lamp: 1, lines: [[0.7, (g) => { for (let i = 0; i < 3; i++) { g.moveTo(x + s * 0.95, y - s * 0.55 + i * s * 0.52); g.lineTo(x + s * 0.2, y - s * 0.5 + i * s * 0.5); } g.moveTo(x - s * 0.5, y - s * 0.2); g.quadraticCurveTo(x, y + s * 0.1, x - s * 0.1, y + s * 0.7); }]] });
const wrapA = (c, base) => { const f = limb(25, 4.6, 4, 4.6, 4), w = L([[-5.4, 6], [5.4, 6], [4.9, 22], [-4.9, 22]]); return P([pc(base, f), hand(0.8, 27.6, 6), pc(c, w, { rim: 1.5, slits: [[0.8, (g) => { for (let y = 8.5; y < 20; y += 3) { g.moveTo(-3.6, y); g.lineTo(3.6, y + 2); } }]] })], [[0, 0, 1.9]]); };
const bracerA = (c, sl, pat) => { const f = limb(25, 5, 4.2, 5, 4.2), w = deco(L([[-6.6, 5], [6.6, 5], [5.6, 22], [-5.6, 22]]), 'saw', 2.6, 1.1, (p) => (p.y < 7 ? 1 : 0)); return P([pc(sl, f), hand(0.8, 27.6, 6.2), pc(c, w, { rim: 1.7, holes: all((g) => pat(g, w), nicks(w, 1.7, 2.7, (p) => p.y > 19 || p.y < 8)) })], [[0, 0, 1.9]]); };
const thigh = (c, w, pat) => { const s = limb(30, w, w * 0.84, w, w * 0.84, { bf: 1.6, bb: 1.4 }); return P([pc(c, s, { holes: all((g) => pat && pat(g, s), nicks(s, 1.9, 3.2)) })], [[0, 0, 2]]); };
const shinWrap = (c, wrap) => { const s = limb(28, 6.4, 4, 6.4, 4), w = deco(L([[-6.2, 9], [6.2, 9], [4.7, 28], [-4.7, 28]]), 'saw', 2.4, 0.9, above(11, 1)); return P([pc(c, s, { holes: (g) => X.flower(g, 0, 3.4, 3, 5) }), pc(wrap, w, { rim: 1.6, slits: [[0.85, (g) => { for (let y = 12; y < 26; y += 3.2) { g.moveTo(-4, y); g.lineTo(4, y + 2.4); g.moveTo(4, y); g.lineTo(1, y + 0.8); } }]] })], [[0, 0, 1.9]]); };
const bootShin = (c, top, trim) => { const s = deco(L([[-7.4, 2], [7.4, 2], [6.8, 14], [5.2, 29], [-5.2, 29], [-6.8, 14]]), 'scallop', 3, 1.2, above(4, 1)); return P([pc(top, limb(20, 6.6, 6, 6.6, 6)), pc(c, s, { holes: all((g) => X.cloud(g, 0, 15, 2.7, 0, 1), (g) => { X.lozenge(g, 0, 22.5, 1, 2); X.lozenge(g, 0, 8, 1.3, 2); }, nicks(s, 1.9, 3)) }), pc(trim, L([[-7, 2, 1], [7, 2, 1], [6.8, 5.4, 1], [-6.8, 5.4, 1]]), { rim: 1.1, slits: [[0.7, (g) => { for (let x = -5; x < 6; x += 2.2) { g.moveTo(x, 2.9); g.lineTo(x, 4.5); } }]] })], [[0, 0, 1.9]]); };
const strawShoe = () => P([pc('skin', L([[-4.4, -4], [3, -3], [11, 0.4], [12, 4, 1], [-5, 4, 1]]), { rim: 1.5 }), pc('gold', L([[-6, 1.8], [2, 2.2], [13, 1.6], [13.6, 5, 1], [-6, 5, 1]]), { rim: 1.2, slits: [[0.6, (g) => { for (let x = -4; x < 12; x += 1.9) { g.moveTo(x, 2.6); g.lineTo(x + 0.8, 4.2); } }]] }), pc('gold', band(O([[-2, 2], [1.6, -3], [6, 2]]), () => 0.9), { rim: 0.9 })]);
const cloudBoot = (c, sole) => P([pc(c, L([[-5.4, -9, 1], [4, -9, 1], [4.8, -3], [10, -2.6], [15, -7, 1], [14.6, 0], [12, 3, 1], [-5.6, 3, 1]]), { holes: (g) => X.cloud(g, 5, -0.6, 1.9, 0, 1) }), pc(sole, L([[-6, 2.2, 1], [13, 2.2, 1], [11.6, 5.6, 1], [-5.4, 5.6, 1]]), { rim: 1.1 })]);
// a skirt sheet that hangs from the hip over a thigh; hem carries the wave cut
const skirt = (c, trim, n, w, pat) => { const s = L([[-8, -7], [7, -7.4], [w, 10], [w + 3.4, n, 1], [2, n + 2.4], [-w + 2, n, 1], [-w + 0.6, 10]]), h = L([[-w + 1.6, n - 8, 1], [2, n - 5.8], [w + 2, n - 8, 1], [w + 3.8, n + 0.6, 1], [2, n + 3], [-w + 1.4, n + 0.6, 1]]); return P([pc(c, s, { holes: all((g) => pat(g, s), nicks(s, 2.1, 3.1, (p) => p.y < n - 9 && p.y > -4)) }), pc(trim, h, { rim: 1.5, holes: (g) => X.surf(g, -w + 3, w + 2.6, n, 3.3) })]); };
const bellP = (x, y, s) => pc('gold', bellShape(x, y, s, s * 0.92), { rim: 1.1, holes: (g) => { X.dot(g, x, y + s * 0.66, s * 0.12); X.lozenge(g, x - s * 0.18, y + s * 0.34, s * 0.07, s * 0.14); X.lozenge(g, x + s * 0.18, y + s * 0.34, s * 0.07, s * 0.14); } });

// ---------- 巡者: 靛青布衫, undyed trousers, one red sash with the little bell ----------
export function wanderer() {
  const T = L([[-10, -5.6], [-1, -8], [6.4, -7], [11.6, -2.6], [12.4, 8], [9.4, 21], [8, 31], [10, 44], [0, 46], [-10, 44], [-8.6, 31], [-10.6, 18], [-11.8, 5]]);
  const torso = P([
    pc('blue', T, { holes: all((g) => { X.flower(g, -4.4, 13, 4.6, 6); X.cloud(g, -3.6, 25, 2.2, 0, 1); X.lozenge(g, -8, 4, 1, 1.8); }, nicks(T, 2, 3, (p) => p.x < 0 && p.y > -4 && p.y < 30)) }),
    pc('white', L([[-4.4, -8.6, 1], [2.2, -9, 1], [8, 6], [10.6, 17], [7.4, 20, 1], [3.4, 9], [-2, -2]]), { rim: 1.5, slits: [[0.8, (g) => SL.curve(g, [[-0.4, -5.6], [4.4, 6], [7.8, 16]])]] }),
    pc('red', L([[-10.4, 28.4, 1], [0, 29.4], [9.8, 28.4, 1], [10.2, 35.4, 1], [0, 36.4], [-10.2, 35.4, 1]]), { rim: 1.5, holes: (g) => { for (let x = -7; x < 9; x += 4.6) X.lozenge(g, x, 32.4, 1.5, 1.7); } }),
  ]);
  const hem = skirt('blue', 'white', 19, 9, (g) => { X.cloud(g, 0.4, 3, 2.6, 0, 1); });
  const head = P([
    pc('black', L([[-11, 5], [-12, -4], [-8, -12], [1, -14.6], [8, -10.4], [3, -8], [-0.6, -3], [-2.6, 5], [-5, 11, 1]]), { slits: [[0.6, (g) => { SL.curve(g, [[-9.6, 3], [-10, -4], [-5, -10.6]]); SL.curve(g, [[-7, 5], [-7.6, -3], [-2, -9.6]]); }]] }),
    face({ cheek: 'pink' }),
    pc('black', L([[-6.2, 7], [-9, 0], [-7.6, -8], [1, -12.6], [8, -9.4, 1], [2, -7.4], [-1, -2.6], [-1.6, 3.4, 1], [-3.6, -0.6]]), { rim: 1.2, slits: [[0.55, (g) => { SL.curve(g, [[-7, 1], [-5.6, -6], [1, -10]]); }]] }),
    pc('black', L([[-6, -13], [-5, -20], [0, -22.4], [4.4, -19.4], [3, -13.6]]), { slits: [[0.6, (g) => { SL.curve(g, [[-3.4, -14.6], [-3, -18.6], [0, -20.4]]); SL.curve(g, [[-0.4, -14.6], [0, -17.6], [2.4, -18.8]]); }]] }),
    pc('red', band(O([[-6.6, -13.4], [-1, -15], [4.4, -13.6]]), () => 1.5), { rim: 1 }),
    pc('white', band(O([[-11.6, -3.4], [-6, -8.6], [1, -10.8], [8.4, -8.6]]), () => 1.9), { rim: 1.4, slits: [[0.7, (g) => { SL.curve(g, [[-9.4, -5], [-4, -8.8], [1, -10.4], [6, -9.6]]); }]] }),
  ], [[0, 14.6, 1.7]]);
  const tails = P([ribbon([[0, 0], [-8, 2], [-13, 9], [-21, 10]], 2.1, 'white'), ribbon([[0, 1], [-5, 7], [-8, 15], [-15, 20]], 1.9, 'white')]);
  const sash = P([ribbon([[0, 0], [-6, 8], [-4, 18], [-12, 28]], 2.6, 'red')]), bell = P([pc('red', band([{ x: 0, y: -1 }, { x: 0, y: 5 }], () => 0.7), { rim: 0.6 }), bellP(0, 4, 9.5)]);
  const ua = sleeveU('blue', 'white', (g) => { X.cloud(g, 0.6, 5, 2.5, 0, 1); X.lozenge(g, 0.6, -2.6, 1.1, 1.7); });
  const th = thigh('white', 8, (g) => { X.flower(g, 0.4, 14, 3.4, 5); X.lozenge(g, 0.4, 22, 1, 1.8); X.lozenge(g, 0.4, 6.4, 1, 1.8); }), sh = shinWrap('white', 'blue'), fa = wrapA('white', 'skin'), ft = strawShoe();
  return [
    { bone: 'torso', def: sash, at: [-8, 33], hang: 0.7, swing: 0.08 },
    { bone: 'uaB', def: ua, back: 1 }, { bone: 'faB', def: fa, back: 1 }, { bone: 'thB', def: th, back: 1 }, { bone: 'shB', def: sh, back: 1 }, { bone: 'ftB', def: ft, back: 1 }, { bone: 'thB', def: hem, back: 1 },
    { bone: 'thF', def: th }, { bone: 'shF', def: sh }, { bone: 'ftF', def: ft }, { bone: 'thF', def: hem, hang: 0.35 }, { bone: 'torso', def: torso }, { bone: 'torso', def: bell, at: [4, 35], hang: 1, swing: 0.1 },
    { bone: 'head', def: tails, at: [-10, -4], swing: 0.06 }, { bone: 'head', def: head }, { bone: 'uaF', def: ua }, { bone: 'faF', def: fa },
  ];
}

// ---------- 二郎真君: 三山飛鳳帽, 鵝黃袍, vermilion scale coat, 三尖兩刃刀 ----------
export function erlang() {
  const robe = L([[-11, -5], [-1, -8], [7, -7], [12.4, -2], [13, 9], [10, 22], [8.8, 31], [11, 44], [0, 46], [-11, 44], [-9.4, 31], [-11.4, 18], [-12.8, 5]]);
  const coat = deco(L([[-11.4, -4], [-2, -6.6], [4, -5], [11.4, 1], [12, 12], [9.6, 25], [-9.6, 26], [-11.6, 12]]), 'scallop', 4, 1.3, below(22, 2));
  const torso = P([
    pc('yellow', robe),
    pc('red', coat, { holes: all((g) => X.scales(g, coat, 3.1, 1.3), nicks(coat, 1.8, 3.2)) }),
    pc('gold', ellipse(4.4, 9.5, 6.2, 6.2, 0, 40), { rim: 1.8, holes: (g) => { X.flower(g, 4.4, 9.5, 4.6, 8); } }),
    pc('white', L([[-5, -9.4, 1], [4, -9.6, 1], [8.6, -3.4], [3, -2, 1], [-1, -3.4]]), { rim: 1.4, slits: [[0.7, (g) => SL.curve(g, [[-2, -7], [3, -6.4], [5.4, -4]])]] }),
    pc('blue', L([[-10.4, 27, 1], [0, 28], [10, 27, 1], [10.6, 35.6, 1], [0, 36.6], [-10.4, 35.6, 1]]), { rim: 1.7, holes: (g) => { for (let x = -7.4; x < 9; x += 5) M.ruyi(g, x, 31.4, 1.9); } }),
  ]);
  const crown = L([[-12, 3, 1], [-12.6, -6], [-9.4, -11], [-10.6, -20, 1], [-5, -15], [-1.4, -26, 1], [3, -15.6], [8, -20.4, 1], [8, -11], [9.4, -7.4, 1], [1, -8.6], [-3.6, -4.4], [-5, 4, 1]]);
  const wing = deco(L([[0, 0], [-7, -6], [-17, -9], [-28, -7], [-22, -2.4], [-13, 2], [-5, 4]]), 'saw', 3, 1.6, (p) => (p.y > -3 && p.x < -4 ? 1 : 0));
  const head = P([
    face({ brow: 1.7, mouth: 'red' }),
    pc('blue', crown, { holes: all((g) => { M.ruyi(g, -1.4, -16.6, 2.3); M.cloud(g, -7.4, -4, 1.7, 0, 1); X.lozenge(g, -7.8, -13.4, 0.8, 1.8); X.lozenge(g, 5.4, -14.4, 0.8, 1.7); }, nicks(crown, 1.7, 2.9, (p) => p.y > -11 && p.x < -4)) }),
    pc('gold', band(O([[-12.6, -3.6], [-5, -8.6], [2, -10.8], [9.8, -8.6]]), () => 1.9), { rim: 1.3, holes: (g) => { for (const [x, y] of [[-8, -6.8], [-3.6, -9.2], [1.4, -10.6], [6, -9.9]]) X.dot(g, x, y, 0.8); } }),
    pompom(-10.4, -21.4, 2.8, 'red'), pompom(-1.4, -27.4, 3.4, 'red'), pompom(8.4, -21.6, 2.8, 'red'),
    pc('black', L([[-5, 1], [-7.4, 4], [-6.4, 12, 1], [-3.8, 6]]), { rim: 0.8 }),
  ], [[0, 14.6, 1.7]]);
  const wingP = P([pc('gold', wing, { holes: (g) => { for (let i = 0; i < 4; i++) X.lozenge(g, -6 - i * 4.8, -2.4 - i * 1, 0.85, 2.3); } })], [[0, 0, 1.2]]);
  const ribbons = P([ribbon([[0, 0], [-9, 4], [-12, 14], [-22, 20], [-24, 30]], 2.3, 'red'), ribbon([[0, 0], [-5, 9], [-13, 13], [-15, 25]], 2, 'green')]);
  const cs = deco(L([[-3, -7], [5, -5], [0, 12], [-8, 36], [-13, 56], [-35, 60, 1], [-31, 34], [-20, 8], [-9, -5]]), 'scallop', 5, 1.8, (p) => (p.x < -10 && p.y > 8 ? 1 : 0));
  const cape = P([pc('yellow', cs, { holes: all((g) => { M.cloud(g, -20, 44, 3.6, 0, -1); M.cloud(g, -16, 27, 3.1, 0, 1); M.cloud(g, -10, 12, 2.4, 0, -1); }, nicks(cs, 2.3, 3.3, (p) => p.y > 0)) })], [[-2, -5, 1.5]]);
  const pauld = (() => { const s = deco(L([[-9.4, -3], [-3, -10], [6, -9.4], [11, -2], [10, 9, 1], [-9.4, 10, 1]]), 'scallop', 3.6, 1.4, below(7, 1.5)); return P([pc('yellow', deco(L([[-7, 2], [8, 2], [11.4, 20, 1], [-10.6, 21, 1]]), 'scallop', 3.4, 1, below(18, 2)), { holes: (g) => M.cloud(g, 0.4, 15, 2, 0, 1) }), pc('gold', s, { rim: 2, holes: all((g) => { M.cloud(g, 0.4, -0.6, 2.9, 0, 1); X.lozenge(g, -5.4, 4.6, 0.9, 1.7); X.lozenge(g, 6.4, 5, 0.9, 1.7); }, nicks(s, 1.7, 3, (p) => p.y < 4)) })], [[0, 0, 1.9]]); })();
  const fa = bracerA('blue', 'yellow', (g, w) => X.scales(g, w, 2.5, 0.8)), th = thigh('red', 8.2, (g, s) => X.lattice(g, s, 3.6)), sh = bootShin('black', 'red', 'gold'), ft = cloudBoot('black', 'white');
  const sk = skirt('yellow', 'blue', 29, 10.5, (g) => { M.cloud(g, 0.6, 3, 3.1, 0, 1); M.cloud(g, 2, 14, 2.7, 0, -1); }), sk2 = skirt('red', 'gold', 24, 8.4, (g, s) => X.scales(g, s, 3, 2));
  // 三尖兩刃刀 along +y (forearm direction); the grip sits at 0
  const blade = L([[-2.6, 40, 1], [2.6, 40, 1], [6.4, 47], [10.6, 45, 1], [9.6, 57], [6, 63, 1], [4.6, 70], [0, 86, 1], [-4.6, 70], [-6, 63, 1], [-9.6, 57], [-10.6, 45, 1], [-6.4, 47]]);
  const glaive = P([
    pc('brown', band([{ x: 0, y: -62 }, { x: 0, y: 40 }], () => 1.9), { rim: 1.3, slits: [[0.6, (g) => { for (let y = -56; y < 34; y += 5) { g.moveTo(-0.9, y); g.lineTo(0.9, y + 2.4); } }]] }),
    pc('iron', blade, { rim: 2.1, holes: (g) => { M.ruyi(g, 0, 53.6, 2.3); X.lozenge(g, 0, 64, 1.1, 3.4); X.lozenge(g, 6.8, 52, 0.8, 2.4, 0.2); X.lozenge(g, -6.8, 52, 0.8, 2.4, -0.2); X.lozenge(g, 0, 74, 0.7, 2.6); } }),
    pc('gold', L([[-4, 35, 1], [4, 35, 1], [3, 42, 1], [-3, 42, 1]]), { rim: 1.3, holes: (g) => X.lozenge(g, 0, 38.6, 1, 1.7) }),
    pc('gold', L([[-2.8, -66, 1], [2.8, -66, 1], [2.4, -58, 1], [-2.4, -58, 1]]), { rim: 1.1 }),
  ]);
  const tass = P([pc('red', deco(L([[-1.6, 0], [1.6, 0], [4.6, 8], [3.4, 15, 1], [-3.4, 15, 1], [-4.6, 8]]), 'tooth', 1.4, 1.6, below(12, 1)), { rim: 1.2, slits: [[0.6, (g) => { for (const x of [-2, 0, 2]) { g.moveTo(x * 0.4, 3); g.lineTo(x, 12); } }]] })]);
  return [
    { bone: 'torso', def: cape, at: [-3, 0], hang: 0.5, swing: 0.03 }, { bone: 'head', def: ribbons, at: [-10, -3], swing: 0.05 },
    { bone: 'uaB', def: pauld, back: 1 }, { bone: 'faB', def: fa, back: 1 }, { bone: 'thB', def: th, back: 1 }, { bone: 'shB', def: sh, back: 1 }, { bone: 'ftB', def: ft, back: 1 }, { bone: 'thB', def: sk, back: 1 },
    { bone: 'thF', def: th }, { bone: 'shF', def: sh }, { bone: 'ftF', def: ft }, { bone: 'thF', def: sk, hang: 0.2 }, { bone: 'hip', def: sk2, at: [1, 1], hang: 0 }, { bone: 'torso', def: torso },
    { bone: 'head', def: wingP, at: [-9, -9], swing: 0.03 }, { bone: 'head', def: head },
    { bone: 'faF', def: tass, at: [0.8, 65], hang: 1, swing: 0.1 }, { bone: 'faF', def: glaive, at: [0.8, 27.6] }, { bone: 'uaF', def: pauld }, { bone: 'faF', def: fa },
  ];
}

// ---------- 甘寧: 錦帆賊 — green brocade, red scarf, pheasant plume, belt of bells, horn bow ----------
export function ganning() {
  const T = L([[-10.6, -5.6], [-1, -8], [7, -7], [12.4, -2.4], [13, 8], [9.8, 21], [8.4, 31], [10.4, 44], [0, 46], [-10.4, 44], [-9, 31], [-11, 18], [-12.4, 5]]);
  const torso = P([
    pc('green', T, { holes: all((g) => { X.flower(g, -3, 12, 5.2, 8); M.cloud(g, 2, 24, 2.3, 0, -1); }, nicks(T, 2, 3, (p) => p.y < 28 && p.y > -4)) }),
    pc('red', L([[-7, -9.4, 1], [6, -9.6, 1], [11, -4], [4, 0], [-7, -2, 1]]), { rim: 1.6, slits: [[0.8, (g) => { SL.curve(g, [[-4, -6.6], [2, -5], [7, -5]]); SL.curve(g, [[-4, -4], [1, -2.6], [4, -3]]); }]] }),
    pc('brown', L([[-10, 28.4, 1], [0, 29.4], [9.8, 28.4, 1], [10.2, 34.4, 1], [0, 35.4], [-10, 34.4, 1]]), { rim: 1.5, holes: (g) => { for (let x = -7; x < 9; x += 4) X.dot(g, x, 31.9, 1); } }),
  ]);
  const bells = P([bellP(-7, 0, 8), bellP(0, 1, 8.6), bellP(7, 0, 8)]);
  const head = P([
    face({ brow: 2, beard: (g) => { for (let i = 0; i < 6; i++) { g.moveTo(1 + i * 1.3, 10.6 + i * 0.1); g.lineTo(-0.4 + i * 1.5, 15.6 - Math.abs(i - 3)); } } }),
    pc('red', L([[-12, 2, 1], [-12.6, -6], [-7, -13], [2, -14.4], [9.6, -9, 1], [2, -8], [-4, -3.4], [-6, 5, 1]]), { holes: (g) => { X.flower(g, -5, -8.6, 2.9, 5); X.lozenge(g, 2, -11, 1, 1.4); } }),
    pc('gold', band(O([[-12.6, -2.6], [-5, -7], [2, -9.4], [9.8, -8.6]]), () => 1.4), { rim: 1.1 }), pompom(9, -11.4, 2.8, 'yellow'),
    pc('black', L([[-6, 2], [-8, 5], [-6.6, 13, 1], [-4, 7]]), { rim: 0.8 }),
  ], [[0, 14.6, 1.7]]);
  const pl = (() => { const c = O([[0, 0], [-4, -12], [-14, -22], [-30, -26], [-44, -18]]), s = deco(band(c, (t) => 1.2 + 2.6 * Math.sin(Math.PI * Math.min(1, t * 1.05))), 'saw', 3, 1); return P([pc('brown', s, { rim: 1.2, holes: (g) => { for (let i = 14; i < c.length - 8; i += 9) X.dot(g, c[i].x, c[i].y, 1); } })]); })();
  const knot = P([ribbon([[0, 0], [-8, 3], [-14, 1], [-24, 7]], 2.6, 'red'), ribbon([[0, 0], [-6, 8], [-15, 12], [-19, 20]], 2.2, 'red')]);
  const quiver = P([pc('brown', L([[-5, -14, 1], [5, -14, 1], [4, 22, 1], [-4, 22, 1]]), { holes: (g) => { X.flower(g, 0, 3, 3, 6); X.lozenge(g, 0, 13, 1.1, 2.4); X.lozenge(g, 0, -7, 1.1, 2.4); } }), ...[-3, 0.2, 3.2].map((x) => pc('white', deco(L([[x - 1.8, -28, 1], [x + 1.8, -28, 1], [x + 1.5, -15, 1], [x - 1.5, -15, 1]]), 'saw', 2, 0.7), { rim: 0.9, slits: [[0.5, (g) => { g.moveTo(x, -26); g.lineTo(x, -17); }]] }))]);
  const bow = P([pc('red', band(O([[-31, -13], [-25, -4], [-13, 3], [0, 0.5], [13, 3], [25, -4], [31, -13]]), (t) => 1.2 + 1.5 * Math.sin(Math.PI * t)), { rim: 1.4, slits: [[0.7, (g) => { for (const x of [-20, -16, -8, 8, 16, 20]) { g.moveTo(x - 1, 0.6); g.lineTo(x + 1, 1.6); } }]] }), pc('gold', L([[-3.6, -1.4, 1], [3.6, -1.4, 1], [3.6, 3.4, 1], [-3.6, 3.4, 1]]), { rim: 1 })]);
  const ua = sleeveU('green', 'red', (g) => { X.flower(g, 0.6, 5, 3.6, 6); }), fa = bracerA('brown', 'skin', (g) => { X.lozenge(g, 0, 11, 1.4, 2.2); X.lozenge(g, 0, 17, 1.2, 1.9); });
  const th = thigh('white', 8.2, (g) => { for (const y of [7, 14, 21]) X.lozenge(g, 0.4, y, 1.7, 2.3); }), sh = bootShin('brown', 'white', 'red'), ft = cloudBoot('brown', 'white'), sk = skirt('green', 'red', 21, 9.4, (g) => { M.wave(g, 0.6, 3, 3.6, 0, 1); });
  return [
    { bone: 'torso', def: quiver, at: [-9, 8], rot: -0.42 }, { bone: 'uaB', def: ua, back: 1 }, { bone: 'faB', def: fa, back: 1 }, { bone: 'thB', def: th, back: 1 }, { bone: 'shB', def: sh, back: 1 }, { bone: 'ftB', def: ft, back: 1 }, { bone: 'thB', def: sk, back: 1 },
    { bone: 'thF', def: th }, { bone: 'shF', def: sh }, { bone: 'ftF', def: ft }, { bone: 'thF', def: sk, hang: 0.3 }, { bone: 'torso', def: torso }, { bone: 'torso', def: bells, at: [0, 35], hang: 1, swing: 0.12 },
    { bone: 'head', def: knot, at: [-11, -3], swing: 0.06 }, { bone: 'head', def: pl, at: [-6, -11], swing: 0.03 }, { bone: 'head', def: head }, { bone: 'faF', def: bow, at: [0.8, 27.6] }, { bone: 'uaF', def: ua }, { bone: 'faF', def: fa },
  ];
}
