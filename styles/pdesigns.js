// 皮影 redesign options — 3 × 巡者 (礪岩流) and 3 × 石階匠・岩伯. Each design is a list of plates in draw
// order; a plate rides one bone of the game skeleton (src/poses.js + solveInto) and is built from the
// procedural kit (pkit.js). Units = world units at S = 1, bone frame: origin at the parent joint, +y along
// the bone (towards the child joint), +x = forward when the limb hangs. Torso: origin chest, hip at (0,44).
// Head: origin head centre, x = facing, y = down. Foot: origin ankle, ground at y = 4.
import { spline, ellipse, limb, bellShape, deco, inset, band, pathPoly, move, xf, below, above, behind, M, SL, mix, TAU } from './old/pkit.js';
import { pc, faceProfile, eyeSlit, faceCarve, fist, knuckleRow, hollowFace, dotLine } from './old/pkit.js';

const plate = (pieces, rivets = [], seed = 1, grain) => ({ pieces, rivets, seed, grain });
const dots = (g, pts) => { for (const [x, y, r] of pts) M.dot(g, x, y, r); };
const dotPoly = (g, poly, step, r) => { let acc = 0; for (let i = 1; i < poly.length; i++) { acc += Math.hypot(poly[i].x - poly[i - 1].x, poly[i].y - poly[i - 1].y); if (acc >= step) { acc = 0; M.dot(g, poly[i].x, poly[i].y, r); } } };
const strokePoly = (g, poly) => pathPoly(g, poly);
// fill a region with a motif, keeping a solid border (the region is already inset by the caller)
function motif(c, region, kind, s, seed = 3) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of region) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  c.clip(region, () => {
    if (kind === 'rock') c.fill((g) => M.crackle(g, x0 - s, y0 - s, x1 + s, y1 + s, s, 0.45, seed));
    else if (kind === 'scale') c.slit(0.5, (g) => SL.scales(g, x0, y0, x1, y1, s, 3));
    else if (kind === 'coin') c.fill((g) => { for (let y = y0, j = 0; y < y1 + s; y += s, j++) for (let x = x0 + (j % 2) * s * 0.5; x < x1 + s; x += s) M.astroid(g, x, y, s * 0.46); });
    else if (kind === 'cloud') c.fill((g) => { for (let y = y0 + s, j = 0; y < y1 + s; y += s * 2.1, j++) for (let x = x0 + (j % 2) * s * 1.6; x < x1 + s; x += s * 3.4) M.cloud(g, x, y, s * 0.55, 0, j % 2 ? -1 : 1); });
    else if (kind === 'bell') c.fill((g) => { for (let y = y0 + s * 0.6, j = 0; y < y1 + s; y += s * 1.3, j++) for (let x = x0 + (j % 2) * s * 0.6; x < x1 + s; x += s * 1.2) { M.bell(g, x, y, s * 0.62); } });
    else if (kind === 'lozenge') c.fill((g) => { for (let y = y0, j = 0; y < y1 + s; y += s * 0.9, j++) for (let x = x0 + (j % 2) * s * 0.6; x < x1 + s; x += s * 1.2) M.lozenge(g, x, y, s * 0.32, s * 0.36); });
  });
}

// ---------- heads ----------

// ---------- limbs shared shapes ----------


