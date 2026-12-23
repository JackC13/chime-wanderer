// 小兵 of the 連續闖關 road, re-cut for the lamp-lit look on the same kit as the bosses (src/cuts.js). Each one is a torso
// cut, a head-dress, a leg cut and what they carry; no two share a head, a weapon or a pair of dyes, and none wears the
// player's indigo. Baked by src/bosspuppet.js (look.puppet = 'm_<key>'); numbers live in CONFIG.minions.
import { L, O, P, pc, X, M, SL, RV, TAU, face, pompom, ribbon, sleeve, hand, bracer, thigh, bootShin, cloudBoot, skirt, ellipse, limb, band, deco, below, behind } from './cuts.js';

const HAND = [0.8, 27.6], STEEL = '#8f9890';     // unblued iron: nothing on this road may read as the player's indigo
const sl = (w, ...segs) => [[w, (g) => { for (const [a, b, c, d] of segs) { g.moveTo(a, b); g.lineTo(c, d); } }]];
const pole = (y0, y1, w, c, o = {}) => pc(c, band([{ x: 0, y: y0 }, { x: 0, y: y1 }], () => w), { rim: 1.5, ...o });
const wraps = (y0, y1, step, w) => [[0.9, (g) => { for (let y = y0; y < y1; y += step) { g.moveTo(-w, y); g.lineTo(w, y + 2.6); } }]];

// ---------- bodies ----------
const TORSO = [[-9.4, -5], [-1, -7.8], [6, -6.8], [11, -2.4], [11.6, 8], [8.6, 20], [7.2, 30], [9.2, 43], [0, 45], [-9.2, 43], [-7.8, 30], [-9.6, 18], [-10.8, 5]];
const body = (w) => L(TORSO.map(([x, y]) => [x * w, y]));
const belt = (w, c, y = 28) => pc(c, L([[-8.6 * w, y, 1], [0, y + 1], [8.2 * w, y, 1], [8.8 * w, y + 6.4, 1], [0, y + 7.6], [-8.8 * w, y + 6.4, 1]]), { rim: 1.8 });
const TOP = {
  // short jacket, crossed collar
  jacket: (w, a, b, pat) => [pc(a, body(w), { rim: 2.2, holes: pat }), pc(b, L([[-5, -8.6, 1], [2, -8.8, 1], [8 * w, 5], [9.4 * w, 15, 1], [5, 14.6], [1, 5]]), { rim: 1.6 })],
  // open vest over a bare chest
  vest: (w, a, b, pat) => [pc('skin', body(w), { rim: 2.2, lines: [[1, (g) => { SL.curve(g, [[2, 8], [6 * w, 10.6], [9.6 * w, 8]]); SL.curve(g, [[3, 18], [6 * w, 20], [8 * w, 18.4]]); }]] }),
    pc(a, deco(L([[-9.8 * w, -6, 1], [-1, -8.4, 1], [1, 4], [-1, 18], [-2.6, 32, 1], [-8.8 * w, 32, 1], [-10 * w, 18], [-11.4 * w, 4]]), 'saw', 3.2, 0.9, (p) => (p.x > -3 ? 1 : 0)), { rim: 2, holes: pat })],
  // scale coat
  coat: (w, a, b) => { const s = deco(L([[-10.4 * w, -4], [-1, -7], [6, -6], [11.4 * w, -1], [11.8 * w, 11], [8.8 * w, 26], [-9 * w, 27], [-10.8 * w, 11]]), 'scallop', 4.6, 1.5, below(23, 2)); return [pc(b, body(w)), pc(a, s, { rim: 2.1, holes: (g) => X.scales(g, s, 4.5, 1.1) })]; },
  // long gown, a round badge on the chest
  gown: (w, a, b) => [pc(a, body(w), { rim: 2.2 }), pc(b, ellipse(2, 10, 7, 7, 0, 36), { rim: 1.8, holes: (g) => X.petals(g, 2, 10, 2, 5.4, 6) })],
};
const bare = (w = 1) => P([pc('skin', limb(25, 6.6 * w, 5.2 * w, 6.6 * w, 5.2 * w, { bf: 1.2, bb: 1.2 }), { rim: 2 })], [[0, 0, RV]]);
const fore = (w, c, hs) => P([pc('skin', limb(25, 5.4 * w, 4.3 * w, 5.4 * w, 4.3 * w), { rim: 1.9 }), hand(0.8, 27.6, hs), pc(c, L([[-6 * w, 12, 1], [6 * w, 12, 1], [5.4 * w, 21.4, 1], [-5.4 * w, 21.4, 1]]), { rim: 1.6, slits: sl(1, [-3.6, 15, 3.6, 15.8], [-3.6, 18.4, 3.6, 19]) })], [[0, 0, RV]]);
// bare calf with wrapped cloth, straw sandal
const wrapShin = (c, w = 1) => P([pc(c, L([[-7 * w, 0], [7 * w, 0], [6.4 * w, 14], [5 * w, 29], [-5 * w, 29], [-6.4 * w, 14]]), { slits: [[1.1, (g) => { for (let y = 7; y < 27; y += 5) { g.moveTo(-4 * w, y); g.lineTo(4 * w, y + 1.8); } }]] })], [[0, 0, RV]]);
const sandal = (c = 'yellow') => P([pc('skin', L([[-5, -8, 1], [4, -8, 1], [5, -3], [12, -1], [13, 2.4, 1], [-5.4, 2.4, 1]]), { rim: 1.7 }), pc(c, L([[-6.4, 1.4, 1], [13.6, 1.4, 1], [12.6, 5.6, 1], [-5.6, 5.6, 1]]), { rim: 1.4 }), pc(c, band(O([[2, -5], [6, -3], [8, 2]]), () => 1.2), { rim: 0.8 })]);
const pants = (c, w, lz = 1) => thigh(c, w, lz ? (g) => { for (const y of [9.4, 19.4]) X.lozenge(g, 0.3, y, 1.9, 3); } : null);

