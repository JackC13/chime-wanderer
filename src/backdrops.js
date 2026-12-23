// The seven stages (燈影 look): dyed, carved hide on a lamp-lit cloth. Each has paint(g, v), the still picture baked once
// per scene, and living(ctx, game, v), the few things that move: slow and small, all baked plates.
//
// How a stage is composed, so it frames the fight in every camera (world units: floor y 456, heads ≈ y 300, arena x 40–920;
// 平穩's closest view is 570 wide, the widest view is 1104 wide and reaches y ≈ -550):
//   · the dark, saturated things stand outside x ≈ 110–850, and lean further in only above the heads (y < 235);
//   · between them, behind the fighters, hangs only thin far-off paper, bleached by the lamp;
//   · every island has its own outline, its own bell and its own floor, cut below one common bright lip.
import { CONFIG as C } from './config.js';
import { begin, end, lay, cloth, lamp, lip, sink, rope, strokes, fill, cloud, sea, rock, pine, roof, lattice, bellDef, lanternDef, cloudDef, setLive, hung, X, SL, L, O, pc, poly, rect, band, deco, above, ellipse, rng, TAU } from './scenery.js';
export { liveBytes } from './scenery.js';

const G = C.arena.groundY;
// ---------- what moves ----------
// the bell: rings after a win (game.bellSwing), shivers when a blow lands, else hangs almost still
const hit = { hp: 0, at: -99, k: 0 };
function swing(game) {
  const t = game.time, hp = (game.player?.hp || 0) + (game.boss?.hp || 0);
  if (hp < hit.hp - 0.5) { hit.k = Math.min(0.055, 0.016 + (hit.hp - hp) * 0.0018); hit.at = t; } else if (t < hit.at) hit.at = -99; hit.hp = hp;
  const dt = t - hit.at;
  return Math.sin(t * 0.7) * 0.008 + (dt < 3 ? Math.sin(dt * 9) * hit.k * Math.exp(-dt * 1.7) : 0) + (game.bellSwing ? Math.sin(game.bellSwing * 0.09) * 0.2 * Math.exp(-game.bellSwing / 400) : 0);
}
const rung = (game) => (game.bellSwing ? Math.exp(-game.bellSwing / 90) : 0) + Math.max(0, 1 - (game.time - hit.at) * 2.5) * hit.k * 5;
const drift = (t, sp, amp, ph = 0) => Math.sin(t * sp + ph) * amp;
const stage = (key, defs, paint, move) => ({
  paint(g, v) { const V = begin(g, v); paint(g, V); end(); setLive(key, defs, v); },
  living(ctx, game, v) { setLive(key, defs, v); ctx.save(); ctx.translate(v.ox, v.oy); move(ctx, game, game.time); ctx.restore(); },
});

// ① 潮腳 — the smallest island: a fisherman's hut on stilts and his lift-net at sunset, the tide already under the floor
const dusk = stage('dusk', { bell: bellDef(64, 'gold', 2), c1: cloudDef(150, '#e8785a', 1), c2: cloudDef(110, '#f2b04a', -1) }, (g, V) => {
  cloth([[0, '#fffbe4'], [0.3, '#ffedbd'], [0.5, '#fbc887'], [0.68, '#e58457'], [0.85, '#8e3530'], [1, '#2c0e18']]);
  const sx = 556, sy = 168;                                 // 年畫 sun: a toothed ring round a ruled disc
  lay(pc('#f0703c', deco(ellipse(sx, sy, 74, 74, 0, 120), 'tooth', 16, 13), { rim: 1.2, holes: (q) => X.petals(q, sx, sy, 60, 72, 28) }), { a: 0.6 });
  lay(pc('red', ellipse(sx, sy, 54, 54, 0, 90), { rim: 1.3, slits: [[2.4, (q) => { for (const y of [-30, -14, 2, 18, 34]) { const w = Math.sqrt(54 * 54 - y * y) - 9; q.moveTo(sx - w, sy + y); q.quadraticCurveTo(sx, sy + y + 8, sx + w, sy + y); } }]] }), { a: 0.72 });
  lay(cloud('#d8643c', 200, -140, 240, 1), { a: 0.7 }); lay(cloud('#a83a34', 730, -230, 290, -1), { a: 0.7 }); lay(cloud('#d8643c', 470, -360, 260, 1), { a: 0.6 });
  // the sea, far to near
  lay(sea('#4fc4ae', V.l, V.r, 352, G, 26), { a: 0.5 }); lay(sea('#2aa8a0', V.l, V.r, 388, G, 34, 17), { a: 0.55 }); lay(sea('#178a94', V.l, V.r, 424, G + 4, 42, 8), { a: 0.6 });
  // the hut: thatch, a lit lattice window, stilts, fish drying along the eave
  for (const x of [V.l - 6, -40, 40, 116]) lay(pc('#5a2c18', poly([x, 330], [x + 11, 330], [x + 14, G + 40], [x - 3, G + 40]), { rim: 1.4 }), { solid: 1 });
  lay([pc('#7a4420', rect(V.l - 20, 190, 150 - V.l, 142), { slits: [[1.6, (q) => { for (let y = 204; y < 326; y += 15) { q.moveTo(V.l, y); q.lineTo(124, y); } }]] })], { solid: 1 });
  lay(lattice('#5a2c18', 56, 222, 56, 60, 13), { solid: 1, lamp: '#ffe9a8' }); lay(pc('#5a2c18', rect(V.l - 20, 326, 172 - V.l, 11), { rim: 1.5 }), { solid: 1 });
  const th = deco(L([[V.l - 40, -20, 1], [40, -16], [110, 6], [170, 64], [226, 126], [290, 184, 1], [262, 200], [150, 206], [V.l - 40, 214, 1]]), 'saw', 15, 8, (p) => (p.y > 150 ? 1 : 0));
  lay(pc('#b07c24', th, { rim: 2, slits: [[1.9, (q) => { for (let j = 0; j < 9; j++) for (let x = V.l + (j % 2) * 9; x < 108 + j * 19; x += 18) { const y = 4 + j * 21; q.moveTo(x, y); q.lineTo(x + 7, y + 14); } }]] }), { solid: 1 });
  for (let i = 0; i < 5; i++) { const x = 150 + i * 24, y = 214 - i * 2.4; strokes(1.6, '#1c0a05', (q) => { q.moveTo(x, y - 12); q.lineTo(x, y + 4); }); lay(pc('#4f7f90', L([[x, y + 2, 1], [x + 7, y + 13], [x + 2.4, y + 27], [x + 7, y + 36, 1], [x - 7, y + 36, 1], [x - 2.4, y + 27], [x - 7, y + 13]]), { rim: 1, holes: (q) => X.lozenge(q, x, y + 14, 1.8, 5.6) }), { solid: 1, u: 1.2 }); }
  rope([[110, 44], [220, 52], [352, 34]], 9, '#8c4a1c');      // the bell's bracket pole, out through the thatch
  // 罾: the lift-net on its long bamboo, dipped by a counter-rope
  const bx = 850;
  rope([[1010, G + 6], [920, 210], [bx, 6]], 12, '#c8902c'); rope([[bx, 6], [1000, 60], [V.r + 30, 150]], 2.4);
  const net = L([[664, 84, 1], [756, 176], [850, 208], [950, 174], [1040, 80, 1], [946, 116], [850, 130], [750, 114]]);
  lay(pc('#7c3a1a', net, { rim: 1.8, holes: (q) => { for (let j = 0; j < 11; j++) for (let x = 660 + (j % 2) * 10; x < 1050; x += 20) { const y = 88 + j * 12; if ([[-9, 0], [9, 0], [0, -8], [0, 8]].every(([a, b]) => insideNet(net, x + a, y + b))) X.lozenge(q, x, y, 8, 5); } } }), { solid: 1, lamp: '#ffd28a' });
  for (const [a, b] of [[664, 84], [1040, 80]]) rope([[a, b], [(a + bx) / 2 + (a < bx ? -8 : 8), 30], [bx, 6]], 6, '#c8902c');
  // his sampan, drawn up on the right
  lay(pc('#6a3218', L([[806, 398, 1], [850, 422], [930, 428], [1040, 420], [V.r + 40, 392, 1], [V.r + 40, G + 6, 1], [850, G + 6, 1], [824, 432]]), { rim: 1.8, slits: [[2, (q) => { q.moveTo(836, 424); q.quadraticCurveTo(920, 442, V.r, 420); }]], holes: (q) => { for (let x = 880; x < V.r; x += 44) X.flower(q, x, 444, 6, 6); } }), { a: 0.9 });
  lamp('#ffefc8', 0.62);
  // floor: thin planks on braced piles, daylight and the tide between them
  sink(G + 4, G + 30, '#6a3426', 0.32);
  lay(sea('#2c8088', V.l, V.r, G + 58, V.b + 20, 40, 0, 2), { a: 0.9 }); lay(sea('#15505e', V.l, V.r, G + 104, V.b + 20, 52, 26, 3), { a: 0.92 });
  for (let x = -96; x < V.r; x += 128) { rope([[x + 6, G + 14], [x + 134, G + 74]], 4, '#a8662c'); rope([[x + 134, G + 14], [x + 6, G + 74]], 4, '#a8662c'); lay(pc('#6a3218', poly([x, G + 10], [x + 15, G + 10], [x + 18, V.b + 9], [x - 3, V.b + 9]), { rim: 1.5, slits: [[1.6, (q) => { q.moveTo(x + 5, G + 30); q.lineTo(x + 4, G + 62); q.moveTo(x + 11, G + 40); q.lineTo(x + 12, G + 86); }]] }), { solid: 1 }); }
  for (let x = Math.floor(V.l / 92) * 92, i = 0; x < V.r; x += 92, i++) lay(pc(i % 2 ? '#a8642c' : '#8c4c20', rect(x + 0.8, G, 90.4, 15), { rim: 1.5, slits: [[1.6, (q) => { q.moveTo(x + 12, G + 9); q.lineTo(x + 46, G + 9); q.moveTo(x + 58, G + 10.5); q.lineTo(x + 80, G + 10.5); }]] }), { solid: 1 });
  lip();
}, (ctx, game, t) => {
  hung(ctx, 'c1', 452 + drift(t, 0.05, 20), 52); hung(ctx, 'c2', 600 + drift(t, 0.04, 20, 2), -52);
  hung(ctx, 'bell', 326, 40, swing(game), rung(game));
});
const insideNet = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };

