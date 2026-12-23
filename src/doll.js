// 紙娃娃 (paper-doll) 平民巡者 — data table of swappable 皮影 plates + the renderer.
// Every item is one row: { slot, id, name, tint, moveset, note, plates(tint) → [{ bone, layer, def, ... }] }.
// A plate rides a bone of the game skeleton (src/poses.js + solveInto); `layer` decides draw order so items
// from different slots stack like real leather (sleeve over arm, glove over sleeve, shoe over trouser...).
// Look: 靛青 is the 巡者's own colour. Every top keeps indigo somewhere (body, sleeves or hem) and none of them takes a
// boss's main dye, so the player is never mistaken for the fighter opposite. The head never changes: topknot, undyed
// headband, no crown or plume — a commoner.
import { makePlate } from './pkit.js';
import { L, O, P, pc, X, SL, RV, slats, face, ribbon, sleeve, hand, thigh, skirt, bell, ellipse, limb, band, deco, below, above, fist } from './cuts.js';

// draw order, back → front. The tunic lies over the legs; sX1 / sX2 = hanging sheets (tunic hem, then war skirt).
// gB1–gB4: the back forearm / hand / glove while it grips a two-handed weapon (in front of the body, under the shaft)
export const LAYERS = ['rear', 'aB1', 'aB2', 'aB3', 'aB4', 'lB0', 'lB1', 'lB2', 'sB1', 'sB2', 'lF0', 'lF1', 'lF2', 'sF1', 'sF2', 'tor0', 'tor1', 'tor2', 'head', 'gB1', 'gB2', 'gB3', 'gB4', 'main', 'aF1', 'aF2', 'aF3', 'aF4', 'off'];
const both = (bone, layer, def, extra = {}) => [{ bone: bone + 'B', layer: layer + 'B', def, back: 1, ...extra }, { bone: bone + 'F', layer: layer + 'F', def, ...extra }];
// layer keys: limb items write 'a1'/'l1'/'s1' + side → 'aX1'…
const lay = (k) => k.replace(/^(a|l|s)(\d)(B|F)$/, (_, a, n, s) => a + s + n);

// ---------- base 平民 puppet: lamp-lit skin, topknot, undyed headband ----------
const HEAD = P([
  pc('black', L([[-11, 5], [-12, -4], [-8, -12], [1, -14.6], [8, -10.4], [3, -8], [-0.6, -3], [-2.6, 5], [-5, 11, 1]])),
  face({ cheek: 'pink', brow: 1.5 }),
  pc('black', L([[-6.2, 7], [-9, 0], [-7.6, -8], [1, -12.6], [8, -9.4, 1], [2, -7.4], [-1, -2.6], [-1.6, 3.4, 1], [-3.6, -0.6]]), { rim: 1.2 }),
  pc('black', L([[-6, -13], [-5.4, -20], [0, -23], [5, -19.6], [3.4, -13.6]]), { slits: [[0.9, (g) => SL.curve(g, [[-2.6, -15], [-1.4, -19], [2.2, -19.6]])]] }),
  pc('red', band(O([[-6.6, -13.6], [-1, -15.2], [4.6, -13.8]]), () => 1.7), { rim: 1.1 }),
  pc('white', band(O([[-11.6, -3.4], [-6, -8.6], [1, -10.8], [8.4, -8.6]]), () => 2.2), { rim: 1.7 }),
], [[0, 14.6, 1.7]]);
const TAILS = P([ribbon([[0, 0], [-8, 2], [-13, 9], [-21, 10]], 2.4, 'white', 0), ribbon([[0, 1], [-5, 7], [-8, 15], [-15, 20]], 2.2, 'white', 0)]);
const UA = P([pc('skin', limb(25, 4.6, 4, 4.6, 4))], [[0, 0, RV]]);
const FA = P([pc('skin', limb(25, 4.6, 4, 4.6, 4)), hand(0.8, 27.6, 6)], [[0, 0, RV]]);
const SH = P([pc('skin', limb(29, 5.4, 3.8, 5.4, 3.8))], [[0, 0, RV]]);
const FT = P([pc('skin', L([[-4.6, -3.6], [3, -3.2], [11, 0.2], [12, 4, 1], [-5, 4, 1], [-5.8, 0]]), { rim: 1.8, lines: [[0.8, (g) => { g.moveTo(8.4, 1.6); g.lineTo(9, 3.8); }]] })]);
// (no bare torso or thighs: every top and every pair of trousers covers them completely)
function base() {
  return [
    { bone: 'uaB', layer: 'aB1', def: UA, back: 1 }, { bone: 'faB', layer: 'aB3', def: FA, back: 1 },
    { bone: 'shB', layer: 'lB0', def: SH, back: 1 }, { bone: 'ftB', layer: 'lB0', def: FT, back: 1 },
    { bone: 'shF', layer: 'lF0', def: SH }, { bone: 'ftF', layer: 'lF0', def: FT },
    { bone: 'head', layer: 'rear', def: TAILS, at: [-10, -4], swing: 0.06, sc: 1.08 }, { bone: 'head', layer: 'head', def: HEAD, sc: 1.08 },
    { bone: 'uaF', layer: 'aF1', def: UA }, { bone: 'faF', layer: 'aF3', def: FA },
  ];
}

// ---------- shared item shapes ----------
const TORSO = L([[-10, -5.6], [-1, -8], [6.4, -7], [11.6, -2.6], [12.4, 8], [9.4, 21], [8, 31], [10, 44], [0, 46], [-10, 44], [-8.6, 31], [-10.6, 18], [-11.8, 5]]);
const LAPEL = L([[-4.4, -8.6, 1], [2.2, -9, 1], [8, 6], [10.6, 17], [7.4, 20, 1], [3.4, 9], [-2, -2]]);
const belt = (c, h = 7, pat = null) => pc(c, L([[-10.4, 28.4, 1], [0, 29.4], [9.8, 28.4, 1], [10.2, 28.4 + h, 1], [0, 29.4 + h], [-10.2, 28.4 + h, 1]]), { rim: 1.8, holes: pat });
const diamonds = (g) => { for (const x of [-5.6, 0, 5.6]) X.lozenge(g, x, 32.4, 1.9, 2); };
const sash = (c) => ({ bone: 'torso', layer: 'rear', at: [-8, 33], hang: 0.7, swing: 0.08, def: P([ribbon([[0, 0], [-6, 8], [-4, 18], [-12, 28]], 3, c)]) });
const charm = { bone: 'torso', layer: 'tor2', at: [4, 35], hang: 1, swing: 0.1, def: P([pc('red', band([{ x: 0, y: -1 }, { x: 0, y: 5 }], () => 0.9), { rim: 0.8 }), bell(0, 4, 10)]) };   // 礪岩村的小鐘
const hem = (c, trim, n, w, pat, surf) => both('th', 's1', skirt(c, trim, n, w, pat, surf), { hang: 0.35 });
const waist = (c) => ({ bone: 'torso', layer: 'tor1', def: P([pc(c, L([[-9.4, 34], [9.4, 34], [9.6, 46], [-9.6, 46]]), { rim: 1.4 })]) });

