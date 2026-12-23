// The old cut (before the 燈影 re-cut), kept only for the style boards in styles/. The game does not load this file.
// 古典小說 × 皮影 — 3 candidates each for bosses ⑤–⑦ (風浪島 / 懸橋島 / 主鐘塔). Style board only: same plate
// kit and part generators as bosses ①–④ (src/classics.js), drawn from 水滸傳 / 三國演義 / 西遊記 / 封神演義
// using the novels' own descriptions and traditional 皮影 / 戲曲 臉譜 iconography. Not wired into the game.
// Weapons are built in a "grip frame": origin at the hand, +y runs toward the business end; the board hangs
// them on the front forearm with { at: GRIP, rot }. Plates marked only:'idle' / only:'atk' show in one pose.
import { spline, ellipse, limb, deco, band, pathPoly, below, above, behind, M, SL, mix, bellShape } from './pkit.js';
import { pc, faceProfile, hollowFace, fist, knuckleRow, eyeSlit } from './pkit.js';
import { armU, armF, thighP, shinP, footP, panel, poleP, MASK } from './classics.js';

const D = { edge: 1.15, alpha: 0.82, hide: 0.16, backK: 0.32 };
const P = (pieces, rivets = [], seed = 1) => ({ pieces, rivets, seed, ...D });
const RV = 2.1;
const L = (pts) => spline(pts);
const O = (pts) => spline(pts, false);
export const GRIP = [0.8, 27.4];
const ringEye = (c, x = 5.6, y = -1.6, r = 1.7) => c.fill((g) => { M.dot(g, x, y, r); });
const torsoStd = (w = 1) => L([[-8.8, -5], [-1, -6.6], [5.4, -6], [9.8, -2.4], [10.4, 7], [7.8, 20], [6.4, 31], [8.4, 43], [0, 45], [-8.4, 43], [-7, 31], [-8.6, 18], [-9.8, 5]].map(([x, y]) => [x * w, y]));
const sashP = (col, w = 1, y = 29) => pc(L([[-9 * w, y], [0, y - 0.6], [8.8 * w, y], [9 * w, y + 4.6], [0, y + 5], [-9 * w, y + 4.6]]), col);
const bell = (x, y, s, col) => pc(bellShape(x, y, s, s * 0.9), col, { cut: (c) => c.fill((g) => M.dot(g, x, y + s * 0.62, s * 0.13)) });
const bareFist = (dye, s = 5.8) => P([pc(fist(0.8, 27.4, s), dye, { cut: (c) => c.incise(0.75, (g) => knuckleRow(g, 0.8, 27.4, s), 0.65) })], [], 401);
const forearm = (dye, w, bracer, bcut) => P([pc(limb(25, w, w * 0.92, w, w * 0.92), dye),
  ...(bracer ? [pc(deco(L([[-w - 1.6, 6], [w + 1.6, 6], [w + 1.2, 21], [-w - 1.2, 21]]), 'saw', 2.4, 1.1, (p) => (p.y < 8 || p.y > 19 ? 1 : 0)), bracer, { cut: bcut })] : [])], [[0, 0, RV]], 402);

// ---------- weapons (grip frame) ----------
const shaft = (y0, y1, w, dye, cut) => pc(band([{ x: 0, y: y0 }, { x: 0, y: y1 }], typeof w === 'function' ? w : () => w), dye, { cut });
const tassel = (y, col, dir = 1) => pc(deco(L([[-1.2, y], [1.2, y], [3.8, y - 5 * dir], [0, y - 8.6 * dir, 1], [-3.8, y - 5 * dir]]), 'tooth', 0.9, 1.1, null), col);
// 三尖兩刃刀 — 二郎真君: three points, two edges
const sanjian = (wood, iron, red) => P([
  shaft(-34, 48, 1.05, wood),
  pc(L([[-4.6, 47, 1], [4.6, 47, 1], [5.4, 56], [3.2, 66, 1], [2, 58], [0, 70, 1], [-2, 58], [-3.2, 66, 1], [-5.4, 56]]), iron, { cut: (c) => c.fill((g) => M.lozenge(g, 0, 54, 1.4, 2.4)) }),
  pc(L([[-5, 45, 1], [5, 45, 1], [4, 48.4, 1], [-4, 48.4, 1]]), '#e0a838'),
  tassel(44, red),
], [], 411);
// 火尖槍 — 哪吒: leaf blade wreathed in a cut-paper flame
const huojian = (wood, iron, fire) => P([
  shaft(-30, 50, 1, wood),
  pc(deco(L([[-5.6, 46], [-3, 54], [-4.6, 62], [0, 58], [1.6, 68], [3.6, 58], [5.6, 60], [4.4, 50], [0, 47]]), 'tooth', 1.6, 1.4, above(60, 2)), fire, { cut: (c) => c.fill((g) => M.cloud(g, 0, 54, 2, 0, 1)) }),
  pc(L([[0, 48], [2.2, 54], [0, 66, 1], [-2.2, 54]]), iron),
  tassel(46, fire),
], [], 412);
// 乾坤圈 — a gold ring, round so it reads at any rotation
const qiankun = (gold) => P([pc(ellipse(0, 0, 7, 7, 0, 48), gold, { cut: (c) => { c.fill((g) => pathPoly(g, ellipse(0, 0, 4.4, 4.4, 0, 40))); c.incise(0.5, (g) => SL.ring(g, 0, 0, 5.7), 0.5); } })], [], 413);
// 混天綾 — a long red silk band streaming from the arms
const huntian = (red) => P([pc(band(O([[0, 0], [-8, 8], [-4, 20], [-14, 30], [-10, 42], [-22, 50]]), (t) => 2.2 - t * 0.9), red, { cut: (c) => c.slit(0.5, (g) => SL.curve(g, [[-6, 8], [-4, 19], [-13, 30], [-11, 41]])) })], [], 414);
// 青龍偃月刀 — crescent blade with a dragon-mouth collar and a cloud cut
const yanyue = (wood, iron, gold) => P([
  shaft(-40, 48, 1.15, wood),
  pc(L([[-1.6, 46], [6, 49], [13, 56], [15.4, 66, 1], [9, 64], [3, 70, 1], [-1.4, 60], [-2.4, 52]]), iron, { cut: (c) => { c.fill((g) => M.cloud(g, 5.4, 56.6, 2.8, 0, 1)); c.incise(0.6, (g) => SL.curve(g, [[2, 50], [9, 55], [12.6, 63]]), 0.5); } }),
  pc(L([[-3.6, 42, 1], [3.6, 42, 1], [4, 48], [-1, 50, 1], [-4, 48]]), gold, { cut: (c) => c.fill((g) => M.dot(g, 0, 45.4, 1)) }),
  pc(L([[-1.8, -40], [1.8, -40], [1.2, -46, 1], [-1.2, -46, 1]]), iron),
], [[0, 45, 1.1]], 415);
// 如意金箍棒 — two gold hoops on an iron rod. `len` grows for the signature (一棒擎天)
const jingu = (iron, gold, len = 46, butt = len) => P([
  shaft(-butt, len, len > 60 ? 2.6 : 1.5, iron, (c) => c.incise(0.5, (g) => { for (let y = -butt + 14; y < len - 12; y += 9) { g.moveTo(-1, y); g.lineTo(1, y + 2); } }, 0.35)),
  pc(L([[-2.6, len - 8, 1], [2.6, len - 8, 1], [2.8, len + 1, 1], [-2.8, len + 1, 1]].map(([x, y, s]) => [x * (len > 60 ? 1.6 : 1), y, s])), gold, { cut: (c) => c.incise(0.5, (g) => { g.moveTo(-2, len - 4); g.lineTo(2, len - 4); }, 0.6) }),
  pc(L([[-2.6, -butt + 8, 1], [2.6, -butt + 8, 1], [2.8, -butt - 1, 1], [-2.8, -butt - 1, 1]].map(([x, y, s]) => [x * (len > 60 ? 1.6 : 1), y, s])), gold),
], [], 416);
// 雌雄金鞭 — 聞太師's segmented golden rods (a 鞭 here is a jointed iron club, not a lash)
const jinbian = (gold, grip) => P([
  pc(L([[-1.6, -6, 1], [1.6, -6, 1], [1.6, 4, 1], [-1.6, 4, 1]]), grip),
  pc(L([[-4, 3, 1], [4, 3, 1], [3, 5.6, 1], [-3, 5.6, 1]]), gold),
  ...[0, 1, 2, 3, 4, 5].map((i) => pc(L([[-2.2 + i * 0.12, 6 + i * 5.4], [2.2 - i * 0.12, 6 + i * 5.4], [2.8 - i * 0.12, 8.6 + i * 5.4], [2.2 - i * 0.12, 11 + i * 5.4], [-2.2 + i * 0.12, 11 + i * 5.4], [-2.8 + i * 0.12, 8.6 + i * 5.4]]), gold, { noRim: i % 2 === 1 })),
  pc(L([[-1.2, 38], [1.2, 38], [0, 42, 1]]), gold),
], [], 417);
// 日月雙刀 — 扈三娘: a broad curved sabre (sun blade); the moon blade hangs in the back hand
const sabre = (iron, gold, red) => P([
  pc(L([[-1.4, -5, 1], [1.4, -5, 1], [1.4, 3, 1], [-1.4, 3, 1]]), '#5a2e1e'),
  pc(L([[-4.2, 2.4, 1], [4.2, 2.4, 1], [3.6, 5, 1], [-3.6, 5, 1]]), gold),
  pc(L([[-1.8, 5], [3, 5], [5.4, 18], [5.2, 30], [2.6, 38, 1], [1.2, 30], [-0.6, 18]]), iron, { cut: (c) => c.incise(0.5, (g) => SL.curve(g, [[1, 7], [3, 18], [3, 30]]), 0.45) }),
  pc(band(O([[0, -5], [-3, -9], [-2, -14]]), (t) => 1 - t * 0.5), red),
], [], 418);
// 紅錦套索 — a coiled red rope with a loop (hangs at the hip, flung in the attack)
const lasso = (red) => P([pc(band(O([[0, 0], [5, 4], [2, 10], [-4, 8], [-2, 2], [4, 1], [7, 7], [3, 14]]), () => 0.9), red, { noRim: true }),
  pc(ellipse(3.4, 18, 4.4, 5, 0.2, 36), red, { cut: (c) => c.fill((g) => pathPoly(g, ellipse(3.4, 18, 3, 3.6, 0.2, 30))) })], [], 419);