// ---------- heads ----------
const WHISK = (n, y) => (g) => { for (let i = 0; i < n; i++) { g.moveTo(-1 + i * 2.2, 10.6); g.lineTo(-2.2 + i * 2.6, y - Math.abs(i - n / 2)); } };
const beard = (l, c = 'black') => pc(c, deco(L([[-7, 1, 1], [-4, 5], [2, 7.4], [7, 5.4, 1], [12, 6.4, 1], [12, 10], [7, 10 + l], [1, 11 + l], [-6, 8 + l * 0.5]]), 'saw', 3.2, 2, (p) => (p.y > 8 ? 1 : 0)), { rim: 1.3, slits: sl(0.9, [-2, 8.6, -2.6, 8 + l * 0.8], [2.6, 9.4, 2.6, 8.6 + l], [7, 9, 7.8, 7 + l]) });
const hair = pc('black', L([[-10, 7, 1], [-12, -1], [-10, -10], [-2, -13.4], [7, -10.6, 1], [2, -8], [-3, -4], [-5, 6, 1]]), { rim: 1.7 });
const tan = (o) => { const f = face(o); delete f.c; return { ...f, col: '#e8a468' }; };       // weathered skin, so the 丑 block shows
const tofu = pc('white', L([[2.4, -5.4, 1], [8.8, -5.6, 1], [12.2, 2.2, 1], [10, 3.4], [4.6, 4, 1]]), { rim: 0.5, fills: [[(g) => { g.moveTo(3.4, -1.4); g.quadraticCurveTo(6.4, -4, 9.6, -1.4); g.quadraticCurveTo(6.4, -0.4, 3.4, -1.4); }, 'ink']], lines: [[1.4, (g) => { g.moveTo(3.4, -4.6); g.lineTo(6, -6.4); g.lineTo(9, -4.4); }]] });   // 丑: the white block over the nose
const HEAD = {
  // 潑皮: 丑 face, shaved but for one stiff braid standing straight up
  popi: () => [tan({ brow: 0.1, cheek: 'red' }), tofu, pc('black', L([[-9, 4, 1], [-10.6, -3], [-7, -10], [0, -12.6], [5.6, -10.8, 1], [0, -8], [-4, -3], [-5, 4, 1]]), { rim: 1.6 }), pc('black', deco(L([[-5, -11, 1], [-6, -18], [-10, -27, 1], [-2, -22], [1, -12, 1]]), 'saw', 3.4, 1.2), { rim: 1.4 }), pc('green', L([[-6.4, -12, 1], [1.6, -13.4, 1], [2, -17, 1], [-6.8, -15.6, 1]]), { rim: 1.4 })],
  // 嘍囉: red head-cloth, knot in front, long tails
  louluo: () => [ribbon([[-10, -4], [-17, -1], [-22, 6], [-30, 7]], 2.6, 'red'), ribbon([[-10, -4], [-15, 5], [-22, 12]], 2.3, 'red', 0), face({ brow: 2.6, tilt: 0.6 }), beard(5), pc('red', L([[-11.6, 2, 1], [-12.6, -6], [-7, -13.6], [2, -14.8], [9.8, -8.6, 1], [2, -8], [-4, -3.4], [-6, 4, 1]]), { rim: 2, holes: (g) => X.flower(g, -4.6, -9, 3.8, 5) }), pc('red', deco(L([[7, -10], [9, -18], [15, -19, 1], [14, -12], [17, -7, 1], [10, -6.6]]), 'wave', 4, 0.4), { rim: 1.5 })],
  // 莊客: white towel tied round the head, two short ends up
  zhuangke: () => [face({ brow: 1.6 }), hair, pc('white', L([[-13, -1, 1], [-12.6, -8], [-6, -13.6], [3, -14.4], [10.4, -8, 1], [10, -5, 1], [2, -8.6], [-6, -5], [-11, 1, 1]]), { rim: 2, slits: sl(1, [-9, -5, -4, -9.6], [-1, -10.6, 5, -10.4]) }), pc('white', L([[-11, -5, 1], [-20, -12, 1], [-17, -5], [-21, 0, 1], [-11, -1, 1]]), { rim: 1.6 })],
  // 衙役 紅黑帽: a tall felt cone leaning back, red band, red tuft at the tip
  yayi: () => [pc('red', deco(L([[-19, -34, 1], [-26, -33], [-31, -26], [-31, -17, 1], [-26, -22], [-20, -27]]), 'tooth', 2.8, 1.6), { rim: 1.4 }), face({ brow: 2.2, tilt: 0.5, beard: WHISK(4, 15) }), pc('black', L([[-12, 2, 1], [-13.4, -8], [-18, -24], [-21, -36, 1], [-14, -33], [-3, -21], [5, -13], [10.4, -8, 1], [2, -8.4], [-5, -4], [-6, 3, 1]]), { rim: 2.1, holes: (g) => { X.lozenge(g, -12.6, -23, 1.7, 3.6); X.lozenge(g, -6, -14, 2, 3); } }), pc('red', band(O([[-13, -5], [-4, -9.6], [10, -9.4]]), () => 2.2), { rim: 1.4 })],
  // 更夫: 丑 face, a soft felt cap flopping back, thin moustache
  gengfu: () => [tan({ brow: 0.1, cheek: 'red' }), tofu, pc('ink', band(O([[6, 6], [11, 5.4], [15, 9]]), (t) => 1.1 - t * 0.6), { rim: 0.6 }), pc('brown', L([[9.6, -8, 1], [7, -15], [-1, -19], [-11, -19], [-20, -14], [-24, -4, 1], [-17, -8], [-11, -5], [-8, 1, 1], [-3, -5], [2, -8]]), { rim: 2, holes: (g) => { X.flower(g, -5, -12.6, 4, 5); } }), pc('black', band(O([[-12.4, -1], [-6, -6.8], [2, -10], [10.4, -9]]), () => 2.2), { rim: 1.4 })],
  // 艄公: a wide conical straw hat, white beard
  shaogong: () => [face({ brow: 2 }), beard(13, 'white'), pc('yellow', deco(L([[-25, -1, 1], [-10, -13], [-1, -21], [2, -21], [11, -13], [25, -4, 1], [1, -7.4]]), 'saw', 4, 1, (p) => (p.y > -9 ? 1 : 0)), { rim: 2.1, slits: sl(1, [-3, -17, -14, -6.4], [-0.6, -17, -5, -9], [1.4, -17, 5, -9.4], [3.6, -17, 14.6, -7.6]) })],
  // 彈弓手: a cap of spotted cat-skin, ears up, a tail down the back
  dangong: () => [pc('#e08a1c', deco(band(O([[-9, -4], [-16, 2], [-18, 12], [-15, 22]]), (t) => 3.4 - t * 0.6), 'saw', 3.6, 1), { rim: 1.5, lines: [[2, (g) => { for (const [x, y] of [[-16.6, 4], [-17.6, 10], [-16.6, 16]]) { g.moveTo(x - 2, y); g.lineTo(x + 2, y + 0.6); } }]] }), face({ brow: 1.5, tilt: 0.4 }), pc('#e08a1c', L([[-11, 6, 1], [-13, -4], [-11, -12], [-13, -22, 1], [-6, -16.4], [1, -17], [6, -22.4, 1], [7.4, -13], [10.6, -7, 1], [2, -8], [-4, -3.6], [-5, 6, 1]]), { rim: 2, fills: [[(g) => { for (const [x, y] of [[-8.6, -8], [-3, -12.6], [3, -12], [-9, -1]]) { g.moveTo(x + 1.6, y); g.arc(x, y, 1.6, 0, TAU); } }, 'ink']] })],
  // 槍兵: pointed iron helmet, tall red horse-hair tassel
  qiangbing: () => [pc('red', deco(L([[-1, -22, 1], [-4, -30], [-13, -36], [-20, -30], [-22, -20, 1], [-15, -25], [-6, -20]]), 'tooth', 3, 1.8), { rim: 1.6 }), face({ brow: 2.1, tilt: 0.6 }), pc(STEEL, L([[-13, 9, 1], [-13, -6], [-7, -14], [-2, -24, 1], [3, -14.6], [9, -9], [10.6, -5, 1], [2, -7.4], [-4, -3], [-6.4, 9, 1]]), { rim: 2.1, holes: (g) => { X.lozenge(g, -1.8, -12.4, 1.8, 3.2); }, slits: sl(1.1, [-10.4, 1, -7.4, 0.4], [-10.6, 5, -7.8, 4.6]) })],
  // 女兵 雙環髻: two loops swept back of hair, flowers, no hat
  nvbing: () => [...[[-12.4, -13, -1.15], [-6.4, -17.4, -0.62]].map(([x, y, r]) => pc('black', ellipse(x, y, 4.6, 7.6, r, 40), { rim: 1.7, holes: (g) => g.ellipse(x, y - 0.6, 1.7, 4.6, r, 0, TAU) })), face({ brow: 1.2, tilt: 0.5, cheek: 'pink' }), pc('black', L([[-9, 13, 1], [-12.4, 2], [-11, -9], [-3, -13], [6.8, -10.4, 1], [2, -7], [-4, -3], [-5, 9, 1]]), { rim: 1.7 }), pc('pink', band(O([[-12, -4], [-5, -9.4], [7.4, -9.6]]), () => 1.7), { rim: 1.2 }), pompom(-3, -12.4, 3.4, 'pink')],
  // 石工: cropped hair, sweat-band, heavy jaw stubble
  shigong: () => [face({ brow: 2.8, tilt: 0.3 }), pc('black', deco(L([[-9, 7, 1], [-11.6, -1], [-10, -9.6], [-3, -13.4], [6, -12.4], [8.4, -8, 1], [0, -7], [-4, -2], [-5, 6, 1]]), 'saw', 3, 1.8, behind(2, 3)), { rim: 1.5 }), beard(2.4), pc('white', band(O([[-13, -3], [-5, -8.4], [2, -10.4], [9.8, -8.6]]), () => 2.1), { rim: 1.5 }), pc('white', L([[-12, -4, 1], [-19, -5, 1], [-17, 1], [-20, 7, 1], [-12, 0, 1]]), { rim: 1.4 })],
  // 黃巾力士: a great knotted yellow turban, full black beard
  huangjin: () => [ribbon([[-11, -8], [-19, -8], [-25, -2], [-34, -3]], 3.2, 'yellow'), ribbon([[-11, -8], [-18, 0], [-24, 9]], 2.8, 'yellow', 0), face({ brow: 3 }), beard(8), pc('yellow', L([[-13.6, 0, 1], [-15.4, -9], [-11, -18], [-1, -22], [8, -18.6], [12, -10], [10.6, -6, 1], [2, -7.6], [-5, -3], [-8, 2, 1]]), { rim: 2.2, slits: [[1.2, (g) => { SL.curve(g, [[-11, -4], [-6, -11], [7, -11.6]]); SL.curve(g, [[-11.4, -10], [-5, -16.6], [6, -16]]); }]] }), pc('red', ellipse(6, -14, 3.6, 3.6, 0, 20), { rim: 1.5, holes: (g) => X.dot(g, 6, -14, 1.2) })],
  // 曹兵: a round helmet with a deep neck guard, gold knob, black horse-hair falling behind, 白臉
  caobing: () => [pc('black', deco(L([[-3, -20, 1], [-10, -23], [-19, -19], [-24, -8], [-24, 4, 1], [-18, -5], [-10, -14]]), 'tooth', 3, 1.6), { rim: 1.4 }), { ...face({ brow: 2.6, tilt: 1.1 }), c: 'white' }, pc('#6a2a86', L([[-17, 10, 1], [-14.6, -2], [-12.6, -11], [-5, -18], [4, -17], [9, -11], [10.8, -6, 1], [2, -7.6], [-5, -3], [-8, 9, 1]]), { rim: 2.1, slits: sl(1.1, [-13.4, 5, -9.4, 4.4], [-12.8, 0.4, -8, -0.6]), holes: (g) => X.lozenge(g, -2, -12, 2.2, 2.6) }), pc('gold', band(O([[-13, -4], [-5, -9], [2, -10.6], [10.6, -8]]), () => 1.7), { rim: 1.3 }), pc('gold', ellipse(-1.4, -19.4, 3.2, 3.2, 0, 18), { rim: 1.5 })],
};