// ---------- the item table ----------
export const SLOTS = [
  { key: 'main', name: '主手' }, { key: 'off', name: '副手' }, { key: 'body', name: '上身' },
  { key: 'lower', name: '下身' }, { key: 'shoes', name: '鞋子' }, { key: 'gloves', name: '手套' },
];
// moveset: which attack table (and which pose) the item drives; `pose` is the demo attack from src/poses.js
export const MOVESETS = {
  fist: { name: '拳', pose: 'jab', note: '現有礪岩流：礪拳二連、崩岩、震地、回砸（不需新動作）' },
  staff: { name: '棍', pose: 'poke', note: '雙手長棍：戳 → 橫掃、劈棍、撐地躍（越身）、挑棍（CONFIG.movesets.staff）' },
  blade: { name: '柴刀', pose: 'slash', note: '單手劈砍：斜劈 → 迴旋砍、掄劈、劈地、反劈（已實作，CONFIG.movesets.blade）' },
  polearm: { name: '朴刀', pose: 'drag', note: '雙手長柄刀：拖刀 → 迴身斬、掄劈（護體）、旋風斬、截刀；副手停用（CONFIG.movesets.polearm）' },
};

const STAFF_ROT = -0.5, PODAO_ROT = -0.45;
// shaft angle against the front forearm for a main-hand piece (0 for one-handed pieces that lie along it)
export const weaponRot = (id) => (id === 'stick' || id === 'jingu' ? STAFF_ROT : id === 'podao' ? PODAO_ROT : 0);
const cap = (c, y0, y1, w, holes) => pc(c, L([[-w, y0, 1], [w, y0, 1], [w, y1, 1], [-w, y1, 1]]), { rim: 1.6, holes });