// 漁叉 — 張順's short fishing fork
const yucha = (wood, iron) => P([shaft(-18, 26, 0.9, wood),
  pc(L([[-4.6, 25, 1], [4.6, 25, 1], [4.6, 36, 1], [3.6, 30], [1, 30], [0.8, 38, 1], [-0.8, 38, 1], [-1, 30], [-3.6, 30], [-4.6, 36, 1]]), iron)], [], 420);
// 降妖寶杖 — 沙悟淨: a straight staff with gold hoops and a 如意 cloud head (not 魯智深's crescent spade)
const xiangyao = (wood, gold) => P([shaft(-38, 42, 1.2, wood),
  ...[-30, -6, 18].map((y) => pc(L([[-2.4, y, 1], [2.4, y, 1], [2.4, y + 3, 1], [-2.4, y + 3, 1]]), gold)),
  pc(L([[0, 40], [5, 42], [6.4, 47], [3, 50], [0, 47.4], [-3, 50], [-6.4, 47], [-5, 42]]), gold, { cut: (c) => c.fill((g) => M.dot(g, 0, 45, 1.3)) })], [], 421);
// 彈弓 — 二郎's 金弓銀彈 slingshot (the 鳴弦 mode)
const slingshot = (wood) => P([shaft(-2, 10, 0.9, wood), pc(band(O([[-6, 18], [-4, 12], [0, 10], [4, 12], [6, 18]]), () => 0.9), wood)], [], 422);

// =====================================================================================================
// ⑤ A 錦帆賊 — 甘寧 (三國演義): a 長江 river raider who flew brocade sails and wore bells at his belt, so
// people heard him before they saw him; shot down 凌操 with an arrow, then raided 曹 camp with 百騎 at night.
// =====================================================================================================
function ganNing(S) {
  const C = { robe: '#2e6a8a', robe2: '#1f4e68', brocade: '#d8542e', brocade2: '#a83a22', gold: '#e8b040', skin: '#eab48a', hair: '#2a1e1e', pants: '#e8d6b0', boot: '#33242a', bow: '#7a4422', bell: '#e8a838' };
  const torso = P([
    pc(torsoStd(1.05), C.robe, { cut: (c) => c.fill((g) => { M.wave(g, -2, 14, 3.4, 0, 1); M.wave(g, -2, 23, 3, 0, -1); }) }),
    pc(L([[-3, -6.6], [1.4, -6.8], [6, 5], [8.4, 13], [6.2, 14.6, 1], [2.6, 7], [-1.4, -1]]), C.skin),
    sashP(C.brocade2, 1.05),
    ...[-6, -1.6, 2.8].map((x, i) => bell(x, 34.6 + (i % 2) * 1.4, 4.8, C.bell)), // 腰間繫鈴
  ], [], 431);
  // 錦帆: a brocade cape cut like a battened sail, streaming back in the island wind
  const cape = P([pc(deco(L([[-2, -6], [4, -4], [0, 8], [-10, 30], [-30, 40, 1], [-26, 22], [-16, 4], [-8, -4]]), 'scallop', 3.4, 1.3, (p) => (p.x < -10 ? 1 : 0)), C.brocade,
    { cut: (c) => { c.incise(0.8, (g) => { for (let i = 1; i < 4; i++) SL.line(g, [[-4 - i * 3, -2 + i * 7], [-12 - i * 5.4, 8 + i * 9]]); }, 0.55); c.fill((g) => M.cloud(g, -16, 22, 3, 0, -1)); } })], [[-2, -5, 1.6]], 432);
  const head = P([
    pc(faceProfile({ nose: 0.6, jaw: 0.8 }), C.skin, { cut: (c) => { c.paint('#1e1010', 0.9, MASK.browSweep); c.paint('#d23a2a', 0.45, MASK.cheek); ringEye(c, 5.6, -1.6, 1.3); } }),
    pc(L([[-10.6, 3], [-11, -6], [-4, -11.6], [4, -11], [7.6, -6, 1], [0, -6.2], [-6, -2]]), C.hair),
    // brocade headscarf with two long tails in the wind
    pc(band(O([[-11, -5], [-2, -9.6], [7, -7.6]]), () => 2), C.brocade, { cut: (c) => c.fill((g) => M.lozenge(g, -2, -9.4, 1.2, 1.4)) }),
    pc(band(O([[-10.4, -5], [-17, -8], [-26, -6], [-32, -10]]), (t) => 1.8 - t * 0.9), C.brocade),
    pc(band(O([[-10.4, -4], [-16, -2], [-24, 1], [-29, -1]]), (t) => 1.6 - t * 0.8), C.brocade2),
    pc(deco(L([[-1, 4.4], [5, 6], [9.6, 6.6], [8, 10, 1], [2, 11], [-3, 8]]), 'saw', 1.6, 1.3, below(7, 1)), C.hair),
  ], [[0, 14, RV]], 433);
  const quiver = P([pc(L([[-3.2, 0, 1], [3.2, 0, 1], [2.8, 22, 1], [-2.8, 22, 1]]), C.robe2, { cut: (c) => c.fill((g) => M.wave(g, 0, 11, 2.2, 0, 1)) }),
    ...[-1.8, 0.6].map((x) => pc(L([[x - 1, -1, 1], [x + 1, -1, 1], [x + 1.4, -6], [x, -8, 1], [x - 1.4, -6]]), '#f0e6d0', { noRim: true }))], [], 434);
  const bowP = P([pc(band(O([[-19, 16], [-11, 23.4], [0, 25.6], [11, 23.4], [19, 16]]), (t) => 1.5 - Math.abs(t - 0.5) * 1.4), C.bow),
    ...[[-19, 16], [19, 16]].map(([x, y]) => pc(ellipse(x, y + 1.6, 1.8, 1.8, 0, 14), C.gold))], [], 435);
  return {
    key: 'gan', bell: 5, name: '錦帆賊', who: '甘寧', src: '三國演義 · 甘寧（興霸）', weapon: '鐵胎弓 + 腰鈴（近身用弓梢與短刀）',
    fit: '長江水賊出身，腰繫銅鈴、聽鈴便知錦帆賊到 —— 鈴聲就是汐的預警；「百騎劫曹營」打一下就撤，正是霧步繞背 + 後跳連射，撤退時喘息就是破局點。',
    moves: ['錦帆繞背：閃身繞到背後，鈴先響', '鈴響連珠：後跳拉開、連射兩箭', '百騎劫營：近身三連刺後立刻撤回喘息'],
    S, atk: 'draw', bow: true, shot: 'arrow',
    plates: [
      { bone: 'torso', def: cape, at: [-2, -1], swing: 0.05 },
      { bone: 'torso', def: quiver, at: [-8, -2], rot: 0.5 },
      { bone: 'uaB', def: armU({ skin: C.skin, sleeve: C.robe2, len: 10 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.skin, bracer: C.brocade2, fist: C.skin, fs: 5.6 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 6.8 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, w: 5.2, wrap: C.boot, kind: 'greave', top: 10 }), back: 1 }, { bone: 'ftB', def: footP('boot', C.boot), back: 1 },
      { bone: 'thB', def: panel({ dye: C.robe2, len: 24, hem: 'saw' }), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 6.8 }) }, { bone: 'shF', def: shinP({ dye: C.pants, w: 5.2, wrap: C.boot, kind: 'greave', top: 10 }) }, { bone: 'ftF', def: footP('boot', C.boot) },
      { bone: 'thF', def: panel({ dye: C.robe, len: 24, hem: 'saw', cut: (c) => c.fill((g) => M.wave(g, 2, 13, 2.8, 0, 1)) }) },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.skin, sleeve: C.robe, len: 10 }) }, { bone: 'faF', def: armF({ dye: C.skin, bracer: C.brocade, fist: C.skin, fs: 5.6 }) },
      { bone: 'faF', def: bowP },
    ],
  };
}