// =====================================================================================================
// 巡者 ① 潮紋行者 — tall wanderer under a wide 斗笠, split robe cut with tide waves, home-bell on the sash
// =====================================================================================================
function heroTide() {
  const C = { robe: '#2b8a8c', robe2: '#1d5f7a', collar: '#f0dcae', sash: '#e19a28', pants: '#33457e', hat: '#c8923c', skin: '#efc08e', wrap: '#e6d3a8', stone: '#8d98a4', shoe: '#7a4426', hair: '#2a2342', bronze: '#d8962e' };
  const torsoPoly = spline([[-9, -5], [-2, -6.5], [5, -6], [10, -2.5], [11.6, 6], [9, 20], [7.2, 32], [9.4, 44], [0, 47], [-9.6, 44], [-8, 32], [-9.6, 18], [-11, 5]]);
  const torso = plate([
    pc(torsoPoly, C.robe, { cut: (c) => {
      motif(c, inset(spline([[-8.5, -1], [2, -2], [3, 14], [1, 27], [-7, 28], [-9, 12]]), 0.2), 'scale', 3.4);
      c.incise(0.5, (g) => strokePoly(g, inset(torsoPoly, 1.5)), 0.35);
    } }),
    pc(spline([[-3.5, -6.5], [1, -6.8], [6, 6], [8.8, 15], [6.4, 16.5, 1], [3, 8], [-1.4, -1.4]]), C.collar, { cut: (c) => c.fill((g) => dotPoly(g, spline([[-1.6, -5], [2.6, 0], [5.6, 8], [7.2, 14]], false), 2.1, 0.45)) }),
    pc(deco(spline([[-10.2, 29.5], [0, 28.6], [10, 29], [10.4, 36.5], [0, 37], [-10, 36.6]]), 'scallop', 2.6, 0.7), C.sash, { cut: (c) => c.fill((g) => { for (let i = 0; i < 4; i++) M.lozenge(g, -7 + i * 4.8, 33, 1.4, 2.2); }) }),
  ], [], 21);
  const head = plate([
    pc(spline([[-10.4, -6], [-4, -9], [-1, -2], [-3, 6], [-9, 9], [-11.6, 2]]), C.hair, { cut: (c) => c.slit(0.4, (g) => { for (let i = 0; i < 4; i++) SL.curve(g, [[-3 - i, -7], [-6 - i, -1], [-8 - i * 0.5, 6]]); }) }),
    pc(faceProfile({ nose: 0.4 }), C.skin, { cut: (c) => faceCarve(c) }),
    pc(deco(spline([[-20, -3.6, 1], [-6, -9.8], [0, -17.5, 1], [6, -10], [21, -3, 1], [19, -1.2], [0, -5.8], [-18.5, -1.8]]), 'saw', 1.6, 0.6, below(-4.5, 1.5)), C.hat, { cut: (c) => {
      c.slit(0.45, (g) => SL.rays(g, 0, -16.5, 3, 15, 13, Math.PI * 0.08, Math.PI * 0.92));
      c.fill((g) => { for (let i = -4; i <= 4; i++) M.dot(g, i * 3.6, -4.2 + Math.abs(i) * 0.12, 0.55); });
      c.paint(C.robe2, 0.55, (g) => pathPoly(g, spline([[-6.8, -9.2], [0, -12], [6.8, -9.4], [6, -7.7], [0, -10.1], [-6, -7.6]])));
    } }),
  ], [[0, 14, 1.7]], 22);
  const hairTail = plate([pc(band(spline([[0, 0], [-4, 3], [-7.5, 9], [-8.5, 16], [-7, 22]], false), (t) => 2.4 * (1 - t) + 0.5), C.hair, { cut: (c) => c.slit(0.35, (g) => SL.curve(g, [[-1, 1], [-5.5, 7], [-7.5, 15]])) })], [[0, 0, 1.3]], 23);
  const hatBell = plate([
    pc(band([{ x: 0, y: 0 }, { x: 0, y: 7 }], () => 0.5), C.sash, { noRim: true }),
    pc(bellShape(0, 7, 6, 5.6), C.bronze, { cut: (c) => { c.fill((g) => M.dot(g, 0, 10.6, 0.9)); c.slit(0.35, (g) => { g.moveTo(-2.6, 11.6); g.lineTo(2.6, 11.6); }); } }),
  ], [[0, 0, 1]], 24);
  const sashTail = plate([
    pc(band(spline([[0, 0], [-2.5, 6], [-4.5, 12], [-5, 17]], false), (t) => 1.8 - t * 0.6), C.sash, { cut: (c) => c.fill((g) => dotLine(g, -1, 3, -4.5, 14, 4, 0.35)) }),
    pc(bellShape(-5, 16.5, 7.5, 7), C.bronze, { cut: (c) => { c.fill((g) => M.cloud(g, -5.6, 20.6, 1.4, 0, 1)); c.slit(0.4, (g) => { g.moveTo(-8.2, 22.4); g.lineTo(-1.8, 22.4); }); } }),
  ], [[0, 0, 1.3]], 25);
  const upperArm = plate([
    pc(limb(25, 4.2, 3.7, 4.2, 3.7), C.skin),
    pc(deco(spline([[-6, -5], [1, -7], [7.2, -3], [8.8, 7], [10, 14, 1], [-9.6, 15.5, 1], [-7.6, 6]]), 'scallop', 2.4, 0.9, below(12, 2)), C.robe, { cut: (c) => {
      c.fill((g) => { M.wave(g, 2.4, 9.5, 2.4, 0, 1); M.wave(g, -4.6, 10, 2.4, 0, 1); });
      c.incise(0.45, (g) => { g.moveTo(-8.8, 12.6); g.lineTo(9.2, 11.4); }, 0.45);
    } }),
  ], [[0, 0, 1.9]], 26);
  const foreArm = plate([
    pc(limb(25, 3.9, 3.6, 3.9, 3.6), C.wrap, { cut: (c) => c.incise(0.45, (g) => { for (let y = 3; y < 23; y += 2.6) { g.moveTo(-3.8, y); g.lineTo(3.8, y + 1.6); } }, 0.45) }),
    pc(fist(0.8, 27.2, 6), C.stone, { cut: (c) => { c.clip(inset(fist(0.8, 27.2, 6), 1.1), () => c.fill((g) => M.crackle(g, -6, 21, 8, 34, 2.6, 0.35, 5))); c.incise(0.5, (g) => knuckleRow(g, 0.8, 27.2, 6), 0.6); } }),
  ], [[0, 0, 1.6]], 27);
  const thigh = plate([pc(limb(30, 7, 6, 7.6, 6.2, { bf: 0.8 }), C.pants, { cut: (c) => { c.incise(0.45, (g) => { SL.curve(g, [[2, 4], [3.6, 14], [2.4, 26]]); SL.curve(g, [[-3, 8], [-2, 20]]); }, 0.4); c.fill((g) => { M.cloud(g, -1.2, 14, 1.8, 0.3, 1); }); } })], [[0, 0, 2.1]], 28);
  const shin = plate([
    pc(limb(29, 5.6, 3.6, 5.6, 3.6), C.pants),
    pc(deco(spline([[-5, 11], [5, 11], [4.2, 28], [-4.2, 28]]), 'saw', 1.4, 0.7, above(13, 1.5)), C.wrap, { cut: (c) => c.incise(0.45, (g) => { for (let y = 13; y < 28; y += 3) { g.moveTo(-4.6, y); g.lineTo(4.4, y + 2.4); g.moveTo(4.4, y); g.lineTo(-4.4, y + 2.4); } }, 0.45) }),
  ], [[0, 0, 1.9]], 29);
  const foot = plate([pc(spline([[-4.4, -3.4], [3, -3.6], [8.6, -0.6], [12.8, -3.4, 1], [11.4, 2], [8.6, 4, 1], [-4.2, 4, 1], [-5.4, 0.4]]), C.shoe, { cut: (c) => c.fill((g) => { M.cloud(g, 3.2, 0.8, 1.5, 0, 1); M.dot(g, -2, 0.6, 0.6); }) })], [], 30);
  const robePanel = plate([pc(deco(spline([[-7.6, -6], [5.8, -6.5], [9.6, 8], [11.4, 22], [12.6, 34.5, 1], [-4.8, 32.5, 1], [-8, 16]]), 'scallop', 2.8, 1.1, below(29, 3)), C.robe2, { cut: (c) => {
    c.fill((g) => { M.wave(g, 5.2, 27.5, 2.8, 0.06, 1); M.wave(g, -1.4, 27, 2.8, 0.06, 1); M.wave(g, 2.2, 21.5, 2.4, 0.06, 1); });
    c.fill((g) => dotLine(g, 7.4, -2, 10.4, 25, 9, 0.45));
    c.incise(0.45, (g) => { SL.curve(g, [[-5, 0], [-2.5, 14], [-2.6, 25]]); }, 0.4);
  } })], [], 31);
  return {
    key: 'tide', name: '潮紋行者', idea: '斗笠寬簷 + 開衩長衫，衫擺跟著兩腿各自擺動；全身鏤空是潮汐浪花與青海波，腰間繫著家鄉那口沉默的小銅鐘。', S: 1, headK: 0.9,
    plates: [
      { bone: 'torso', def: sashTail, at: [-9.4, 33], swing: 0.09 },
      { bone: 'uaB', def: upperArm, back: 1 }, { bone: 'faB', def: foreArm, back: 1 },
      { bone: 'thB', def: thigh, back: 1 }, { bone: 'shB', def: shin, back: 1 }, { bone: 'ftB', def: foot, back: 1 }, { bone: 'thB', def: robePanel, back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thigh }, { bone: 'shF', def: shin }, { bone: 'ftF', def: foot }, { bone: 'thF', def: robePanel },
      { bone: 'head', def: hairTail, at: [-8, -3], swing: 0.07 }, { bone: 'head', def: head }, { bone: 'head', def: hatBell, at: [-18.5, -2.2], swing: 0.12 },
      { bone: 'uaF', def: upperArm }, { bone: 'faF', def: foreArm },
    ],
  };
}

