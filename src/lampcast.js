// 燈影 cast: bosses re-cut for the lamp-lit look (docs/art-review.md, treatment A) on the game's skeleton.
//   erlang('dao' | 'ying' | 'dan') 二郎真君, three silhouettes: caped glaive · hawk · slinger with his hound
//   ganning                         甘寧, 錦帆賊
// Used by src/bosspuppet.js. Sheets shared between stances are module-level, so a stance adds only what differs.
import { L, O, P, pc, X, M, SL, RV, face, pompom, ribbon, sleeve, bracer, thigh, bootShin, cloudBoot, skirt, bell, ellipse, band, deco, below } from './cuts.js';

const HAND = [0.8, 27.6];
const once = (f) => { let v; return () => (v ??= f()); };

// ---------- 二郎真君: 三山飛鳳帽, deep goose-gold robe, vermilion scale coat, 三尖兩刃刀 ----------
const E = once(() => {
  const robe = L([[-11, -5], [-1, -8], [7, -7], [12.4, -2], [13, 9], [10, 22], [8.8, 31], [11, 44], [0, 46], [-11, 44], [-9.4, 31], [-11.4, 18], [-12.8, 5]]);
  const coat = deco(L([[-11.6, -4], [-2, -6.6], [4, -5], [11.6, 1], [12.4, 12], [9.8, 25], [-9.6, 26], [-11.8, 12]]), 'scallop', 4.8, 1.5, below(22, 2));
  const torso = P([
    pc('yellow', robe), pc('red', coat, { rim: 2, holes: (g) => X.scales(g, coat, 4.4, 1) }),
    pc('gold', ellipse(4, 9.5, 6.6, 6.6, 0, 40), { rim: 2, holes: (g) => X.flower(g, 4, 9.5, 5, 6) }),
    pc('white', L([[-5, -9.4, 1], [4, -9.6, 1], [9, -3], [3, -1.6, 1], [-1, -3.2]]), { rim: 1.7 }),
    pc('blue', L([[-10.4, 27, 1], [0, 28], [10, 27, 1], [10.6, 36, 1], [0, 37], [-10.4, 36, 1]]), { rim: 2, holes: (g) => { for (const x of [-5.6, 0, 5.6]) M.lozenge(g, x, 32, 1.9, 2.8); } }),
  ]);
  const crown = L([[-12, 3, 1], [-12.6, -6], [-9.4, -11], [-11, -21, 1], [-5, -15], [-1.4, -27, 1], [3, -15.6], [8.6, -21, 1], [8, -11], [9.4, -7.4, 1], [1, -8.6], [-3.6, -4.4], [-5, 4, 1]]);
  const head = P([
    face({ brow: 2, tilt: 0.6 }),
    pc('blue', crown, { rim: 2, holes: (g) => { M.ruyi(g, -1.4, -16, 3); M.cloud(g, -7.6, -4, 2, 0, 1); } }),
    pc('gold', band(O([[-12.6, -3.6], [-5, -8.6], [2, -10.8], [9.8, -8.6]]), () => 2.1), { rim: 1.5 }),
    pompom(-10.8, -22, 3, 'red'), pompom(-1.4, -28.4, 3.8, 'red'), pompom(8.8, -22, 3, 'red'),
    pc('black', L([[-5, 1], [-7.4, 4], [-6.4, 12, 1], [-3.8, 6]]), { rim: 0.8 }),
  ], [[0, 14.6, 1.7]]);
  const wing = P([pc('gold', deco(L([[0, 0], [-7, -6], [-17, -9], [-28, -7], [-22, -2.4], [-13, 2], [-5, 4]]), 'saw', 4, 1.8, (p) => (p.y > -3 && p.x < -4 ? 1 : 0)), { holes: (g) => { for (let i = 0; i < 3; i++) X.lozenge(g, -7 - i * 6, -2.6 - i * 1.2, 1.2, 2.5); } })]);
  const ribbons = P([ribbon([[0, 0], [-9, 4], [-12, 14], [-22, 20], [-24, 30]], 2.6, 'red'), ribbon([[0, 0], [-5, 9], [-13, 13], [-15, 25]], 2.3, 'green', 0)]);
  const capeS = deco(L([[-3, -7], [5, -5], [0, 12], [-8, 36], [-13, 56], [-35, 60, 1], [-31, 34], [-20, 8], [-9, -5]]), 'scallop', 6, 2, (p) => (p.x < -10 && p.y > 8 ? 1 : 0));
  const cape = P([pc('yellow', capeS, { rim: 2.4, holes: (g) => { M.cloud(g, -20, 45, 4.4, 0, -1); M.cloud(g, -16, 27, 3.7, 0, 1); M.cloud(g, -9.6, 11, 2.6, 0, -1); } })]);
  const paulS = deco(L([[-9.8, -3], [-3, -10.6], [6, -10], [11.6, -2], [10.6, 9, 1], [-9.8, 10, 1]]), 'scallop', 4.4, 1.6, below(7, 1.5));
  const pauld = (sl, cuff) => P([pc(sl, deco(L([[-7, 2], [8, 2], [11.4, 20, 1], [-10.6, 21, 1]]), 'scallop', 4, 1.2, below(18, 2)), { holes: (g) => X.lozenge(g, 0.6, 15.6, 1.8, 2.8) }), pc(cuff, paulS, { rim: 2.2, holes: (g) => M.cloud(g, 0.4, 0.6, 3.7, 0, 1) })], [[0, 0, RV]]);
  const fa = bracer('blue', 'yellow', (g, w) => X.scales(g, w, 3.6, 0.7)), th = thigh('red', 8.2, (g) => { for (const y of [9, 19]) X.lozenge(g, 0.4, y, 2.2, 3.6); });
  const sh = bootShin('black', 'red', 'gold'), ft = cloudBoot('black', 'white');
  const sk = skirt('yellow', 'blue', 29, 10.5, (g) => { M.cloud(g, 0.6, 4, 3.8, 0, 1); X.lozenge(g, 2, 15.6, 1.8, 2.8); }), sk2 = skirt('red', 'gold', 24, 8.4, (g, s) => X.scales(g, s, 4.4, 1.6), false);
  // 三尖兩刃刀 along +y; the grip sits at 0
  const blade = L([[-3, 40, 1], [3, 40, 1], [7, 47], [12, 44, 1], [10.6, 57], [6.6, 63, 1], [5.2, 70], [0, 87, 1], [-5.2, 70], [-6.6, 63, 1], [-10.6, 57], [-12, 44, 1], [-7, 47]]);
  const glaive = P([
    pc('brown', band([{ x: 0, y: -62 }, { x: 0, y: 40 }], () => 2.5), { rim: 1.6, lines: [[0.8, (g) => { for (let y = -54; y < 34; y += 9) { g.moveTo(-1.6, y); g.lineTo(1.6, y + 3); } }]] }),
    pc('iron', blade, { rim: 2.4, holes: (g) => { M.ruyi(g, 0, 53, 3); X.lozenge(g, 0, 68, 1.5, 6); } }),
    pc('gold', L([[-4.6, 34, 1], [4.6, 34, 1], [3.6, 42, 1], [-3.6, 42, 1]]), { rim: 1.7 }), pc('gold', L([[-3.4, -67, 1], [3.4, -67, 1], [3, -58, 1], [-3, -58, 1]]), { rim: 1.4 }),
  ]);
  const tassel = P([pc('red', deco(L([[-1.6, 0], [1.6, 0], [5.4, 8], [4, 16, 1], [-4, 16, 1], [-5.4, 8]]), 'tooth', 1.8, 1.8, below(12, 1)), { rim: 1.5 })]);
  // 化鷹式: hawk wings folded open behind him (a leading arm on top, long barred feathers hanging back from it), a
  // barred tail, a hooked beak over the brow
  const feather = (x, y, a, l, w, c, bar) => {
    const cx = Math.cos(a), cy = Math.sin(a), q = (d, s) => [x + cx * d - cy * s, y + cy * d + cx * s], at = (t, h) => L([q(l * t - h, -w * 0.96), q(l * t, -w * 1.02), q(l * t + 2, 0), q(l * t, w * 1.02), q(l * t - h, w * 0.96), q(l * t - h + 2, 0)]);
    return [pc(c, L([q(0, -w * 0.6), q(l * 0.5, -w), q(l * 0.88, -w * 0.86), [...q(l, 0), 1], q(l * 0.88, w * 0.86), q(l * 0.5, w), q(0, w * 0.6)]), { rim: 1.8 }), ...bar.map((t) => pc('brown', at(t, 4.4), { rim: 0.6 }))];
  };
  const wingAt = (k, c) => {
    const up = [[-2, 0], [-15, -20], [-30, -37], [-45, -44]].map(([x, y]) => [x * k, y * k]), out = [];
    for (const [i, u] of [0.15, 0.4, 0.65, 0.9].entries()) { const n = u * 2, j = Math.floor(n), f = n - j; out.push(...feather(up[j][0] + (up[j + 1][0] - up[j][0]) * f, up[j][1] + (up[j + 1][1] - up[j][1]) * f, Math.PI * (0.74 + 0.05 * i), (34 + i * 5) * k, 5.2 * k, c, [0.62])); }
    for (let i = 0; i < 4; i++) out.push(...feather(up[3][0] + (3 - i) * 4 * k, up[3][1] + (3 - i) * 2.4 * k, Math.PI * (1.06 - (3 - i) * 0.055), (44 + i * 1) * k, 4.8 * k, c, [0.5, 0.76]));
    const arm = deco(L([[7, 3], [2, -10], [-12, -27], [-29, -44], [-46, -51], [-53, -44], [-44, -36], [-30, -24], [-18, -7], [-7, 7]].map(([x, y]) => [x * k, y * k])), 'scallop', 5, 1.6, (p) => (p.y > -p.x * -0.9 + 2 && p.x < 0 ? 1 : 0));
    out.push(pc('blue', arm, { rim: 2.2, holes: (g) => X.scales(g, arm, 5, 1.2) }));
    return P(out);
  };
  const wingF = wingAt(1, 'white'), wingB = wingAt(0.92, 'iron');
  const tail = P([0.92, 0.8, 0.68].flatMap((a) => feather(0, 0, Math.PI * a, 36, 4.8, 'white', [0.55, 0.8])));
  const beak = P([pc('gold', L([[-9.4, -9], [-2, -15], [6.4, -14.4], [13.4, -8.6], [14, -2.6, 1], [10.6, -6.2], [4, -7.6], [-4, -5.6]]), { rim: 2, holes: (g) => X.dot(g, 4.4, -10.8, 1.5) })]);
  // 金彈式: the forked bow in hand, the glaive slung across his back, a pouch of pellets, the hound at heel
  const sling = P([pc('brown', band([{ x: 0, y: -7 }, { x: 0, y: 13 }], () => 2.6), { rim: 1.6 }), pc('red', band(O([[-13, 33], [-11, 21], [-5, 14], [0, 12], [5, 14], [11, 21], [13, 33]]), () => 2.6), { rim: 1.7 }),
    pc('white', band(O([[-12.4, 32], [0, 25], [12.4, 32]]), () => 0.9), { rim: 1 }), pc('white', ellipse(0, 25, 3.2, 3.2, 0, 18), { rim: 1.7 }), pc('gold', ellipse(0, 12.6, 3.6, 2.6, 0, 16), { rim: 1.4 })]);
  const pouch = P([pc('green', L([[-5, 0, 1], [5, 0, 1], [6.4, 9], [0, 13.6], [-6.4, 9]]), { rim: 1.8, holes: (g) => { for (const x of [-2.7, 2.7]) X.dot(g, x, 6.6, 1.5); } })]);
  const hound = P([
    pc('black', band(O([[-15, -13], [-21, -19], [-20, -27], [-15, -28]]), (t) => 2 - t * 0.9), { rim: 1.2 }),
    pc('black', L([[-16, 0, 1], [-17, -9], [-12, -17], [-2, -17], [6, -20], [9, -27], [15, -31], [20, -29], [26, -25, 1], [24.6, -22], [17.6, -21], [15, -14], [14, -8], [15.4, 0, 1], [9.6, 0, 1], [9, -8], [-5, -9], [-10, 0, 1]]), { rim: 1.8, holes: (g) => { M.cloud(g, -9, -12.4, 2.4, 0, 1); X.dot(g, 18.4, -26.6, 1.2); } }),
    pc('black', L([[11, -28], [9, -37, 1], [15.4, -30.6]]), { rim: 1.4 }), pc('red', L([[7, -21, 1], [13.6, -17, 1], [12.4, -14, 1], [6, -17.6, 1]]), { rim: 1.3 }),
  ]);
  return { torso, head, wing, ribbons, cape, pauldG: pauld('yellow', 'gold'), pauldB: pauld('white', 'blue'), pauldR: pauld('yellow', 'red'), fa, th, sh, ft, sk, sk2, glaive, tassel, wingF, wingB, tail, beak, sling, pouch, hound };
});