// =====================================================================================================
// ⑤ B 浪裡白條 — 張順 (水滸傳): 潯陽江 fishmonger, "一身雪練也似白肉", could stay under water seven days; when
// 李逵 beat him on the bank he lured him into the river and dunked him until he was spent.
// =====================================================================================================
function zhangShun(S) {
  const C = { skin: '#f6eee0', skin2: '#e4d8c4', wave: '#3e8ab0', cloth: '#2c5e7e', scarf: '#e8e0c8', pants: '#3a6e8e', iron: '#b8c4cc', wood: '#7a5230', hair: '#1e1a22' };
  const torso = P([
    pc(torsoStd(0.98), C.skin, { cut: (c) => { c.paint(C.wave, 0.55, (g) => { M.wave(g, 0, 8, 3.4, 0, 1); M.wave(g, -2, 18, 3, 0, -1); M.wave(g, 2, 25, 2.6, 0, 1); }); c.incise(0.6, (g) => SL.curve(g, [[2, 2], [6, 5], [9, 3]]), 0.35); } }),
    pc(deco(L([[-9, 27], [0, 26.4], [8.8, 27], [9.6, 40, 1], [-9.4, 40, 1]]), 'wave', 3, 1.2, below(38, 1)), C.cloth, { cut: (c) => c.fill((g) => M.wave(g, 0, 33, 2.6, 0, 1)) }),
  ], [], 441);
  const head = P([
    pc(faceProfile({ nose: 0, jaw: -0.2 }), C.skin, { cut: (c) => hollowFace(c, null, C.skin2) }),
    pc(L([[-10.4, 4], [-11, -6], [-4, -11.6], [4, -11], [7.4, -6.6, 1], [0, -6.4], [-6, -2], [-8, 6]]), C.hair),
    pc(band(O([[-10.8, -4.6], [-2, -9], [7, -7.4]]), () => 1.5), C.scarf),
    pc(band(O([[-10.4, -4.4], [-14.4, 0], [-15, 6], [-19, 9]]), (t) => 1.6 - t * 0.8), C.scarf), // knotted kerchief end
  ], [[0, 14, RV]], 442);
  const waveArm = (c) => c.paint(C.wave, 0.5, (g) => { M.wave(g, 0, 10, 2.4, 0, 1); M.wave(g, 0, 18, 2.2, 0, -1); });
  // a short coil of water at the feet (he fights half in the river)
  const splash = P([pc(deco(L([[-20, 4], [-12, -3], [-4, -1], [4, -5], [12, -1], [22, -3], [22, 5, 1], [-20, 5, 1]]), 'scallop', 4, 1.6, above(0, 2)), C.wave, { a: 0.55, cut: (c) => c.fill((g) => { M.wave(g, -8, 1, 2.6, 0, 1); M.wave(g, 10, 1, 2.4, 0, -1); }) })], [], 443);
  return {
    key: 'shun', bell: 5, name: '浪裡白條', who: '張順', src: '水滸傳 · 張順', weapon: '短漁叉（可擲）＋ 分水刺',
    fit: '岸上打不過李逵，就把他拖下江「淹得眼白」—— 整場的主題就是耗你的氣：他閃、他退、他等你亂按，你一喘他就撲上來；反過來把他的氣磨光，他也只能浮上來換氣。',
    moves: ['翻江：翻身潛到背後（閃避繞背）', '擲叉：後跳擲出兩柄短叉', '浪裡拖：貼身三刺，命中會吸走巡者的氣'],
    S, atk: 'throw',
    plates: [
      { bone: 'ftB', def: splash, at: [8, -3], hang: 1, only: 'idle' },
      { bone: 'uaB', def: armU({ skin: C.skin, skinCut: waveArm }), back: 1 }, { bone: 'faB', def: armF({ dye: C.skin, cut: waveArm, fist: C.skin, fs: 5.8 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 6.8 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.skin, w: 5, wrap: C.pants, top: 14 }), back: 1 }, { bone: 'ftB', def: footP('flat', C.skin), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 6.8, cut: (c) => c.fill((g) => M.wave(g, 0, 14, 2.4, 0, 1)) }) }, { bone: 'shF', def: shinP({ dye: C.skin, w: 5, wrap: C.pants, top: 14 }) }, { bone: 'ftF', def: footP('flat', C.skin) },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.skin, skinCut: waveArm }) },
      { bone: 'faF', def: yucha(C.wood, C.iron), at: GRIP, rot: 0.15 },
      { bone: 'faF', def: armF({ dye: C.skin, cut: waveArm, fist: C.skin, fs: 5.8 }) },
    ],
  };
}

// =====================================================================================================
// ⑤ C 捲簾大將 — 沙悟淨 (西遊記): the 流沙河 river ogre — "一頭紅焰髮蓬鬆…晦氣色臉", a necklace of nine skulls,
// the 降妖寶杖. Fought 八戒 to a draw again and again and simply dove back into the river whenever he tired.
// =====================================================================================================
function shaWujing(S) {
  const C = { face: '#4e6e86', hair: '#d2482a', robe: '#3a4a5a', robe2: '#2a3644', sand: '#c8a46a', bone: '#efe4c8', gold: '#e0a838', wood: '#6a4a2e', skin: '#5e7e94', pants: '#c8a46a', boot: '#2a2422' };
  const torso = P([
    pc(L([[-12.4, -5], [-2, -8], [8, -7], [13.4, -2], [14.4, 10], [12.6, 24], [10, 38], [11, 46, 1], [-11.4, 46, 1], [-11, 34], [-13.4, 18], [-14, 4]]), C.robe, { cut: (c) => c.fill((g) => { M.wave(g, -4, 20, 3.6, 0, 1); }) }),
    pc(deco(L([[-12, 28], [0, 27], [12.6, 28], [13, 44, 1], [-12, 44, 1]]), 'scallop', 3, 1.2, below(42, 1)), C.sand, { cut: (c) => c.fill((g) => { for (let i = 0; i < 3; i++) M.lozenge(g, -6 + i * 6, 37, 1.8, 2.6); }) }),
  ], [], 451);
  // 九個骷髏 — a necklace of nine pale skull beads (simple eye-hole beads, read as beads at game size)
  const beads = P([...[[-3, -6.6], [-1, -3], [1.6, 0.2], [4.6, 3], [7.8, 4.8], [11, 5], [13.4, 3.2]].map(([x, y], i) => pc(ellipse(x, y, 2.3, 2.4, 0, 18), C.bone, { noRim: true, cut: i % 2 ? undefined : (c) => c.fill((g) => { M.dot(g, x - 0.8, y - 0.3, 0.55); M.dot(g, x + 0.8, y - 0.3, 0.55); }) }))], [], 452);
  const head = P([
    // 紅焰髮: flame-cut red hair standing up and back
    pc(deco(L([[-11, 8], [-12.6, -4], [-8, -12], [0, -14], [6, -10.6], [3, -7], [-3, -3], [-7, 6]]), 'tooth', 2.6, 3, (p) => (p.y < -4 || p.x < -9 ? 1 : 0)), C.hair),
    pc(faceProfile({ nose: 1, jaw: 1.6 }), C.face, { cut: (c) => {
      c.paint('#f6ead0', 0.85, MASK.eyeLeaf); c.paint('#1a1414', 0.9, MASK.browSweep); ringEye(c, 5.6, -1.6, 1.5);
      c.paint('#d2482a', 0.75, (g) => pathPoly(g, L([[6, 6], [10, 6.4], [9.2, 9.6], [5.4, 9]])));
    } }),
    pc(deco(L([[-2, 4], [4, 5.6], [10, 6.2], [11.6, 10], [6, 14], [0, 13], [-4, 9]]), 'tooth', 1.6, 2.2, (p) => (p.y > 7 ? 1 : 0)), C.hair), // red beard
  ], [[0, 14, RV]], 453);
  const sandPuff = P([pc(deco(ellipse(0, 0, 16, 6, 0, 60), 'scallop', 4, 1.8, above(0, 2)), C.sand, { a: 0.55, cut: (c) => c.fill((g) => { M.cloud(g, -6, 0, 2.4, 0, 1); M.cloud(g, 7, 1, 2.2, 0, -1); }) })], [], 454);
  return {
    key: 'sha', bell: 5, name: '捲簾大將', who: '沙悟淨', src: '西遊記 · 沙悟淨（流沙河）', weapon: '降妖寶杖（金箍木杖，杖頭如意雲）',
    fit: '流沙河裡跟八戒打了一回又一回，打累了就鑽回河裡歇口氣 —— 「氣低就主動後退喘息」在原著裡就有；寶杖長、鑽沙繞背，噴沙代替飛箭，紅焰髮與骷髏串在遠處也認得出。',
    moves: ['流沙遁：沉進沙裡、從背後冒出', '噴沙：後退時揚起兩道沙箭', '寶杖三戳：近身連戳三下，戳完必縮回河裡喘'],
    S, atk: 'poke',
    plates: [
      { bone: 'ftF', def: sandPuff, at: [-14, 4], only: 'atk' },
      { bone: 'uaB', def: armU({ skin: C.skin, sleeve: C.robe2, len: 12, w: 6 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.skin, w: 5.4, bracer: C.gold, fist: C.skin, fs: 7.4 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 8.6, b: 1.2 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, w: 6.6, wrap: C.robe2, top: 12 }), back: 1 }, { bone: 'ftB', def: footP('flat', C.boot), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 8.6, b: 1.2 }) }, { bone: 'shF', def: shinP({ dye: C.pants, w: 6.6, wrap: C.robe2, top: 12 }) }, { bone: 'ftF', def: footP('flat', C.boot) },
      { bone: 'torso', def: beads },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.skin, sleeve: C.robe, len: 12, w: 6 }) },
      { bone: 'faF', def: xiangyao(C.wood, C.gold), at: GRIP, rot: 0.1 },
      { bone: 'faF', def: armF({ dye: C.skin, w: 5.4, bracer: C.gold, fist: C.skin, fs: 7.4 }) },
    ],
  };
}

