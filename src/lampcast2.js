// 燈影 cast, second half: the other five bosses re-cut on the same kit as src/lampcast.js.
//   luZhishen 魯智深 broad, bare-headed, prayer beads · yanQing 燕青 slim, 羅帽 with a flower, tattooed arms ·
//   qiongYing 瓊英 two pheasant plumes, 雲肩 · zhangFei 張飛 black painted face and bristling beard, drawn over his fists ·
//   wukong 孫大聖 鳳翅紫金冠, gold scale coat, tiger skirt, 金箍棒 · monkeyTail: the tail his disguises cannot hide
import { L, O, P, pc, all, X, M, SL, RV, TAU, nicks, face, pompom, ribbon, sleeve, hand, bracer, thigh, bootShin, cloudBoot, skirt, bell, ellipse, limb, band, deco, below, above } from './cuts.js';

const HAND = [0.8, 27.6];
const once = (f) => { let v; return () => (v ??= f()); };
const H = 1.08;                                   // head scale
const legs = (e, back) => ['th', 'sh', 'ft'].map((k) => ({ bone: k + (back ? 'B' : 'F'), def: e[k], ...(back ? { back: 1 } : {}) }));
const line = (p) => (g) => SL.curve(g, p);
const pole = (y0, y1, w, c, o = {}) => pc(c, band([{ x: 0, y: y0 }, { x: 0, y: y1 }], () => w), { rim: 1.6, ...o });
// a long tail feather: a barred band along a curve
export const pheasant = (pts, w, c, bar) => {
  const q = O(pts), n = q.length;
  return [pc(c, band(q, (t) => Math.max(0.35, w * Math.min(1, 0.5 + t * 4) * (1 - 0.86 * t * t))), { rim: 1.5, lines: [[1.5, (g) => {
    for (let i = 14; i < n * 0.86; i += 13) { const a = Math.atan2(q[i + 1].y - q[i - 1].y, q[i + 1].x - q[i - 1].x), r = w * (1 - 0.86 * (i / n) ** 2), c0 = Math.cos(a), s0 = Math.sin(a), at = (d, u) => [q[i].x + c0 * d - s0 * u, q[i].y + s0 * d + c0 * u]; g.moveTo(...at(-2.6, -r)); g.lineTo(...at(0.8, 0)); g.lineTo(...at(-2.6, r)); }
  }, bar]] })];
};