// ② 霧港 — night fog in the harbour: junks with their sails folded, a stone light-tower, a line of dark lanterns
const LAMPS = 6, lampAt = (i) => { const u = (i + 0.7) / (LAMPS + 0.4), x = 262 + u * 440; return [x, 4 * u * (1 - u) * 34 + 46 + u * 56]; };
const mist = stage('mist', { bell: bellDef(62, '#3f8f7c', 0), lan: lanternDef(), f1: cloudDef(300, '#f4f5de', 1), f2: cloudDef(240, '#eaf1da', -1) }, (g, V) => {
  cloth([[0, '#fbf8de'], [0.28, '#eef0cf'], [0.48, '#c3d4b4'], [0.66, '#76a094'], [0.84, '#285260'], [1, '#0a1c28']]);
  lay(pc('#fbe7a2', ellipse(500, 176, 47, 47, 0, 90), { rim: 1.3, holes: (q) => X.petals(q, 500, 176, 33, 42, 20) }), { over: 1, a: 0.95 }); lay(cloud('#6f9c92', 536, 196, 130, -1), { a: 0.8 });
  lay(cloud('#5d8c88', 700, -150, 280, 1), { a: 0.7 }); lay(cloud('#3a6a74', 230, -260, 320, -1), { a: 0.7 });
  // far moorings: bare masts in the fog
  for (const [x, h, w] of [[300, 150, 60], [372, 108, 44], [598, 120, 50], [664, 160, 62]]) lay([pc('#3f9a8c', rect(x - 2, 400 - h, 4, h)), pc('#3f9a8c', L([[x - w, 392, 1], [x - w * 0.5, 404], [x + w * 0.5, 404], [x + w, 388, 1], [x + w * 0.8, 418, 1], [x - w * 0.8, 418, 1]]), { rim: 1 })], { a: 0.3, u: 1 });
  lay(sea('#5fc0a4', V.l, V.r, 402, G + 4, 30), { a: 0.5 }); lay(sea('#2a9a9a', V.l, V.r, 430, G + 4, 38, 19), { a: 0.55 });
  // left: a junk alongside, its battened sails half dropped like folded fans
  const sail = (x, y0, y1, w0, w1, lean, c) => { const n = 6, p = []; for (let i = 0; i <= n; i++) { const u = i / n, y = y0 + (y1 - y0) * u; p.push({ x: x + lean * (1 - u) + w0 + (w1 - w0) * u + (i % 2 ? 6 : 0), y }); } for (let i = n; i >= 0; i--) { const u = i / n; p.push({ x: x + lean * (1 - u) - (w0 + (w1 - w0) * u) * 0.42, y: y0 + (y1 - y0) * u + 10 }); } return pc(c, p, { rim: 1.8, slits: [[2.6, (q) => { for (let i = 1; i < n; i++) { const u = i / n, y = y0 + (y1 - y0) * u, a = x + lean * (1 - u), w = w0 + (w1 - w0) * u; q.moveTo(a - w * 0.36, y + 8); q.lineTo(a + w - 5, y); } }]], holes: (q) => { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, w = w0 + (w1 - w0) * u; X.lozenge(q, x + lean * (1 - u) + w * 0.34, y0 + (y1 - y0) * u + 4, 4, 6); } } }); };
  rope([[148, 420], [152, 100], [148, V.t - 20]], 11, '#7a4a24'); rope([[-6, 420], [-10, 60], [-16, V.t - 20]], 12, '#7a4a24');
  lay(sail(-10, -420, -90, 120, 134, 0, '#1f5a5e'), { solid: 1 }); lay(sail(-10, 60, 240, 122, 116, 6, '#2a6c68'), { solid: 1 }); lay(sail(150, -190, -40, 96, 108, -4, '#7c2c22'), { solid: 1 }); lay(sail(150, -14, 222, 112, 128, -2, '#8c2e20'), { solid: 1 });
  lay([pc('#3c3230', L([[V.l - 30, 330, 1], [20, 352], [92, 344], [150, 316, 1], [136, 388], [104, G + 6, 1], [V.l - 30, G + 6, 1]]), { rim: 2, slits: [[2, (q) => { q.moveTo(V.l, 372); q.quadraticCurveTo(60, 392, 134, 352); }]], holes: (q) => { for (let x = V.l + 24; x < 110; x += 34) X.cloud(q, x, 416, 7, 0, 1); } }), pc('white', ellipse(112, 366, 9, 7, 0, 30), { rim: 1.4 }), pc('ink', ellipse(114, 366, 4, 4, 0, 20))], { solid: 1 });
  // right: the light-tower, ashlar below, an open lamp-room under a tiled roof; the harbour bell hangs from its long bracket
  const tw = poly([876, G + 4], [892, 196], [1010, 196], [V.r + 30, 196], [V.r + 30, G + 4]);
  lay(pc('#5b7a78', tw, { rim: 2, slits: [[2, (q) => { for (let j = 0; j < 10; j++) { const y = 222 + j * 25, x0 = 890 - j * 1.6; q.moveTo(x0 + 4, y); q.lineTo(V.r, y); for (let x = x0 + 24 + (j % 2) * 26; x < V.r; x += 52) { q.moveTo(x, y - 21); q.lineTo(x, y - 4); } } }]] }), { solid: 1 });
  fill('#ffe9a4', (q) => q.rect(890, 104, V.r, 92)); for (const x of [886, 948, 1010]) lay(pc('#6a2a1c', rect(x, 100, 11, 98), { rim: 1.4 }), { solid: 1 }); lay(lattice('#6a2a1c', 897, 158, 118, 38, 13), { solid: 1 });
  lay(roof('#2a5c62', 690, 1200, 112, 96, { up: 20, ridge: 0.22, step: 13 }), { solid: 1 }); lay(roof('#2a5c62', 800, 1090, -10, 72, { up: 16, ridge: 0.16, step: 12 }), { solid: 1 }); lay(pc('gold', L([[944, -88, 1], [936, -104], [950, -132, 1], [964, -104], [956, -88, 1]]), { rim: 1.4 }), { solid: 1 });
  rope([[900, 130], [800, 122], [690, 116]], 9, '#8c4a1c');
  { const p = []; for (let i = 0; i <= 12; i++) { const u = i / 12; p.push([262 + u * 440, 4 * u * (1 - u) * 34 + 44 + u * 56]); } rope(p, 2.2); }
  lamp('#f4f4dc', 0.62);
  // floor: a quay of great dressed blocks, clamped with iron butterflies, a mooring ring in every third
  lay(sea('#2a6470', V.l, V.r, G + 88, V.b + 20, 44, 0, 2), { solid: 1, lamp: '#8fb4a4' });
  for (let j = 0; j < 2; j++) for (let x = Math.floor(V.l / 150) * 150 - (j ? 75 : 0), i = 0; x < V.r; x += 150, i++) lay(pc((i + j) % 2 ? '#54746e' : '#476660', L([[x + 1.5, G + j * 45 + 1, 1], [x + 148.5, G + j * 45 + 1, 1], [x + 148.5, G + j * 45 + 44, 1], [x + 1.5, G + j * 45 + 44, 1]]), { rim: 1.8,
    holes: (q) => { if (!j) { const y = G + 16; q.moveTo(x + 134, y - 6); q.lineTo(x + 146, y - 2); q.lineTo(x + 146, y + 2); q.lineTo(x + 134, y + 6); q.closePath(); q.moveTo(x + 16, y - 6); q.lineTo(x + 4, y - 2); q.lineTo(x + 4, y + 2); q.lineTo(x + 16, y + 6); q.closePath(); X.cloud(q, x + 78, G + 24, 8, 0, i % 2 ? 1 : -1); } },
    slits: [[1.8, (q) => { const y = G + j * 45; for (let k = 0; k < 3; k++) { q.moveTo(x + 24 + k * 38, y + 34); q.lineTo(x + 34 + k * 38, y + 37); } }]] }), { solid: 1, lamp: '#bcd0b4' });
  for (let x = Math.floor(V.l / 300) * 300 + 75; x < V.r; x += 300) { strokes(7, '#1c0a05', (q) => { q.arc(x, G + 62, 11, -0.4, Math.PI + 0.4); }); strokes(3, '#c07a34', (q) => { q.arc(x, G + 62, 11, -0.4, Math.PI + 0.4); }); }
  lip(456, '#eaf2cf');
}, (ctx, game, t) => {
  hung(ctx, 'f1', 300 + drift(t, 0.06, 60), 396, 0, 0, 1, 0.62); hung(ctx, 'f2', 690 + drift(t, 0.05, 54, 2), 372, 0, 0, 1, 0.55);
  const lit = game.bellSwing > 0 && game.winner === game.player ? Math.min(1.6, game.bellSwing / 40) : 0;       // they come back on when 燕青 is beaten
  for (let i = 0; i < LAMPS; i++) { const [x, y] = lampAt(i); hung(ctx, 'lan', x, y, drift(t, 0.9, 0.045, i * 1.1), Math.min(lit, Math.max(0, lit * 2 - i * 0.2))); }
  hung(ctx, 'bell', 712, 118, swing(game), rung(game));
});