// =====================================================================================================
// ⑥ A 二郎顯聖真君 — 楊戩 (西遊記 ch.6 / 封神演義): 三山飛鳳帽, 淡鵝黃袍, the third eye, 三尖兩刃刀, 哮天犬; in the
// chase with 悟空 every transformation was answered by its counter (sparrow → hawk, fish → osprey) and he
// finally brought him down with a pellet from his slingshot. Three answers = three styles.
// =====================================================================================================
function erlang(S) {
  const C = { robe: '#e8c860', robe2: '#c8a040', armor: '#8a9cb0', armor2: '#6a7c92', skin: '#f2d2a8', hat: '#3a4a7a', gold: '#e8b040', wood: '#5a3a24', iron: '#c8d2dc', red: '#d23a2a', dog: '#4a4040', pants: '#f0e4c4', boot: '#2a2a3a' };
  const torso = P([
    pc(torsoStd(1.05), C.robe, { cut: (c) => c.fill((g) => M.cloud(g, -3.4, 22, 3.2, 0, 1)) }),
    pc(deco(L([[-10, -2], [0, -4], [10.6, -1], [10, 20], [-9.2, 21]]), 'scallop', 3.2, 1.2, below(18, 2)), C.armor, { cut: (c) => c.fill((g) => { for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) M.lozenge(g, -5.6 + i * 6 + r * 3, 5 + r * 7, 1.8, 2.6); }) }),
    pc(ellipse(5, 8, 4, 4, 0, 30), C.gold, { cut: (c) => c.fill((g) => M.ruyi(g, 5, 8, 2.2)) }),
    sashP(C.red, 1.05),
  ], [], 461);
  const head = P([
    pc(faceProfile({ nose: 0 }), C.skin, { cut: (c) => {
      hollowFace(c, null, C.skin);
      c.paint(C.red, 0.95, (g) => pathPoly(g, L([[3.4, -9.6], [4.6, -7.4, 1], [3.4, -4.6], [2.2, -7.4, 1]]))); // 天眼 (vertical, red-lidded)
      c.fill((g) => M.lozenge(g, 3.4, -7.4, 0.55, 1.6));
    } }),
    // 三山飛鳳帽: three peaks + flared phoenix wings
    pc(L([[-11, 2, 1], [-11.4, -6], [-8, -10.6], [-8.4, -18, 1], [-4, -13], [-1, -21, 1], [2, -13], [6, -17, 1], [6.6, -9], [7.6, -7, 1], [0, -8.4], [-6.4, -4], [-8, 4]]), C.hat, { cut: (c) => c.fill((g) => M.ruyi(g, -1.4, -13, 2.2)) }),
    pc(deco(L([[-9, -9], [-16, -13], [-24, -12], [-20, -8], [-12, -6]]), 'saw', 1.8, 1.2, null), C.gold),
    pc(band(O([[-10.6, -1], [-14, 6], [-14, 14]]), (t) => 1.4 - t * 0.5), C.hat),
  ], [[0, 14, RV], [-1, -11, 1]], 462);
  const cape = P([pc(deco(L([[-2, -6], [4, -4], [0, 10], [-8, 34], [-20, 44, 1], [-18, 24], [-12, 4], [-7, -4]]), 'scallop', 3.4, 1.3, (p) => (p.x < -8 ? 1 : 0)), C.robe2, { cut: (c) => c.fill((g) => M.cloud(g, -12, 24, 3, 0, -1)) })], [[-2, -5, 1.5]], 463);
  // 哮天犬: a small leather hound sitting at his heel
  const dog = P([
    pc(L([[-10, 0, 1], [-8, -7], [-3, -9], [2, -8], [5, -12], [8.6, -14], [11.6, -12.4], [14, -11, 1], [12, -9], [8, -8.6], [7, -3], [8, 0, 1], [4.6, 0, 1], [3.4, -3], [-4, -3.4], [-5.4, 0, 1]]), C.dog,
      { cut: (c) => { c.fill((g) => M.dot(g, 9.4, -12.6, 0.7)); c.fill((g) => M.cloud(g, -2.4, -5.6, 1.6, 0, 1)); } }),
    pc(band(O([[-9.6, -4], [-13, -9], [-12, -14]]), (t) => 1.2 - t * 0.6), C.dog),
    pc(L([[6.6, -13.6], [7, -18, 1], [9.4, -14.4]]), C.dog),
  ], [], 464);
  return {
    key: 'erlang', bell: 6, name: '二郎真君', who: '楊戩', src: '西遊記 第六回 · 二郎顯聖真君（亦見封神演義）', weapon: '三尖兩刃刀 ＋ 金弓銀彈（彈弓）＋ 哮天犬',
    fit: '跟悟空鬥變化：雀變鷹、魚變魚鷹，每一變都換成剋制的那一招 —— 正是「三風格輪替、看清楚再應對」。鐘響換招：刀＝礪岩、化身追擊＝霧步、彈弓＝鳴弦；換招瞬間天眼一閉，就是 40 幀空檔。',
    moves: ['劈山：三尖刀高舉劈下（礪岩，帶護體）', '化鷹：貼著你的閃避方向撲過去（霧步）', '金弓銀彈：連發彈丸，第三發帶繫鈴減速（鳴弦）'],
    S, atk: 'overhead',
    plates: [
      { bone: 'ftB', def: dog, at: [-20, 4], hang: 1, sc: 1.35, only: 'idle' },
      { bone: 'torso', def: cape, at: [-2, -1], swing: 0.04 },
      { bone: 'uaB', def: armU({ skin: C.robe, sleeve: C.armor2, len: 11 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.robe, bracer: C.armor2, fist: C.skin, fs: 5.8 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, wrap: C.boot, kind: 'greave', top: 8 }), back: 1 }, { bone: 'ftB', def: footP('boot', C.boot), back: 1 },
      { bone: 'thB', def: panel({ dye: C.armor2, len: 24, hem: 'scallop' }), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'torso', def: slingshot(C.wood), at: [-7, 30], rot: 0.3 },
      { bone: 'thF', def: thighP({ dye: C.pants }) }, { bone: 'shF', def: shinP({ dye: C.pants, wrap: C.boot, kind: 'greave', top: 8 }) }, { bone: 'ftF', def: footP('boot', C.boot) },
      { bone: 'thF', def: panel({ dye: C.armor, len: 24, hem: 'scallop', cut: (c) => c.fill((g) => M.lozenge(g, 2, 11, 2, 3)) }) },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.robe, sleeve: C.armor, len: 11 }) },
      { bone: 'faF', def: sanjian(C.wood, C.iron, C.red), at: GRIP, rot: 0 },
      { bone: 'faF', def: armF({ dye: C.robe, bracer: C.armor, fist: C.skin, fs: 5.8 }) },
    ],
  };
}