const ITEMS = [
  // ---- 主手 main hand (rides the front forearm; the fist plate is drawn over the grip) ----
  { slot: 'main', id: 'fist', name: '赤手', tint: null, moveset: 'fist', plates: () => [] },
  // 木棍 / 朴刀 are held in both hands: the plate rides the front forearm pivoting at the hand (`at` = the hand,
  // local +y = forward along the forearm), and `grip` [from, to, prefer] is the stretch of shaft (local y) the back
  // hand closes on — drawDoll solves the back arm onto it every frame (gripInto), so any pose reads two-handed.
  { slot: 'main', id: 'stick', name: '木棍', tint: '#b8692a', moveset: 'staff', plates: (t) => [{ bone: 'faF', layer: 'main', at: [0, 25], rot: STAFF_ROT, tip: 62, grip: [-50, -12, -34], def: P([   // a plain pole: knots, two rope wraps
    pc(t, band([{ x: 0, y: -58 }, { x: 0, y: 62 }], (u) => 2.3 + 0.35 * Math.cos(u * 26)), { rim: 1.5, lines: [[0.8, (g) => { for (const y of [-42, -20, 22, 44]) { g.moveTo(-1.4, y); g.lineTo(1.4, y + 1.8); } }]] }),
    cap('white', 50, 56, 2.9), cap('white', -53, -47, 2.9),
  ]) }] },
  { slot: 'main', id: 'jingu', name: '金箍棒', tint: '#3c4854', moveset: 'staff', plates: (t) => [{ bone: 'faF', layer: 'main', at: [0, 25], rot: STAFF_ROT, tip: 62, grip: [-50, -12, -34], def: P([   // 大聖首勝: black iron, long gold hoops
    pc(t, band([{ x: 0, y: -60 }, { x: 0, y: 64 }], () => 2.5), { rim: 1.5, slits: [[0.9, (g) => { for (const y of [-34, -16, 14, 30]) { g.moveTo(0, y); g.lineTo(0, y + 7); } }]] }),
    cap('gold', 46, 65, 3.6, (g) => { X.lozenge(g, 0, 51, 1.3, 2.4); X.lozenge(g, 0, 59.6, 1.3, 2.4); }), cap('gold', -61, -43, 3.6, (g) => { X.lozenge(g, 0, -56, 1.3, 2.4); X.lozenge(g, 0, -48, 1.3, 2.4); }),
    cap('red', 43, 46.4, 3.2), cap('red', -43.4, -40, 3.2),
  ]) }] },
  { slot: 'main', id: 'chop', name: '柴刀', tint: '#7fb0c4', moveset: 'blade', plates: (t) => [{ bone: 'faF', layer: 'main', def: P([   // billhook: square belly, hooked nose
    pc('brown', band([{ x: 0, y: 18 }, { x: 0, y: 36 }], () => 1.9), { rim: 1.3 }),
    pc(t, L([[-3.2, 34, 1], [3.6, 34, 1], [8, 41], [9, 52], [7, 58, 1], [-1.6, 60, 1], [-5.4, 56, 1], [-2.6, 51]]), { rim: 2.2, holes: (g) => X.dot(g, 1.4, 40.4, 1.4), slits: [[0.9, (g) => SL.curve(g, [[-0.6, 45], [0, 51], [-0.6, 56]])]] }),
    pc('white', L([[6.4, 40, 1], [8.6, 44], [9.2, 52], [7.2, 58, 1], [5, 57, 1], [6.4, 50]]), { rim: 1 }),
    cap('gold', 32, 36, 3.6),
  ]) }] },
  { slot: 'main', id: 'podao', name: '朴刀', tint: '#7fb0c4', moveset: 'polearm', twoHanded: true, plates: (t) => [{ bone: 'faF', layer: 'main', at: [0, 25], rot: PODAO_ROT, tip: 83, grip: [-42, -14, -30], def: P([
    pc('brown', band([{ x: 0, y: -46 }, { x: 0, y: 40 }], () => 2.2), { rim: 1.5, lines: [[0.8, (g) => { for (let y = -38; y < 34; y += 8) { g.moveTo(-1.4, y); g.lineTo(1.4, y + 2.6); } }]] }),
    cap('gold', -51, -44, 3),
    pc('red', deco(L([[-1.6, 37], [1.6, 37], [6, 29], [3, 23, 1], [-3, 23, 1], [-6, 29]]), 'tooth', 1.6, 1.6, above(31, 1)), { rim: 1.4 }),
    // broad blade: straight back, swelling curved edge, clipped point; one cloud and a long opening
    pc(t, L([[-3.4, 41, 1], [5, 41, 1], [11, 52], [12.6, 64], [10, 75], [2.4, 84, 1], [-1.4, 77], [-3.4, 66]]), { rim: 2.4, holes: (g) => { X.cloud(g, 4.2, 54, 3, 0, 1); X.lozenge(g, 4, 68, 1.6, 5); } }),
    pc('gold', ellipse(0, 40.4, 6, 2.5, 0, 22), { rim: 1.6 }),
  ]) }] },

  // ---- 副手 off hand (rides the back forearm; drawn in front so it reads in guard) ----
  { slot: 'off', id: 'none', name: '空手', tint: null, plates: () => [] },
  { slot: 'off', id: 'shield', name: '竹盾', tint: '#d99a2e', plates: (t) => [{ bone: 'faB', layer: 'off', at: [0.6, 26], hang: 1, def: P([   // woven bamboo: radial ribs, cord rim
    pc('brown', deco(ellipse(0, 0, 14, 15, 0, 60), 'scallop', 4.4, 1), { rim: 2 }),
    pc(t, ellipse(0, 0, 11.6, 12.6, 0, 50), { rim: 1.4, holes: (g) => X.petals(g, 0, 0, 5.2, 10.6, 10) }),
    pc('blue', ellipse(0, 0, 4.4, 4.6, 0, 26), { rim: 1.5, holes: (g) => X.lozenge(g, 0, 0, 1.6, 2.4) }),
  ]) }] },
  { slot: 'off', id: 'dagger', name: '短匕', tint: '#7fb0c4', plates: (t) => [{ bone: 'faB', layer: 'off', def: P([   // reverse grip: blade lies back along the forearm
    pc('brown', band([{ x: 5, y: 23 }, { x: 5, y: 36 }], () => 2.1), { rim: 1.3 }),
    pc(t, L([[1, 23, 1], [9.4, 23, 1], [10.6, 10], [6, -7, 1], [1.6, 10]]), { rim: 2, slits: [[1.4, (g) => { g.moveTo(5.6, 19); g.lineTo(5.9, 5); }]] }),
    pc('gold', L([[-1.4, 21.4, 1], [11.6, 21.4, 1], [11.6, 25.4, 1], [-1.4, 25.4, 1]]), { rim: 1.4 }), pc('red', ellipse(5, 37, 2.6, 2.6, 0, 14), { rim: 1.2 }),
  ]) }] },
  { slot: 'off', id: 'lantern', name: '燈籠', tint: '#ffc23a', plates: (t) => [{ bone: 'faB', layer: 'off', at: [0.4, 27], hang: 1, swing: 0.1, def: P([   // paper lantern: the brightest thing he carries
    pc('brown', band([{ x: 0, y: -1 }, { x: 0, y: 5 }], () => 0.8), { rim: 0.8 }),
    pc(t, ellipse(0, 14, 8.4, 9, 0, 40), { rim: 2, holes: (g) => { X.flower(g, 0, 14, 5.4, 6); }, lines: [[0.8, (g) => { g.moveTo(-5, 7); g.quadraticCurveTo(-8, 14, -5, 21); g.moveTo(5, 7); g.quadraticCurveTo(8, 14, 5, 21); }]] }),
    cap('brown', 3.6, 7, 4), cap('brown', 21.4, 24.6, 4),
    pc('blue', deco(L([[-1.4, 24], [1.4, 24], [2.6, 33, 1], [-2.6, 33, 1]]), 'tooth', 1.6, 1.2, below(30, 1)), { rim: 1.2 }),
  ]) }] },

  // ---- 上身 body (torso + sleeves + tunic hem) ----
  { slot: 'body', id: 'hemp', name: '粗布短衫', tint: '#1553a0', plates: (t) => [          // 靛青布衫: the plain blue shirt, undyed collar, one red sash
    { bone: 'torso', layer: 'tor2', def: P([
      pc(t, TORSO, { holes: (g) => { X.flower(g, -3.6, 12, 5.4, 6); X.cloud(g, -3.4, 25, 2.5, 0, 1); } }),
      pc('white', LAPEL, { rim: 1.8 }), belt('red', 7, diamonds),
    ]) }, charm, sash('red'), ...hem(t, 'white', 19, 9, (g) => X.cloud(g, 0.6, 4, 3, 0, 1), false),
    ...both('ua', 'a2', sleeve(t, 'white', (g) => X.cloud(g, 0.6, 5, 3, 0, 1))),
  ] },
  { slot: 'body', id: 'leather', name: '皮甲', tint: '#8c3f16', plates: (t) => [           // tan breastplate laced over the blue shirt
    { bone: 'torso', layer: 'tor2', def: P([
      pc('blue', TORSO), pc('white', LAPEL, { rim: 1.8 }),
      ...[[1, 13], [11, 23], [21, 34]].map(([a, b], i) => pc(t, deco(L([[-11.6 + i * 0.8, a], [0, a - 1.6], [12.4 - i * 1.4, a], [11 - i * 1.2, b, 1], [-10.6 + i * 0.8, b, 1]]), 'scallop', 4.4, 1.6, below(b - 1.5, 1)), { rim: 1.9, holes: (g) => { for (const x of [-5.6, 0.4, 6.2]) X.lozenge(g, x - i * 0.3, (a + b) / 2 - 0.4, 1.5, 2.8); } })),
    ], [[-7, 1, 1.5], [7, 1, 1.5]]) }, charm, ...hem(t, 'blue', 18, 9.4, (g) => { X.lozenge(g, -2.4, 3, 1.6, 3); X.lozenge(g, 4, 3, 1.6, 3); }, false),
    ...both('ua', 'a2', P([...sleeve('blue', 'white', null).pieces, pc(t, deco(L([[-9.6, -4], [-2, -10.4], [7, -9.4], [11, -2], [10, 9, 1], [-9.4, 10, 1]]), 'scallop', 4.4, 1.5, below(7, 1.5)), { rim: 2, holes: (g) => { X.lozenge(g, -3, 1, 1.7, 3.4); X.lozenge(g, 4, 1, 1.7, 3.4); } })], [[0, 0, RV]])),
  ] },
  { slot: 'body', id: 'escort', name: '鏢師背心', tint: '#1c2c52', plates: (t) => [        // midnight-blue waistcoat, white shirt sleeves, the round 鏢 badge
    { bone: 'torso', layer: 'tor2', def: P([
      pc('white', TORSO, { slits: [[1, (g) => { g.moveTo(8.6, 4); g.lineTo(6.6, 24); }]] }),
      pc(t, L([[-10.4, -5.6], [-3.4, -8.4], [2.6, 4], [5.4, 19], [7, 31], [9, 44, 1], [0, 46.4], [-10.2, 44, 1], [-8.8, 31], [-10.8, 18], [-12, 5]])),
      pc('gold', ellipse(-2.8, 14, 6.6, 6.6, 0, 34), { rim: 1.9, holes: (g) => { X.lozenge(g, -2.8, 14, 2, 4.2); X.lozenge(g, -6.4, 14, 0.9, 1.8); X.lozenge(g, 0.8, 14, 0.9, 1.8); } }),
      belt('gold', 5.4),
    ]) }, charm, ...hem(t, 'gold', 16, 9, null, false),
    ...both('ua', 'a2', sleeve('white', 'blue', (g) => X.lozenge(g, 0.6, 5, 1.6, 3.4))),
  ] },
  { slot: 'body', id: 'monk', name: '僧衣', tint: '#8fa3b8', plates: (t) => [               // ash-blue robe to the shins, wide sleeves, patched shawl over one shoulder
    { bone: 'torso', layer: 'tor2', def: P([
      pc(t, TORSO, { holes: (g) => X.cloud(g, 4.6, 24, 2.4, 0, -1) }),
      pc('blue', L([[-10.6, -6, 1], [-1, -8.6], [5, -7.6, 1], [12.6, 9], [11, 16, 1], [0, 21], [-11, 26, 1], [-12.4, 8]]), { rim: 2, slits: [[1.1, (g) => { SL.curve(g, [[-8.6, 17], [1, 12], [9.6, 7]]); SL.curve(g, [[-9, 7], [-1, 3], [6, -1]]); g.moveTo(-4, 0); g.lineTo(-1.6, 17.6); g.moveTo(3.4, -4); g.lineTo(5.6, 13); }]] }),
      belt('white', 5),
    ]) }, ...hem(t, 'blue', 36, 11, (g) => { X.ruyi(g, 0.6, 13, 4.4); }, false),
    ...both('ua', 'a2', sleeve(t, 'blue', (g) => X.ruyi(g, 1, 6, 3.4), { n: 23, w: 1.25 })),
  ] },
  { slot: 'body', id: 'brocade', name: '錦帆衫', tint: '#3f9bd0', plates: (t) => [         // 甘寧首勝: sail-blue brocade, wave cuts, battened red collar, three bells
    { bone: 'torso', layer: 'tor2', def: P([
      pc(t, TORSO, { holes: (g) => { X.wave(g, -2, 13, 4.4, 0, 1); X.wave(g, -1.6, 24, 3.6, 0, -1); } }),
      pc('red', LAPEL, { rim: 1.8, slits: [[1, (g) => { for (const [x, y] of [[0.6, -3.4], [3.4, 3.6], [6.4, 10.6]]) { g.moveTo(x - 1.4, y); g.lineTo(x + 2.6, y - 1.6); } }]] }), belt('blue', 6),
    ]) }, { bone: 'torso', layer: 'tor2', at: [0, 34], hang: 1, swing: 0.1, def: P([bell(-6.4, 0, 8), bell(6.4, 0, 8), bell(0, 1.4, 9)]) },
    ...hem(t, 'red', 21, 9.6, (g) => X.wave(g, 1, 4, 4, 0, 1), true),
    ...both('ua', 'a2', sleeve(t, 'red', (g) => X.wave(g, 0.6, 5, 3.4, 0, 1))),
  ] },
  { slot: 'body', id: 'ehuang', name: '鵝黃袍', tint: '#fbe7a6', plates: (t) => [          // 二郎首勝: palest goose-down robe under an indigo scale vest (二郎 himself is deep gold and red)
    { bone: 'torso', layer: 'tor2', def: P([
      pc(t, TORSO),
      (() => { const v = deco(L([[-11, -3], [-2, -6], [4, -4.6], [11.6, 1], [12, 12], [9.8, 25], [-9.4, 26], [-11.4, 12]]), 'scallop', 4.6, 1.4, below(22, 2)); return pc('blue', v, { rim: 2, holes: (g) => X.scales(g, v, 4.4, 1) }); })(),
      pc(t, L([[-5, -9.4, 1], [4, -9.6, 1], [9, -3], [3, -1.4, 1], [-1, -3]]), { rim: 1.7 }), belt('white', 6.4, diamonds),
    ]) }, charm, ...hem(t, 'blue', 27, 10.4, (g) => { X.cloud(g, 0.8, 6, 3.6, 0, 1); }, true),
    ...both('ua', 'a2', sleeve(t, 'blue', (g) => X.cloud(g, 0.6, 5, 3.2, 0, 1))),
  ] },

  // ---- 下身 lower body ----
  { slot: 'lower', id: 'cloth', name: '布褲', tint: '#fff0cd', plates: (t) => [             // undyed hemp, blue cuffs, one blue patch on the knee
    ...both('th', 'l1', thigh(t, 8, (g) => X.flower(g, 0.4, 18, 3.8, 5))),
    ...both('sh', 'l1', P([pc(t, limb(25, 7, 5, 7, 5)), pc('blue', deco(L([[-6.2, 18], [6.2, 18], [5.6, 27, 1], [-5.6, 27, 1]]), 'saw', 3, 1.1, below(25, 1)), { rim: 1.6 }), pc('blue', L([[-3, 4, 1], [3.6, 3.4, 1], [4, 10, 1], [-2.6, 10.6, 1]]), { rim: 1.1 })], [[0, 0, RV]])),
    waist(t),
  ] },
  { slot: 'lower', id: 'wrapped', name: '綁腿褲', tint: '#2f4a6a', plates: (t) => [         // slate-blue breeches ballooning over tight white leg wraps
    ...both('th', 'l1', thigh(t, 9.4, (g) => X.cloud(g, 0.4, 14, 3.4, 0, 1))),
    ...both('sh', 'l1', P([pc('white', limb(28, 6.4, 4.4, 6.4, 4.4), { slits: [[1.2, (g) => { for (let y = 9; y < 28; y += 4.6) { g.moveTo(-4.4, y); g.lineTo(4.4, y + 3); } }]] }), pc(t, deco(L([[-7.8, -4], [0, -8], [7.8, -4], [7, 6, 1], [-7, 6, 1]]), 'scallop', 3.6, 1.2, below(4, 1)), { rim: 1.7 })], [[0, 0, RV]])),
    waist(t),
  ] },
  { slot: 'lower', id: 'skirt', name: '戰裙', tint: '#7a3c1c', plates: (t) => [             // two hide war-skirt panels, big diamonds, brass studs
    ...both('th', 'l1', thigh('white', 7.4)), ...both('sh', 'l1', P([pc('white', limb(25, 6.4, 4.8, 6.4, 4.8)), cap('brown', 20, 27, 5.6)], [[0, 0, RV]])), waist('white'),
    ...both('th', 's2', P([pc(t, deco(L([[-9, -7], [7.4, -7.6], [11, 8], [13, 25, 1], [2, 28], [-9.6, 25, 1], [-10, 8]]), 'scallop', 4.6, 1.6, below(23, 2)), { rim: 2.2, holes: (g) => { X.lozenge(g, 1.2, 4, 3, 5); X.lozenge(g, 1.6, 17, 2.6, 4.4); } })], [[-5.4, 11, 1.4], [7.4, 11, 1.4], [-5.2, 20, 1.4], [8.4, 20, 1.4]]), { hang: 0.25 }),
  ] },
  { slot: 'lower', id: 'greave', name: '鱗甲裙', tint: '#6fa0b4', plates: (t) => [          // 二郎首勝: steel-blue fish scales, white fringe
    ...both('th', 'l1', thigh('white', 7.4)), ...both('sh', 'l1', P([pc('white', limb(25, 6.4, 4.8, 6.4, 4.8)), pc(t, deco(L([[-7, 4], [7, 4], [5.6, 25, 1], [-5.6, 25, 1]]), 'scallop', 3.6, 1.2, above(6, 1)), { rim: 1.9, holes: (g) => { X.lozenge(g, 0, 10, 1.6, 3); X.lozenge(g, 0, 18, 1.5, 2.8); } })], [[0, 0, RV]])), waist('white'),
    ...both('th', 's2', (() => { const s = deco(L([[-9, -7], [7.4, -7.6], [10.6, 8], [12.4, 24, 1], [2, 27], [-9, 24, 1], [-9.6, 8]]), 'scallop', 5, 2, below(22, 2)); return P([pc(t, s, { rim: 2.2, holes: (g) => X.scales(g, s, 4.6, 1.2) }), pc('white', L([[-9.4, -8, 1], [8, -8.4, 1], [9.2, -3, 1], [-9.8, -2.4, 1]]), { rim: 1.5 })]); })(), { hang: 0.25 }),
  ] },

  // ---- 鞋子 shoes (feet; boots also take the lower shin) ----
  { slot: 'shoes', id: 'straw', name: '草鞋', tint: '#eb9a10', plates: (t) => both('ft', 'l2', P([          // bare foot on a thick straw sole, two straps
    pc(t, L([[-6.4, 2], [2, 2.4], [13.4, 1.6], [14, 5.8, 1], [-6.4, 5.8, 1]]), { rim: 1.4, slits: [[0.9, (g) => { for (let x = -4; x < 12; x += 3.2) { g.moveTo(x, 3); g.lineTo(x + 0.9, 4.8); } }]] }),
    pc(t, band(O([[-3, 2.4], [1.6, -3.8], [7, 2]]), () => 1.2), { rim: 1.1 }),
  ])) },
  { slot: 'shoes', id: 'cloth', name: '布鞋', tint: '#241613', plates: (t) => both('ft', 'l2', P([          // black slip-ons with a thick white sole
    pc(t, L([[-5.4, -5], [3, -4.6], [10, -1.6], [13.4, 2.4, 1], [-5.6, 2.4, 1], [-6.4, -1]]), { holes: (g) => X.lozenge(g, 5.4, -0.6, 2, 0.9) }),
    pc('white', L([[-6.4, 1.8, 1], [13.8, 1.8, 1], [13, 5.8, 1], [-6, 5.8, 1]]), { rim: 1.5 }),
  ])) },
  { slot: 'shoes', id: 'yunlu', name: '步雲履', tint: '#fff0cd', plates: (t) => [            // 大聖首勝: white boots, big curled toes, a blue cloud round the ankle
    ...both('ft', 'l2', P([pc(t, L([[-5.4, -9], [4, -9], [5, -4], [10.4, -3.4], [14, -8.4], [18, -7], [16, -2], [13, 3, 1], [-5.6, 3, 1]])), pc('gold', L([[-6, 1.8, 1], [13.4, 1.8, 1], [12, 5.8, 1], [-5.6, 5.8, 1]]), { rim: 1.5 })])),
    ...both('sh', 'l2', P([pc(t, L([[-6.6, 12, 1], [6.6, 12, 1], [5.4, 29], [-5.4, 29]]), { rim: 1.9 }), pc('blue', L([[-9, 24], [-7.4, 18], [-2, 17.4], [0.6, 14.4], [5.4, 15], [6.6, 18.6], [10, 20], [9, 25], [2, 25.6], [-3, 25.4]]), { rim: 1.8, holes: (g) => X.cloud(g, 1.4, 20.4, 2.3, 0, 1) })])),
  ] },
  { slot: 'shoes', id: 'boots', name: '快靴', tint: '#4a2416', plates: (t) => [              // knee-high riding boots, white cuff
    ...both('ft', 'l2', P([pc(t, L([[-5.6, -9], [4, -9], [4.8, -2.4], [11.6, -1], [13.4, 2.6, 1], [-5.8, 2.6, 1]])), pc('white', L([[-6.2, 2, 1], [13.4, 2, 1], [12.8, 5.6, 1], [-5.8, 5.6, 1]]), { rim: 1.4 })])),
    ...both('sh', 'l2', P([pc(t, L([[-7.4, 6, 1], [7.4, 6, 1], [6.6, 16], [5.4, 29], [-5.4, 29], [-6.6, 16]]), { rim: 2, holes: (g) => X.lozenge(g, 0, 20, 2, 4.4) }), pc('white', deco(L([[-7.8, 5], [7.8, 5], [7.4, 10.6, 1], [-7.4, 10.6, 1]]), 'scallop', 3.6, 1.2, below(9, 1)), { rim: 1.6 })])),
  ] },

  // ---- 手套 gloves (forearm + fist) ----
  { slot: 'gloves', id: 'none', name: '空手', tint: null, plates: () => [] },
  { slot: 'gloves', id: 'wrap', name: '布纏', tint: '#fff0cd', plates: (t) => both('fa', 'a4', P([            // hemp strips from wrist to knuckles
    pc(t, L([[-5.6, 6, 1], [5.6, 6, 1], [5.2, 23, 1], [-5.2, 23, 1]]), { rim: 1.7, slits: [[1.2, slats(-3.6, 3.6, 8.6, 19, 4.4, 2.6)]] }),
    pc(t, L([[-4.2, 21.4], [6.2, 21], [8, 27], [6.4, 33.4], [-2.6, 32.6], [-5, 27]]), { rim: 1.8, lines: [[1, (g) => { for (const y of [24, 27.4, 30.6]) { g.moveTo(7, y); g.lineTo(-2.6, y + 1.8); } }]] }),
  ])) },
  { slot: 'gloves', id: 'leather', name: '皮護手', tint: '#8c3f16', plates: (t) => both('fa', 'a4', P([       // flared hide gauntlet
    pc(t, L([[-5, 21], [6.6, 20.4], [8.4, 27], [6.8, 34], [-3, 33.4], [-5.6, 27]]), { rim: 1.9, lines: [[1, (g) => { for (const y of [24, 27.4, 30.6]) { g.moveTo(7.6, y); g.lineTo(2.4, y + 0.6); } }]] }),
    pc(t, deco(L([[-8.6, 5], [8.6, 5], [5.8, 22.6, 1], [-5.8, 22.6, 1]]), 'saw', 3.4, 1.3, (p) => (p.y < 7 ? 1 : 0)), { rim: 2, holes: (g) => X.lozenge(g, 0, 13.6, 2.4, 5) }),
  ])) },
  { slot: 'gloves', id: 'sail', name: '錦纏', tint: '#e0452e', plates: (t) => both('fa', 'a4', P([            // 甘寧首勝: a red brocade cuff, its tail flying from the wrist
    ribbon([[-3, 18], [-10, 14], [-14, 19], [-21, 16]], 2.4, t, 0),
    pc('white', L([[-4.2, 21.4], [6.2, 21], [8, 27], [6.4, 33.4], [-2.6, 32.6], [-5, 27]]), { rim: 1.8, lines: [[1, (g) => { for (const y of [24, 27.4, 30.6]) { g.moveTo(7, y); g.lineTo(-2.6, y + 1.8); } }]] }),
    pc(t, L([[-6.2, 7, 1], [6.2, 7, 1], [5.4, 23, 1], [-5.4, 23, 1]]), { rim: 1.9, holes: (g) => X.wave(g, 0.2, 15, 3.2, 0, 1) }),
  ])) },
  { slot: 'gloves', id: 'iron', name: '鐵指虎', tint: '#6fa0b4', plates: (t) => both('fa', 'a4', P([          // iron knuckles: four teeth past the fist
    cap('brown', 15, 21.4, 5.4),
    pc(t, L([[1, 20.6, 1], [8.4, 20.6, 1], [13.4, 23, 1], [9.2, 25.2, 1], [14, 27.4, 1], [9.2, 29.6, 1], [13, 32.4, 1], [8, 34.6, 1], [1, 34.6, 1], [3, 27.6]]), { rim: 1.8, holes: (g) => { X.dot(g, 5.8, 24.4, 1.2); X.dot(g, 6, 30.6, 1.2); } }),
  ])) },
];
export { ITEMS };
export const byId = (slot, id) => ITEMS.find((i) => i.slot === slot && i.id === id);
export const DEFAULT = { main: 'fist', off: 'none', body: 'hemp', lower: 'cloth', shoes: 'straw', gloves: 'none' };