// ③ 高塔 — up under the eaves: the great roof leans in from the left, a pagoda stands off to the right over the clouds,
// and a string of little bells (鳴弦) is stretched between them
const tower = stage('tower', { bell: bellDef(66, 'gold', 1, 'red'), geese: { pieces: [0, 1, 2, 3, 4].map((i) => { const x = Math.abs(i - 2) * 26 - 40 + (i > 2 ? 9 : 0), y = (i - 2) * 13; return { c: 'black', rim: 1, poly: L([[x - 15, y - 5, 1], [x - 5, y - 6], [x, y], [x + 5, y - 9], [x + 13, y - 11, 1], [x + 6, y - 2], [x + 12, y + 2, 1], [x, y + 5], [x - 5, y]]) }; }) } }, (g, V) => {
  cloth([[0, '#fffde8'], [0.3, '#fff0c0'], [0.5, '#fdd28c'], [0.68, '#e8925a'], [0.85, '#86323a'], [1, '#280c18']]);
  lay(cloud('#d8784a', 560, -170, 270, -1), { a: 0.65 }); lay(cloud('#b04a44', 420, -350, 300, 1), { a: 0.65 }); lay(cloud('#f0a84c', 588, 20, 150, 1), { a: 0.6 });
  lay(pc('#e0704e', L([[V.l - 20, 400, 1], [180, 360], [262, 316], [310, 350], [366, 296], [430, 352], [520, 372], [604, 330], [664, 362], [730, 310], [810, 366], [V.r + 20, 350, 1], [V.r + 20, G, 1], [V.l - 20, G, 1]]), { rim: 1, holes: (q) => { for (const x of [268, 372, 612, 734]) X.cloud(q, x, 376, 7, 0, 1); } }), { a: 0.3, u: 1 });
  // the sea of cloud the tower stands in
  for (const [x, y, w, a, d] of [[180, 414, 330, 0.8, 1], [520, 424, 360, 0.75, -1], [830, 410, 320, 0.8, 1]]) lay(cloud('#ffeec4', x, y, w, d), { a, over: 1 });
  // right: seven storeys, each eave hung with a bell at its tip
  for (let k = -5; k < 6; k++) {                          // (the lower storeys drown in the cloud light)
    const y = 30 + k * 70, w = 118 + k * 7, cx = 868; if (y - 60 > V.b || y + 90 < V.t) continue;
    lay(pc('#a83426', rect(cx - w * 0.5, y, w, 66), { rim: 1.6, holes: (q) => { for (const d of [-0.3, 0.3]) q.rect(cx + d * w - 8, y + 22, 16, 30); q.moveTo(cx - 13, y + 60); q.lineTo(cx - 13, y + 30); q.arc(cx, y + 30, 13, Math.PI, 0); q.lineTo(cx + 13, y + 60); q.closePath(); } }), { solid: 1, lamp: '#ffe49a' });
    lay(roof('#1d7050', cx - w * 0.98, cx + w * 0.98, y + 8, 30, { up: 12, ridge: 0.5, step: 11 }), { solid: 1 });
    lay(pc('gold', L([[cx - w * 0.96 - 3, y + 2], [cx - w * 0.96 + 3, y + 2], [cx - w * 0.96 + 7, y + 17, 1], [cx - w * 0.96 - 7, y + 17, 1]]), { rim: 1.1 }), { solid: 1, u: 1.2 });
  }
  // left: the roof over our heads. Red post, stacked brackets, a sweep of green tile and its turned-up tip
  for (const x of [V.l - 8, 26]) lay(pc('#a02c1e', rect(x, 170, 25, G - 164), { rim: 1.8, holes: (q) => { for (let y = 214; y < 300; y += 44) X.cloud(q, x + 12, y, 6.4, 0, 1); } }), { solid: 1 });
  lay(pc('#7c3a1a', rect(V.l - 10, 196, 66 - V.l, 13), { rim: 1.5, holes: (q) => { for (let x = V.l + 14; x < 40; x += 22) X.lozenge(q, x, 202.5, 6, 3); } }), { solid: 1 });
  for (let j = 0; j < 3; j++) for (let x = V.l + 10; x < 60 + j * 34; x += 44) lay(pc(j % 2 ? '#1c6a58' : '#c8862c', poly([x - 12 - j * 2, 184 - j * 17], [x + 12 + j * 2, 184 - j * 17], [x + 8, 196 - j * 17], [x - 8, 196 - j * 17]), { rim: 1.2 }), { solid: 1 });
  const eave = (dy, x1, y1) => { const p = L([[V.l - 60, -40 + dy, 1], [40, -4 + dy], [130, 50 + dy], [220, 80 + dy], [x1, y1, 1], [x1 - 28, y1 + 40], [200, 140 + dy], [80, 140 + dy], [V.l - 60, 142 + dy, 1]]);
    lay(pc('#1b6e4c', p, { rim: 2.2, slits: [[2.4, (q) => { for (let i = 0; i < 20; i++) { const x = V.l + 10 + i * (300 - V.l) / 19; q.moveTo(x, 122 + dy - Math.max(0, x - 170) * 0.3); q.quadraticCurveTo(x - 10, 80 + dy - Math.max(0, x - 170) * 0.1, x - 34, Math.max(-6, x * 0.36 + 8) + dy); } }]] }), { solid: 1 });
    for (let x = V.l + 4, i = 0; x < 290; x += 17, i++) { const y = 140 + dy - Math.max(0, x - 130) ** 2 * 0.0013; lay(pc('#e0982c', ellipse(x, y, 7.6, 7.6, 0, 22), { rim: 1.2, holes: (q) => X.flower(q, x, y, 4.4, 4) }), { solid: 1, u: 1.2 }); } };
  eave(-330, 300, -276); eave(0, 340, 62);
  rope([[330, 80], [440, 122], [590, 126], [752, 78]], 2.2);
  for (let i = 1; i < 9; i++) { const u = i / 9, x = 330 + u * 422, y = 80 + 4 * u * (1 - u) * 47 - u * 2; lay(pc('gold', L([[x - 4, y + 2], [x + 4, y + 2], [x + 8.6, y + 18, 1], [x - 8.6, y + 18, 1]]), { rim: 1.2, holes: (q) => X.dot(q, x, y + 11, 1.8) }), { solid: 1, u: 1.2 }); }
  lamp('#fff6d8', 0.62);
  // floor: we stand on a roof ourselves — a stone edge, round tile-ends and pointed drip-tiles, ribs of tile running down
  lay(pc('#17523c', rect(V.l - 9, G + 30, V.r - V.l + 18, V.b - G), { slits: [[2.6, (q) => { for (let x = Math.floor(V.l / 40) * 40; x < V.r; x += 40) { q.moveTo(x + 14, G + 56); q.lineTo(x + 14, V.b); q.moveTo(x + 26, G + 56); q.lineTo(x + 26, V.b); for (let y = G + 84; y < V.b; y += 34) { q.moveTo(x + 16, y); q.quadraticCurveTo(x + 20, y + 5, x + 24, y); } } }]] }), { solid: 1, lamp: '#c8a050' });
  for (let x = Math.floor(V.l / 40) * 40; x < V.r + 40; x += 40) lay(pc('#c8862c', L([[x + 1, G + 20, 1], [x + 39, G + 20, 1], [x + 34, G + 38], [x + 20, G + 58, 1], [x + 6, G + 38]]), { rim: 1.7, holes: (q) => X.ruyi(q, x + 20, G + 36, 7) }), { solid: 1 });
  for (let x = Math.floor(V.l / 40) * 40; x < V.r + 40; x += 40) lay(pc('#1f7c56', ellipse(x, G + 30, 13, 13, 0, 36), { rim: 1.8, holes: (q) => X.petals(q, x, G + 30, 3, 9.6, 6) }), { solid: 1 });
  lay(pc('#8c5a34', rect(V.l - 9, G, V.r - V.l + 18, 19), { rim: 1.6, holes: (q) => { for (let x = Math.floor(V.l / 60) * 60; x < V.r; x += 60) X.lozenge(q, x + 30, G + 11, 15, 3); } }), { solid: 1 });
  lip();
}, (ctx, game, t) => {
  hung(ctx, 'geese', 440 + drift(t, 0.035, 70), 30 + drift(t, 0.06, 6)); hung(ctx, 'bell', 312, 90, swing(game), rung(game));
});