// In the game 二郎 (boss ⑥) fights in three stances, each with its own silhouette (src/bosspuppet.js):
//   dao 劈山式 — the board design minus the hound (sent off): 三尖刀 in hand, slingshot at the belt
//   ying 化鷹式 — the cape becomes a pair of cut-leather hawk wings (西遊記 ch.6: 「變作一隻餓鷹兒」)
//   dan 金彈式 — the slingshot in hand, the blade slung across his back, 哮天犬 at his heel
const hawkWings = (f1, f2) => P([
  pc(deco(L([[0, -6], [6, -4], [3, 6], [-6, 16], [-18, 22], [-32, 20, 1], [-46, 10], [-58, -4, 1], [-44, -6], [-30, -10], [-14, -10]]), 'saw', 4.2, 2.2, (p) => (p.y > 4 && p.x < -8 ? 1 : 0)), f2,
    { cut: (c) => c.fill((g) => { for (let i = 0; i < 4; i++) M.lozenge(g, -14 - i * 10, 2 + i * 1.6, 1.6, 4.4); }) }),
  pc(deco(L([[2, -4], [-4, 2], [-16, 4], [-30, 0], [-42, -8, 1], [-28, -16], [-12, -14]]), 'saw', 3, 1.6, (p) => (p.y > -6 && p.x < -6 ? 1 : 0)), f1,
    { cut: (c) => c.fill((g) => { M.cloud(g, -16, -6, 2.4, 0, 1); M.cloud(g, -30, -6, 2, 0, 1); }) }),
], [[-1, -5, 1.5]], 466);
const bigSling = (wood, sinew) => P([
  shaft(-4, 12, 1.2, wood),
  pc(band(O([[-8, 26], [-6.4, 17], [0, 12], [6.4, 17], [8, 26]]), () => 1.3), wood),
  pc(band(O([[-8, 25], [0, 20.4], [8, 25]]), () => 0.45), sinew),
  pc(ellipse(0, 20.4, 1.8, 1.8, 0, 16), '#d8dee6'),
], [], 467);
export function erlangStance(stance) {
  return (S) => {
    const d = erlang(S), out = [];
    const isDog = (p) => p.only === 'idle', isCape = (p) => p.bone === 'torso' && p.swing, isBelt = (p) => p.bone === 'torso' && p.rot === 0.3, isBlade = (p) => p.bone === 'faF' && p.at === GRIP;
    const blade = d.plates.find(isBlade);
    if (stance === 'dan') out.push({ bone: 'torso', def: blade.def, at: [-6, 14], rot: 2.75 });   // the blade across his back
    for (const p of d.plates) {
      if (isDog(p)) { if (stance === 'dan') out.push({ bone: 'ftB', def: p.def, at: [-24, 4], hang: 1 }); continue; }
      if (isCape(p) && stance === 'ying') { out.push({ bone: 'torso', def: hawkWings('#d8e4ee', '#9aaec2'), at: [-2, -1], swing: 0.06 }); continue; }
      if (isBelt(p) && stance === 'dan') continue;
      if (isBlade(p) && stance === 'dan') { out.push({ bone: 'faF', def: bigSling('#5a3a24', '#f0e4c4'), at: GRIP, rot: 0 }); continue; }
      out.push(p);
    }
    return { ...d, plates: out };
  };
}

// =====================================================================================================
// ⑥ B 三壇海會大神 — 哪吒 (封神演義 / 西遊記): the lotus-bodied boy god — twin buns, 紅肚兜, 乾坤圈, 混天綾,
// 火尖槍, 風火輪 under his feet. Three weapons, three styles; in 西遊 he fights with 三頭六臂, a new arm per weapon.
// Traditional 童子 opera / 皮影 iconography only.
// =====================================================================================================
function nezha(S) {
  const C = { skin: '#f6d6b0', bib: '#d8402e', bib2: '#a82e22', red: '#e04a3a', lotus: '#e88aa0', leaf: '#4e8a5a', gold: '#eab040', hair: '#241c28', wood: '#7a4a2a', iron: '#d0d8de', fire: '#ef7a2a', pants: '#4e8a5a' };
  const torso = P([
    pc(torsoStd(0.9), C.skin),
    // 紅肚兜 with a lotus cut
    pc(deco(L([[-7.4, -2], [-1, -5], [6, -3], [8.6, 6], [8, 20], [3, 30], [-4, 30], [-7.6, 18]]), 'scallop', 2.6, 1, below(26, 2)), C.bib, { cut: (c) => c.fill((g) => { M.ruyi(g, 0.8, 12, 3.4); }) }),
    // lotus-petal skirt
    pc(deco(L([[-8.6, 28], [0, 27], [8.4, 28], [10, 40, 1], [-9.6, 40, 1]]), 'scallop', 3.4, 1.8, below(37, 2)), C.lotus, { cut: (c) => c.incise(0.6, (g) => { for (let i = 0; i < 4; i++) SL.curve(g, [[-7 + i * 4.6, 39], [-6 + i * 4.6, 32], [-4 + i * 4.6, 29]]); }, 0.45) }),
  ], [], 471);
  const head = P([
    pc(faceProfile({ nose: -0.8, jaw: -0.8, crown: 0.6 }), C.skin, { cut: (c) => {
      hollowFace(c, null, C.skin);
      c.paint(C.red, 0.9, (g) => M.dot(g, 3.4, -7.6, 0.9)); // 眉心紅點
      c.paint(C.red, 0.4, MASK.cheek);
    } }),
    pc(L([[-10.4, 2], [-10.6, -6], [-5, -11.4], [3, -11.6], [7, -7, 1], [0, -6.6], [-6, -2]]), C.hair),
    // twin 髮髻 buns with red ribbons
    ...[[-6.4, -13.4], [1.6, -14.6]].map(([x, y]) => pc(ellipse(x, y, 3.6, 3.4, 0, 28), C.hair, { cut: (c) => c.incise(0.6, (g) => SL.ring(g, x, y, 2), 0.5) })),
    pc(band(O([[-6.4, -13], [-13, -10], [-19, -12]]), (t) => 1.2 - t * 0.5), C.red),
  ], [[0, 14, RV]], 472);
  // 風火輪: a wheel with flame cuts under each foot
  const wheel = P([pc(deco(ellipse(0, 0, 6.6, 6.6, 0, 48), 'tooth', 2.2, 2, null), C.fire, { cut: (c) => { c.fill((g) => pathPoly(g, ellipse(0, 0, 3.2, 3.2, 0, 24))); c.incise(0.6, (g) => SL.rays(g, 0, 0, 1, 5, 6), 0.5); } }),
    pc(ellipse(0, 0, 1.6, 1.6, 0, 14), C.gold)], [], 473);
  return {
    key: 'nezha', bell: 6, name: '三太子', who: '哪吒', src: '封神演義 · 哪吒（西遊記 托塔天王之子）', weapon: '火尖槍 ＋ 乾坤圈 ＋ 混天綾（腳踏風火輪）',
    fit: '三樣法寶各管一種打法 —— 火尖槍直刺（礪岩）、混天綾捲身閃避（霧步）、乾坤圈飛擲回旋（鳴弦）；換寶物前腳下風火輪先轉一圈、鐘一響，就是換風格的提示。',
    moves: ['火尖槍：蓄力長刺（礪岩，可完美格擋）', '混天綾：綾帶一捲、閃到身後（霧步）', '乾坤圈：擲出回旋圈，去一次回一次（鳴弦，兩段彈道）'],
    S, atk: 'thrust',
    plates: [
      { bone: 'uaB', def: armU({ skin: C.skin, w: 3.8 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.skin, w: 3.4, bracer: C.gold, fist: C.skin, fs: 5 }), back: 1 },
      { bone: 'faB', def: huntian(C.red), at: [0, 16], swing: 0.08 },
      { bone: 'faB', def: qiankun(C.gold), at: [0.8, 27.4], only: 'idle' },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 6 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.skin, w: 4.4, wrap: C.gold, kind: 'greave', top: 20 }), back: 1 }, { bone: 'ftB', def: footP('flat', C.bib2), back: 1 },
      { bone: 'ftB', def: wheel, at: [2, -1], back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 6 }) }, { bone: 'shF', def: shinP({ dye: C.skin, w: 4.4, wrap: C.gold, kind: 'greave', top: 20 }) }, { bone: 'ftF', def: footP('flat', C.bib2) },
      { bone: 'ftF', def: wheel, at: [2, -1] },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.skin, w: 3.8 }) },
      { bone: 'faF', def: huojian(C.wood, C.iron, C.fire), at: GRIP, rot: 0 },
      { bone: 'faF', def: armF({ dye: C.skin, w: 3.4, bracer: C.gold, fist: C.skin, fs: 5 }) },
    ],
  };
}