// assemble the plate list for an outfit: base + every slot's plates, sorted by layer. Plates are kept per item, so changing
// one piece bakes one piece; trimPlates() drops the ones no longer worn (called when a fight is set up, never in it).
const ORDER = new Map(LAYERS.map((k, i) => [k, i]));
const plateCache = new Map();
export function outfitPlates(outfit, R) {
  const list = base().map((p, i) => ({ ...p, key: 'base:' + i }));
  for (const s of SLOTS) {
    const it = byId(s.key, outfit[s.key]); if (!it) continue;
    const tint = outfit.tints?.[s.key] || it.tint;
    it.plates(tint).forEach((p, i) => list.push({ ...p, layer: lay(p.layer), key: `${it.slot}:${it.id}:${tint}:${i}` }));
  }
  if (list.some((p) => p.grip)) for (const p of list) if (p.bone === 'faB' && /^aB\d$/.test(p.layer)) p.layer = 'gB' + p.layer[2];
  list.sort((a, b) => ORDER.get(a.layer) - ORDER.get(b.layer));
  const shared = new Map();                                        // front and back limb of one item often use the same sheet
  return list.map((p) => {
    const k = p.key + (p.back ? ':b' : ':f') + '@' + R.toFixed(3);
    let img = plateCache.get(k);
    if (!img) { const q = shared.get(p.def); img = q && q.back === !!p.back ? q.img : makePlate(p.def, R, !!p.back); shared.set(p.def, { back: !!p.back, img }); plateCache.set(k, img); }
    return { ...p, img };
  });
}
export function trimPlates(keep) { const live = new Set(keep.map((p) => p.img)); for (const [k, im] of plateCache) if (!live.has(im)) plateCache.delete(k); }
export const dollBytes = () => { let n = 0; for (const im of new Set(plateCache.values())) n += im.bytes; return n; };