// ④ 採石島 — the pit: cut steps on both sides, a timber crane with a block on its rope, the bell under a ledge.
// The brightest lamp of the seven: 張飛 is nearly black.
const quarry = stage('quarry', { bell: bellDef(64, '#7d8c84', 1), block: { pieces: [{ col: '#8a7a64', rim: 2.4, poly: poly([-30, 60], [30, 56], [34, 98], [-32, 102]), slits: [[2, (q) => { for (let i = 0; i < 4; i++) { q.moveTo(-22 + i * 14, 70); q.lineTo(-14 + i * 14, 90); } }]] }, { c: 'gold', rim: 1.2, poly: band(O([[0, 0], [0, 34], [-24, 60]]), () => 1.8) }, { c: 'gold', rim: 1.2, poly: band(O([[0, 34], [24, 58]]), () => 1.8) }] } }, (g, V) => {
  cloth([[0, '#fffff2'], [0.36, '#fff8d2'], [0.56, '#ffdf86'], [0.72, '#ec9c3e'], [0.87, '#8a3a16'], [1, '#2a0f08']], { rx: 800, ry: 660 });
  lay(cloud('#e89a3c', 440, -190, 290, 1), { a: 0.6 }); lay(cloud('#c0602a', 620, -360, 280, -1), { a: 0.6 }); lay(cloud('#f0b04a', 520, 26, 130, -1), { a: 0.5 });
  // the far benches of the pit, thin
  const steps = (c, p, a) => lay(pc(c, p, { rim: 1, slits: [[1.5, (q) => { for (const s of p) if (s.y < 440) for (let i = 0; i < 4; i++) { q.moveTo(s.x + (s.x < 480 ? -14 - i * 13 : 14 + i * 13), s.y + 10); q.lineTo(s.x + (s.x < 480 ? -19 - i * 13 : 9 + i * 13), s.y + 24); } }]] }), { a, u: 1.1 });
  steps('#e0862c', poly([V.l - 20, 180], [196, 180], [196, 236], [268, 236], [268, 292], [334, 292], [334, 352], [404, 352], [404, 408], [556, 408], [556, 366], [622, 366], [622, 306], [700, 306], [700, 250], [768, 250], [768, 200], [V.r + 20, 200], [V.r + 20, G], [V.l - 20, G]), 0.46);
  // left: the working face, undercut, with the bell under the overhang
  const f = poly([V.l - 30, V.t - 20], [86, V.t - 20], [86, -250], [150, -250], [150, -110], [212, -110], [212, -20], [318, -20], [318, 78], [236, 78], [236, 146], [160, 146], [160, 224], [120, 224], [120, 240], [84, 240], [84, 330], [112, 330], [112, G + 5], [V.l - 30, G + 5]);
  const chisel = (p, seed) => (q) => { const r = rng(seed); for (let y = Math.max(V.t, -560) + 20, j = 0; y < G - 10; y += 26, j++) for (let x = V.l + (j % 2) * 16; x < V.r; x += 32) { const s = r() < 0.5 ? 1 : -1; if ([[-13, -11], [13, -11], [-13, 11], [13, 11]].every(([a, b]) => insideNet(p, x + a, y + b))) for (let i = -1; i < 2; i++) { q.moveTo(x + i * 7 - 3 * s, y - 7); q.lineTo(x + i * 7 + 3 * s, y + 7); } } };
  const wedge = (p) => (q) => { for (const [x0, x1, y] of p) for (let x = x0; x < x1; x += 21) q.rect(x, y, 10, 5.4); };
  lay(pc('#a8501e', f, { rim: 2.4, slits: [[2.1, chisel(f, 3)]], holes: wedge([[226, 306, -8], [170, 228, 92], [40, 150, 160], [V.l + 8, 100, 340]]) }), { solid: 1, lamp: '#ffd27a' });
  // right: stacked benches and squared blocks, the crane standing on them
  const f2 = poly([V.r + 30, V.t - 20], [930, V.t - 20], [930, -170], [850, -170], [850, 10], [908, 10], [908, 250], [850, 250], [850, 340], [826, 340], [826, G + 5], [V.r + 30, G + 5]);
  lay(pc('#8c3e1a', f2, { rim: 2.4, slits: [[2.1, chisel(f2, 9)]], holes: wedge([[918, V.r, 30], [862, V.r, 260], [838, V.r, 350]]) }), { solid: 1, lamp: '#ffd27a' });
  const beam = (a, b, w, c = '#b8742c') => lay(pc(c, band([{ x: a[0], y: a[1] }, { x: b[0], y: b[1] }], () => w), { rim: 1.6 }), { solid: 1 });
  rope([[640, 66], [778, 30], [912, 60]], 2.8); beam([896, 252], [776, 34], 7, '#8c4a1c'); beam([880, 254], [640, 66], 9);
  lay([pc('#6a3218', ellipse(654, 78, 16, 16, 0, 40), { rim: 1.7, holes: (q) => X.petals(q, 654, 78, 3, 12, 6) })], { solid: 1 });
  lamp('#fff8dc', 1);
  // floor: bare bedrock. Wedge-holes along the edge, long chisel strokes, and a broken foot
  const r = rng(21), jag = [{ x: V.l - 9, y: G }, { x: V.r + 9, y: G }]; for (let x = V.r + 9; x > V.l - 20; x -= 26 + r() * 34) jag.push({ x, y: G + 52 + r() * 26 }, { x: x - 8, y: G + 44 + r() * 20 });
  const low = [{ x: V.l - 9, y: G + 30 }, { x: V.r + 9, y: G + 30 }]; for (let x = V.r + 9; x > V.l - 20; x -= 50 + r() * 50) low.push({ x, y: G + 118 + r() * 40 }, { x: x - 14, y: G + 100 + r() * 26 });
  sink(G + 20, G + 96, '#34120a', 1); lay(pc('#6a3018', low, { rim: 2, slits: [[2, (q) => { for (let x = V.l; x < V.r; x += 38) { q.moveTo(x, G + 84); q.lineTo(x + 18, G + 98); } }]] }), { solid: 1 });
  lay(pc('#b06a30', jag, { rim: 2, holes: (q) => { for (let x = Math.floor(V.l / 46) * 46; x < V.r; x += 46) q.rect(x, G + 9, 17, 6.4); }, slits: [[2, (q) => { for (let x = Math.floor(V.l / 23) * 23, i = 0; x < V.r; x += 23, i++) if (i % 5) { q.moveTo(x + 12, G + 23); q.lineTo(x + 3, G + 40); } }]] }), { solid: 1, lamp: '#ffd890' });
  lip(456, '#fff2c0');
}, (ctx, game, t) => { hung(ctx, 'block', 641, 84, drift(t, 0.5, 0.018)); hung(ctx, 'bell', 278, 76, swing(game), rung(game)); });