// ---------- 魯智深: shaved head with 戒疤, whiskers from ear to ear, 袈裟 off one tattooed shoulder, beads like plums ----------
const LU = once(() => {
  const OR = '#e06a16', body = L([[-13, -5], [-2, -9], [9, -7.6], [15, -1], [16.6, 11], [14.6, 26], [12, 45], [0, 47.6], [-13, 45], [-12.6, 30], [-15.4, 17], [-15.6, 4]]);
  const kasaya = L([[-13.6, -6, 1], [-6, -9.4], [-1, -8, 1], [5, 8], [15.6, 21, 1], [14.6, 30], [12.6, 46, 1], [0, 48.6], [-13.8, 46, 1], [-12.8, 30], [-16, 17], [-16.2, 3]]);
  const beads = []; for (let i = 0; i < 15; i++) { const a = -Math.PI * 0.42 + i * TAU / 15; beads.push(pc(i === 6 ? 'gold' : '#8a1c10', ellipse(2.6 + Math.cos(a) * 10.4, 8.4 + Math.sin(a) * 15.6, i === 6 ? 4 : 3.2, i === 6 ? 4 : 3.2, 0, 22), { rim: 1.3, holes: (g) => X.dot(g, 1.8 + Math.cos(a) * 10.4, 7.6 + Math.sin(a) * 15.6, 0.95) })); }
  const torso = P([
    pc('skin', body, { rim: 2.4, lines: [[1.1, line([[5, 21], [9, 23.4], [13, 21.6]])]], fills: [[(g) => X.flower(g, 9.4, 5.6, 5.2, 6), 'green'], [(g) => X.dot(g, 9.4, 5.6, 1.8), 'red']] }),
    pc(OR, kasaya, { rim: 2.3, slits: [[1.1, (g) => { for (const y of [6, 17]) { g.moveTo(-14, y); g.lineTo(-2 + y * 0.34, y); } g.moveTo(-6, -6); g.lineTo(-6.4, 27); g.moveTo(2, 18); g.lineTo(2, 27); }]], holes: (g) => { for (const [x, y] of [[-10.4, 11.6], [-10, 22.4], [-1.6, 11.6], [-2, 22.4], [8, 25]]) X.lozenge(g, x, y, 1.7, 2.6); } }),
    ...beads,
    pc('brown', L([[-14, 30.6, 1], [0, 32], [13.4, 30.6, 1], [13.6, 37.6, 1], [0, 39], [-14, 37.6, 1]]), { rim: 2, slits: [[1.1, (g) => { for (let x = -11; x < 12; x += 4.4) { g.moveTo(x, 37); g.lineTo(x + 2.6, 32.6); } }]] }),
  ]);
  const skull = L([[-9, 10], [-12, 1], [-11.4, -9], [-4, -16], [4.6, -14.6], [9, -8.6], [9.4, -4, 1], [13.8, 2.6, 1], [10.6, 4.4, 1], [12, 6, 1], [10.4, 7.2], [10.6, 11], [4, 14], [4, 20, 1], [-6.4, 20, 1], [-7, 12]]);
  const head = P([
    pc('skin', skull, { rim: 2.5, lines: [
      [2.9, (g) => { g.moveTo(1.6, -4.4); g.quadraticCurveTo(5.4, -8.6, 10.2, -4.8); }], [1.15, (g) => { g.moveTo(2.4, -0.4); g.quadraticCurveTo(6, -3.6, 10, -0.8); }],
      [0.9, (g) => { g.arc(-4.6, 0.6, 2.9, -2.4, 2.2); }], [0.8, (g) => { g.moveTo(-9, -6); g.quadraticCurveTo(-8, -10.6, -3.6, -12.8); }],
    ], fills: [[(g) => { g.ellipse(6.8, -0.7, 1.8, 1.5, 0, 0, TAU); for (const [x, y] of [[-5, -10.6], [-1, -12.4], [3, -11.8], [-2.4, -8.6], [1.6, -8.8]]) { g.moveTo(x + 0.95, y); g.arc(x, y, 0.95, 0, TAU); } }, 'ink']] }),
    pc('black', deco(L([[-7.4, 0, 1], [-4.4, 4], [1, 7], [6.4, 5, 1], [12.4, 6.4, 1], [12.6, 11], [9, 17], [1, 19.6], [-6, 15], [-8.8, 7]]), 'saw', 3.2, 2.2, (p) => (p.y > 8 || p.x < -5 ? 1 : 0)), { rim: 1.4, slits: [[0.9, (g) => { for (const [a, b, c, d] of [[-4, 8, -4.6, 13], [0, 10, -0.4, 16], [4.4, 10.4, 5, 16], [8.4, 9.8, 9.6, 13.6]]) { g.moveTo(a, b); g.lineTo(c, d); } }]], fills: [[(g) => g.ellipse(8.8, 7.8, 2.4, 1.1, -0.1, 0, TAU), 'red']] }),
  ]);
  const bare = P([pc('skin', limb(26, 9.4, 6.6, 9.4, 6.6, { bf: 1.4, bb: 1.4 }), { rim: 2.2, fills: [[(g) => X.flower(g, 0.4, 6, 5.6, 6), 'green'], [(g) => { X.dot(g, 0.4, 6, 2); X.lozenge(g, 0.4, 17.4, 2, 3.4); }, 'red']], lines: [[1.1, line([[-3, 13], [3, 14.6], [5, 21]]), 'green']] })], [[0, 0, RV]]);
  const slv = sleeve(OR, 'brown', (g) => { X.lozenge(g, -3, 8, 1.8, 2.8); X.lozenge(g, 4, 9, 1.8, 2.8); }, { n: 22, w: 1.22 });
  const wr = L([[-7.6, 8, 1], [7.6, 8, 1], [6.8, 21, 1], [-6.8, 21, 1]]);
  const fa = P([pc('skin', limb(25, 6.8, 5.4, 6.8, 5.4)), pc('brown', wr, { rim: 1.8, slits: [[1.1, (g) => { for (let y = 11; y < 20; y += 3.4) { g.moveTo(-5.4, y); g.lineTo(5.4, y + 1.2); } }]] }), hand(0.8, 27.8, 8.2)], [[0, 0, RV]]);
  const th = thigh('white', 10, (g) => { for (const y of [10, 20]) X.lozenge(g, 0.6, y, 2.4, 3.4); });
  const sh = P([pc('white', L([[-8, 0], [8, 0], [7.2, 14], [5.4, 29], [-5.4, 29], [-7.2, 14]]), { slits: [[1.2, (g) => { for (let y = 5; y < 27; y += 4.6) { g.moveTo(-5 + y * 0.06, y); g.lineTo(5 - y * 0.06, y + 1.6); } }]] })], [[0, 0, RV]]);
  const ft = cloudBoot('black', 'white'), sk = skirt(OR, 'brown', 25, 12.6, (g) => { X.lozenge(g, -4, 5, 2, 3); X.lozenge(g, 5, 5.4, 2, 3); }, false);
  // 禪杖: a crescent at one end, a spade at the other, rings on the neck
  const staff = P([pole(-52, 40, 2.7, 'brown', { lines: [[0.9, (g) => { for (let y = -44; y < 44; y += 9) { g.moveTo(-1.8, y); g.lineTo(1.8, y + 3); } }]] }),
    pc('iron', L([[-3, -50, 1], [-9, -55], [-15, -68, 1], [-6, -61], [0, -59.4], [6, -61], [15, -68, 1], [9, -55], [3, -50, 1]]), { rim: 2.2, holes: (g) => X.dot(g, 0, -55, 1.5) }),
    pc('iron', L([[-3.4, 36, 1], [3.4, 36, 1], [9, 41, 1], [9.4, 53], [0, 57], [-9.4, 53], [-9, 41, 1]]), { rim: 2.2, holes: (g) => { X.flower(g, 0, 47, 4.4, 5); } }), pc('gold', L([[-4.4, 31, 1], [4.4, 31, 1], [3.6, 39, 1], [-3.6, 39, 1]]), { rim: 1.5 }), pc('gold', L([[-3.6, -52, 1], [3.6, -52, 1], [4.4, -45, 1], [-4.4, -45, 1]]), { rim: 1.5 })]);
  return { torso, head, bare, slv, fa, th, sh, ft, sk, staff };
});
export function luZhishen(S) {
  const e = LU();
  return { S, plates: [
    { bone: 'torso', def: e.staff, at: [-8, 9], rot: 0.66, lie: -0.62 }, { bone: 'uaB', def: e.slv, back: 1 }, { bone: 'faB', def: e.fa, back: 1 }, ...legs(e, 1), { bone: 'thB', def: e.sk, back: 1 },
    ...legs(e), { bone: 'thF', def: e.sk, hang: 0.3 }, { bone: 'torso', def: e.torso }, { bone: 'head', def: e.head, sc: 1.1 }, { bone: 'uaF', def: e.bare }, { bone: 'faF', def: e.fa },
  ] };
}