// =====================================================================================================
// 巡者 ② 礪甲少俠 — compact armoured youth: huge whetstone pauldron, 冰裂 rock lamellae, topknot streamers
// =====================================================================================================
function heroStone() {
  const C = { leather: '#b4552c', leather2: '#8a3a22', slate: '#6e7e8e', gold: '#d9a43c', pants: '#3c5a48', skin: '#e8b07e', hair: '#2a1e2a', wrap: '#e2cf9e', boot: '#5e3a22', ribbon: '#d23a2a' };
  const torsoPoly = spline([[-10, -4.5], [-1, -6.2], [7, -5.4], [12.4, -1], [12.4, 9], [8.4, 22], [6.6, 32], [8.6, 43, 1], [-8.6, 43, 1], [-7, 32], [-9.6, 20], [-12, 6]]);
  const torso = plate([
    pc(torsoPoly, C.leather, { cut: (c) => c.incise(0.45, (g) => strokePoly(g, inset(torsoPoly, 1.4)), 0.4) }),
    // lamellar rows: three overlapping scalloped bands, each cut with rock crackle
    ...[[2, 13], [11, 22], [20, 31]].map(([a, b], i) => pc(deco(spline([[-10.4 + i * 0.8, a], [0, a - 1], [11.8 - i * 1.4, a + 0.4], [10.6 - i * 1.6, b, 1], [-9.6 + i * 0.8, b, 1]]), 'scallop', 2.2, 0.9, below(b - 1.5, 1)), i % 2 ? C.slate : mix(C.slate, '#9aa8b4', 0.4), {
      cut: (c) => c.clip(inset(spline([[-9 + i * 0.8, a + 1.4], [10 - i * 1.4, a + 1.6], [9 - i * 1.6, b - 2.2], [-8.4 + i * 0.8, b - 2.2]]), 0.3), () => c.fill((g) => M.crackle(g, -12, a, 13, b, 2.8, 0.4, 40 + i))),
    })),
    pc(spline([[-9, 33], [0, 32.4], [9, 33], [8.8, 37.6], [0, 38], [-9, 37.6]]), C.gold, { cut: (c) => c.fill((g) => { for (let i = 0; i < 5; i++) M.astroid(g, -6.4 + i * 3.4, 35.3, 1.5); }) }),
  ], [[-6, 35.3, 1.1], [6.8, 35.3, 1.1]], 41);
  const tasset = plate([pc(deco(spline([[-5, -1], [5, -1], [6, 13, 1], [-6, 13, 1]]), 'saw', 2, 1.2, below(11.5, 1)), C.leather2, { cut: (c) => { c.fill((g) => { M.lozenge(g, 0, 5, 1.6, 2.8); dotLine(g, -3.6, 1.5, 3.6, 1.5, 3, 0.45); }); } })], [[0, 0, 1.3]], 42);
  const head = plate([
    pc(spline([[-9.6, -5], [-4, -10.4], [3, -11.6], [1, -6], [-3, 4], [-8.6, 7.4], [-10.6, 1.6]]), C.hair),
    pc(faceProfile({ nose: -0.3, jaw: 0.8 }), C.skin, { cut: (c) => hollowFace(c, null, C.skin) }),
    // topknot + bronze ring
    pc(spline([[-3.4, -10.2], [-1.4, -15.6], [2.2, -16.4], [3, -12.4], [1, -9.8]]), C.hair),
    pc(ellipse(0.3, -11.6, 2.4, 1.3, -0.3, 20), C.gold, { cut: (c) => c.fill((g) => M.dot(g, 0.3, -11.6, 0.5)) }),
    pc(spline([[-10, -1.8], [0, -4.6], [9.2, -5.4], [9, -3.6], [0, -2.6], [-9.8, 0.4]]), C.ribbon),
  ], [[0, 14, 1.7]], 43);
  const ribbons = plate([
    pc(band(spline([[0, 0], [-6, 1], [-12, 4.5], [-16.5, 3.5], [-21, 6]], false), (t) => 1.4 - t * 0.5), C.ribbon, { cut: (c) => c.slit(0.3, (g) => SL.curve(g, [[-2, 0.3], [-10, 3.4], [-17, 4]])) }),
    pc(band(spline([[0, 0], [-5, 3.4], [-9.5, 9], [-13, 12.6]], false), (t) => 1.3 - t * 0.5), mix(C.ribbon, '#ffb060', 0.3)),
  ], [[0, 0, 1.1]], 44);
  const pauldron = plate([
    pc(deco(spline([[-9, -7], [0, -10.4], [9.4, -7], [11, 3], [8.4, 11.6, 1], [-8.8, 12.2, 1], [-11, 2]]), 'saw', 2.1, 0.9), C.slate, { cut: (c) => {
      c.clip(inset(spline([[-9, -7], [0, -10.4], [9.4, -7], [11, 3], [8.4, 11.6], [-8.8, 12.2], [-11, 2]]), 2.2), () => c.fill((g) => M.crackle(g, -12, -12, 12, 13, 3.6, 0.5, 51)));
    } }),
    pc(band([{ x: -9.4, y: 2.6 }, { x: 0, y: 1.6 }, { x: 10, y: 2.4 }], () => 1.1), C.wrap, { cut: (c) => c.slit(0.3, (g) => { for (let x = -8; x < 10; x += 1.8) { g.moveTo(x, 1.4); g.lineTo(x + 1, 3.6); } }) }),
  ], [[-6.4, -5, 1.2], [6.6, -5.2, 1.2], [0, 0, 2]], 52);
  const upperArm = plate([pc(limb(25, 4.6, 4.2, 4.6, 4.2, { bf: 0.8 }), C.skin, { cut: (c) => c.incise(0.5, (g) => SL.curve(g, [[2.4, 3], [3.2, 10], [1.8, 17]]), 0.35) })], [[0, 0, 1.8]], 53);
  const foreArm = plate([
    pc(limb(25, 4.2, 3.8, 4.2, 3.8), C.skin),
    pc(deco(spline([[-5.4, 8], [5.4, 8], [5.2, 22], [-5.2, 22]]), 'saw', 1.8, 0.8, (p) => (p.y < 10 || p.y > 20 ? 1 : 0)), C.leather2, { cut: (c) => c.fill((g) => { M.lozenge(g, 0, 15, 2.2, 3.6); M.dot(g, -3, 11, 0.6); M.dot(g, 3, 19, 0.6); }) }),
    pc(fist(0.8, 27.4, 6.6), C.slate, { cut: (c) => { c.clip(inset(fist(0.8, 27.4, 6.6), 1.2), () => c.fill((g) => M.crackle(g, -6, 20, 9, 35, 2.4, 0.35, 54))); c.incise(0.55, (g) => knuckleRow(g, 0.8, 27.4, 6.6), 0.6); } }),
  ], [[0, 0, 1.6]], 55);
  const thigh = plate([pc(limb(30, 7.8, 7.4, 8, 7.2, { bf: 2, bb: 1.4 }), C.pants, { cut: (c) => { c.incise(0.45, (g) => { SL.curve(g, [[3, 2], [5.4, 15], [4, 28]]); SL.curve(g, [[-2, 4], [-3.4, 16], [-2, 27]]); }, 0.4); c.fill((g) => dotLine(g, 0.6, 6, 0.6, 24, 5, 0.5)); } })], [[0, 0, 2.1]], 56);
  const shin = plate([
    pc(limb(29, 6.2, 4.2, 6.2, 4.2), C.pants),
    pc(deco(spline([[-6, 9], [6, 9], [5.4, 30], [-5.4, 30]]), 'scallop', 2, 0.8, above(11, 1)), C.boot, { cut: (c) => c.clip(inset(spline([[-6, 9], [6, 9], [5.4, 30], [-5.4, 30]]), 1.6), () => c.fill((g) => M.crackle(g, -7, 9, 7, 31, 3, 0.45, 57))) }),
  ], [[0, 0, 1.9]], 58);
  const foot = plate([pc(spline([[-5, -4], [3, -4.6], [10.4, -1], [11.6, 3.4, 1], [-5, 4, 1], [-6, 0]]), C.boot, { cut: (c) => c.fill((g) => { M.lozenge(g, 3, 0.4, 1.2, 1.8); M.lozenge(g, 6.6, 1, 1, 1.4); }) })], [], 59);
  return {
    key: 'stone', name: '礪甲少俠', idea: '短小精悍的少年武者：前肩扛一塊巨大礪石護肩、胸前三層鱗甲鏤刻冰裂岩紋、空臉剪法，頭頂髮髻甩出兩條紅綢帶。', S: 1, headK: 0.9,
    plates: [
      { bone: 'uaB', def: upperArm, back: 1 }, { bone: 'faB', def: foreArm, back: 1 },       { bone: 'thB', def: thigh, back: 1 }, { bone: 'shB', def: shin, back: 1 }, { bone: 'ftB', def: foot, back: 1 },
      { bone: 'torso', def: tasset, at: [-6, 41], swing: 0.03, back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thigh }, { bone: 'shF', def: shin }, { bone: 'ftF', def: foot },
      { bone: 'thF', def: tasset, at: [1.4, -1] },
      { bone: 'head', def: ribbons, at: [-6, -9.6], swing: 0.1 }, { bone: 'head', def: head },
      { bone: 'uaF', def: upperArm }, { bone: 'faF', def: foreArm }, { bone: 'uaF', def: pauldron, at: [0, 1] },
    ],
  };
}