// ⑤ 風浪島 — on the deck of a raider's junk: two standing waves on one side, the 錦帆 on the other, the bell at the yard's end
const gale = stage('gale', { bell: bellDef(66, 'gold', 2), c1: cloudDef(200, '#2c5f86', 1), c2: cloudDef(170, '#3f7a96', -1) }, (g, V) => {
  cloth([[0, '#fffbe2'], [0.3, '#fbeec4'], [0.5, '#e8d09a'], [0.66, '#a8a07c'], [0.83, '#3f5a62'], [1, '#101c28']]);
  for (const [x, y, w, d] of [[250, -120, 280, 1], [640, -170, 300, -1], [440, -320, 320, 1], [820, -400, 300, -1]]) lay(cloud('#22507a', x, y, w, d), { a: 0.78 });
  { const r = rng(9); strokes(1.5, 'rgba(40,40,56,0.26)', (q) => { for (let i = 0; i < 90; i++) { const x = V.l + r() * (V.r - V.l), y = -90 + r() * 420; q.moveTo(x, y); q.lineTo(x - 8, y + 22); } }); }
  const crest = (ox, top, s, c) => {
    const b = L([[ox - 170 * s, G + 9, 1], [ox - 170 * s, top + 60 * s], [ox - 72 * s, top + 14 * s], [ox - 6 * s, top], [ox + 34 * s, top + 16 * s], [ox + 48 * s, top + 46 * s], [ox + 34 * s, top + 62 * s, 1], [ox + 26 * s, top + 42 * s], [ox + 4 * s, top + 40 * s], [ox - 6 * s, top + 74 * s], [ox + 2 * s, top + 126 * s], [ox + 26 * s, top + 170 * s], [ox + 60 * s, G + 9, 1]]);
    const foam = band(O([[ox - 96 * s, top + 34 * s], [ox - 44 * s, top + 2 * s], [ox - 2 * s, top - 8 * s], [ox + 34 * s, top + 8 * s], [ox + 52 * s, top + 42 * s], [ox + 38 * s, top + 70 * s]]), (t) => (5 + 7 * Math.sin(Math.PI * t)) * s);
    return [pc(c, b, { rim: 2, holes: (q) => X.scales(q, b, 9.4 * s, 3) }), pc('white', deco(foam, 'scallop', 9 * s, 4.6 * s), { rim: 1.7, holes: (q) => { for (const [a, d] of [[-60, 10], [-32, 1], [-4, -5], [26, 5], [44, 34]]) X.cloud(q, ox + a * s, top + d * s, 3.6 * s, 0.2, 1); } })];
  };
  lay(crest(300, 214, 0.98, '#3f9ac8'), { a: 0.5 }); lay(crest(150, 44, 1.9, '#17508c'), { solid: 1, lamp: '#f2dca0' });
  lay(sea('#4fb89c', V.l, V.r, 398, G + 4, 32), { a: 0.5 }); lay(sea('#2a8ab4', V.l, V.r, 426, G + 4, 40, 20), { a: 0.55 });
  // the brocade sail: battens, plum flowers, a torn leech
  rope([[934, G + 4], [936, 60], [934, V.t - 20]], 15, '#8c4a1c');
  const S = L([[922, -330, 1], [780, -356, 1], [712, -200], [668, -60], [640, 70], [650, 180], [676, 226, 1], [724, 214], [752, 236, 1], [810, 222], [922, 240, 1]]);
  lay(pc('#c4261a', S, { rim: 2.4, holes: (q) => { for (const [x, y] of [[862, -280], [812, -190], [876, -100], [768, -86], [826, 4], [742, 30], [886, 84], [790, 104], [712, 166], [856, 180], [690, 90]]) X.flower(q, x, y, 17, 6); for (const [x, y, d] of [[800, -262, 1], [872, -184, -1], [806, -120, 1], [884, 14, -1], [736, -20, 1], [838, 128, 1]]) X.cloud(q, x, y, 8, 0, d); } }), { solid: 1, lamp: '#ffd27a' });
  for (const [y, x0] of [[-240, 720], [-140, 690], [-40, 660], [58, 636], [146, 640]]) lay(pc('#6a2a14', band([{ x: x0, y: y + 6 }, { x: 940, y: y - 6 }], () => 4), { rim: 1.3 }), { solid: 1 });
  for (let y = -240; y < 200; y += 98) rope([[936, y], [1000, y + 60], [V.r + 20, y + 160]], 2);
  rope([[940, 6], [700, 22], [506, 44]], 10, '#8c4a1c'); rope([[934, -190], [720, -90], [512, 40]], 2.2);
  lay(pc('red', L([[934, V.t > -300 ? -26 : -452, 1], [880, V.t > -300 ? -40 : -466], [834, V.t > -300 ? -24 : -450, 1], [868, V.t > -300 ? -14 : -436], [934, V.t > -300 ? -4 : -424, 1]]), { rim: 1.5 }), { solid: 1 });
  lamp('#fff4d6', 0.95);
  // floor: the hull itself — red gunwale, long strakes, the painted eye — riding on dark water
  lay(sea('#1c5a80', V.l, V.r, G + 78, V.b + 20, 44, 0, 3), { solid: 1, lamp: '#8fb4b0' });
  lay(pc('#7c3c1c', poly([V.l - 9, G], [V.r + 9, G], [V.r + 9, G + 74], [780, G + 90], [180, G + 90], [V.l - 9, G + 74]), { rim: 2, slits: [[2, (q) => { for (const y of [48, 68]) { q.moveTo(V.l, G + y - 4); q.quadraticCurveTo(480, G + y + 8, V.r, G + y - 4); } }]], holes: (q) => { for (let x = Math.floor(V.l / 96) * 96 + 48; x < V.r; x += 96) if (Math.abs(x - 250) > 60) X.flower(q, x, G + 36, 10, 6); } }), { solid: 1 });
  lay([pc('white', ellipse(250, G + 42, 28, 17, 0, 60), { rim: 2 }), pc('ink', ellipse(256, G + 42, 11, 11, 0, 40))], { solid: 1 }); fill('#fff6d8', (q) => q.arc(260, G + 38, 3.2, 0, TAU));
  lay(pc('#a03020', rect(V.l - 9, G, V.r - V.l + 18, 18), { rim: 1.7, holes: (q) => { for (let x = Math.floor(V.l / 26) * 26; x < V.r; x += 26) X.lozenge(q, x, G + 11, 6, 3.4); } }), { solid: 1 });
  lay(sea('#0f3a5a', V.l, V.r, G + 116, V.b + 20, 52, 26, 3), { a: 0.95, solid: 1, lamp: '#5f8f98' });
  lip();
}, (ctx, game, t) => {
  hung(ctx, 'c1', 330 + drift(t, 0.07, 34), 4); hung(ctx, 'c2', 520 + drift(t, 0.06, 30, 2), -44);
  hung(ctx, 'bell', 520, 46, swing(game) + drift(t, 1.1, 0.035), rung(game));
});