// ---------- renderer ----------
function bones(J, S) {
  const k = 1 / S, Pp = (p) => ({ x: p.x * k, y: p.y * k });
  const chest = Pp(J.chest), hip = Pp(J.hip), head = Pp(J.head), sh = Pp(J.sh);
  const eF = Pp(J.eF), hF = Pp(J.hF), eB = Pp(J.eB), hB = Pp(J.hB), kF = Pp(J.kF), kB = Pp(J.kB);
  // the ankle: 1 behind and 4 above the foot target, turned with the body (a fallen puppet's shoes stay on)
  const r = J.rot || 0, cr = Math.cos(r), sr = Math.sin(r), ax = -cr + 4 * sr, ay = -sr - 4 * cr;
  const aF = { x: J.fF.x * k + ax, y: J.fF.y * k + ay }, aB = { x: J.fB.x * k + ax, y: J.fB.y * k + ay };
  const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
  return {
    torso: { x: chest.x, y: chest.y, a: ang(chest, hip) }, hip: { x: hip.x, y: hip.y, a: r }, head: { x: head.x, y: head.y, a: J.ha },
    uaF: { x: sh.x, y: sh.y, a: ang(sh, eF) }, faF: { x: eF.x, y: eF.y, a: ang(eF, hF) },
    uaB: { x: sh.x, y: sh.y, a: ang(sh, eB) }, faB: { x: eB.x, y: eB.y, a: ang(eB, hB) },
    thF: { x: hip.x, y: hip.y, a: ang(hip, kF) }, shF: { x: kF.x, y: kF.y, a: ang(kF, aF) }, ftF: { x: aF.x, y: aF.y, a: r },
    thB: { x: hip.x, y: hip.y, a: ang(hip, kB) }, shB: { x: kB.x, y: kB.y, a: ang(kB, aB) }, ftB: { x: aB.x, y: aB.y, a: r },
    ground: { x: 0, y: 0, a: 0 }, hF, hB, neck: { x: (chest.x + head.x) / 2, y: (chest.y + head.y) / 2 },
  };
}
// layer box (world units) around the feet
const LW = 440, LH = 365, LX = 210, LY = 315;
export const LAYER = { w: LW, h: LH, x: LX, y: LY };
export function makeLayer(K) {
  const mk = (k) => { const c = document.createElement('canvas'); c.width = Math.ceil(LW * k); c.height = Math.ceil(LH * k); return c; };
  const cv = mk(K), sm = mk(K / 5); return { cv, g: cv.getContext('2d'), sm, sg: sm.getContext('2d'), K };
}
// Two-handed weapons: put the back hand on the shaft. The plate's frame is the front forearm bone, moved by
// `at` and turned by `rot` (exactly as place() draws it); grip = [from, to, prefer] in plate-local y. The back
// hand takes the reachable point of that stretch closest to `prefer`, and the back elbow is solved (2-bone IK,
// elbow bending downward) so the upper-arm / forearm plates stay pinned at shoulder, elbow and hand.
// p.soft (二郎's glaive): only while the pose already brings that hand near the shaft, so a back-hand blow still shows.
const ARM = 25;
// A plate may turn in the hand: `level` (甘寧's bow) keeps it upright as the arm folds, so it never lies across his face;
// `tip` (long weapons: how far the point is from the hand) lifts a point that would sink into the floor.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function turnInto(J, S, p, floor) {
  const e = J.eF, h = J.hF, a = Math.atan2(h.y - e.y, h.x - e.x) - Math.PI / 2; p.turn = 0;
  if (p.level) { p.turn = -wrap(a - (J.rot || 0) + Math.PI / 2) * p.level; return; }
  const r = wrap(a + (p.rot || 0)), down = (floor - h.y) / (p.tip * S);
  if (Math.cos(r) > down && down > -1) { const q = down >= 1 ? 0 : Math.acos(down); p.turn = (r > 0 ? q : -q) - r; }
}
function gripInto(J, S, p) {
  const e = J.eF, h = J.hF, a = Math.atan2(h.y - e.y, h.x - e.x) - Math.PI / 2;
  const ca = Math.cos(a), sa = Math.sin(a), at = p.at || [0, 0], r = a + (p.rot || 0) + (p.turn || 0), cr = Math.cos(r), sr = Math.sin(r);
  const ox = e.x + (at[0] * ca - at[1] * sa) * S, oy = e.y + (at[0] * sa + at[1] * ca) * S;   // plate origin (px)
  const reach = 2 * ARM * S * 0.985, sh = J.sh, [g0, g1, pref] = p.grip;
  let bx = 0, by = 0, bestD = Infinity;
  for (let i = 0; i <= 12; i++) {
    const gy = g0 + (g1 - g0) * i / 12, tx = ox - gy * sr * S, ty = oy + gy * cr * S;
    const ok = Math.hypot(tx - sh.x, ty - sh.y) <= reach, d = p.soft ? Math.hypot(tx - J.hB.x, ty - J.hB.y) : Math.abs(gy - pref) + (ok ? 0 : 1000 + Math.hypot(tx - sh.x, ty - sh.y));
    if (d < bestD) { bestD = d; bx = tx; by = ty; }
  }
  if (p.soft) { const w = Math.max(0, Math.min(1, (34 * S - bestD) / (14 * S))); if (w <= 0) return; bx = J.hB.x + (bx - J.hB.x) * w; by = J.hB.y + (by - J.hB.y) * w; }
  let dx = bx - sh.x, dy = by - sh.y, d = Math.hypot(dx, dy) || 1;
  if (d > reach) { dx *= reach / d; dy *= reach / d; d = reach; }
  const L = ARM * S, k = Math.sqrt(Math.max(0, L * L - (d / 2) * (d / 2)));
  const mx = sh.x + dx / 2, my = sh.y + dy / 2, nx = -dy / d, ny = dx / d;
  const s1 = ny >= 0 ? 1 : -1;                                       // pick the elbow that hangs lower
  J.eB.x = mx + nx * k * s1; J.eB.y = my + ny * k * s1;
  J.hB.x = sh.x + dx; J.hB.y = sh.y + dy;
}