// =====================================================================================================
// 巡者 ③ 鐘衣行者 — slender bell-mantle silhouette: a cape cut like a bronze bell, flowing hair + 鐘羽 feather
// =====================================================================================================
function heroBell() {
  const C = { cape: '#c4462c', cape2: '#e2a13a', jacket: '#25807a', pants: '#e6cf98', skin: '#f2c592', hair: '#33233a', wrap: '#f0deb4', stone: '#9aa2ae', shoe: '#2c4a5a', bronze: '#d8962e', feather: '#e8c860' };
  const capePoly = deco(spline([[-2, -6], [3, -4.6], [2.6, 10], [6, 30], [10, 45, 1], [-26, 47, 1], [-20, 33], [-14, 12], [-10, -2]]), 'scallop', 3.2, 1.3, below(43, 2));
  const cape = plate([
    pc(capePoly, C.cape, { tint: [[spline([[-21, 37], [8, 36], [10, 45], [-26, 47]]), C.cape2, 0.7]], cut: (c) => {
      c.fill((g) => { M.bell(g, -8, 20, 8.4); for (const [x, y] of [[-15, 31], [-1.4, 31]]) M.bell(g, x, y, 4.6); });
      c.clip(spline([[-20, 37.4], [8.2, 36.6], [9.2, 42], [-23.4, 43]]), () => c.fill((g) => { for (let i = 0; i < 8; i++) M.cloud(g, -20 + i * 4, 40.2, 1.2, 0, i % 2 ? -1 : 1); }));
      c.slit(0.4, (g) => { SL.curve(g, [[-11, 1], [-15, 16], [-19, 33]]); SL.curve(g, [[0.4, 2], [1.6, 16], [4.6, 33]]); });
      c.fill((g) => dotPoly(g, spline([[-12.2, 2], [-16.6, 18], [-21, 35]], false), 1.9, 0.4));
    } }),
  ], [[-3, -2.6, 1.5]], 61);
  const torsoPoly = spline([[-8.4, -5], [-1, -7], [6, -6], [10.2, -2], [10.4, 8], [7.6, 21], [6.2, 31], [8.6, 43], [0, 46], [-8.6, 43], [-7, 31], [-8.6, 18], [-10, 5]]);
  const torso = plate([
    pc(torsoPoly, C.jacket, { cut: (c) => {
      motif(c, inset(spline([[-7.6, 6], [5, 5], [5, 25], [-6.4, 26]]), 0.2), 'cloud', 2.8);
      c.incise(0.45, (g) => strokePoly(g, inset(torsoPoly, 1.4)), 0.4);
    } }),
    pc(spline([[-3, -8.8], [3.4, -9.4], [5.6, -4.6], [4.6, -2.4], [-2.6, -3.4]]), C.wrap, { cut: (c) => c.fill((g) => dotLine(g, -1.6, -6, 4, -5.8, 3, 0.45)) }),
    pc(spline([[-9, 30], [0, 29.2], [8.6, 29.6], [8.8, 35.6], [0, 36], [-9, 35.6]]), C.cape2, { cut: (c) => c.slit(0.45, (g) => SL.fret(g, -7.8, 32.8, 8, 2.6)) }),
  ], [[5.4, 8, 1], [5, 15, 1], [4.6, 22, 1]], 62);
  const head = plate([
    pc(spline([[-10.6, -5], [-4, -10.6], [3, -11], [0, -5], [-2, 4], [-9, 9], [-12, 2]]), C.hair),
    pc(faceProfile({ nose: 0.1, crown: 0.4 }), C.skin, { cut: (c) => faceCarve(c, { eL: 1.15 }) }),
    pc(bellShape(-6.8, -10.2, 4, 3.6), C.bronze, { cut: (c) => c.fill((g) => M.dot(g, -6.8, -7.6, 0.55)) }),
  ], [[0, 14, 1.7], [-6.8, -9.6, 0.8]], 63);
  const feather = plate([pc(spline([[0, 0, 1], [3, -5], [5, -14], [3.8, -21, 1], [0.6, -14], [-1, -5]]), C.feather, { cut: (c) => c.slit(0.32, (g) => { SL.curve(g, [[0.6, -1], [2.4, -10], [3.6, -19]]); for (let i = 0; i < 7; i++) { const y = -3 - i * 2.4; g.moveTo(1.4 + i * 0.3, y); g.lineTo(3.6 + i * 0.2, y - 1.6); } }) })], [[0, 0, 1]], 64);
  const hairFlow = plate([
    pc(spline([[0, -2], [-6, -2], [-13, 3], [-19, 11], [-21, 19], [-16.5, 14.5], [-13.5, 19], [-12, 12], [-7, 9], [-2.4, 5]]), C.hair, { cut: (c) => c.slit(0.38, (g) => { SL.curve(g, [[-2, 0], [-9, 3], [-15, 10]]); SL.curve(g, [[-4, 4], [-10, 8], [-13, 14]]); }) }),
  ], [[0, 0, 1.2]], 65);
  const scarf = plate([pc(band(spline([[0, 0], [-6, 0.4], [-12, 3], [-18, 2], [-24, 5]], false), (t) => 1.8 - t * 0.9), C.cape2, { cut: (c) => c.fill((g) => dotLine(g, -3, 0.4, -18, 2.4, 6, 0.42)) })], [[0, 0, 1.1]], 66);
  const upperArm = plate([
    pc(limb(25, 3.8, 3.4, 3.8, 3.4), C.skin),
    pc(deco(spline([[-5.6, -5.4], [2, -6.6], [7, -2.6], [8.6, 9], [9.6, 17, 1], [-7.4, 19, 1], [-6.6, 6]]), 'saw', 1.8, 0.8, below(15, 2)), C.jacket, { cut: (c) => { c.fill((g) => M.cloud(g, 0.6, 7.2, 2.2, 0, 1)); c.fill((g) => dotLine(g, -6.4, 14.6, 8.4, 13.4, 6, 0.42)); } }),
  ], [[0, 0, 1.8]], 67);
  const foreArm = plate([
    pc(limb(25, 3.6, 3.4, 3.6, 3.4), C.wrap, { cut: (c) => c.fill((g) => { M.ruyi(g, 0, 9, 2.3); M.ruyi(g, 0, 16, 2.1, Math.PI); }) }),
    pc(fist(0.6, 26.8, 5.6), C.stone, { cut: (c) => c.incise(0.5, (g) => knuckleRow(g, 0.6, 26.8, 5.6), 0.6) }),
  ], [[0, 0, 1.5]], 68);
  const thigh = plate([pc(limb(30, 7.6, 7.6, 7.8, 7.4, { bf: 2.6, bb: 2 }), C.pants, { cut: (c) => { c.incise(0.45, (g) => { SL.curve(g, [[3, 2], [6, 15], [4, 28]]); SL.curve(g, [[-1, 3], [-0.4, 27]]); SL.curve(g, [[-5, 4], [-6.6, 16], [-5, 27]]); }, 0.4); } })], [[0, 0, 2]], 69);
  const shin = plate([
    pc(limb(29, 6.4, 3.4, 6.4, 3.4, { bf: 1, bb: 1 }), C.pants, { cut: (c) => c.incise(0.4, (g) => { SL.curve(g, [[2, 2], [3, 12]]); SL.curve(g, [[-2, 2], [-3, 12]]); }, 0.4) }),
    pc(spline([[-4.6, 14], [4.6, 14], [4, 28], [-4, 28]]), C.shoe, { cut: (c) => c.fill((g) => dotLine(g, 0, 16.4, 0, 26, 3, 0.55)) }),
  ], [[0, 0, 1.8]], 70);
  const foot = plate([pc(spline([[-4.4, -3.4], [3, -3.6], [8.4, -0.8], [11.6, -4.8, 1], [10.8, 1.4], [8, 4, 1], [-4.2, 4, 1], [-5.4, 0.4]]), C.shoe, { cut: (c) => c.fill((g) => M.wave(g, 3, 0.4, 1.6, 0, 1)) })], [], 71);
  return {
    key: 'bell', name: '鐘衣行者', idea: '修長的身形披著一件「鐘形斗篷」—— 整片斗篷就是一口倒掛銅鐘，鏤空鐘紋與雲紋；長髮與圍巾向後飄，頭插鐘羽，寬褲在小腿收緊。', S: 1, headK: 0.9,
    plates: [
      { bone: 'torso', def: cape, at: [0, -2], swing: 0.05 },
      { bone: 'head', def: hairFlow, at: [-6, -4], swing: 0.06 },
      { bone: 'uaB', def: upperArm, back: 1 }, { bone: 'faB', def: foreArm, back: 1 },
      { bone: 'thB', def: thigh, back: 1 }, { bone: 'shB', def: shin, back: 1 }, { bone: 'ftB', def: foot, back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thigh }, { bone: 'shF', def: shin }, { bone: 'ftF', def: foot },
      { bone: 'torso', def: scarf, at: [-3, -5], swing: 0.12 },
      { bone: 'head', def: feather, at: [-4.6, -10], swing: 0.05 }, { bone: 'head', def: head },
      { bone: 'uaF', def: upperArm }, { bone: 'faF', def: foreArm },
    ],
  };
}