// =====================================================================================================
// ⑥ C 一丈青 — 扈三娘 (水滸傳): 扈家莊's woman general, 日月雙刀 and a 紅錦套索 that dragged 王英 from his
// saddle; the novel has her switch between twin sabres, the lasso and riding circles round the enemy.
// Opera 刀馬旦 language — 鳳冠-style helmet with a red 絨球, 靠旗-free so she stays distinct from 瓊英.
// =====================================================================================================
function huSanniang(S) {
  const C = { robe: '#3a7a8a', robe2: '#2a5a6a', gold: '#e8b040', skin: '#f6d6b0', red: '#d8342e', helm: '#e0a840', iron: '#d0d8e0', pants: '#f2e4cc', boot: '#3a2430', hair: '#221a24' };
  const torso = P([
    pc(torsoStd(0.95), C.robe, { cut: (c) => c.fill((g) => { M.cloud(g, -3, 20, 3, 0, 1); }) }),
    pc(deco(L([[-10, -4], [-3, -8.4], [5, -8], [10.4, -3], [9, 4], [3, 7], [-3, 6], [-9, 4]]), 'saw', 2.4, 1.1), C.red, { cut: (c) => c.fill((g) => M.ruyi(g, 0.4, -1.6, 2.4)) }), // 雲肩 (red, saw edge)
    pc(ellipse(4, 10, 3.4, 3.4, 0, 26), C.gold, { cut: (c) => c.fill((g) => M.dot(g, 4, 10, 1.4)) }),
    sashP(C.gold, 0.95),
  ], [], 481);
  const head = P([
    pc(L([[-10.4, -2], [-5, -8], [-1, -2], [-4, 8], [-9, 14], [-12, 4]]), C.hair),
    pc(faceProfile({ nose: -0.6, jaw: -0.4 }), C.skin, { cut: (c) => { hollowFace(c, null, C.skin); c.paint('#e85a6a', 0.45, MASK.cheek); } }),
    pc(deco(L([[-10.8, 0], [-10.6, -7], [-4, -12.4], [4, -12], [7.6, -6.4, 1], [0, -6.6], [-6, -3]]), 'scallop', 2.2, 0.9, above(-9, 1)), C.helm, { cut: (c) => c.fill((g) => M.ruyi(g, -2.4, -8.6, 2.2)) }),
    pc(deco(ellipse(-1.4, -14.6, 3, 3, 0, 26), 'tooth', 1, 0.9, null), C.red), // 絨球
    pc(band(O([[-9.6, -2], [-12, 8], [-11, 18]]), (t) => 1.2 - t * 0.4), C.red), // 鬢邊飄帶
  ], [[0, 14, RV]], 482);
  const moonBlade = P([pc(L([[-1.2, -4, 1], [1.2, -4, 1], [1.2, 2, 1], [-1.2, 2, 1]]), '#5a2e1e'), pc(L([[-3.4, 2, 1], [3.4, 2, 1], [3, 4, 1], [-3, 4, 1]]), C.gold),
    pc(L([[-1.6, 4], [2.6, 4], [4.4, 16], [3.6, 26], [1.4, 32, 1], [0.6, 24], [-0.6, 14]]), C.iron)], [], 483);
  return {
    key: 'hu', bell: 6, name: '一丈青', who: '扈三娘', src: '水滸傳 · 扈三娘', weapon: '日月雙刀 ＋ 紅錦套索',
    fit: '原著裡她一會兒雙刀近戰、一會兒拋紅錦套索把人拖下馬、一會兒撥馬繞圈 —— 三種打法正好對應三種風格；換套路前先把刀交到另一隻手（看得見的換招動作）。',
    moves: ['日月斬：雙刀一上一下連劈（礪岩，第二刀帶護體）', '回馬刀：轉身退開再回身斬（霧步）', '紅錦套索：拋索拉近 —— 格擋不住，要閃（鳴弦）'],
    S, atk: 'slash',
    plates: [
      { bone: 'uaB', def: armU({ skin: C.robe2, sleeve: C.robe2, len: 13, w: 4 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.skin, w: 3.6, bracer: C.gold, fist: C.skin, fs: 5.2 }), back: 1 },
      { bone: 'faB', def: moonBlade, at: GRIP, rot: 2.6, back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 6.6 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, w: 5, wrap: C.boot, kind: 'greave', top: 10 }), back: 1 }, { bone: 'ftB', def: footP('up', C.boot), back: 1 },
      { bone: 'thB', def: panel({ dye: C.robe2, len: 30 }), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'torso', def: lasso(C.red), at: [-8, 33], swing: 0.05 },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 6.6 }) }, { bone: 'shF', def: shinP({ dye: C.pants, w: 5, wrap: C.boot, kind: 'greave', top: 10 }) }, { bone: 'ftF', def: footP('up', C.boot) },
      { bone: 'thF', def: panel({ dye: C.robe, len: 30, cut: (c) => c.fill((g) => M.cloud(g, 2, 20, 2.8, 0, 1)) }) },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.robe, sleeve: C.robe, len: 13, w: 4 }) },
      { bone: 'faF', def: sabre(C.iron, C.gold, C.red), at: GRIP, rot: 0 },
      { bone: 'faF', def: forearm(C.skin, 3.6, C.gold) }, { bone: 'faF', def: bareFist(C.skin, 5.2) },
    ],
  };
}