// ⑥ 懸橋島 — a gorge: two green cliffs, the bell-gate on the near one, a pine on the far one, one cable high overhead,
// loose planks with air between them and the river a long way down
const bridge = stage('bridge', { bell: bellDef(66, 'gold', 0), hawk: { pieces: [{ c: 'black', rim: 1.1, poly: L([[-28, 2, 1], [-12, -9], [0, -1], [13, -12], [31, -6, 1], [13, -1], [3, 12, 1], [-10, 2]]) }] }, c1: cloudDef(130, 'red', 1), c2: cloudDef(92, 'yellow', -1) }, (g, V) => {
  cloth([[0, '#fffde6'], [0.3, '#ffeebc'], [0.5, '#f9c878'], [0.67, '#c98440'], [0.84, '#5a3a1e'], [1, '#1a100a']]);
  lay(cloud('#c8502a', 690, -190, 250, 1), { a: 0.65 }); lay(cloud('#b8862c', 330, -310, 260, -1), { a: 0.6 });
  lay(pc('#5fb8a4', L([[V.l - 20, 40, 1], [90, 0], [150, 60], [206, 30], [246, 140], [290, 128], [322, 262], [352, 372], [396, G + 40, 1], [V.l - 20, G + 40, 1]]), { rim: 1, holes: (q) => { X.cloud(q, 204, 160, 10, 0, 1); X.cloud(q, 270, 262, 8, 0, -1); } }), { a: 0.4 });
  lay(pc('#5fb8a4', L([[V.r + 20, -30, 1], [880, 0], [826, -36], [776, 66], [726, 78], [706, 190], [664, 280], [628, 390], [590, G + 40, 1], [V.r + 20, G + 40, 1]]), { rim: 1, holes: (q) => { X.cloud(q, 770, 150, 10, 0, -1); X.cloud(q, 700, 286, 8, 0, 1); } }), { a: 0.36 });
  // the second pair of cliffs, carved but thin
  lay(rock('#2f9a68', L([[V.l - 40, 250, 1], [120, 262], [176, 250], [206, 300], [186, 346], [222, 396], [210, G + 6, 1], [V.l - 40, G + 6, 1]]), 12, 1, 24, { rim: 1.2 }), { a: 0.6 });
  lay(rock('#2f9a68', L([[V.r + 40, 170, 1], [800, 196], [768, 186], [742, 250], [764, 300], [728, 352], [748, 408], [734, G + 6, 1], [V.r + 40, G + 6, 1]]), 15, -1, 24, { rim: 1.2 }), { a: 0.6 });
  // near cliffs
  const cl = L([[V.l - 40, 236, 1], [40, 232], [104, 242], [126, 262, 1], [92, 292], [112, 330], [84, 372], [106, 420], [120, G + 4, 1], [104, G + 60], [146, G + 104], [160, V.b + 20, 1], [V.l - 40, V.b + 20, 1]]);
  const cr = L([[V.r + 40, V.t - 30, 1], [930, V.t - 30, 1], [896, -220], [920, -90], [850, 30], [866, 92], [812, 150], [800, 190, 1], [866, 222], [860, 262], [886, 318], [858, 372], [868, 420], [842, G + 4, 1], [860, G + 60], [816, G + 108], [806, V.b + 20, 1], [V.r + 40, V.b + 20, 1]]);
  lay(rock('#17653f', cl, 61, 1), { solid: 1, lamp: '#f0c46c' }); lay(rock('#17653f', cr, 67, -1), { solid: 1, lamp: '#f0c46c' });
  strokes(3.4, 'rgba(255,240,196,0.92)', (q) => { for (const [x, a, b] of [[950, 40, 330], [962, 10, 380], [974, 60, 300]]) { q.moveTo(x, a); q.quadraticCurveTo(x - 6, (a + b) / 2, x - 1, b); } });
  lay(pine(866, 186, 126, -1, '#1b7a44'), { solid: 1, lamp: '#ffe3a0' }); lay(pine(912, -200, 100, -1, '#1b7a44'), { solid: 1, lamp: '#ffe3a0' });
  // the gate on its ledge, roof running out over the drop with the bell under it
  for (const x of [V.l + 10, 24, 100]) lay(pc('#8c3a1c', rect(x, 116, 13, 124), { rim: 1.5 }), { solid: 1 });
  lay(pc('#b02a1c', rect(V.l - 9, 112, 296 - V.l, 13), { rim: 1.5, holes: (q) => { for (let x = V.l + 12; x < 276; x += 20) X.lozenge(q, x, 118.5, 5.6, 3); } }), { solid: 1 }); lay(lattice('#8c3a1c', 37, 125, 63, 26, 12), { solid: 1 });
  lay(roof('#1d4c86', Math.min(-170, V.l - 30), 340, 112, 84, { up: 22, ridge: 0.34, step: 13 }), { solid: 1 }); lay(roof('#1d4c86', -110, 176, 30, 58, { up: 17, ridge: 0.3, step: 12 }), { solid: 1 });
  lamp('#fff4cf', 0.8);
  // one hand-cable, high over everybody's head, tied with rags
  const c = rope([[113, 164], [250, 200], [480, 222], [710, 196], [858, 156]], 5); for (let i = 60; i < c.length - 40; i += Math.round(c.length / 11)) { const p = c[i]; lay(pc(i % 3 ? '#b8862c' : '#a83424', poly([p.x - 3, p.y], [p.x + 3, p.y], [p.x + 5, p.y + 17], [p.x, p.y + 12], [p.x - 5, p.y + 17]), { rim: 1 }), { solid: 1, u: 1.1 }); }
  // the drop: river far below, a drift of cloud, and the bridge hung over it
  lay(sea('#3a8a8c', 60, 900, G + 92, V.b + 20, 34, 0, 2), { a: 0.85 }); lay(sea('#1d4c7c', 90, 880, G + 130, V.b + 20, 44, 22, 2), { a: 0.9 });
  lay(cloud('#ffeec4', 360, G + 88, 160, -1), { a: 0.85, over: 1 }); lay(cloud('#ffeec4', 640, G + 78, 130, 1), { a: 0.85, over: 1 });
  lay(rock('#124e34', L([[V.l - 40, G + 8, 1], [96, G + 12], [104, G + 60], [146, G + 104], [164, V.b + 20, 1], [V.l - 40, V.b + 20, 1]]), 5, 1), { solid: 1, lamp: '#d8a850' }); lay(rock('#124e34', L([[V.r + 40, G + 8, 1], [866, G + 12], [858, G + 60], [814, G + 108], [800, V.b + 20, 1], [V.r + 40, V.b + 20, 1]]), 8, -1), { solid: 1, lamp: '#d8a850' });
  const under = rope([[V.l, G + 18], [250, G + 36], [480, G + 42], [710, G + 36], [V.r, G + 18]], 5); const pw = 44;
  for (let x = Math.floor(V.l / pw) * pw, i = 0; x < V.r; x += pw, i++) {
    const y = under[Math.max(0, Math.min(under.length - 1, Math.round((x - V.l) / (V.r - V.l) * (under.length - 1))))].y; strokes(3, '#1c0a05', (q) => { q.moveTo(x, G + 8); q.lineTo(x, y); for (const d of [-4, 0, 4]) { q.moveTo(x, y); q.lineTo(x + d, y + 13 + (i % 3) * 4); } });
    lay(pc(i % 2 ? '#a8622a' : '#7c3a1c', poly([x + 2.4, G], [x + pw - 2.4, G], [x + pw - 5, G + 21], [x + 5, G + 21]), { rim: 1.7, holes: (q) => X.flower(q, x + pw / 2, G + 12, 5.8, 4, 0.78), slits: [[1.5, (q) => { q.moveTo(x + 9, G + 8); q.lineTo(x + 9, G + 16); q.moveTo(x + pw - 9, G + 8); q.lineTo(x + pw - 9, G + 16); }]] }), { solid: 1 });
  }
  lip();
}, (ctx, game, t) => {
  hung(ctx, 'c1', 600 + drift(t, 0.05, 26), 40); hung(ctx, 'c2', 420 + drift(t, 0.045, 22, 2), 4); hung(ctx, 'hawk', 500 + drift(t, 0.11, 90), 104 + drift(t, 0.17, 12), 0, 0, Math.cos(t * 0.11) < 0 ? -1 : 1);
  hung(ctx, 'bell', 262, 122, swing(game), rung(game));
});