// ---------- what they carry: hand frame, the shaft runs on along the forearm ----------
const PROP = {
  club: () => [pc('brown', L([[-1.8, -10, 1], [1.8, -10, 1], [3, 8], [6.4, 22], [6.4, 33], [0, 38], [-6.4, 33], [-6.4, 22], [-3, 8]]), { rim: 1.9, holes: (g) => { for (const [x, y] of [[-2.4, 20], [2.4, 24.6], [-2.4, 29.4]]) X.dot(g, x, y, 1.4); } })],
  rake: () => [pole(-34, 44, 1.9, 'brown'), pc('iron', L([[-14, 40, 1], [14, 40, 1], [14, 45, 1], [-14, 45, 1]]), { rim: 1.7 }), ...[-12, -6, 0, 6, 12].map((x) => pc('iron', L([[x - 1.8, 44, 1], [x + 1.8, 44, 1], [x + 0.2, 54, 1]]), { rim: 1.3 }))],
  firewater: () => [pole(-40, 4, 2.6, 'black'), pole(4, 43, 2.6, 'red', { lines: wraps(10, 38, 8, 1.7) }), pc('gold', L([[-3.6, 1, 1], [3.6, 1, 1], [3.6, 6, 1], [-3.6, 6, 1]]), { rim: 1.3 })],
  oar: () => [pole(-36, 30, 2.1, 'brown'), pc('brown', L([[-2.4, 24], [2.4, 24], [7.4, 34], [7.4, 56, 1], [-7.4, 56, 1], [-7.4, 34]]), { rim: 2, slits: sl(1.2, [-3, 35, -3, 51], [3, 35, 3, 51]) })],
  spear: () => [pole(-44, 34, 1.9, 'brown', { lines: wraps(-38, 26, 10, 1.3) }), pc('red', deco(L([[-3, 26, 1], [3, 26, 1], [7, 38, 1], [-7, 38, 1]]), 'tooth', 2.6, 2.2, below(35, 1)), { rim: 1.5 }), pc('iron', L([[-2, 32, 1], [2, 32, 1], [5.4, 39], [0, 52, 1], [-5.4, 39]]), { rim: 1.8 })],
  lanternPole: () => [pole(-26, 28, 1.7, 'brown'), pc('gold', L([[-2.6, 25, 1], [2.6, 25, 1], [0, 33, 1]]), { rim: 1.3 })],
  sabre: () => [pc('gold', ellipse(0, -8, 3, 3, 0, 18), { rim: 1.4, holes: (g) => X.dot(g, 0, -8, 1.1) }), pole(-6, 5, 1.7, 'brown'), pc('gold', L([[-5, 3.6, 1], [5, 3.6, 1], [5, 7, 1], [-5, 7, 1]]), { rim: 1.3 }), pc('iron', L([[-2, 6, 1], [2.6, 6, 1], [5.4, 18], [6.6, 29], [1.6, 39, 1], [-1.4, 30], [-1.6, 18]]), { rim: 1.8, slits: sl(0.9, [0.6, 11, 1.8, 26]) })],
  hammer: () => [pole(-16, 32, 2.3, 'brown', { lines: wraps(-10, 24, 9, 1.6) }), pc('iron', L([[-14, 26, 1], [-9, 24], [9, 24], [14, 26, 1], [14, 41, 1], [9, 43], [-9, 43], [-14, 41, 1]]), { rim: 2.3, slits: sl(1.2, [-9.6, 27.6, -9.6, 39.6], [9.6, 27.6, 9.6, 39.6]), holes: (g) => X.lozenge(g, 0, 33.6, 3, 3.4) })],
  sling: () => [pole(-6, 6, 2.2, 'brown'), pc('brown', band(O([[-10, 22], [-8, 12], [0, 6.6], [8, 12], [10, 22]]), () => 2.2), { rim: 1.6 }), pc('white', band(O([[-9.6, 21], [0, 15], [9.6, 21]]), () => 0.9), { rim: 0.9 }), pc('iron', ellipse(0, 14.6, 2.6, 2.6, 0, 16), { rim: 1.4 })],
};
const lantern = () => P([pole(-1, 5, 0.8, 'ink', { rim: 0.6 }), pc('red', L([[-3.6, 4, 1], [3.6, 4, 1], [7.4, 11], [6.4, 18], [3.6, 21, 1], [-3.6, 21, 1], [-6.4, 18], [-7.4, 11]]), { rim: 1.8, holes: (g) => { for (const x of [-3.6, 0, 3.6]) X.lozenge(g, x, 12.4, 1.1, 4.4); } }), pc('gold', L([[-4.6, 2.4, 1], [4.6, 2.4, 1], [4.6, 5.4, 1], [-4.6, 5.4, 1]]), { rim: 1.2 }), pc('gold', L([[-4.6, 19.6, 1], [4.6, 19.6, 1], [4.6, 22.4, 1], [-4.6, 22.4, 1]]), { rim: 1.2 })]);
// 虎頭牌: a round shield with a tiger's face
const shield = () => P([pc('gold', deco(ellipse(0, 0, 18, 18, 0, 90), 'scallop', 5.6, 1.4), { rim: 2.4 }), pc('#6a2a86', ellipse(0, 0, 14.4, 14.4, 0, 50), { rim: 1.6 }), pc('white', L([[-9, -4], [-7, -9.6], [0, -8], [7, -9.6], [9, -4], [8, 4], [4, 9.6], [-4, 9.6], [-8, 4]]), { rim: 1.5, fills: [[(g) => { for (const k of [-1, 1]) { g.moveTo(k * 1.6, -2.4); g.lineTo(k * 6.6, -5); g.lineTo(k * 5.4, -0.6); g.closePath(); } g.moveTo(-2, 1); g.lineTo(2, 1); g.lineTo(0, 3.6); g.closePath(); }, 'ink'], [(g) => { g.moveTo(-4.6, 5); g.lineTo(4.6, 5); g.lineTo(3, 8); g.lineTo(-3, 8); g.closePath(); }, 'red']] })], [[0, 0, 0.1]]);
const gong = () => P([pc('gold', ellipse(0, 9, 9.6, 9.6, 0, 40), { rim: 2, holes: (g) => X.petals(g, 0, 9, 3, 7, 8) }), pc('red', band([{ x: 0, y: -3 }, { x: 0, y: 1 }], () => 1.6), { rim: 1 })]);
const pennant = () => P([pole(-36, 30, 1.5, 'brown'), pc('red', deco(L([[0, -35, 1], [-27, -29, 1], [-19, -23], [-26, -15, 1], [0, -13, 1]]), 'saw', 4.4, 0.8), { rim: 1.8, holes: (g) => X.flower(g, -8.6, -24, 4.6, 5) })]);
const straw = () => { const s = deco(L([[-8, -8], [6, -8], [12, 0], [11, 12], [5, 26], [-6, 35], [-24, 38, 1], [-19, 20], [-14, 2]]), 'tooth', 4, 4.4, (p) => (p.y > 14 || p.x < -10 ? 1 : 0)); return P([pc('yellow', s, { rim: 2.1, slits: sl(1.1, [-7, 0, -12, 14], [-1, 0, -5, 16], [5, 1, 3, 14], [-12.6, 18, -17, 31], [-6, 20, -10, 30], [1, 19, -2, 25]) })]); };

