// Everything that is neither fighter nor stage, cut from the same hide as the puppets (src/cuts.js): shots and thrown
// stones, 繫鈴 bells, 哮天犬 on the run, rock shards, 祥雲, mist curls, hit and guard flashes. Each is baked once
// (warmProps, on a fight's first intro frame) and only drawn as an image afterwards.
import { L, O, P, pc, X, M, SL, TAU, ellipse, band, deco, below, bellShape, limb } from './cuts.js';
import { makePlate } from './pkit.js';

const R = 2.8;                                    // device px per unit: sharp at the closest camera
const cloudOf = (s, body, curl) => {              // 祥雲: five lobes on a flat base, a carved curl in each big one
  const poly = L([[-58, 8, 1], [-64, 2], [-56, -7], [-44, -7], [-40, -18], [-24, -22], [-14, -14], [-4, -28], [16, -29], [26, -15], [40, -18], [50, -8], [62, -7], [68, 2], [58, 8, 1], [0, 11]].map(([x, y, c]) => [x * s, y * s, c]));
  return P([pc(body, poly, { rim: 2.2, holes: (g) => { M.cloud(g, 7 * s, -14 * s, 6.4 * s, 0, 1); M.cloud(g, -28 * s, -10 * s, 4.8 * s, 0, -1); M.cloud(g, 42 * s, -6 * s, 4 * s, 0, 1); } }),
    pc(curl, band(O([[-58, 7], [-20, 11], [20, 11], [58, 7]].map(([x, y]) => [x * s, y * s])), (t) => (1 + 2 * Math.sin(Math.PI * t)) * s), { rim: 1.3 })]);
};
const star = (n, r0, r1, rot = 0) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * TAU / (n * 2), r = i % 2 ? r0 : r1; p.push({ x: Math.cos(a) * r, y: Math.sin(a) * r }); } return p; };
const DEF = {
  bell: () => P([pc('gold', bellShape(0, -14, 22, 21), { rim: 2, holes: (g) => { for (const x of [-4.4, 0, 4.4]) X.lozenge(g, x, -1.4, 1.1, 2.4); } }), pc('red', L([[-9.6, 2.6, 1], [9.6, 2.6, 1], [11.6, 8, 1], [-11.6, 8, 1]]), { rim: 1.4 }), pc('ink', ellipse(0, 10.6, 3, 3, 0, 16), { rim: 1 }), pc('red', deco(ellipse(0, -16, 3.6, 3, 0, 20), 'scallop', 3, 0.8), { rim: 1.2 })]),
  stone: () => P([pc('iron', L([[-9.4, -1], [-5, -8.4], [4, -9], [10, -3], [8.4, 5], [1, 9], [-7, 6.4]]), { rim: 2.4, holes: (g) => X.lozenge(g, 3, 1, 1.7, 2.4), slits: [[1.3, (g) => { g.moveTo(-5.4, -2.6); g.lineTo(-1, -5.4); }]] })]),
  pellet: () => P([pc('gold', ellipse(0, 0, 9, 9, 0, 40), { rim: 2.4, holes: (g) => X.petals(g, 0, 0, 2.4, 6.6, 6) }), pc('red', ellipse(0, 0, 2.4, 2.4, 0, 16), { rim: 1 })]),
  // three knife-cut slivers streaming behind a shot (points at -x)
  streak: () => P([[0, 58, 4.6], [-5.6, 40, 2.6], [5.6, 40, 2.6]].map(([y, l, w]) => pc('red', L([[0, y - w * 0.6, 1], [0, y + w * 0.6, 1], [-l * 0.4, y + w * 0.7], [-l, y, 1], [-l * 0.4, y - w * 0.7]]), { rim: 1.6, slits: y ? null : [[1.4, (g) => { g.moveTo(-6, 0); g.lineTo(-34, 0); }]] }))),
  arrow: () => P([pc('brown', band([{ x: -26, y: 0 }, { x: 22, y: 0 }], () => 1.7), { rim: 1.4 }), pc('iron', L([[18, -2, 1], [21, -6, 1], [35, 0, 1], [21, 6, 1], [18, 2, 1]]), { rim: 1.8 }), pc('red', L([[-30, -7, 1], [-18, -6, 1], [-12, 0, 1], [-18, 6, 1], [-30, 7, 1], [-24, 0, 1]]), { rim: 1.6, slits: [[1, (g) => { g.moveTo(-26, -3.6); g.lineTo(-19, -3.2); g.moveTo(-26, 3.6); g.lineTo(-19, 3.2); }]] })]),
  hound: () => P([pc('black', band(O([[-19, -15], [-27, -18], [-36, -16], [-42, -22]]), (t) => 2.4 - t), { rim: 1.3 }),
    pc('black', L([[-22, -14], [-14, -21], [0, -20], [11, -23], [17, -30], [22, -31], [32, -26, 1], [31, -22], [24, -20], [19, -13], [8, -8], [-6, -10], [-17, -7]]), { rim: 2, holes: (g) => { M.cloud(g, -12, -14.6, 2.8, 0, 1); X.dot(g, 23.4, -26.4, 1.4); } }),
    pc('black', L([[18, -29], [9, -34, 1], [15, -25]]), { rim: 1.4 }), pc('red', L([[10.4, -23.6, 1], [15.4, -19, 1], [14, -14.6, 1], [8, -19, 1]]), { rim: 1.3 })]),
  leg: () => P([pc('black', L([[-3.6, -2], [3.6, -2], [2.4, 7], [2, 13], [5, 16, 1], [-2, 16, 1], [-2, 7]]), { rim: 1.5 })]),
  shard: () => P([pc('#c07a34', L([[-9, 2, 1], [-7, -14, 1], [-1, -22, 1], [3, -34, 1], [6, -16, 1], [10, 2, 1]]), { rim: 2.2, slits: [[1.4, (g) => { g.moveTo(-3, -3); g.lineTo(-1, -14); g.lineTo(2, -22); g.moveTo(5, -3); g.lineTo(3.4, -11); }]] })]),
  shard2: () => P([pc('#8a4a20', L([[-10, 2, 1], [-5, -20, 1], [-2, -30, 1], [5, -19, 1], [9, 2, 1]]), { rim: 2.2, slits: [[1.4, (g) => { g.moveTo(-3.4, -4); g.lineTo(-2.4, -19); g.moveTo(4, -4); g.lineTo(2, -13); }]] })]),
  cloud: () => cloudOf(1, 'white', 'gold'), cloudG: () => cloudOf(1, '#f7cf6a', 'red'),
  // 霧: one long curl of mist, thin grey-green hide
  mist: () => P([pc('#b9cfc6', L([[-26, 5, 1], [-14, 1], [-8, -7], [2, -10], [11, -6], [12, 1], [24, -1], [34, 5, 1], [10, 9], [-10, 9]]), { rim: 1.7, holes: (g) => { M.cloud(g, 2, -1.4, 3.8, 0, 1); } })]),
  // hit: a gold paper flower with sharp petals; guard: a jade snow-flake
  hit: () => P([pc('gold', star(9, 15, 30), { rim: 2.4, holes: (g) => X.petals(g, 0, 0, 12.6, 21, 9) }), pc('white', star(9, 7, 13, 0.35), { rim: 1.6 })]),
  guard: () => P([pc('#5fc0a0', deco(star(6, 24, 30, 0.52), 'scallop', 7, 1.2), { rim: 2.6, holes: (g) => { X.petals(g, 0, 0, 7, 22, 6, 0.52); X.petals(g, 0, 0, 13, 23, 6, 0); } }), pc('white', ellipse(0, 0, 5, 5, 0, 24), { rim: 1.8 })]),
};
const baked = new Map();
const get = (n) => { let p = baked.get(n); if (!p) baked.set(n, (p = makePlate(DEF[n](), R))); return p; };
export function warmProps() { for (const n in DEF) get(n); }
export const propBytes = () => { let n = 0; for (const p of baked.values()) n += p.bytes; return n; };
// draw a prop with its origin at x, y. The lamp twin goes first, so the cut stands clear of whatever is behind it.
export function prop(ctx, n, x, y, sx = 1, sy = sx, rot = 0) {
  const p = get(n); ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(sx, sy);
  ctx.drawImage(p.lit, p.x, p.y, p.lw, p.lh); ctx.drawImage(p.cv, p.x, p.y, p.w, p.h); ctx.restore();
}
// a pool of dye on the planks with a ring of knife-cut petals, one per stance colour
const pools = new Map();
export function dyePool(col, petals = true) {
  const k = col + petals; let c = pools.get(k); if (c) return c;
  c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.translate(128, 128);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 126); gr.addColorStop(0, col); gr.addColorStop(0.6, col + 'c0'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(-128, -128, 256, 256);
  if (petals) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); X.petals(g, 0, 0, 62, 100, 14); g.fill('evenodd'); g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(42,16,6,0.6)'; g.lineWidth = 2.5; g.beginPath(); X.petals(g, 0, 0, 62, 100, 14); g.stroke(); }
  pools.set(k, c); return c;
}
void below; void SL; void limb;