// ⑦ 主鐘塔 — the top chamber: a round window as wide as the fight, and the great bell hanging in the middle of it
const belltower = stage('belltower', { bell: greatBell(), log: { pieces: [{ c: 'brown', rim: 2.4, poly: L([[-78, -11, 1], [70, -11, 1], [78, 0], [70, 11, 1], [-78, 11, 1], [-84, 0]]), slits: [[2, (q) => { q.moveTo(-50, -3); q.lineTo(30, -3); q.moveTo(-30, 4); q.lineTo(52, 4); }]] }, { c: 'gold', rim: 1.6, poly: rect(-72, -13, 14, 26) }, { c: 'red', rim: 1.4, poly: rect(40, -12.6, 10, 25) }] }, six: bellDef(30, 'gold', 1, 'red'), c1: cloudDef(210, '#f7d489', 1), c2: cloudDef(170, '#fff0cd', -1) }, (g, V) => {
  cloth([[0, '#fffde4'], [0.32, '#fff0b8'], [0.52, '#fccb6a'], [0.7, '#d8772e'], [0.86, '#6e2418'], [1, '#240a0a']], { y: 280 });
  const cx = 480, cy = 214, R = 286;
  for (const [x, y, w, d, a] of [[300, 372, 260, 1, 0.8], [660, 380, 270, -1, 0.8], [470, 404, 340, 1, 0.85]]) lay(cloud('#ffeec0', x, y, w, d), { a, over: 1 });
  // six small islands on the cloud, for the six bells already rung
  for (const [x, h] of [[272, 44], [338, 60], [404, 38], [566, 42], [626, 62], [694, 46]]) lay(pc('#d8743a', L([[x - 28, 372, 1], [x - 12, 372 - h * 0.7], [x, 372 - h, 1], [x + 12, 372 - h * 0.66], [x + 28, 372, 1]]), { rim: 1 }), { a: 0.34, u: 1 });
  // walls outside the ring: carved spandrels above, open lattice below so the corners stay light
  const wall = (s) => { const e = s < 0 ? V.l - 20 : V.r + 20, p = [{ x: cx, y: cy - R - 26 }]; for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 + s * (i / 40) * 1.66; p.push({ x: cx + Math.cos(a) * (R + 13), y: cy + Math.sin(a) * (R + 13) }); } p.push({ x: cx + s * (R + 40), y: 250 }, { x: e, y: 250 }, { x: e, y: cy - R - 26 }); return p; };
  for (const s of [-1, 1]) {
    const w = wall(s); lay(pc('#8e2018', w, { rim: 2, holes: (q) => { for (let j = 0, y = -64; y < 240; y += 30, j++) for (let x = V.l + 14 + (j % 2) * 24; x < V.r; x += 48) if ([[-20, 0], [20, 0], [0, -15], [0, 15]].every(([a, b]) => insideNet(w, x + a, y + b))) (j % 2 ? X.ruyi(q, x, y, 9) : X.cloud(q, x, y, 9, 0, s)); } }), { solid: 1 });
    const x0 = s < 0 ? V.l - 6 : 790, x1 = s < 0 ? 170 : V.r + 6; for (let x = x0; x < x1; x += 62) { lay(lattice('#9a4a22', x, 262, 62, 118, 12), { a: 0.75 }); lay(pc('#9a3a20', rect(x, 380, 62, G - 380), { rim: 1.5, holes: (q) => X.flower(q, x + 31, 418, 15, 6) }), { a: 0.7 }); } lay(pc('#6a1c14', rect(s < 0 ? V.l - 9 : 782, 248, s < 0 ? 187 - V.l : V.r - 770, 14), { rim: 1.5 }), { solid: 1 });
  }
  const ring = (r0, r1) => { const p = ellipse(cx, cy, r1, r1, 0, 200), q = ellipse(cx, cy, r0, r0, 0, 200).reverse(); return [...p, p[0], q[0], ...q, q[0], p[0]].filter((a) => a); };
  g.save(); g.beginPath(); g.rect(V.l, V.t, V.r - V.l, G - V.t); g.clip();
  fill('#1c0a05', (q) => { q.arc(cx, cy, R + 17, 0, TAU); q.moveTo(cx + R - 5, cy); q.arc(cx, cy, R - 5, 0, TAU); }); fill('#c8862c', (q) => { q.arc(cx, cy, R + 14.5, 0, TAU); q.moveTo(cx + R - 2.5, cy); q.arc(cx, cy, R - 2.5, 0, TAU); });
  fill('#1c0a05', (q) => { for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; q.save(); q.translate(cx + Math.cos(a) * (R + 6), cy + Math.sin(a) * (R + 6)); q.rotate(a); if (i % 3) q.rect(-3, -7, 6, 14); else { q.moveTo(7, 0); q.arc(0, 0, 7, 0, TAU); } q.restore(); } }); g.restore(); void ring;
  // the two dragon posts, and the roof timbers going up into the dark
  for (const s of [-1, 1]) { const x = cx + s * 382 - 19; lay(pc('#a82a1c', rect(x, V.t - 9, 38, G - V.t + 9), { rim: 2, holes: (q) => { for (let y = Math.max(V.t, -500) + 30, i = 0; y < 240; y += 46, i++) { X.cloud(q, x + 19 + (i % 2 ? 5 : -5), y, 9, 0, i % 2 ? 1 : -1); X.lozenge(q, x + 19 - (i % 2 ? 7 : -7), y + 22, 3, 6); } } }), { solid: 1 }); lay(pc('#5a3424', L([[x - 8, G + 2, 1], [x - 9, G - 14], [x + 2, G - 26, 1], [x + 36, G - 26, 1], [x + 47, G - 14], [x + 46, G + 2, 1]]), { rim: 1.7, holes: (q) => X.surf(q, x - 6, x + 44, G - 3, 8) }), { solid: 1 }); }
  for (let y = -100, i = 0; y > V.t - 90; y -= 92, i++) { lay(pc(i % 2 ? '#174a54' : '#7a2018', rect(V.l - 9, y, V.r - V.l + 18, 26), { rim: 1.8, holes: (q) => { for (let x = 480 - Math.ceil((480 - V.l) / 58) * 58 + (i % 2) * 29; x < V.r; x += 58) i % 2 ? X.ruyi(q, x, y + 13, 8) : X.lozenge(q, x, y + 13, 15, 5); } }), { solid: 1 }); for (let x = 480 - 58 * 10 + 29; x < V.r; x += 58) lay(pc('#b8742c', poly([x - 14, y - 34], [x + 14, y - 34], [x + 7, y - 12], [x - 7, y - 12]), { rim: 1.3 }), { solid: 1 }); }
  lay(pc('#1c5a5c', L([[V.l - 9, -62, 1], [V.r + 9, -62, 1], [V.r + 9, -28, 1], [cx + 130, -28], [cx + 90, -14, 1], [cx - 90, -14, 1], [cx - 130, -28], [V.l - 9, -28, 1]]), { rim: 2.2, holes: (q) => { for (let x = 480 - 64 * 10; x < V.r; x += 64) if (Math.abs(x - cx) > 50) { X.cloud(q, x - 13, -44, 8, 0, 1); X.cloud(q, x + 13, -44, 8, 0, -1); } X.flower(q, cx, -38, 16, 8); } }), { solid: 1 });
  lamp('#fff4c8', 0.62);
  // floor: the carved plinth of a temple — gold fret, a waist of 壼門 arches, a row of lotus petals
  lay(pc('#4a1c12', rect(V.l - 9, G + 50, V.r - V.l + 18, V.b - G), { rim: 1, holes: (q) => { for (let x = 480 - 88 * 8; x < V.r; x += 88) { q.moveTo(x - 32, G + 92); q.quadraticCurveTo(x - 32, G + 70, x - 14, G + 72); q.quadraticCurveTo(x - 6, G + 62, x, G + 60); q.quadraticCurveTo(x + 6, G + 62, x + 14, G + 72); q.quadraticCurveTo(x + 32, G + 70, x + 32, G + 92); q.closePath(); } } }), { solid: 1, lamp: '#c8782c' });
  for (let x = 480 - 88 * 8; x < V.r; x += 88) lay(pc('#a83a20', L([[x, G + 68], [x + 9, G + 80], [x, G + 90], [x - 9, G + 80]]), { rim: 1.2 }), { solid: 1 });
  for (let x = 480 - 36 * 18, i = 0; x < V.r + 36; x += 36, i++) lay(pc(i % 2 ? '#c8862c' : '#8c4a22', L([[x - 18, G + 20, 1], [x + 18, G + 20, 1], [x + 17, G + 36], [x, G + 52, 1], [x - 17, G + 36]]), { rim: 1.7, holes: (q) => X.lozenge(q, x, G + 33, 4, 9) }), { solid: 1 });
  lay(pc('#6a3018', rect(V.l - 9, G, V.r - V.l + 18, 21), { rim: 1.6, slits: [[2, (q) => SL.fret(q, Math.floor(V.l / 22) * 22, G + 12, V.r, 22 * 0.62)]] }), { solid: 1, lamp: '#ffcf70' });
  lay(pc('#3a140e', rect(V.l - 9, G + 102, V.r - V.l + 18, V.b - G), { holes: (q) => { for (let x = 480 - 60 * 12; x < V.r; x += 60) X.cloud(q, x, G + 128, 10, 0, 1); } }), { solid: 1, lamp: '#a8602c' });
  lip();
}, (ctx, game, t) => {
  hung(ctx, 'c1', 330 + drift(t, 0.05, 24), 306, 0, 0, 1, 0.55); hung(ctx, 'c2', 640 + drift(t, 0.045, 20, 2), 290, 0, 0, 1, 0.6);
  const dt = game.ringT != null && game.frame >= game.ringT ? game.frame - game.ringT : 1e9, k = Math.exp(-dt / 70), s = swing(game) * 0.6 + (dt < 600 ? Math.sin(dt * 0.08) * 0.07 * Math.exp(-dt / 220) : 0);
  const kick = (dt < 400 ? Math.sin(dt * 0.07) * 20 * Math.exp(-dt / 160) : 0) + (game.bellSwing ? Math.sin(game.bellSwing * 0.07) * 16 * Math.exp(-game.bellSwing / 300) : 0);
  for (let i = 0; i < 6; i++) hung(ctx, 'six', i < 3 ? 226 + i * 56 : 622 + (i - 3) * 56, -30, swing(game) * 1.4 + drift(t, 0.8, 0.012, i), rung(game));
  ctx.strokeStyle = '#1c0a05'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(646, -30); ctx.lineTo(632 + kick, 158); ctx.moveTo(748, -30); ctx.lineTo(734 + kick, 158); ctx.stroke(); hung(ctx, 'log', 684 + kick, 166);
  hung(ctx, 'bell', 480, -20, s, Math.max(rung(game), k));
  if (k > 0.05) { ctx.strokeStyle = `rgba(255,236,170,${0.65 * k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(480, 196, 92 + dt * 2.2, 14 + dt * 0.36, 0, 0, TAU); ctx.stroke(); }
});
// THE bell: 蒲牢 dragon loop, four panels of studs, a band of cloud and a hem of sea
function greatBell() {
  const h = 176, w = 164, y = 34, p = L([[0, y - 8], [w * 0.28, y + 4], [w * 0.35, y + h * 0.4], [w * 0.43, y + h * 0.82], [w * 0.53, y + h, 1], [w * 0.36, y + h - 5], [w * 0.18, y + h, 1], [0, y + h - 5], [-w * 0.18, y + h, 1], [-w * 0.36, y + h - 5], [-w * 0.53, y + h, 1], [-w * 0.43, y + h * 0.82], [-w * 0.35, y + h * 0.4], [-w * 0.28, y + 4]]);
  return { pieces: [{ c: 'red', rim: 2, poly: L([[-34, y + 2, 1], [-40, 14], [-26, 2], [-12, 8], [0, 0], [12, 8], [26, 2], [40, 14], [34, y + 2, 1]]), holes: (q) => { X.cloud(q, -21, 17, 7, 0, 1); X.cloud(q, 21, 17, 7, 0, -1); X.dot(q, 0, 16, 5); } },
    { col: '#c8821c', rim: 3, poly: p, holes: (q) => {
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) X.dot(q, s * (14 + i * 14 + j * 1.4), y + 28 + j * 15, 3.6);
      X.flower(q, 0, y + h * 0.7, 17, 8); for (const s of [-1, 1]) { X.cloud(q, s * 38, y + h * 0.72, 9, 0, -s); X.wave(q, s * 24, y + h * 0.54, 7, 0, s); } X.surf(q, -74, 74, y + h * 0.95, 9.2);
    }, slits: [[2.4, (q) => { for (const [k, a] of [[0.1, 47], [0.46, 58], [0.86, 71]]) { q.moveTo(-a, y + h * k); q.quadraticCurveTo(0, y + h * k + 7, a, y + h * k); } q.moveTo(0, y + 22); q.lineTo(0, y + 68); }]] }] };
}
void [X, SL, above, ellipse, deco];

export const BACKDROPS = { dusk, mist, tower, quarry, gale, bridge, belltower };

// The lamp only reaches so far: the picture burns down through the stage's own dye into the dark round the edge of the glass
// (not of the world), so the fight is framed the same way at every zoom. Multiplied over the scenery, behind the fighters.
// cy: how far down the light sits (0–1); hud: css px of shade under the HUD
const BURN = { dusk: ['#ffe2b4', '#e88a52', '#7c2a24', '#1c080c'], mist: ['#e6ecc8', '#8db39e', '#24505a', '#07151e'], tower: ['#ffe6b0', '#ef9c50', '#7a2a26', '#1c0a0e'], quarry: ['#fff0c0', '#f2ac4c', '#883a12', '#1e0a06'], gale: ['#f8e6b4', '#b9a878', '#2c4a58', '#0a141e'], bridge: ['#ffe8b0', '#dc9a48', '#54361a', '#120a06'], belltower: ['#ffe6a0', '#ec9a3c', '#6e2014', '#1a0606'] };
let dark = null;
export function drawDark(ctx, stage, w, h, cy, hud) {
  const key = [stage, Math.round(w), Math.round(h), cy.toFixed(2), hud].join();
  if (dark?.key !== key) {
    const c = document.createElement('canvas'), H = 180, W = Math.round(H * Math.min(3, w / h)), B = BURN[stage]; c.width = W; c.height = H; c.key = key; const g = c.getContext('2d'); g.fillStyle = B[3]; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H * cy); g.scale(Math.max(1, W / H * 1.02), 1);
    const q = g.createRadialGradient(0, 0, 0, 0, 0, H * 0.76); q.addColorStop(0, '#ffffff'); q.addColorStop(0.36, '#fffaf0'); [0.56, 0.74, 0.9, 1].forEach((o, i) => q.addColorStop(o, B[i])); g.fillStyle = q; g.fillRect(-W * 2, -H * 2, W * 4, H * 4); g.restore();
    if (hud) { const t = hud / h * H, l = g.createLinearGradient(0, 0, 0, t); l.addColorStop(0, 'rgba(14,4,2,0.86)'); l.addColorStop(0.65, 'rgba(14,4,2,0.5)'); l.addColorStop(1, 'rgba(14,4,2,0)'); g.fillStyle = l; g.fillRect(0, 0, W, t); }
    dark = c;
  }
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(dark, 0, 0, w, h); ctx.globalCompositeOperation = 'source-over';
}