// ---------- boss shared bits ----------
const bossFist = (r) => plate([pc(fist(0.8, 27.6, r), '#c8b48c', { cut: (c) => c.incise(0.6, (g) => knuckleRow(g, 0.8, 27.6, r), 0.6) })], [], 80);

// =====================================================================================================
// 岩伯 ① 階石老匠 — barrel-chested old mason; apron hem cut as stair steps, cloud-curl beard, mallet at the hip
// =====================================================================================================
function bossSteps() {
  const C = { coat: '#c2582e', coat2: '#8a3a20', apron: '#c69a5a', band: '#3e5590', skin: '#e2a06e', beard: '#f2ead8', pants: '#7c8470', knee: '#a07446', straw: '#e2c27a', boot: '#5e3a24', wood: '#b88450', iron: '#8e9aa6', glove: '#d2c09a' };
  const torsoPoly = spline([[-12, -5], [-2, -8], [8, -7], [14, -2], [16, 10], [17, 24], [13, 38], [12, 46, 1], [-12.6, 46, 1], [-12.4, 34], [-15, 18], [-15, 4]]);
  const stepHem = [[16, 46], [16, 52, 1], [11, 52, 1], [11, 57, 1], [5, 57, 1], [5, 62, 1], [-1, 62, 1], [-1, 46.6]];
  const torso = plate([
    pc(torsoPoly, C.coat, { cut: (c) => {
      motif(c, inset(spline([[-13.4, -1], [-3, -2], [-3, 30], [-12, 33], [-13.6, 14]]), 0.2), 'rock', 3.2, 81);
      c.incise(0.5, (g) => strokePoly(g, inset(torsoPoly, 1.5)), 0.4);
    } }),
    pc(spline([[2, 4, 1], [12.6, 2, 1], [16.6, 14], [17.2, 30], [16, 46, 1], ...stepHem.slice(1)]), C.apron, { cut: (c) => {
      c.slit(0.5, (g) => { SL.fret(g, 4.2, 48.8, 15, 2.4); SL.line(g, [[3, 44.4], [16.4, 44.4]]); });
      c.fill((g) => { M.lozenge(g, 9.6, 21, 2.2, 3.6); dots(g, [[9.6, 14, 0.7], [9.6, 28, 0.7], [5.6, 21, 0.6], [13.6, 21, 0.6]]); });
      c.incise(0.5, (g) => SL.curve(g, [[13.4, 6], [15.6, 24], [13.4, 41]]), 0.35);
    } }),
    pc(band([{ x: -12.6, y: 37 }, { x: 0, y: 37.6 }, { x: 16.6, y: 38.2 }], () => 1.9), C.straw, { cut: (c) => c.slit(0.4, (g) => { for (let x = -11.6; x < 16; x += 1.9) { g.moveTo(x, 36); g.lineTo(x + 1.2, 39.6); } }) }),
    pc(spline([[13.8, 22], [15.6, 22], [15.4, 33, 1], [13.6, 33, 1]]), C.iron),
  ], [[-12.4, 37.4, 1.3]], 82);
  const mallet = plate([
    pc(band([{ x: 0, y: 0 }, { x: -1.4, y: 19 }], () => 1.1), C.wood),
    pc(spline([[-9, 16.4, 1], [6, 15.8, 1], [6.4, 23.4, 1], [-8.6, 24, 1]]), C.wood, { cut: (c) => { c.fill((g) => { M.cloud(g, -3.6, 20, 1.4, 0, 1); M.cloud(g, 2.4, 20, 1.4, 0, -1); }); c.incise(0.45, (g) => { g.moveTo(-6, 16.6); g.lineTo(-6, 23.4); g.moveTo(3.4, 16.2); g.lineTo(3.4, 23.2); }, 0.5); } }),
  ], [[0, 0, 1.2]], 83);
  const head = plate([
    pc(faceProfile({ nose: 1.6, jaw: 1.6, crown: -0.4 }), C.skin, { cut: (c) => { faceCarve(c, { browW: 1.4, browDrop: 0.6 }); c.incise(0.45, (g) => { SL.curve(g, [[-5, -7], [0, -8.4], [4, -7.4]]); SL.curve(g, [[-4.6, -5.2], [0, -6.6], [3.6, -5.6]]); }, 0.35); } }),
    pc(band([{ x: -10, y: -5.4 }, { x: 0, y: -8.2 }, { x: 7, y: -6.8 }], () => 1.4), C.band, { cut: (c) => c.fill((g) => dotLine(g, -7.6, -6, 4.6, -7.6, 5, 0.42)) }),
    pc(spline([[5, -3.6], [10.4, -4.4], [9.6, -2.8], [5.4, -2.6]]), C.beard),
    pc(spline([[11.4, 3.6], [9.8, 6.4], [11.6, 13], [9.4, 21], [5, 29, 1], [3.6, 21], [-2.4, 25, 1], [-1, 15], [-6.4, 13], [-7.4, 3], [-4.6, 1.6], [3.2, 4.6]]), C.beard, { cut: (c) => {
      c.fill((g) => { M.cloud(g, 2.4, 9.2, 1.7, 0, -1); M.cloud(g, 6.4, 15, 1.6, 0, 1); M.cloud(g, -2.6, 13, 1.4, 0, 1); });
      c.slit(0.35, (g) => { SL.curve(g, [[8.6, 8], [7, 18], [5.6, 25]]); SL.curve(g, [[1, 15], [2.2, 20]]); });
    } }),
  ], [[0, 14, 1.9]], 84);
  const bandTails = plate([pc(band(spline([[0, 0], [-5, 2], [-9, 6], [-11, 10]], false), (t) => 1.3 - t * 0.4), C.band), pc(band(spline([[0, 0], [-6, -0.4], [-11, 2.2]], false), (t) => 1.2 - t * 0.4), C.band)], [[0, 0, 1.1]], 85);
  const upperArm = plate([
    pc(limb(25, 7.6, 6.6, 7.6, 6.6, { bf: 1, bb: 1 }), C.coat, { cut: (c) => c.fill((g) => { M.cloud(g, -1.4, 8, 2.2, 0, 1); }) }),
    pc(deco(spline([[-7.6, 16], [7.8, 16], [7.6, 22.4], [-7.4, 22.4]]), 'saw', 1.8, 0.8, (p) => (p.y > 21 ? 1 : 0)), C.coat2, { cut: (c) => c.fill((g) => dotLine(g, -5.4, 19.2, 5.4, 19.2, 4, 0.5)) }),
  ], [[0, 0, 2.2]], 86);
  const foreArm = plate([
    pc(limb(25, 6.2, 6, 6.4, 6, { bf: 1.2 }), C.skin, { cut: (c) => c.incise(0.5, (g) => { SL.curve(g, [[3, 3], [4.6, 12], [3, 20]]); SL.curve(g, [[-2.6, 6], [-3.6, 14]]); }, 0.35) }),
    pc(fist(0.8, 28, 8.4), C.glove, { cut: (c) => { c.clip(inset(fist(0.8, 28, 8.4), 1.6), () => c.fill((g) => M.crackle(g, -8, 19, 10, 37, 3, 0.45, 87))); c.incise(0.6, (g) => knuckleRow(g, 0.8, 28, 8.4), 0.6); } }),
  ], [[0, 0, 1.9]], 88);
  const thigh = plate([pc(limb(30, 9, 8, 9.4, 8, { bf: 1.4, bb: 1 }), C.pants, { cut: (c) => c.incise(0.5, (g) => { SL.curve(g, [[3, 3], [5, 16], [3, 27]]); SL.curve(g, [[-3, 4], [-4, 20]]); }, 0.4) })], [[0, 0, 2.4]], 89);
  const shin = plate([
    pc(limb(28, 8, 6.4, 8, 6.4), C.pants),
    pc(deco(ellipse(1.4, 0, 6.2, 5.6, 0, 40), 'scallop', 2, 0.7), C.knee, { cut: (c) => c.clip(inset(ellipse(1.4, 0, 6.2, 5.6, 0, 40), 1.4), () => c.fill((g) => M.crackle(g, -6, -6, 8, 6, 2.4, 0.4, 90)))}),
    pc(deco(spline([[-7.8, 11], [7.8, 11], [7, 28], [-7, 28]]), 'tooth', 1.6, 1.4, above(12.5, 1)), C.straw, { cut: (c) => c.slit(0.4, (g) => { for (let y = 14; y < 27; y += 2.6) { g.moveTo(-6.8, y); g.quadraticCurveTo(0, y + 1.6, 6.8, y); } }) }),
  ], [[0, 0, 2.2]], 91);
  const foot = plate([pc(spline([[-6, -4.6], [4, -5], [11.6, -1], [13, 4, 1], [-6, 4, 1], [-7, 0]]), C.boot, { cut: (c) => c.fill((g) => { M.lozenge(g, 4, 0, 1.4, 2); M.lozenge(g, 8.4, 1, 1.2, 1.6); }) })], [], 92);
  return {
    key: 'steps', name: '階石老匠', idea: '桶形胸膛的老石匠：皮圍裙下擺直接剪成三級石階、刻回紋；滿胸雲捲白鬍，背側一面冰裂岩紋，腰後吊木槌，草綁腿。', S: 1.15, headK: 0.94,
    plates: [
      { bone: 'torso', def: mallet, at: [-12, 39], swing: 0.07 },
      { bone: 'uaB', def: upperArm, back: 1 }, { bone: 'faB', def: foreArm, back: 1 },
      { bone: 'thB', def: thigh, back: 1 }, { bone: 'shB', def: shin, back: 1 }, { bone: 'ftB', def: foot, back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thigh }, { bone: 'shF', def: shin }, { bone: 'ftF', def: foot },
      { bone: 'head', def: bandTails, at: [-9.6, -5.2], swing: 0.1 }, { bone: 'head', def: head },
      { bone: 'uaF', def: upperArm }, { bone: 'faF', def: foreArm },
    ],
  };
}