// ---------- 燕青: slim, white 快衣 edged in black, both arms tattooed, 羅帽 with a big flower, two lanterns ----------
const YAN = once(() => {
  const T = L([[-8.6, -5], [0, -7.4], [6, -6.4], [10, -2], [10.4, 8], [7.4, 20], [5.8, 30], [8, 43], [0, 45], [-8, 43], [-6.4, 30], [-8.4, 18], [-9.6, 5]]);
  const torso = P([
    pc('white', T, { rim: 2.3, holes: (g) => { X.flower(g, -2.4, 15, 4.4, 5); } }),
    pc('black', L([[-1, -8, 1], [6, -7, 1], [10.6, -2], [10.6, 5, 1], [7, 5], [3, 16], [1.6, 28, 1], [-1.6, 28, 1], [0, 12], [2, 2]]), { rim: 1.4, lines: [[1.2, (g) => { for (const y of [8, 14, 20]) { g.moveTo(-3.6 + (20 - y) * 0.1, y); g.lineTo(6.6 - y * 0.1, y - 0.6); } }, 'white']] }),
    pc('red', L([[-7.6, 27.4, 1], [0, 28.2], [7.2, 27.4, 1], [8, 34, 1], [0, 35], [-8.2, 34, 1]]), { rim: 1.9, slits: [[1.1, (g) => { g.moveTo(-5.4, 31); g.lineTo(5.4, 31); }]] }),
  ]);
  const sash = P([ribbon([[0, 0], [-2, 9], [1, 18], [-3, 29]], 3, 'red'), ribbon([[-1, 0], [-7, 8], [-8, 18], [-13, 24]], 2.6, 'red', 0)]);
  const cap = L([[-11.4, 1, 1], [-12.6, -6], [-15.4, -13], [-11, -20], [-3, -20.6], [4, -15], [9.4, -8.4, 1], [2, -8.6], [-4, -4.6], [-6, 3, 1]]);
  const head = P([
    face({ brow: 1.6, tilt: 0.7, cheek: 'pink' }),
    pc('black', cap, { rim: 2, holes: (g) => { for (const [x, y] of [[-10.4, -11], [-5, -14.4], [-8, -5.6]]) X.flower(g, x, y, 3, 5); } }),
    pc('white', band(O([[-12.4, -2.4], [-5.4, -7.2], [2, -9.8], [9.4, -8.6]]), () => 1.8), { rim: 1.3 }),
    pc('red', deco(ellipse(-3, -8.4, 5.4, 5.4, 0, 60), 'scallop', 5.6, 2), { rim: 1.6, holes: (g) => X.petals(g, -3, -8.4, 2, 5.4, 6) }), pc('yellow', ellipse(-3, -8.4, 1.9, 1.9, 0, 16), { rim: 1 }),
    pc('black', L([[-6, 2], [-8, 5], [-6.4, 15, 1], [-4, 8]]), { rim: 0.8 }),
  ], [[0, 14.6, 1.7]]);
  const tails = P([ribbon([[0, 0], [-7, 5], [-9, 15], [-17, 23]], 2.2, 'black', 0), ribbon([[0, 0], [-10, 2], [-17, 9], [-26, 10]], 2.1, 'black', 0)]);
  // 花繡: vines and peonies let into the bare arm
  const vine = (y0, y1) => (g) => SL.curve(g, [[-2.6, y0], [2.8, y0 + (y1 - y0) * 0.33], [-2.6, y0 + (y1 - y0) * 0.66], [1.4, y1]]);
  const ua = P([pc('skin', limb(25, 6.4, 5, 6.4, 5, { bf: 0.8, bb: 0.8 }), { rim: 2, lines: [[1.4, vine(3, 24), 'green']], fills: [[(g) => { X.flower(g, 0.4, 7.6, 4.4, 5); X.flower(g, 0, 18.6, 3.4, 5); }, 'red']] }), pc('white', deco(L([[-7.4, -3], [0, -8], [7.6, -2.6], [7, 3, 1], [-7.2, 4, 1]]), 'scallop', 3.6, 1.2, below(1.6, 1)), { rim: 1.8 })], [[0, 0, RV]]);
  const fa = P([pc('skin', limb(25, 5, 4, 5, 4), { rim: 2, lines: [[1.4, vine(3, 17), 'green']], fills: [[(g) => X.flower(g, 0, 8.6, 3.6, 5), 'red']] }), hand(0.8, 27.4, 5.6), pc('black', L([[-5.6, 16.4, 1], [5.6, 16.4, 1], [5.2, 22.6, 1], [-5.2, 22.6, 1]]), { rim: 1.4, slits: [[1, (g) => { g.moveTo(-3.4, 19.6); g.lineTo(3.4, 19.6); }]] })], [[0, 0, RV]]);
  const th = thigh('white', 6.8, (g) => { for (const y of [9, 19]) X.lozenge(g, 0.3, y, 1.8, 3); }), sh = bootShin('black', 'white', 'red', (g) => { X.lozenge(g, 0, 13, 1.7, 3); X.lozenge(g, 0, 22, 1.4, 2.6); }), ft = cloudBoot('black', 'white');
  const sk = skirt('white', 'black', 17, 7, null, false);
  const LEN = 42.4;
  const rod = P([pole(-22, LEN - 2, 1.9, 'brown'), pc('gold', L([[-2.8, LEN - 6, 1], [2.8, LEN - 6, 1], [0, LEN + 3, 1]]), { rim: 1.4 }), pc('gold', ellipse(0, -22, 2.8, 2.8, 0, 14), { rim: 1.3 })]);
  const lan = (s) => { const b = L([[-4.6, 5, 1], [4.6, 5, 1], [9, 13], [7.6, 21], [4.6, 24, 1], [-4.6, 24, 1], [-7.6, 21], [-9, 13]].map(([x, y, c]) => [x * s, y * s, c])); return P([
    pole(-1, 5 * s, 0.8, 'ink', { rim: 0.6 }), pc('#f6c04a', b, { rim: 2, lines: [[1, (g) => { for (const k of [-0.5, 0.5]) { g.moveTo(k * 7 * s, 5.4 * s); g.quadraticCurveTo(k * 15 * s, 14 * s, k * 7 * s, 23.6 * s); } }, 'red']], holes: (g) => { X.flower(g, 0, 14.4 * s, 4 * s, 6); } }),
    pc('red', L([[-5.6, 3, 1], [5.6, 3, 1], [5.6, 6.4, 1], [-5.6, 6.4, 1]].map(([x, y, c]) => [x * s, y * s, c])), { rim: 1.4 }), pc('red', L([[-5.6, 22.6, 1], [5.6, 22.6, 1], [5.6, 25.6, 1], [-5.6, 25.6, 1]].map(([x, y, c]) => [x * s, y * s, c])), { rim: 1.4 }),
    pc('red', deco(L([[-1.6, 25, 1], [1.6, 25, 1], [2.8, 31, 1], [-2.8, 31, 1]].map(([x, y, c]) => [x * s, y * s, c])), 'tooth', 1.8, 1.4, below(26, 1)), { rim: 1.1 })]); };
  return { torso, sash, head, tails, ua, fa, th, sh, ft, sk, rod, lanB: lan(0.86) };
});
export function yanQing(S) {
  const e = YAN();
  return { S, plates: [
    { bone: 'head', def: e.tails, at: [-11, -4], swing: 0.06, sc: H, lie: 0.8 }, { bone: 'uaB', def: e.ua, back: 1 }, { bone: 'faB', def: e.lanB, at: [0.4, 26], hang: 1, swing: 0.08 }, { bone: 'faB', def: e.fa, back: 1 }, ...legs(e, 1), { bone: 'thB', def: e.sk, back: 1 },
    ...legs(e), { bone: 'thF', def: e.sk, hang: 0.3 }, { bone: 'torso', def: e.torso }, { bone: 'torso', def: e.sash, at: [-3, 32], hang: 1, swing: 0.06 }, { bone: 'head', def: e.head, sc: H },
    { bone: 'uaF', def: e.ua }, { bone: 'faF', def: e.rod, at: HAND, tip: 45 }, { bone: 'faF', def: e.fa },
  ] };
}