// =====================================================================================================
// ⑦ A 齊天大聖 — 孫悟空 (西遊記): 鳳翅紫金冠, 鎖子黃金甲, 藕絲步雲履, the 如意金箍棒 that grows to any size;
// 七十二變 lets him wear any earlier boss's form — the final exam. Traditional 猴臉 (金臉紅倒桃).
// =====================================================================================================
function qitian(S) {
  const C = { armor: '#e0a838', armor2: '#b07e28', face: '#e8b43a', fur: '#b8782e', gold: '#f0c040', crown: '#8a4aa0', plume: '#e8b860', red: '#d02a1a', cape: '#c8402a', iron: '#5e6874', pants: '#e8d6a8', boot: '#4a3020', tiger: '#efa02c' };
  const torso = P([
    pc(L([[-10, -5], [-1, -7], [6, -6.4], [11, -2.6], [12, 7], [9, 20], [7.6, 31], [9.6, 43], [0, 45], [-9.6, 43], [-8.2, 31], [-9.8, 18], [-11, 5]]), C.armor,
      { cut: (c) => c.clip(inset2(-8, -2, 9, 24), () => c.fill((g) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) M.lozenge(g, -6 + i * 6 + (r % 2) * 3, 2 + r * 7.6, 1.9, 2.6); })) }),
    pc(deco(L([[-10, 28], [0, 27.4], [9.8, 28], [10.6, 40], [-10, 40]]), 'tooth', 2.4, 2, below(37, 2)), C.tiger, { cut: (c) => c.paint('#2a160c', 0.9, (g) => { for (let i = 0; i < 4; i++) { const x = -6 + i * 4.6; pathPoly(g, L([[x, 29], [x + 1.8, 33], [x + 0.6, 39], [x - 0.6, 33]])); } }) }),
    pc(L([[-10, 27], [0, 26.4], [9.8, 27], [9.8, 30], [0, 29.6], [-10, 30]]), C.red),
  ], [], 491);
  const cape = P([pc(deco(L([[-2, -6], [4, -4], [0, 10], [-8, 32], [-22, 42, 1], [-18, 22], [-12, 4], [-7, -4]]), 'scallop', 3.4, 1.3, (p) => (p.x < -8 ? 1 : 0)), C.cape, { cut: (c) => c.fill((g) => { M.cloud(g, -11, 20, 3, 0, -1); }) })], [[-2, -5, 1.5]], 492);
  const faceM = L([[-8, 6], [-9.6, -1], [-7.4, -8.4], [-1, -10.6], [4.6, -8.6], [7.4, -4.6, 1], [8.4, -2.4], [8.2, 0.6], [12.6, 2.4], [13, 4.6, 1], [11.4, 5.4], [12, 7, 1], [9, 8.8], [5, 10.4], [3.4, 18, 1], [-4.6, 18, 1], [-6.4, 10]]);
  const head = P([
    pc(deco(L([[-10.6, 6], [-11.6, -2], [-9, -9.6], [-2, -12.6], [5, -10.4], [7.2, -5], [3, -4], [-3, 2], [-6, 11]]), 'saw', 1.9, 1.5, behind(4, 3)), C.fur),
    pc(faceM, C.face, { cut: (c) => {
      c.paint(C.red, 0.85, (g) => pathPoly(g, L([[1.6, -6.8], [5, -8], [8, -4.2], [8.6, 0.8], [6.4, 4], [3.4, 0.4], [1.4, -2]])));
      c.paint('#fff2d6', 0.85, (g) => pathPoly(g, ellipse(5.4, -2.2, 2.3, 1.6, -0.2, 20)));
      c.fill((g) => eyeSlit(g, 5.6, -2.2, 0.9));
      c.incise(0.6, (g) => { g.moveTo(9, 4.4); g.lineTo(12.2, 4.4); }, 0.7);
    } }),
    // 鳳翅紫金冠: a purple-gold cap with two upswept phoenix wings
    pc(L([[-10.4, -3], [-9.6, -10], [-3, -14], [4, -12.6], [7, -7.6, 1], [0, -7.6], [-6, -4]]), C.crown, { cut: (c) => c.fill((g) => M.ruyi(g, -2, -10.4, 2.2)) }),
    pc(deco(L([[-6, -12], [-12, -19], [-18, -20], [-14, -15], [-9, -10]]), 'saw', 1.6, 1.1, null), C.gold),
    pc(deco(L([[1, -13], [5, -20], [10, -22], [8, -16], [4, -11]]), 'saw', 1.6, 1.1, null), C.gold),
    pc(band(O([[-10.4, -4.2], [-2, -9], [6.6, -7.6]]), () => 1.3), C.gold),
  ], [[0, 14, RV]], 493);
  const plume = (len) => P([pc(band(O([[0, 0], [-6, -8], [-16, -13], [-28, -11], [-len, -4]]), (t) => 1.3 * (1 - t) + 0.35), C.plume, { cut: (c) => c.slit(0.4, (g) => SL.curve(g, [[-3, -4], [-15, -11.6], [-28, -9.6]])) })], [[0, 0, 1]], 494);
  const tail = P([pc(band(O([[0, 0], [-6, 4], [-9, 12], [-6, 19], [-9, 26], [-15, 27]]), (t) => 1.9 * (1 - t * 0.6)), C.fur)], [[0, 0, 1.5]], 495);
  return {
    key: 'wukong', bell: 7, name: '齊天大聖', who: '孫悟空', src: '西遊記 · 孫悟空（大鬧天宮）', weapon: '如意金箍棒（可大可小）',
    fit: '七十二變：第一階段直接變成前面六位關主的樣子出他們的招（預警縮短）；簽名招「一棒擎天」—— 頭上紅驚嘆，金箍棒長到整個畫面，無法格擋只能跳或閃，收棒 50 幀就是唯一大破綻。',
    moves: ['七十二變：輪流化成前六關關主、借他們的招', '筋斗雲：一個筋斗翻到你身後', '一棒擎天（簽名招）：棒長滿全屏、無法格擋，收棒 50 幀'],
    S, atk: 'heavy', sig: true, atkX: 200,
    plates: [
      { bone: 'head', def: plume(42), at: [-4, -12], swing: 0.05 }, { bone: 'head', def: plume(36), at: [-1, -13], swing: 0.07 },
      { bone: 'torso', def: tail, at: [-8, 38], swing: 0.06 },
      { bone: 'torso', def: cape, at: [-2, -1], swing: 0.04 },
      { bone: 'uaB', def: armU({ skin: C.fur, sleeve: C.armor2, len: 11, hem: 'saw' }), back: 1 }, { bone: 'faB', def: armF({ dye: C.fur, bracer: C.gold, fist: C.fur, fs: 6 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 7, b: 1.4 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, wrap: C.boot, kind: 'greave', top: 14 }), back: 1 }, { bone: 'ftB', def: footP('up', C.boot), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 7, b: 1.4 }) }, { bone: 'shF', def: shinP({ dye: C.pants, wrap: C.boot, kind: 'greave', top: 14 }) }, { bone: 'ftF', def: footP('up', C.boot) },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.fur, sleeve: C.armor, len: 11, hem: 'saw' }) },
      { bone: 'faF', def: jingu(C.iron, C.gold, 40), at: GRIP, rot: 1.45, only: 'idle' },
      { bone: 'faF', def: jingu(C.iron, C.gold, 110, 24), at: GRIP, rot: 0.3, only: 'atk' },
      { bone: 'faF', def: armF({ dye: C.fur, bracer: C.gold, fist: C.fur, fs: 6 }) },
    ],
  };
}
// rectangle as a clip polygon
function inset2(x0, y0, x1, y1) { return [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]; }

// =====================================================================================================
// ⑦ B 關雲長 — 關羽 (三國演義): 面如重棗、臥蠶眉、丹鳳眼、髯長二尺 — the red opera face, 綠袍, 青龍偃月刀.
// 過五關斬六將: he cut through every gate on the road — the final exam that tests all six earlier lessons.
// =====================================================================================================
function guanYu(S) {
  const C = { robe: '#2e7a4a', robe2: '#225c38', armor: '#c8a040', armor2: '#9a7a30', face: '#c8382a', beard: '#1a1414', hat: '#2a5a3a', gold: '#e8b040', wood: '#5a3a22', iron: '#c8d2dc', pants: '#e8dcc0', boot: '#1e1a1a', skin: '#c8382a' };
  const torso = P([
    pc(L([[-13, -5], [-2, -8.6], [8.6, -7.4], [14.4, -2], [15.4, 10], [14.6, 24], [11.6, 38], [12.4, 46, 1], [-12.4, 46, 1], [-11.6, 34], [-14, 18], [-14.6, 4]]), C.robe, { cut: (c) => c.fill((g) => M.cloud(g, -6, 24, 3.4, 0, 1)) }),
    pc(deco(L([[-13.6, -3], [0, -6], [14.6, -2], [14.4, 24], [-13, 25]]), 'scallop', 4, 1.4, below(22, 2)), C.armor, { cut: (c) => c.fill((g) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) M.lozenge(g, -9 + i * 6.6 + (r % 2) * 3.3, 3 + r * 7, 1.9, 2.5); }) }),
    pc(L([[-13.2, 29], [0, 28.2], [13.4, 29], [13.6, 34], [0, 33.4], [-13.2, 34]]), C.gold, { cut: (c) => c.fill((g) => M.ruyi(g, 2, 30.8, 2.4)) }),
  ], [[-8, 31.4, 1.4], [10, 31.4, 1.4]], 501);
  const head = P([
    pc(faceProfile({ nose: 0.6, jaw: 1.2 }), C.face, { cut: (c) => {
      c.paint('#1a1010', 0.95, (g) => pathPoly(g, L([[1.4, -4], [4.4, -6.6], [9, -5.4], [8.8, -4], [4.6, -5], [2, -2.8]]))); // 臥蠶眉
      c.paint('#f6ead6', 0.9, (g) => pathPoly(g, L([[3, -2.4], [6, -3.2], [8.8, -2], [6, -1.2]]))); // 丹鳳眼 white
      c.fill((g) => eyeSlit(g, 6, -2.2, 0.8));
      c.paint('#1a1010', 0.8, (g) => { M.dot(g, 4.6, -8.4, 0.7); });
    } }),
    // 美髯: a long three-strand beard down the chest
    pc(deco(L([[-3, 4], [4, 5.4], [10, 6], [11, 12], [9, 24], [6, 34, 1], [3, 24], [0, 14], [-4, 10]]), 'tooth', 1.8, 1.2, (p) => (p.y > 10 ? 1 : 0)), C.beard, { cut: (c) => c.slit(0.5, (g) => { SL.curve(g, [[4, 10], [6, 20], [5.6, 28]]); }) }),
    // 夫子盔 / 綠巾 with a red pompom and hanging tails
    pc(L([[-11, 2, 1], [-11.4, -6], [-5, -12.6], [4, -12.4], [8.4, -6.6, 1], [0, -7.4], [-6.4, -3], [-8, 6]]), C.hat, { cut: (c) => c.fill((g) => M.ruyi(g, -3, -8.6, 2.4)) }),
    pc(deco(ellipse(-1, -14.8, 2.8, 2.8, 0, 24), 'tooth', 1, 0.9, null), '#d23a2a'),
    pc(band(O([[-10.6, -2], [-14, 6], [-13, 16]]), (t) => 1.6 - t * 0.6), C.hat),
  ], [[0, 14, RV]], 502);
  const cape = P([pc(deco(L([[-2, -6], [4, -4], [0, 12], [-10, 36], [-24, 46, 1], [-20, 24], [-14, 4], [-8, -4]]), 'scallop', 3.6, 1.4, (p) => (p.x < -9 ? 1 : 0)), C.robe2, { cut: (c) => c.fill((g) => M.cloud(g, -13, 26, 3.2, 0, -1)) })], [[-2, -5, 1.6]], 503);
  return {
    key: 'guan', bell: 7, name: '關雲長', who: '關羽', src: '三國演義 · 關羽（過五關斬六將）', weapon: '青龍偃月刀（八十二斤）',
    fit: '「過五關斬六將」—— 一路把前面每一關都斬過去，正好是綜合考試；簽名招「拖刀計」：佯敗拖刀退開、頭上紅驚嘆、回身一刀橫掃全場（無法格擋），收刀時刀頭插地 50 幀。紅臉長髯在任何尺寸都最好認。',
    moves: ['過五關：一套連招依序用前幾關的拳、刺、擲、崩', '溫酒斬：起手極快的一刀（完美格擋窗口不變）', '拖刀計（簽名招）：佯退 → 回身橫掃全屏，無法格擋'],
    S, atk: 'turnCut', sig: true,
    plates: [
      { bone: 'torso', def: cape, at: [-2, -1], swing: 0.04 },
      { bone: 'uaB', def: armU({ skin: C.robe, sleeve: C.robe2, len: 14, w: 6.6 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.robe2, w: 6, bracer: C.armor2, fist: C.skin, fs: 7.6 }), back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 9, b: 1.6 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, w: 7.2, wrap: C.armor2, kind: 'greave', top: 6 }), back: 1 }, { bone: 'ftB', def: footP('boot', C.boot), back: 1 },
      { bone: 'thB', def: panel({ dye: C.robe2, len: 32 }), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 9, b: 1.6 }) }, { bone: 'shF', def: shinP({ dye: C.pants, w: 7.2, wrap: C.armor, kind: 'greave', top: 6 }) }, { bone: 'ftF', def: footP('boot', C.boot) },
      { bone: 'thF', def: panel({ dye: C.robe, len: 32, cut: (c) => c.fill((g) => M.cloud(g, 2, 20, 3, 0, 1)) }) },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.robe, sleeve: C.robe, len: 14, w: 6.6 }) },
      { bone: 'faF', def: yanyue(C.wood, C.iron, C.gold), at: GRIP, rot: 0 },
      { bone: 'faF', def: armF({ dye: C.robe, w: 6, bracer: C.armor, fist: C.skin, fs: 7.6 }) },
    ],
  };
}