// =====================================================================================================
// 岩伯 ② 背階石翁 — hunched elder hauling a carved stair-slab on his back, layered straw 蓑衣 cape, long brows
// =====================================================================================================
function bossSlab() {
  const C = { slate: '#6f8296', slate2: '#4e5e72', straw: '#cfa54e', straw2: '#a87e34', skin: '#d79466', brow: '#f2ecdc', pants: '#5c3c2c', wrap: '#e8d4a4', rope: '#e8cc8a', sandal: '#a8803e', bronze: '#d8962e' };
  const slabPoly = spline([[-4, -12, 1], [-13, -12, 1], [-13, -2, 1], [-20, -2, 1], [-20, 9, 1], [-26, 9, 1], [-26, 34, 1], [-6, 34, 1]]);
  const slab = plate([
    pc(slabPoly, C.slate, { cut: (c) => {
      c.clip(inset(slabPoly, 1.8), () => c.fill((g) => M.crackle(g, -27, -13, -4, 35, 3.4, 0.5, 101)));
      c.paint(C.slate2, 0.7, (g) => pathPoly(g, spline([[-22, 12], [-9, 12], [-9, 31], [-22, 31]])));
    } }),
    pc(bellShape(-15.6, 13.6, 14, 11), C.bronze, { cut: (c) => { c.fill((g) => { M.cloud(g, -17.6, 20.4, 1.7, 0, 1); M.cloud(g, -13.2, 20.4, 1.7, 0, -1); M.dot(g, -15.6, 26.2, 1); }); c.slit(0.4, (g) => { g.moveTo(-20.4, 25); g.lineTo(-10.8, 25); }); } }),
  ], [[-6, -10, 1.3], [-6, 32, 1.3]], 102);
  const torsoPoly = spline([[-13, -3], [-4, -8.6], [6, -7.4], [12.4, -2], [14, 10], [12, 26], [10, 44, 1], [-11, 44, 1], [-11.4, 28], [-14.4, 12]]);
  const straps = [[-4, -6], [6, 22]];
  const torso = plate([
    pc(torsoPoly, C.pants, { a: 0.45, cut: (c) => c.incise(0.5, (g) => strokePoly(g, inset(torsoPoly, 1.4)), 0.4) }),
    pc(band([{ x: straps[0][0], y: straps[0][1] }, { x: 3, y: 9 }, { x: straps[1][0], y: straps[1][1] }], () => 1.3), C.rope, { cut: (c) => c.slit(0.35, (g) => { for (let t = 0; t < 1; t += 0.08) { const x = -4 + 10 * t, y = -6 + 28 * t; g.moveTo(x - 1, y - 0.4); g.lineTo(x + 1, y + 0.8); } }) }),
    // three tiers of straw fringe (蓑衣)
    ...[[-8, 8], [2, 19], [12, 31]].map(([a, b], i) => pc(deco(spline([[-14.4 + i, a], [-3, a - 2], [8, a - 1.4], [13.6 - i * 0.6, a + 2], [13.4 - i * 0.6, b, 1], [-14 + i * 0.6, b + 1, 1]]), 'tooth', 1.3, 2.6, below(b - 1.5, 1)), i % 2 ? C.straw2 : C.straw, { a: 0.5,
      cut: (c) => c.slit(0.32, (g) => { for (let x = -13 + i; x < 13 - i; x += 1.4) { g.moveTo(x, a + 1.4); g.lineTo(x + 0.4, b - 1); } }),
    })),
  ], [], 103);
  const head = plate([
    pc(faceProfile({ nose: 2.2, jaw: 0.4, crown: 0.4 }), C.skin, { cut: (c) => { faceCarve(c, { browW: 0.5, ey: -1 }); c.incise(0.45, (g) => { SL.curve(g, [[2, 3], [4.6, 6.4], [8, 7]]); SL.curve(g, [[-1, -7], [3, -8], [5, -7]]); }, 0.35); } }),
    pc(spline([[-1.6, -11.4], [0.4, -14.6], [2.6, -11.2]]), C.brow, { cut: (c) => c.fill((g) => M.dot(g, 0.4, -12.4, 0.45)) }),
    pc(spline([[8.6, 7.6], [9.2, 11], [7.6, 18], [9.4, 24, 1], [5, 19], [4.2, 11.2]]), C.brow, { cut: (c) => c.slit(0.3, (g) => SL.curve(g, [[7.4, 9], [6.6, 15], [8, 21]])) }),
  ], [[0, 14, 1.9]], 104);
  const brows = plate([pc(band(spline([[0, 0], [-6, -1.4], [-13, 0.6], [-19, 4.2], [-23, 9]], false), (t) => 1.5 - t * 1.0), C.brow, { cut: (c) => c.slit(0.28, (g) => SL.curve(g, [[-2, -0.4], [-10, -0.4], [-18, 3.6]])) })], [[0, 0, 0.9]], 105);
  const upperArm = plate([
    pc(limb(25, 5, 4.6, 5, 4.6), C.skin),
    pc(deco(spline([[-7.6, -6], [0, -8], [7.8, -5.6], [8.6, 8], [-8.6, 9]]), 'tooth', 1.3, 2.4, below(6, 1.5)), C.straw, { cut: (c) => c.slit(0.3, (g) => { for (let x = -7; x < 7.6; x += 1.4) { g.moveTo(x, -4.6); g.lineTo(x + 0.3, 6.6); } }) }),
  ], [[0, 0, 2]], 106);
  const foreArm = plate([
    pc(limb(27, 4.8, 4.2, 4.8, 4.2), C.skin, { cut: (c) => c.incise(0.45, (g) => SL.curve(g, [[2, 3], [3, 13], [2, 20]]), 0.35) }),
    pc(spline([[-4.8, 19], [4.8, 19], [4.6, 24], [-4.6, 24]]), C.rope, { cut: (c) => c.slit(0.35, (g) => { for (let x = -4; x < 4.6; x += 1.5) { g.moveTo(x, 19.2); g.lineTo(x + 1.3, 23.8); } }) }),
    // open grasping hand with separate fingers (more expressive than a ball fist)
    pc(spline([[-4.4, 23.6], [4.6, 23.4], [7.2, 28], [9.6, 33.4, 1], [7.2, 33], [5.6, 30], [6.4, 35.6, 1], [4, 34.6], [2.6, 31], [2.2, 36, 1], [-0.4, 34.8], [-1, 30.6], [-3.6, 33, 1], [-5.4, 30.4], [-5.2, 26]]), C.skin, { cut: (c) => c.incise(0.4, (g) => { SL.curve(g, [[-2, 27], [2, 28.4], [5, 27.4]]); }, 0.4) }),
  ], [[0, 0, 1.8]], 107);
  const thigh = plate([pc(limb(30, 6.4, 5.4, 6.6, 5.4), C.pants, { cut: (c) => { c.incise(0.45, (g) => { SL.curve(g, [[2, 3], [3, 15], [2, 26]]); }, 0.4); c.fill((g) => { M.cloud(g, -1, 13, 1.6, 0, 1); }); } })], [[0, 0, 2]], 108);
  const shin = plate([
    pc(limb(29, 5, 3.6, 5, 3.6), C.skin),
    pc(spline([[-4.8, 4], [4.8, 4], [4, 26], [-4, 26]]), C.wrap, { cut: (c) => c.incise(0.45, (g) => { for (let y = 6; y < 26; y += 2.4) { g.moveTo(-4.6, y); g.lineTo(4.4, y + 1.8); } }, 0.5) }),
  ], [[0, 0, 1.8]], 109);
  const foot = plate([pc(spline([[-5, -2.8], [5, -2.6], [12.4, 0.6], [13, 4, 1], [-5.6, 4, 1], [-6, 0]]), C.skin, { cut: (c) => { c.incise(0.4, (g) => { g.moveTo(9, 1.4); g.lineTo(9.4, 3.8); g.moveTo(11, 1.6); g.lineTo(11.4, 3.8); }, 0.5); } }), pc(spline([[-6.4, 2.4], [13.6, 2.4], [13.8, 5.2], [-6.4, 5.2]]), C.sandal, { cut: (c) => c.slit(0.35, (g) => { g.moveTo(-2, 2.4); g.lineTo(4, -2.4); g.moveTo(4, 2.4); g.lineTo(-2, -2.4); }) })], [], 110);
  return {
    key: 'slab', name: '背階石翁', idea: '駝背的老人把一整塊三級石階綁在背上走（他就是鋪石階的人）—— 石板鏤刻冰裂紋與一口鐘；身披三層草蓑衣，鋸齒草穗，長白眉向後飄，赤腳草鞋，張開的大手。', S: 1.15, headK: 0.94,
    plates: [
      { bone: 'torso', def: slab },
      { bone: 'uaB', def: upperArm, back: 1 }, { bone: 'faB', def: foreArm, back: 1 },
      { bone: 'thB', def: thigh, back: 1 }, { bone: 'shB', def: shin, back: 1 }, { bone: 'ftB', def: foot, back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thigh }, { bone: 'shF', def: shin }, { bone: 'ftF', def: foot },
      { bone: 'head', def: brows, at: [-1, -4.6], swing: 0.12 }, { bone: 'head', def: head },
      { bone: 'uaF', def: upperArm }, { bone: 'faF', def: foreArm },
    ],
  };
}