// ---------- 瓊英: 七星額子 with two long pheasant plumes, 雲肩, rose war skirt, a pouch of stones ----------
const QI = once(() => {
  const PK = '#d8246e', T = L([[-8.6, -5], [0, -7.4], [6, -6.6], [10, -2], [11, 7], [7.6, 19], [5.8, 28], [9, 43], [0, 45], [-9, 43], [-6.4, 28], [-8.4, 17], [-9.6, 5]]);
  const collar = deco(L([[-11, -3], [-4, -8.6], [4, -8.8], [11, -4], [13, 5], [7, 8, 1], [3.4, 14], [-2, 8.6, 1], [-8, 12], [-11.4, 5]]), 'scallop', 4.6, 1.3, below(2, 2));
  const torso = P([
    pc(PK, T, { rim: 2.3, holes: (g) => { X.flower(g, -1.6, 20, 4, 5); } }),
    pc('white', collar, { rim: 2, holes: (g) => { M.cloud(g, 6, 2, 2.5, 0, 1); M.cloud(g, -4.6, 3, 2.5, 0, -1); } }), pc('gold', L([[-4.4, -9.6, 1], [4.4, -9.8, 1], [6, -4.4, 1], [-5, -4.2, 1]]), { rim: 1.6 }),
    pc('gold', L([[-7.4, 26.4, 1], [0, 27.4], [7, 26.4, 1], [8.4, 33, 1], [0, 34], [-8.4, 33, 1]]), { rim: 1.9, holes: (g) => { for (const x of [-4.4, 0, 4.4]) X.dot(g, x, 30.2, 1.4); } }),
  ]);
  const head = P([
    face({ brow: 1.3, tilt: 0.7, cheek: 'pink' }),
    pc('black', L([[-12, 6, 1], [-13.4, -4], [-9, -11], [0, -12], [7, -8.6, 1], [1, -6.6], [-4, -2], [-5.4, 8, 1], [-8, 15, 1]]), { rim: 1.6, slits: [[1, line([[-10, 2], [-9, -5], [-3, -9]])]] }),
    pc('gold', deco(L([[-12, -5, 1], [-9, -12], [-3, -17], [3, -19.6], [8, -15], [9.8, -8, 1], [2, -9.6], [-5, -7]]), 'scallop', 5, 2, (p) => (p.y < -11 ? 1 : 0)), { rim: 2, holes: (g) => { X.lozenge(g, -6.4, -10.4, 1.5, 2.2); X.lozenge(g, -0.6, -12.6, 1.5, 2.4); X.lozenge(g, 5, -11.8, 1.5, 2.2); } }),
    pompom(-10.4, -13, 2.8, 'red'), pompom(-4, -19.6, 3, 'red'), pompom(3.6, -22.4, 3.4, 'red'), pompom(9.4, -16.4, 2.8, 'red'),
    pc('red', L([[-7, 3, 1], [-4, 3, 1], [-3.6, 13, 1], [-5.6, 16, 1], [-7.6, 13, 1]]), { rim: 1.2 }),
  ], [[0, 14.6, 1.7]]);
  const pl1 = P(pheasant([[0, 0], [-3, -14], [-11, -27], [-25, -34], [-40, -31], [-49, -21]], 2.9, 'yellow', 'brown')), pl2 = P(pheasant([[0, 0], [1, -15], [-3, -30], [-14, -42], [-29, -46], [-41, -41]], 2.9, 'yellow', 'brown'));
  const ua = sleeve(PK, 'gold', (g) => X.flower(g, 0.4, 5.4, 4.2, 5), { n: 19, w: 0.86 }), fa = bracer('white', PK, (g) => { X.lozenge(g, 0, 11, 1.7, 2.6); X.lozenge(g, 0, 17.4, 1.4, 2.2); }, 5.2);
  const th = thigh('white', 6.8, (g) => { for (const y of [9, 19]) X.lozenge(g, 0.3, y, 1.8, 3); }), sh = bootShin(PK, 'white', 'gold', (g) => { M.cloud(g, 0, 15, 2.6, 0, 1); }), ft = cloudBoot(PK, 'white');
  const sk = skirt(PK, 'white', 31, 10.4, (g) => { X.flower(g, 1, 8, 4.4, 6); }), mid = P([pc('white', L([[-4.4, 0, 1], [4.4, 0, 1], [6, 24], [0, 32, 1], [-6, 24]]), { rim: 1.9, holes: (g) => { M.cloud(g, 0, 11, 2.6, 0, 1); X.lozenge(g, 0, 21, 1.6, 2.6); } })]);
  const pouch = P([pc('green', L([[-5.4, 0, 1], [5.4, 0, 1], [7, 10], [0, 15.4], [-7, 10]]), { rim: 1.9, holes: (g) => X.flower(g, 0, 7.6, 3.6, 5) }), pc('gold', L([[-5.8, -1.6, 1], [5.8, -1.6, 1], [5.8, 2, 1], [-5.8, 2, 1]]), { rim: 1.3 })]);
  const stone = P([pc('iron', L([[-5, -1], [-2, -5.4], [4, -5], [6.4, 0], [3, 5], [-3.4, 4.6]]), { rim: 1.8, lines: [[0.9, (g) => { g.moveTo(-2, -2.6); g.lineTo(1, 0.4); g.lineTo(4, -1); }]] })]);
  return { torso, head, pl1, pl2, ua, fa, th, sh, ft, sk, mid, pouch, stone };
});
export function qiongYing(S) {
  const e = QI();
  return { S, plates: [
    { bone: 'head', def: e.pl2, at: [1, -14], swing: 0.03, sc: H, lie: 1.2 }, { bone: 'head', def: e.pl1, at: [-6, -11], swing: 0.04, sc: H, lie: 1 }, { bone: 'uaB', def: e.ua, back: 1 }, { bone: 'faB', def: e.fa, back: 1 }, ...legs(e, 1), { bone: 'thB', def: e.sk, back: 1 },
    ...legs(e), { bone: 'thF', def: e.sk, hang: 0.3 }, { bone: 'hip', def: e.mid, at: [1, -3], hang: 0.6, swing: 0.03 }, { bone: 'torso', def: e.torso }, { bone: 'torso', def: e.pouch, at: [-7, 33], hang: 1, swing: 0.07 },
    { bone: 'head', def: e.head, sc: H }, { bone: 'faF', def: e.stone, at: [2.4, 31] }, { bone: 'uaF', def: e.ua }, { bone: 'faF', def: e.fa },
  ] };
}