// =====================================================================================================
// ⑦ C 聞太師 — 聞仲 (封神演義): the old dynasty's last loyal guardian — a third eye in his brow that shoots
// white light when it opens, 雌雄金鞭, 黑麒麟. He holds the line to the very end (絕龍嶺).
// Opera language: 三眼 on a golden-faced mask, white long beard, black-and-gold court armour.
// =====================================================================================================
function wenZhong(S) {
  const C = { robe: '#2a2a3a', robe2: '#1e1e2c', armor: '#d8a83a', armor2: '#a87e2a', face: '#e8c060', beard: '#f2ece0', hat: '#2a2a3a', gold: '#f0c040', grip: '#5a2e1e', pants: '#3a3448', boot: '#1e1a1a', red: '#d23a2a' };
  const torso = P([
    pc(L([[-12.6, -5], [-2, -8.4], [8.4, -7.4], [14, -2], [15, 10], [14, 24], [11.4, 38], [12, 46, 1], [-12, 46, 1], [-11.4, 34], [-13.6, 18], [-14.2, 4]]), C.robe, { cut: (c) => c.fill((g) => M.ruyi(g, -6, 24, 4)) }),
    pc(deco(L([[-13, -3], [0, -6], [14, -2], [13.6, 24], [-12.6, 25]]), 'scallop', 3.8, 1.4, below(22, 2)), C.armor, { cut: (c) => { c.fill((g) => { M.dot(g, -5, 8, 2.2); M.dot(g, 5, 8, 2.2); }); c.slit(1, (g) => { g.moveTo(-6, 16); g.quadraticCurveTo(0, 20, 6, 16); }); } }), // 獸面 breastplate
    sashP(C.red, 1.4),
  ], [[-8, 31.4, 1.4], [10, 31.4, 1.4]], 511);
  const head = P([
    pc(faceProfile({ nose: 0.8, jaw: 1.4 }), C.face, { cut: (c) => {
      c.paint('#1a1010', 0.95, MASK.browSweep); ringEye(c, 5.6, -1.6, 1.4);
      c.paint('#fff6e0', 0.95, (g) => pathPoly(g, L([[3.4, -10.4], [4.8, -7.6, 1], [3.4, -4.6], [2, -7.6, 1]]))); // 第三眼 (white lid)
      c.fill((g) => M.lozenge(g, 3.4, -7.6, 0.6, 1.8));
    } }),
    pc(deco(L([[-3, 4], [4, 5.4], [10, 6], [11.4, 12], [9, 22], [5, 30, 1], [2, 20], [-1, 12], [-4.6, 9]]), 'tooth', 1.8, 1.2, (p) => (p.y > 10 ? 1 : 0)), C.beard, { cut: (c) => c.slit(0.5, (g) => SL.curve(g, [[4, 10], [6, 18], [5, 24]])) }),
    // 相貂 court cap with two long wings (帽翅)
    pc(L([[-11, 2, 1], [-11.4, -7], [-6, -13], [3, -13.4], [7.6, -7, 1], [0, -8], [-6.4, -3], [-8, 6]]), C.hat, { cut: (c) => c.fill((g) => M.ruyi(g, -3, -9.6, 2.4)) }),
    pc(band(O([[-10, -9], [-17, -13], [-24, -12]]), (t) => 1.2 + t * 0.8), C.hat),
    pc(L([[-1, -14], [2, -20], [4, -14]]), C.gold),
  ], [[0, 14, RV], [-23, -12, 1.2]], 512);
  const cape = P([pc(deco(L([[-2, -6], [4, -4], [0, 12], [-10, 36], [-24, 46, 1], [-20, 24], [-14, 4], [-8, -4]]), 'scallop', 3.6, 1.4, (p) => (p.x < -9 ? 1 : 0)), C.red, { cut: (c) => { c.fill((g) => M.cloud(g, -13, 24, 3.2, 0, -1)); } })], [[-2, -5, 1.6]], 513);
  return {
    key: 'wen', bell: 7, name: '聞太師', who: '聞仲', src: '封神演義 · 聞仲', weapon: '雌雄金鞭（一對節鞭）',
    fit: '殷商最後一個守到底的老臣 —— 「終鐘守」的身份最貼；眉心第三眼一睜就放白光，正好做「鳴鐘一擊」的紅驚嘆預警。雙鞭一快一重：雌鞭連打、雄鞭崩擊，前面學過的格擋 / 閃避 / 氣管理全都用得上。',
    moves: ['雌雄雙鞭：一輕一重交錯（快的要擋、重的要閃）', '黑麒麟衝：衝撞過場繞到背後', '神目白光（簽名招）：第三眼睜開 → 全屏白光，無法格擋'],
    S, atk: 'cleave', sig: true,
    plates: [
      { bone: 'torso', def: cape, at: [-2, -1], swing: 0.04 },
      { bone: 'uaB', def: armU({ skin: C.robe, sleeve: C.robe2, len: 14, w: 6.4 }), back: 1 }, { bone: 'faB', def: armF({ dye: C.robe2, w: 5.8, bracer: C.armor2, fist: C.face, fs: 7.4 }), back: 1 },
      { bone: 'faB', def: jinbian(C.gold, C.grip), at: GRIP, rot: 0, back: 1 },
      { bone: 'thB', def: thighP({ dye: C.pants, w: 9, b: 1.6 }), back: 1 }, { bone: 'shB', def: shinP({ dye: C.pants, w: 7.2, wrap: C.armor2, kind: 'greave', top: 6 }), back: 1 }, { bone: 'ftB', def: footP('boot', C.boot), back: 1 },
      { bone: 'thB', def: panel({ dye: C.robe2, len: 32 }), back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thighP({ dye: C.pants, w: 9, b: 1.6 }) }, { bone: 'shF', def: shinP({ dye: C.pants, w: 7.2, wrap: C.armor, kind: 'greave', top: 6 }) }, { bone: 'ftF', def: footP('boot', C.boot) },
      { bone: 'thF', def: panel({ dye: C.armor, len: 32, hem: 'scallop', cut: (c) => c.fill((g) => M.lozenge(g, 2, 14, 2.4, 3.4)) }) },
      { bone: 'head', def: head },
      { bone: 'uaF', def: armU({ skin: C.robe, sleeve: C.robe, len: 14, w: 6.4 }) },
      { bone: 'faF', def: jinbian(C.gold, C.grip), at: GRIP, rot: 0 },
      { bone: 'faF', def: armF({ dye: C.robe, w: 5.8, bracer: C.armor, fist: C.face, fs: 7.4 }) },
    ],
  };
}

// In the game (boss ⑦) the board's two staffs (short at rest / long when striking) collapse to the long one —
// the game doesn't switch plates by pose. 筋斗雲 and the 一棒擎天 giant staff are drawn by the renderer.
export const wukongGame = (S) => { const d = qitian(S); return { ...d, plates: d.plates.filter((p) => p.only !== 'idle') }; };

export const ROSTER567 = {
  5: [ganNing, zhangShun, shaWujing],
  6: [erlang, nezha, huSanniang],
  7: [qitian, guanYu, wenZhong],
};
export const PICK = { 5: 'gan', 6: 'erlang', 7: 'wukong' };
void hollowFace; void behind; void mix; void poleP;