// =====================================================================================================
// 岩伯 ③ 鑿山力士 — top-heavy strongman: cloud-collar 雲肩 shoulders, lantern trousers, giant chisel-hammer
// =====================================================================================================
function bossChisel() {
  const C = { red: '#b8402a', teal: '#245e5c', gold: '#d8a040', dark: '#4a2e2a', skin: '#d68c5c', beard: '#3a2a2a', iron: '#7e8c98', wood: '#a87444', wrap: '#e6d2a0' };
  const collar = deco(spline([[-22, 2], [-17, -7], [-8, -10], [0, -12], [8, -10], [16, -7], [23, 2], [17, 6], [9, 13], [0, 16], [-9, 13], [-17, 6]]), 'scallop', 3.4, 1.4);
  const torsoPoly = spline([[-13, -3], [0, -6], [13, -3], [12.6, 10], [8.6, 26], [7.6, 34], [9.4, 44, 1], [-9.4, 44, 1], [-8.4, 34], [-10, 24], [-13, 10]]);
  const torso = plate([
    pc(torsoPoly, C.teal, { cut: (c) => { motif(c, inset(spline([[-8.6, 14], [7.6, 14], [6.8, 31], [-7.4, 31]]), 0.2), 'coin', 2.6); c.incise(0.5, (g) => strokePoly(g, inset(torsoPoly, 1.4)), 0.4); } }),
    pc(spline([[-10, 33], [0, 32], [10, 33], [10, 40], [0, 41], [-10, 40]]), C.dark),
    pc(bellShape(1, 31, 11, 10), C.gold, { cut: (c) => { c.fill((g) => { M.ruyi(g, 1, 36.6, 2.6); M.dot(g, 1, 40.4, 0.7); }); c.slit(0.4, (g) => { g.moveTo(-3.4, 39.4); g.lineTo(5.4, 39.4); }); } }),
  ], [], 121);
  const cloudCollar = plate([
    pc(collar, C.red, { cut: (c) => {
      c.fill((g) => { M.cloud(g, -14, -1.4, 2.6, 0, -1); M.cloud(g, 14, -1.4, 2.6, 0, 1); M.ruyi(g, 0, 3, 4.2); M.cloud(g, -6, -5.6, 1.8, 0, 1); M.cloud(g, 6, -5.6, 1.8, 0, -1); });
      c.fill((g) => dotPoly(g, inset(collar, 2.2), 2.2, 0.42));
    } }),
    pc(spline([[-6, -9], [0, -10.6], [6, -9], [4, -5], [-4, -5]]), C.gold, { cut: (c) => c.fill((g) => M.dot(g, 0, -7.6, 0.8)) }),
  ], [[-17, 1, 1.4], [17, 1, 1.4], [0, -7.6, 1.2]], 122);
  const head = plate([
    pc(deco(spline([[-11, 4], [-12.4, -4], [-9, -11], [-2, -13.4], [4, -12.4], [3, -6], [-4, 1], [-8, 7]]), 'saw', 2.4, 1.8, behind(2, 2)), C.beard),
    pc(faceProfile({ nose: 0.8, jaw: 1.2 }), C.skin, { cut: (c) => faceCarve(c, { browW: 1.2, browTilt: -1 }) }),
    pc(band([{ x: -11, y: -4.4 }, { x: 0, y: -8.6 }, { x: 7.6, y: -7.2 }], () => 1.3), C.gold, { cut: (c) => c.fill((g) => dotLine(g, -8, -5.8, 5, -7.8, 5, 0.4)) }),
    pc(spline([[4.6, 3], [11, 3.6], [9.6, 6], [7, 5]]), C.beard),
  ], [[0, 14, 1.9]], 123);
  const braid = plate([
    pc(band(spline([[0, 0], [-1.4, 6], [-1, 12], [-2.4, 17]], false), () => 1.5), C.beard, { cut: (c) => c.fill((g) => { for (let i = 0; i < 6; i++) M.lozenge(g, -0.8 - (i % 2) * 0.4, 2 + i * 2.7, 0.7, 1); }) }),
    pc(bellShape(-2.4, 16.6, 6, 5.4), C.gold, { cut: (c) => c.fill((g) => M.dot(g, -2.4, 20, 0.8)) }),
  ], [[0, 0, 1.1]], 124);
  const upperArm = plate([pc(limb(25, 7, 6.2, 7, 6.2, { bf: 1.4, bb: 1 }), C.skin, { cut: (c) => c.incise(0.5, (g) => { SL.curve(g, [[3, 2], [5, 11], [3, 20]]); SL.curve(g, [[-3, 5], [-4.6, 13]]); }, 0.35) })], [[0, 0, 2.2]], 125);
  const bracer = (seed) => plate([
    pc(limb(25, 6.6, 6, 6.6, 6), C.skin),
    pc(deco(spline([[-8.6, 3], [8.6, 3], [8, 22], [-8, 22]]), 'saw', 2, 1.2, (p) => (p.y < 5 || p.y > 20 ? 1 : 0)), C.red, { cut: (c) => { c.fill((g) => { M.wave(g, 0, 9, 3, 0, 1); M.wave(g, 0, 16, 3, 0, -1); }); c.fill((g) => { dotLine(g, -6.6, 5.4, 6.6, 5.4, 5, 0.45); dotLine(g, -6.4, 19.6, 6.4, 19.6, 5, 0.45); }); } }),
    pc(fist(0.8, 28, 8.2), C.skin, { cut: (c) => c.incise(0.6, (g) => knuckleRow(g, 0.8, 28, 8.2), 0.6) }),
  ], [[0, 0, 1.9]], seed);
  const hammer = plate([
    pc(band([{ x: 0, y: -22 }, { x: 0, y: 30 }], () => 1.3), C.wood, { cut: (c) => c.slit(0.3, (g) => { for (let y = -18; y < 26; y += 3) { g.moveTo(-1, y); g.lineTo(1, y + 1.4); } }) }),
    pc(spline([[-9, -30, 1], [9, -30, 1], [10.4, -20, 1], [-10.4, -20, 1]]), C.iron, { cut: (c) => c.clip(inset(spline([[-9, -30], [9, -30], [10.4, -20], [-10.4, -20]]), 1.4), () => c.fill((g) => M.crackle(g, -11, -31, 11, -19, 2.6, 0.4, 126))) }),
    pc(spline([[10.4, -27.4, 1], [16, -25, 1], [10.4, -22.6, 1]]), C.iron),
  ], [[0, -25, 1.4]], 127);
  const thigh = plate([pc(limb(30, 9.6, 9.6, 9.8, 9.4, { bf: 3.4, bb: 3, e1: 7 }), C.red, { cut: (c) => { motif(c, inset(limb(30, 9.6, 9.6, 9.8, 9.4, { bf: 3.4, bb: 3, e1: 7 }), 2.2), 'scale', 3.2); } })], [[0, 0, 2.4]], 128);
  const shin = plate([
    pc(limb(28, 6.4, 5.2, 6.4, 5.2), C.dark),
    pc(spline([[-7.6, -1], [7.6, -1], [7, 5], [-7, 5]]), C.gold, { cut: (c) => c.fill((g) => { for (let i = 0; i < 4; i++) M.astroid(g, -5 + i * 3.4, 2, 1.3); }) }),
    pc(spline([[-6, 13], [6, 13], [5.6, 27], [-5.6, 27]]), C.wrap, { cut: (c) => c.incise(0.45, (g) => { for (let y = 15; y < 27; y += 2.4) { g.moveTo(-5.6, y); g.lineTo(5.4, y + 1.6); } }, 0.5) }),
  ], [[0, 0, 2]], 129);
  const foot = plate([pc(spline([[-6, -4], [4, -4.6], [11, -1.6], [14.4, -5, 1], [13, 2], [10, 4, 1], [-6, 4, 1], [-7, 0]]), C.dark, { cut: (c) => c.fill((g) => M.cloud(g, 3.6, 0, 1.6, 0, 1)) })], [], 130);
  return {
    key: 'chisel', name: '鑿山力士', idea: '頭小肩寬的倒三角力士：一片紅色雲肩撐出寬肩剪影，燈籠褲鏤青海波，前臂鋸齒護腕刻浪紋，鬍子編成辮子掛小鈴，後手拖一把大鑿錘。', S: 1.15, headK: 0.94,
    plates: [
      { bone: 'torso', def: hammer, at: [-11, 16], rot: 2.5, swing: 0.03 },
      { bone: 'uaB', def: upperArm, back: 1 }, { bone: 'faB', def: bracer(131), back: 1 },
      { bone: 'thB', def: thigh, back: 1 }, { bone: 'shB', def: shin, back: 1 }, { bone: 'ftB', def: foot, back: 1 },
      { bone: 'torso', def: torso },
      { bone: 'thF', def: thigh }, { bone: 'shF', def: shin }, { bone: 'ftF', def: foot },
      { bone: 'torso', def: cloudCollar, at: [0, 2] },
      { bone: 'head', def: braid, at: [7.4, 9], swing: 0.1 }, { bone: 'head', def: head },
      { bone: 'uaF', def: upperArm }, { bone: 'faF', def: bracer(132) },
    ],
  };
}

export const HEROES = [heroTide, heroStone, heroBell];
export const BOSSES = [bossSteps, bossSlab, bossChisel];
void move; void xf; void TAU; void bossFist;

export { pc, plate, motif, faceProfile, faceCarve, hollowFace, fist, knuckleRow, dotLine, dots, dotPoly, eyeSlit };