// ---------- 張飛: 黑花臉 with white butterfly eyes, 扎髯 standing out all round, black scale armour, 丈八蛇矛 on his back.
// His head lies over his fists: in guard the painted face and the beard are what you see. ----------
const ZH = once(() => {
  const T = L([[-12.6, -5], [-2, -8.6], [8, -7.4], [14, -2], [15.4, 10], [12.6, 24], [10.6, 32], [12.6, 45], [0, 47], [-12.6, 45], [-11, 32], [-13.6, 18], [-14.6, 4]]);
  const plate = deco(L([[-13.4, -3], [-2, -6], [8, -5], [14, 0], [14.8, 12], [11.6, 26], [-11.4, 27], [-13.8, 12]]), 'scallop', 5, 1.5, below(23, 2));
  const beast = [pc('gold', L([[-6.6, 26], [0, 24.4], [8.6, 26], [10.4, 33], [6, 40], [1, 41.6], [-4.4, 40], [-8.4, 33]]), { rim: 2, holes: (g) => { X.flower(g, 1, 32, 5.6, 6); } })];
  const torso = P([pc('red', T), pc('black', plate, { rim: 2, holes: (g) => X.scales(g, plate, 4.8, 1.2) }), pc('red', L([[-12, 28, 1], [12, 28, 1], [12.6, 37, 1], [-12.6, 37, 1]]), { rim: 1.8, holes: (g) => { X.dot(g, -9.4, 32.6, 1.5); } }), ...beast]);
  const skull = L([[-9, 9], [-11, 0], [-9, -9], [0, -12.6], [8, -10.4], [9.6, -4.4, 1], [13.4, 2.4, 1], [10.4, 4, 1], [11.6, 5.6], [10.4, 11], [4, 13], [4, 20, 1], [-6, 20, 1], [-7, 12]]);
  const tuft = []; for (const [a, l, w] of [[2.95, 15, 3.4], [2.62, 18, 3.8], [2.3, 20.6, 4], [1.98, 22, 4.2], [1.66, 22.6, 4.2], [1.34, 22.4, 4.2], [1.02, 21.6, 4], [0.7, 20.4, 3.6], [0.38, 18.6, 3.2], [0.1, 15.6, 2.6]]) { const ox = 3, oy = 7, c = Math.cos(a), s = Math.sin(a), q = (d, u) => [ox + c * d - s * u, oy + s * d + c * u]; tuft.push(pc('black', L([q(0, -w), q(l * 0.55, -w * 0.95), [...q(l, 0.6), 1], q(l * 0.55, w * 0.95), q(0, w)]), { rim: 1, slits: [[0.95, (g) => { g.moveTo(...q(l * 0.36, 0)); g.lineTo(...q(l * 0.74, 0.3)); }]] })); }
  const head = P([
    pc('black', skull, { rim: 2.2 }),
    // 蝴蝶臉: a long white wing sweeps from the nose past the eye to the temple, a leaf on the brow, a curl on the cheek
    pc('white', L([[8.8, 0.8, 1], [5.4, 1.4], [1, -0.6], [-5.6, -5.4, 1], [0.4, -4.6], [4.4, -5.6], [9.2, -3.4]]), { rim: 0.9, fills: [[(g) => { g.moveTo(-0.6, -2.6); g.quadraticCurveTo(4.4, -5.2, 9, -1.8); g.quadraticCurveTo(4.6, -0.2, -0.6, -2.6); }, 'ink'], [(g) => g.ellipse(5.2, -2.5, 1.1, 0.75, 0, 0, TAU), 'white']] }),
    pc('white', L([[2.6, -7.4, 1], [6.4, -9.8], [9, -6.6, 1], [5.6, -7.4]]), { rim: 0.8 }),
    pc('pink', L([[-5.4, -0.4, 1], [-1.4, 1.6], [4.4, 3.4], [7.6, 3, 1], [4.4, 5.8], [-1.6, 5], [-5, 3]]), { rim: 0.8 }),
    ...tuft, pc('black', L([[-6, 3, 1], [1, 6], [7, 5.2], [12.4, 5.4, 1], [13, 9.6], [8, 13], [0, 13], [-7, 10]]), { rim: 0, slits: [[0.95, (g) => { g.moveTo(0, 8.4); g.lineTo(5, 9.4); g.moveTo(7.4, 8.8); g.lineTo(11.2, 8); }]] }),
    pc('black', deco(L([[-7.4, 5, 1], [-14.6, 1], [-18, -7, 1], [-12.6, -5], [-14, -13, 1], [-7, -8], [-5, 0]]), 'saw', 4, 0.8), { rim: 1.2 }),
    pc('gold', L([[-12, -2, 1], [-12.6, -9], [-8, -15], [-2, -18], [1, -24, 1], [4, -17.6], [9, -13], [10.6, -8, 1], [2, -10], [-5, -7.4]]), { rim: 2, holes: (g) => { X.lozenge(g, 1, -15, 1.7, 3); X.dot(g, -7.6, -10, 1.5); } }),
    pompom(1, -25.4, 4, 'red'), pompom(-11.6, -14.4, 3.2, 'red'), pompom(10.4, -14.6, 3.2, 'red'),
  ]);
  const paul = deco(L([[-11.4, -2], [-4, -11.4], [6, -11.4], [13.4, -2], [12.4, 11, 1], [-11, 12, 1]]), 'scallop', 5, 1.7, below(9, 1.5));
  const ua = P([pc('red', deco(L([[-8.6, 2], [9.6, 2], [12.6, 21, 1], [-11.6, 22, 1]]), 'scallop', 4.4, 1.2, below(19, 2)), { holes: (g) => { X.lozenge(g, 0.6, 17, 1.8, 2.6); } }), pc('gold', paul, { rim: 2.2, holes: (g) => { M.cloud(g, 0.6, 1, 4.2, 0, 1); } })], [[0, 0, RV]]);
  const cf = L([[-8, 4], [8, 4], [7, 22], [-7, 22]]), fa = P([pc('red', limb(25, 6.4, 5.2, 6.4, 5.2)), hand(0.8, 28, 8.8), pc('black', deco(cf, 'saw', 3.4, 1.4, (p) => (p.y < 6 ? 1 : 0)), { rim: 2, holes: (g) => X.scales(g, cf, 4, 0.7) })], [[0, 0, RV]]);
  const th = thigh('red', 9.6, (g) => { for (const y of [9.6, 20]) X.lozenge(g, 0.4, y, 2.3, 3.4); }), sh = bootShin('black', 'red', 'gold'), ft = cloudBoot('black', 'white');
  const sk = skirt('black', 'gold', 27, 12, (g, s) => X.scales(g, s, 4.8, 1.8)), snake = O([[0, 50], [4.4, 57], [-4.4, 65], [4, 73], [-2, 80], [0, 88]]);
  const spear = P([pole(-58, 50, 2.5, 'brown', { lines: [[0.9, (g) => { for (let y = -50; y < 44; y += 9) { g.moveTo(-1.6, y); g.lineTo(1.6, y + 3); } }]] }), pc('iron', band(snake, (t) => 4 * (1 - t * 0.86)), { rim: 2 }), pc('red', deco(L([[-4, 40, 1], [4, 40, 1], [6.6, 51, 1], [-6.6, 51, 1]]), 'tooth', 2.4, 2, below(48, 1)), { rim: 1.5 }), pc('gold', L([[-3.4, -63, 1], [3.4, -63, 1], [3, -54, 1], [-3, -54, 1]]), { rim: 1.4 })]);
  return { torso, head, ua, fa, th, sh, ft, sk, spear };
});
export function zhangFei(S) {
  const e = ZH();
  return { S, plates: [
    { bone: 'torso', def: e.spear, at: [-8, 14], rot: 2.6, lie: 0.5 }, { bone: 'uaB', def: e.ua, back: 1 }, { bone: 'faB', def: e.fa, back: 1 }, ...legs(e, 1), { bone: 'thB', def: e.sk, back: 1 },
    ...legs(e), { bone: 'thF', def: e.sk, hang: 0.3 }, { bone: 'torso', def: e.torso }, { bone: 'uaF', def: e.ua }, { bone: 'faF', def: e.fa }, { bone: 'head', def: e.head, sc: 1.12 },
  ] };
}