const ORIGIN = [0, 0];
let ROD = null;                     // a control rod: dark at the hide, fading out below
function rod() {
  if (ROD) return ROD; ROD = document.createElement('canvas'); ROD.width = 4; ROD.height = 128; const g = ROD.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128);
  q.addColorStop(0, 'rgba(36,14,4,0.62)'); q.addColorStop(0.45, 'rgba(36,14,4,0.32)'); q.addColorStop(0.9, 'rgba(36,14,4,0)'); g.fillStyle = q; g.fillRect(1, 0, 2, 128); return ROD;
}

// ctx: base transform = world units, the feet at (x, groundY). The plates of one puppet are stacked in its own layer: each
// one first rubs a hairline out of what lies behind it, then lies on top; last the lamp goes in behind everything, so the
// openings and the hairlines glow and the outline carries a thread of light on a dark backdrop. The hide lets a little of the scenery through (GLASS).
// opt: { sway, t, shadow, rods, blend, tint, tintA (hit flash / armor / ghost colour over the whole puppet), alpha, bow: [half span, y] }
const GLASS = 0.95, LIFT = ['hip', 'chest', 'head', 'sh', 'eF', 'hF', 'eB', 'hB', 'kF', 'fF', 'kB', 'fB'];
export function drawDoll(ctx, layer, plates, J, S, x, groundY, opt = {}) {
  // a tumbling body rolls on the floor, not through it (drawing only: the joints the rules use never move)
  if (J.rot) { const low = Math.max(J.head.y + 13 * S, J.chest.y + 9 * S, J.hip.y + 9 * S, J.fF.y, J.fB.y); if (low > 0) for (const k of LIFT) J[k].y -= low; }
  for (const p of plates) { if (p.tip || p.level) turnInto(J, S, p, 2 + (opt.air || 0)); if (p.grip) gripInto(J, S, p); }
  const flat = J.rot < 0 ? Math.max(0, Math.sin(-J.rot)) : 0;      // lying on the back: wings, plumes and capes (`lie`) fold flat along the floor
  const B = bones(J, S), sway = opt.sway || 0, tAbs = opt.t || 0, g = layer.g, K = layer.K, k0 = K * S, W = layer.cv.width, H = layer.cv.height;
  // in a roll the long loose things (plumes, wings, cape, a spear across the back) are tucked in: they stay inside the layer and off the floor
  const tuck = opt.roll ? Math.abs(Math.sin((J.rot || 0) / 2)) : flat * 0.5;        // (half as much when he lies on his back)
  const place = (p) => {
    const b = B[p.bone]; g.setTransform(k0, 0, 0, k0, LX * K, LY * K); g.translate(b.x, b.y); g.rotate(b.a);
    if (p.bone === 'head') g.scale(p.sc || 0.92, p.sc || 0.92);
    if (p.at) g.translate(p.at[0], p.at[1]);
    if (p.sub) { const q = (p.turn || 0) + (p.lieSub || 0) * flat; g.rotate(q); g.translate(p.sub[0], p.sub[1]); g.rotate(-q); }   // hung from a long weapon
    if (p.hang) g.rotate(-b.a * p.hang * (p.lie === 0 ? 1 - flat : 1));
    if (p.hang && opt.flap) g.rotate(opt.flap * p.hang);
    if (p.lie && flat) g.rotate(p.lie * flat);
    if (p.rot || p.turn) g.rotate((p.rot || 0) + (p.sub ? 0 : p.turn || 0));
    if (tuck && !p.tip) { const im = p.img, far = p.far || (p.far = Math.hypot(Math.max(-im.x, im.x + im.w), Math.max(-im.y, im.y + im.h))); if (far > 44) { const q = 1 - tuck * (1 - 44 / far); g.scale(q, q); } }
    if (p.jig && opt.jig) g.rotate(opt.jig);
    if (p.swing) g.rotate(p.swing * (sway + Math.sin(tAbs * 2.3 + (p.at ? p.at[0] : 0)) * 1.2));
  };
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
  opt.cloth?.under(g, K, LX, LY, B, S);              // ?show=1: loose strips behind the hide (src/show/show.js)
  for (const p of plates) {
    if (p.bone === opt.skip || opt.hide?.(p)) continue;
    const im = p.img; place(p);
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.9; g.drawImage(im.lit, im.x, im.y, im.lw, im.lh);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(im.cv, im.x, im.y, im.w, im.h);
  }
  if (opt.bow) {                                     // bow string (甘寧): straight, or pulled to the back hand while it draws
    g.setTransform(k0, 0, 0, k0, LX * K, LY * K);
    const b = B.faF, q = plates.find((p) => p.level), r = b.a + (q?.turn || 0), ca = Math.cos(r), sa = Math.sin(r), cb = Math.cos(b.a), sb = Math.sin(b.a), [bw, by0] = opt.bow, at = q ? q.at : ORIGIN, by = by0 - at[1];
    const ox = b.x + at[0] * cb - at[1] * sb, oy = b.y + at[0] * sb + at[1] * cb;                 // where the bow is held
    const x1 = ox - ca * bw - sa * by, y1 = oy - sa * bw + ca * by, x2 = ox + ca * bw - sa * by, y2 = oy + sa * bw + ca * by, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const near = Math.hypot(B.hB.x - mx, B.hB.y - my) < 60 && opt.draw;
    g.strokeStyle = '#1c0a05'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x1, y1); g.lineTo(near ? B.hB.x : mx, near ? B.hB.y : my); g.lineTo(x2, y2); g.stroke();
  }
  g.globalCompositeOperation = 'destination-over';
  for (const p of plates) { if (p.bone === opt.skip || opt.hide?.(p)) continue; const im = p.img; place(p); g.drawImage(im.lit, im.x, im.y, im.lw, im.lh); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (opt.tint) {
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = opt.tintA ?? 0.6; g.fillStyle = opt.tint; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  }
  g.globalCompositeOperation = 'source-over';
  ctx.save();
  if (opt.rods !== false) {                          // rods run down out of the screen from collar and wrists, behind the hide
    for (let i = 0; i < 3; i++) {
      const p = i === 0 ? B.neck : i === 1 ? B.hF : B.hB, dx = i === 0 ? -20 : i === 1 ? 34 : -44, h = 118 - p.y, l = Math.hypot(dx, h);
      ctx.save(); ctx.translate(x + p.x * S, groundY + p.y * S); ctx.rotate(-Math.atan2(dx, h)); ctx.drawImage(rod(), -1.2 * S, 0, 2.4 * S, l * S); ctx.restore();
    }
  }
  if (opt.shadow) {                                  // the hide stands a finger off the cloth: a soft second edge falls beside it
    const s = layer.sg; s.globalCompositeOperation = 'copy'; s.drawImage(layer.cv, 0, 0, layer.sm.width, layer.sm.height);
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.3; ctx.drawImage(layer.sm, x - LX - 4, groundY - LY + 2.5, LW, LH);
  }
  ctx.globalCompositeOperation = opt.blend || 'source-over'; ctx.globalAlpha = 1; ctx.restore(); ctx.save();
  ctx.globalAlpha *= (opt.alpha ?? 1) * (opt.shadow ? GLASS : 1);
  if (opt.blend) ctx.globalCompositeOperation = opt.blend;
  ctx.drawImage(layer.cv, x - LX, groundY - LY, W / K, H / K); ctx.restore();
  return B;
}