// ---------- the recipe ----------
// o: { w body, lw limb, top, a/b main dyes, belt, pat, arm 'bare' | [dye, trim], wrap, pants, shin(), foot(), skirt, prop, tip, ... }
const once = (f) => { let v; return () => (v ??= f()); };
function minion(key, o) {
  const parts = once(() => {
    const w = o.w || 1, lw = o.lw || 1, wide = o.arm === 'bare' ? bare(lw) : sleeve(o.arm[0], o.arm[1], (g) => X.lozenge(g, 0.4, 7, 2, 3), { n: 18, w: 0.84 * lw });
    return { torso: P([...TOP[o.top](w, o.a, o.b, o.pat), belt(w, o.belt)]), head: P(HEAD[key]()), ua: wide, fa: o.guard ? bracer(o.guard, o.arm[0], (g) => X.lozenge(g, 0, 13, 1.9, 3.4), 6.2 * lw) : fore(lw, o.wrap, 6.4 * lw), th: pants(o.pants, 7.4 * lw), sh: o.shin(lw), ft: o.foot(), sk: o.skirt && skirt(o.skirt[0], o.skirt[1], o.skirt[2], 8.6 * w, null, false), prop: o.prop && P(PROP[o.prop]()), extra: o.extra?.() };
  });
  return (S) => {
    const e = parts(), leg = (s, back) => ['th', 'sh', 'ft'].map((k) => ({ bone: k + s, def: e[k], ...back }));
    return { S, plates: [
      ...(o.behind ? o.behind(e) : []),
      { bone: 'uaB', def: e.ua, back: 1 }, o.twin && { bone: 'faB', def: e.prop, at: HAND, back: 1 }, { bone: 'faB', def: e.fa, back: 1 }, ...leg('B', { back: 1 }), e.sk && { bone: 'thB', def: e.sk, back: 1 },
      ...leg('F'), e.sk && { bone: 'thF', def: e.sk, hang: 0.3 }, { bone: 'torso', def: e.torso }, ...(o.over ? o.over(e) : []), { bone: 'head', def: e.head, sc: o.hs || 1.08 },
      e.prop && { bone: 'faF', def: e.prop, at: HAND, ...(o.tip ? { tip: o.tip } : {}) }, ...(o.hung ? o.hung(e) : []), { bone: 'uaF', def: e.ua }, { bone: 'faF', def: e.fa },
    ].filter(Boolean) };
  };
}
const boots = (c, top, trim) => () => bootShin(c, top, trim), cloth = (c) => (w) => wrapShin(c, w), cb = (a, b) => () => cloudBoot(a, b);
export const MINION_PUPPETS = {
  // ---- 潮腳 ----
  m_popi: minion('popi', { top: 'vest', a: 'green', belt: 'red', arm: 'bare', wrap: 'white', pants: 'white', shin: cloth('skin'), foot: () => sandal('brown'), pat: (g) => X.flower(g, -5.6, 14, 3.6, 5) }),
  m_louluo: minion('louluo', { top: 'jacket', a: 'brown', b: 'red', belt: 'red', arm: ['brown', 'red'], wrap: 'red', pants: '#d8b070', shin: cloth('white'), foot: () => sandal(), prop: 'club', tip: 43 }),
  m_zhuangke: minion('zhuangke', { top: 'jacket', a: 'yellow', b: 'white', belt: 'brown', arm: ['yellow', 'white'], wrap: 'brown', pants: 'brown', shin: cloth('white'), foot: () => sandal(), skirt: ['yellow', 'brown', 15], prop: 'rake', tip: 64 }),
  // ---- 霧港 ----
  m_yayi: minion('yayi', { top: 'gown', a: 'red', b: 'white', belt: 'black', arm: ['red', 'black'], wrap: 'black', pants: 'black', shin: boots('black', 'red', 'white'), foot: cb('black', 'white'), skirt: ['red', 'black', 33], prop: 'firewater', tip: 43 }),
  m_gengfu: minion('gengfu', { top: 'jacket', a: 'black', b: 'white', belt: 'white', arm: ['black', 'white'], wrap: 'white', pants: 'white', shin: cloth('white'), foot: cb('black', 'white'), skirt: ['black', 'white', 19], prop: 'lanternPole', tip: 50, pat: (g) => { X.lozenge(g, -5, 10, 1.8, 3); X.lozenge(g, -4.4, 20, 1.8, 3); },
    extra: () => ({ lan: lantern(), gong: gong() }), over: (e) => [{ bone: 'torso', def: e.extra.gong, at: [-7, 30], hang: 1, swing: 0.08 }], hung: (e) => [{ bone: 'faF', def: e.extra.lan, at: HAND, tip: 50, sub: [0, 27], hang: 1, swing: 0.1 }] }),
  m_shaogong: minion('shaogong', { w: 1.06, lw: 1.05, top: 'jacket', a: 'green', b: 'brown', belt: 'brown', arm: 'bare', wrap: 'brown', pants: 'green', shin: cloth('skin'), foot: () => sandal(), prop: 'oar', tip: 62,
    extra: straw, over: (e) => [{ bone: 'torso', def: e.extra, at: [-1, 0], hang: 0.3, swing: 0.02, lie: 0 }] }),
  // ---- 高塔 ----
  m_dangong: minion('dangong', { top: 'vest', a: '#e08a1c', belt: 'green', arm: 'bare', wrap: 'green', pants: 'green', shin: cloth('brown'), foot: cb('brown', 'white'), prop: 'sling' }),
  m_qiangbing: minion('qiangbing', { top: 'coat', a: STEEL, b: 'red', belt: 'brown', arm: ['red', STEEL], guard: STEEL, pants: 'red', shin: boots('brown', 'white', STEEL), foot: cb('brown', 'white'), skirt: ['red', STEEL, 21], prop: 'spear', tip: 52,
    extra: pennant, behind: (e) => [{ bone: 'torso', def: e.extra, at: [-9, 4], rot: -0.16, lie: 0.3 }] }),
  m_nvbing: minion('nvbing', { w: 0.88, lw: 0.86, top: 'jacket', a: 'green', b: 'pink', belt: 'pink', arm: ['green', 'pink'], wrap: 'pink', pants: 'white', shin: boots('pink', 'white', 'white'), foot: cb('pink', 'white'), skirt: ['green', 'pink', 30], prop: 'sabre', twin: 1, tip: 39, pat: (g) => X.flower(g, -3.6, 16, 3.8, 5) }),
  // ---- 採石島 ----
  m_shigong: minion('shigong', { w: 1.26, lw: 1.26, hs: 1.02, top: 'vest', a: '#8a8076', belt: 'brown', arm: 'bare', wrap: 'brown', pants: '#8a8076', shin: cloth('white'), foot: () => sandal('brown'), prop: 'hammer', tip: 54,
    extra: () => P([pc('brown', L([[-10, 0, 1], [10, 0, 1], [12, 22, 1], [0, 25], [-12, 22, 1]]), { rim: 2, slits: sl(1.2, [-7, 18, 8, 18]) })]), over: (e) => [{ bone: 'hip', def: e.extra, at: [1, -8], hang: 0.5 }] }),
  m_huangjin: minion('huangjin', { w: 1.36, lw: 1.36, top: 'vest', a: 'yellow', belt: 'yellow', arm: 'bare', wrap: 'red', pants: 'red', shin: boots('black', 'red', 'yellow'), foot: cb('black', 'white'), pat: (g) => M.cloud(g, -7, 14, 3.4, 0, -1), skirt: ['yellow', 'red', 16] }),
  m_caobing: minion('caobing', { w: 1.05, lw: 1.02, top: 'coat', a: '#6a2a86', b: 'white', belt: 'gold', arm: ['white', '#6a2a86'], guard: '#6a2a86', pants: 'white', shin: boots('black', 'white', 'gold'), foot: cb('black', 'white'), skirt: ['#6a2a86', 'gold', 22], prop: 'sabre', tip: 39,
    extra: shield, over: (e) => [{ bone: 'faB', def: e.extra, at: [2, 20] }] }),
};