// ---------- 孫大聖: 鳳翅紫金冠 and pheasant plumes, 金臉紅倒桃, 鎖子黃金甲, tiger skirt, 如意金箍棒 ----------
const FUR = '#a8541a', WK = once(() => {
  const T = L([[-10, -5], [-1, -7.4], [6, -6.6], [11.4, -2.4], [12.4, 8], [9, 20], [7.6, 30], [9.6, 43], [0, 45], [-9.6, 43], [-8.2, 30], [-10.2, 18], [-11.4, 5]]);
  const coat = deco(L([[-10.8, -4], [-1, -6.4], [5, -5.4], [11, 0], [11.8, 10], [8.4, 25], [-8.6, 26], [-10.8, 11]]), 'scallop', 4.6, 1.5, below(22, 2));
  const torso = P([pc('red', T), pc('gold', coat, { rim: 2.1, holes: (g) => X.scales(g, coat, 4.2, 1) }), pc('red', L([[-9.6, -8, 1], [7, -9, 1], [12, -3], [4, 1.4], [-4, 0.6], [-10.6, -1.6, 1]]), { rim: 1.8, slits: [[1.1, line([[-6, -3.6], [0, -2.6], [7, -4]])]] }), pc('blue', L([[-9, 26.6, 1], [0, 27.6], [8.6, 26.6, 1], [9.2, 33, 1], [0, 34], [-9.2, 33, 1]]), { rim: 1.8, holes: (g) => { for (const x of [-5, 0, 5]) X.lozenge(g, x, 30.2, 1.6, 2.1); } })]);
  const muzzle = L([[-8, 6], [-9.6, -1], [-7.4, -8.4], [-1, -11.4], [5.6, -9.6], [8, -5, 1], [8.8, -1.6], [10, 0.8], [15, 3], [15.6, 6, 1], [13.6, 7], [14, 9.4], [10, 12], [4.4, 12.4], [3.4, 19, 1], [-5, 19, 1], [-6.4, 10]]);
  const peach = L([[0.4, -7], [4.6, -9.6], [8.4, -5.4], [9.4, 0.4], [13.4, 3], [10, 5.6], [5.6, 5], [2.4, 1.6], [0, -2.6]]);
  const furS = deco(L([[-6, 12], [-11, 9], [-13.4, 1], [-11, -8], [-3, -12], [2, -9], [-2, -4], [-1, 3], [3, 8], [7, 12.4], [2, 16], [-3, 15]]), 'saw', 3.4, 2.2, (p) => (p.x < -7 || p.y > 11 ? 1 : 0));
  const head = P([
    pc('yellow', muzzle, { rim: 2.4 }), pc('red', peach, { rim: 1.2, lines: [[1.1, (g) => { g.moveTo(11.4, 2); g.lineTo(13, 3.2); }]] }), pc(FUR, furS, { rim: 1.6, slits: [[0.9, (g) => { g.moveTo(-10, 1); g.lineTo(-6, 2.4); g.moveTo(-8.6, 7); g.lineTo(-4.4, 6.6); g.moveTo(-1, 12.6); g.lineTo(0.6, 9.4); }]] }),
    pc('white', ellipse(5.4, -2.4, 3.6, 2.9, -0.15, 24), { rim: 1.1, fills: [[(g) => g.ellipse(6.2, -2.4, 1.6, 1.6, 0, 0, TAU), 'ink']] }), pc('ink', L([[8.6, 7.4, 1], [14, 6.8, 1], [12, 8.8]]), { rim: 0.6 }),
    pc('#7a2a8a', L([[-12, -3, 1], [-11.4, -11], [-5, -17], [2, -18], [7.6, -13], [9.4, -8, 1], [1, -8.6], [-5.6, -5]]), { rim: 2, holes: (g) => X.flower(g, -1.4, -12.6, 3.4, 6) }),
    pc('gold', band(O([[-12.4, -3.4], [-4.4, -8.6], [2, -10.4], [9.8, -8.4]]), () => 2), { rim: 1.5 }), pompom(9.6, -11.6, 3.2, 'red'), pompom(-1, -20.4, 3.6, 'red'),
  ], [[0, 14.6, 1.7]]);
  // 鳳翅: three gold feathers sweeping back and up from the temple
  const fea = (a, l, w) => { const c = Math.cos(a), s = Math.sin(a), q = (d, u) => [c * d - s * u, s * d + c * u]; return pc('gold', L([q(0, -w * 0.7), q(l * 0.55, -w), [...q(l, -w * 0.9), 1], q(l * 0.8, w * 0.6), q(l * 0.4, w), q(0, w * 0.7)]), { rim: 1.6, slits: [[1, (g) => { g.moveTo(...q(l * 0.34, 0)); g.lineTo(...q(l * 0.74, -w * 0.3)); }]] }); };
  const wing = P([fea(3.5, 19, 3.6), fea(3.82, 23, 3.8), fea(4.14, 25, 3.8), pc('red', ellipse(0, 0, 3.6, 3.6, 0, 18), { rim: 1.5, holes: (g) => X.dot(g, 0, 0, 1.2) })]);
  const pl1 = P(pheasant([[0, 0], [-6, -14], [-17, -24], [-31, -26], [-45, -18], [-50, -8]], 2.7, '#f8dc94', 'black')), pl2 = P(pheasant([[0, 0], [-2, -17], [-10, -31], [-25, -38], [-41, -35]], 2.7, '#f8dc94', 'black'));
  const capeS = deco(L([[-3, -7], [5, -5], [0, 12], [-7, 32], [-13, 47], [-31, 49, 1], [-27, 29], [-18, 7], [-9, -5]]), 'scallop', 6, 2, (p) => (p.x < -9 && p.y > 8 ? 1 : 0));
  const cape = P([pc('red', capeS, { rim: 2.4, holes: (g) => { M.cloud(g, -18, 37, 4, 0, -1); M.cloud(g, -13, 20, 3.2, 0, 1); } })]);
  const tiger = (n, w) => { const s = deco(L([[-8, -7], [7, -7.4], [w, 9], [w + 2.6, n, 1], [1, n + 2.4], [-w + 1.4, n, 1], [-w + 0.6, 9]]), 'tooth', 3.4, 2.2, below(n - 3, 2)); return P([pc('#f0941a', s, { rim: 2.2, fills: [[(g) => { for (const [x, y, d] of [[-7, -1, 1], [7.4, 2, -1], [-7.6, 7, 1], [8.4, 10, -1], [-7.6, 15, 1], [9.4, 18, -1]]) { if (y > n - 4) continue; g.moveTo(x - d * 1.4, y - 1.6); g.quadraticCurveTo(x + d * 4, y - 1.4, x + d * 7.6, y + 1.8); g.quadraticCurveTo(x + d * 3, y + 1.6, x - d * 1.4, y + 2.2); } }, 'ink']] })]); };
  const ua = P([pc(FUR, limb(25, 6, 5, 6, 5)), pc('red', deco(L([[-7.6, 1], [8, 1], [9.6, 16, 1], [-9, 17, 1]]), 'saw', 3.6, 1.6, below(14, 1)), { rim: 1.8 }), pc('gold', deco(L([[-8.6, -2], [-2, -9.4], [5, -9], [10, -2], [9.4, 8, 1], [-8.8, 9, 1]]), 'scallop', 4.2, 1.5, below(6, 1.5)), { rim: 2, holes: (g) => M.cloud(g, 0.4, 0, 3.2, 0, 1) })], [[0, 0, RV]]);
  const fa = bracer('red', FUR, (g) => { X.lozenge(g, 0, 11, 1.9, 2.8); X.lozenge(g, 0, 18, 1.5, 2.2); }, 6.4), th = thigh('white', 7.6, (g) => { for (const y of [10, 20]) M.cloud(g, 0, y, 2.2, 0, 1); }), sh = bootShin('black', 'white', 'gold'), ft = cloudBoot('black', 'gold');
  fa.pieces[1].col = FUR; delete fa.pieces[1].c;
  const cuff = (y, n) => pc('gold', L([[-4.4, y, 1], [4.4, y, 1], [4.4, y + n, 1], [-4.4, y + n, 1]]), { rim: 1.7, holes: (g) => { for (let k = 5; k < n - 2; k += 7) X.lozenge(g, 0, y + k, 1.4, 2.4); } });
  const staff = P([pole(-18, 98, 3.1, 'red', { rim: 1.8, lines: [[1, (g) => { for (let y = 20; y < 92; y += 12) { g.moveTo(-2, y); g.lineTo(2, y + 4); } }, 'gold']] }), cuff(-24, 14), cuff(90, 20)]);
  return { torso, head, wing, pl1, pl2, cape, tiger1: tiger(20, 9.6), tiger2: tiger(16, 8), ua, fa, th, sh, ft, staff };
});
export const monkeyTail = once(() => { const q = O([[2, -1], [-8, 5], [-17, 2], [-22, -9], [-18, -20], [-25, -29], [-33, -25], [-31, -18]]); return P([pc(FUR, deco(band(q, (t) => 3.3 - t * 0.7), 'saw', 3.6, 1.1), { rim: 1.6, slits: [[0.9, (g) => { for (let i = 10; i < q.length - 12; i += 14) { g.moveTo(q[i].x, q[i].y); g.lineTo(q[i + 6].x, q[i + 6].y); } }]] })]); });
export function wukong(S) {
  const e = WK();
  return { S, plates: [
    { bone: 'torso', def: monkeyTail(), at: [-7, 40], swing: 0.06, lie: 1.3 }, { bone: 'torso', def: e.cape, at: [-3, 0], hang: 0.5, swing: 0.03, lie: 0 },
    { bone: 'head', def: e.pl2, at: [-2, -15], swing: 0.03, sc: H, lie: 1.2 }, { bone: 'head', def: e.pl1, at: [-6, -13], swing: 0.04, sc: H, lie: 1 },
    { bone: 'uaB', def: e.ua, back: 1 }, { bone: 'faB', def: e.fa, back: 1 }, ...legs(e, 1), { bone: 'thB', def: e.tiger1, back: 1 }, ...legs(e), { bone: 'thF', def: e.tiger1, hang: 0.2 }, { bone: 'hip', def: e.tiger2, at: [1, 0] },
    { bone: 'torso', def: e.torso }, { bone: 'head', def: e.wing, at: [-8, -8], swing: 0.02, sc: H, lie: 1 }, { bone: 'head', def: e.head, sc: H },
    { bone: 'faF', def: e.staff, at: HAND, rot: 0.3, tip: 116, lie: 2.2 }, { bone: 'uaF', def: e.ua }, { bone: 'faF', def: e.fa },
  ] };
}
void all; void nicks; void bell; void above;