export function erlang(stance) {
  return (S) => {
    const e = E(), dao = stance === 'dao', ying = stance === 'ying', dan = stance === 'dan', pa = dao ? e.pauldG : ying ? e.pauldB : e.pauldR, h = 1.08;
    // the back forearm lies in front of the body when it helps hold the glaive
    return { S, plates: [
      dan && { bone: 'torso', def: e.glaive, at: [-7, 15], rot: 2.62 },
      dan && { bone: 'ground', def: e.hound, at: [-52, 0] },
      ying && { bone: 'torso', def: e.wingB, at: [6, 0], rot: 0.42, swing: 0.04, lie: 0.75, back: 1 }, ying && { bone: 'torso', def: e.tail, at: [-6, 34], swing: 0.03, lie: -0.8 }, ying && { bone: 'torso', def: e.wingF, at: [-3, 2], swing: -0.05, lie: 0.95 },
      dao && { bone: 'torso', def: e.cape, at: [-3, 0], hang: 0.5, swing: 0.03, lie: 0 },
      { bone: 'head', def: e.ribbons, at: [-10, -3], swing: 0.05, sc: h },
      { bone: 'uaB', def: pa, back: 1 }, dan && { bone: 'faB', def: e.fa, back: 1 },
      { bone: 'thB', def: e.th, back: 1 }, { bone: 'shB', def: e.sh, back: 1 }, { bone: 'ftB', def: e.ft, back: 1 }, !ying && { bone: 'thB', def: e.sk, back: 1 },
      { bone: 'thF', def: e.th }, { bone: 'shF', def: e.sh }, { bone: 'ftF', def: e.ft }, dao && { bone: 'thF', def: e.sk, hang: 0.2 }, { bone: 'hip', def: e.sk2, at: [1, 1] },
      { bone: 'torso', def: e.torso }, dan && { bone: 'torso', def: e.pouch, at: [-6, 35], hang: 1, swing: 0.06 },
      !ying && { bone: 'head', def: e.wing, at: [-9, -9], swing: 0.03, sc: h, lie: 1 }, { bone: 'head', def: e.head, sc: h }, ying && { bone: 'head', def: e.beak, sc: h },
      !dan && { bone: 'faB', def: e.fa, back: 1 },
      !dan && { bone: 'faF', def: e.tassel, at: HAND, tip: 86, sub: [0, 38.4], lieSub: 2.65, hang: 1, swing: 0.1 }, !dan && { bone: 'faF', def: e.glaive, at: HAND, grip: [-46, -12, -28], soft: 1, tip: 86, lie: 2.65 },
      dan && { bone: 'faF', def: e.sling, at: HAND },
      { bone: 'uaF', def: pa }, { bone: 'faF', def: e.fa },
    ].filter(Boolean) };
  };
}

// ---------- 甘寧: 錦帆賊 — green brocade, red scarf, pheasant plume, a belt of bells, horn bow ----------
const G = once(() => {
  const T = L([[-10.6, -5.6], [-1, -8], [7, -7], [12.4, -2.4], [13, 8], [9.8, 21], [8.4, 31], [10.4, 44], [0, 46], [-10.4, 44], [-9, 31], [-11, 18], [-12.4, 5]]);
  const torso = P([
    pc('green', T, { rim: 2.2, holes: (g) => { X.flower(g, -1.6, 12, 6.4, 6); M.wave(g, 0, 24, 3.4, 0, -1); } }),
    pc('red', L([[-7.4, -9.6, 1], [6, -9.8, 1], [11.6, -4], [5, 1.4], [-3, 0.6], [-8, -2, 1]]), { rim: 1.9, slits: [[1.1, (g) => SL.curve(g, [[-4.6, -4.6], [1, -3.4], [6.4, -4.4]])]] }),
    pc('brown', L([[-10, 28.4, 1], [0, 29.4], [9.8, 28.4, 1], [10.2, 34.6, 1], [0, 35.6], [-10, 34.6, 1]]), { rim: 1.8 }),
  ]);
  const bells = P([bell(-8, 0, 8.6), bell(8, 0, 8.6), bell(0, 1, 9.6)]);
  const head = P([
    face({ brow: 2.3, tilt: 0.5, beard: (g) => { for (let i = 0; i < 4; i++) { g.moveTo(1 + i * 2, 10.8); g.lineTo(-0.2 + i * 2.2, 16 - Math.abs(i - 1.5)); } } }),
    pc('red', L([[-12, 2, 1], [-12.6, -6], [-7, -13.4], [2, -14.8], [9.8, -9, 1], [2, -8], [-4, -3.4], [-6, 5, 1]]), { rim: 2, holes: (g) => X.flower(g, -4.6, -9, 3.6, 5) }),
    pc('gold', band(O([[-12.6, -2.6], [-5, -7], [2, -9.4], [9.8, -8.6]]), () => 1.6), { rim: 1.3 }), pompom(9.4, -11.8, 3.2, 'yellow'),
    pc('black', L([[-6, 2], [-8, 5], [-6.6, 13, 1], [-4, 7]]), { rim: 0.8 }),
  ], [[0, 14.6, 1.7]]);
  const c = O([[0, 0], [-4, -12], [-14, -22], [-30, -26], [-44, -18]]);
  const plume = P([pc('brown', deco(band(c, (t) => 1.6 + 3 * Math.sin(Math.PI * Math.min(1, t * 1.05))), 'saw', 4, 1.3), { rim: 1.5, holes: (g) => { for (let i = 18; i < c.length - 10; i += 13) X.dot(g, c[i].x, c[i].y, 1.5); } })]);
  const knot = P([ribbon([[0, 0], [-8, 3], [-14, 1], [-24, 7]], 3, 'red'), ribbon([[0, 0], [-6, 8], [-15, 12], [-19, 20]], 2.5, 'red', 0)]);
  const quiver = P([...[-3.4, 0.4, 3.8].map((x) => pc('white', deco(L([[x - 2.2, -29, 1], [x + 2.2, -29, 1], [x + 1.8, -13, 1], [x - 1.8, -13, 1]]), 'saw', 3, 0.8), { rim: 1.2 })), pc('brown', L([[-5.6, -14, 1], [5.6, -14, 1], [4.4, 22, 1], [-4.4, 22, 1]]), { rim: 2, holes: (g) => { X.lozenge(g, 0, -3, 2.2, 5); X.lozenge(g, 0, 11, 2, 4.4); } })]);
  const bow = P([pc('red', band(O([[-31, -13], [-25, -4], [-13, 3], [0, 0.5], [13, 3], [25, -4], [31, -13]]), (t) => 1.7 + 1.5 * Math.sin(Math.PI * t)), { rim: 1.7 }), pc('gold', ellipse(-31, -13, 2.6, 2.6, 0, 14), { rim: 1.3 }), pc('gold', ellipse(31, -13, 2.6, 2.6, 0, 14), { rim: 1.3 }), pc('gold', L([[-4.4, -2, 1], [4.4, -2, 1], [4.4, 4, 1], [-4.4, 4, 1]]), { rim: 1.3 })]);
  const ua = sleeve('green', 'red', (g) => X.flower(g, 0.6, 4.6, 4.4, 5)), fa = bracer('brown', 'skin', (g) => { X.lozenge(g, 0, 13.6, 2.2, 4.4); });
  const th = thigh('white', 8.2, (g) => { for (const y of [9, 19]) X.lozenge(g, 0.4, y, 2.2, 3.4); }), sh = bootShin('brown', 'white', 'red'), ft = cloudBoot('brown', 'white'), sk = skirt('green', 'red', 21, 9.4, (g) => M.wave(g, 0.8, 4, 4.2, 0, 1));
  return { torso, bells, head, plume, knot, quiver, bow, ua, fa, th, sh, ft, sk };
});
export function ganning(S) {
  const e = G(), h = 1.08;
  return { S, bow: [31, 14.6], plates: [
    { bone: 'torso', def: e.quiver, at: [-9, 8], rot: -0.42 }, { bone: 'head', def: e.plume, at: [-6, -11], swing: 0.03, sc: h, lie: 1.1 }, { bone: 'head', def: e.knot, at: [-11, -3], swing: 0.06, sc: h },
    { bone: 'uaB', def: e.ua, back: 1 }, { bone: 'faB', def: e.fa, back: 1 }, { bone: 'thB', def: e.th, back: 1 }, { bone: 'shB', def: e.sh, back: 1 }, { bone: 'ftB', def: e.ft, back: 1 }, { bone: 'thB', def: e.sk, back: 1 },
    { bone: 'thF', def: e.th }, { bone: 'shF', def: e.sh }, { bone: 'ftF', def: e.ft }, { bone: 'thF', def: e.sk, hang: 0.3 },
    { bone: 'torso', def: e.torso }, { bone: 'torso', def: e.bells, at: [0, 35], hang: 1, swing: 0.12, jig: 1 },
    { bone: 'head', def: e.head, sc: h }, { bone: 'faF', def: e.bow, at: HAND, level: 0.8 }, { bone: 'uaF', def: e.ua }, { bone: 'faF', def: e.fa },
  ] };
}
