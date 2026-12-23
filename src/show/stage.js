// ?show=1 — 潮腳 comes alive behind the fight: water that rises and falls in place, two sampans of fisherfolk who watch and
// cheer, gulls that scatter at a loud blow, streamers in the sea wind, dust in the lamplight. Everything moves on the spot or
// against its neighbour, never all one way, so it cannot be mistaken for the camera moving. Nothing red: red is for warnings.
import { CONFIG as C } from '../config.js';
import { makePlate, mix, TAU } from '../pkit.js';
import { L, pc, deco, ellipse } from '../scenery.js';
import { Chain, rnd } from './motion.js';

const G = C.arena.groundY, pale = (c, k = 0.42) => mix(c, '#ffeec4', k);
const DEF = {
  hull: () => [pc(pale('#7a4420', 0.3), L([[-62, -8, 1], [-46, 4], [0, 9], [46, 4], [64, -12, 1], [52, 17], [0, 21], [-50, 17]]), { rim: 1.7, slits: [[1.5, (q) => { q.moveTo(-48, 9); q.quadraticCurveTo(0, 16, 50, 8); }]] })],
  hut: () => [pc(pale('#b07c24', 0.3), L([[-25, 2, 1], [-22, -17], [0, -26], [22, -17], [25, 2, 1]]), { rim: 1.6, slits: [[1.4, (q) => { for (const x of [-12, 0, 12]) { q.moveTo(x, -20); q.lineTo(x * 1.2, -1); } }]] })],
  man0: () => man('#2a6c78', 1), man1: () => man('#8a5a2c', 0), man2: () => man('#4a7a4a', 1),
  arm: () => [pc(pale('#fbdcaa', 0.2), L([[-2.2, 0], [2.2, 0], [1.8, -13], [3, -17], [-3, -17], [-1.8, -13]]), { rim: 1.2 })],
  rays: () => [pc('#f0703c', deco(ellipse(0, 0, 90, 90, 0, 120), 'tooth', 20.2, 9), { rim: 1.2, holes: (q) => { q.moveTo(84, 0); q.arc(0, 0, 84, 0, TAU); } })],
};
function man(c, hat) { return [pc(pale(c), L([[-9, 4, 1], [-8, -10], [-3, -16], [3, -16], [8, -10], [9, 4, 1]]), { rim: 1.5 }), pc(pale('#fbdcaa', 0.2), ellipse(0, -21.5, 5.4, 5.8, 0, 24), { rim: 1.3 }), hat ? pc(pale('#c8902c', 0.25), L([[-12, -23, 1], [0, -33, 1], [12, -23, 1], [0, -21]]), { rim: 1.4 }) : pc(pale('#241613', 0.3), L([[-6, -21, 1], [-5, -28], [0, -30], [5, -28], [6, -22, 1], [0, -25]]), { rim: 1.2 })]; }

export class Shore {
  constructor() { this.key = ''; this.p = {}; this.reset(); }
  reset() { this.cheer = 0; this.gulls = []; this.next = 3; this.boats = [{ x: 258, ph: 0, dir: 1 }, { x: 704, ph: 2.1, dir: -1 }]; this.motes = Array.from({ length: 16 }, () => ({ x: 180 + rnd() * 600, y: 110 + rnd() * 330, s: 0.5 + rnd(), ph: rnd() * TAU })); this.flags = [new Chain({ n: 9, seg: 9, w: 4.6, col: '#2f7f92', heavy: 0.1, flare: 0.3 }), new Chain({ n: 7, seg: 9, w: 3.6, col: '#eebd4c', heavy: 0.1, flare: 0.3 }), new Chain({ n: 8, seg: 9, w: 4.2, col: '#2f7f92', heavy: 0.1, flare: 0.3 })]; }
  bake(K) { const k = K.toFixed(3); if (this.key === k) return; this.key = k; for (const n in DEF) this.p[n] = makePlate({ pieces: DEF[n]().map((p) => ({ ...p, col: p.c })) }, K);
    const arc = (r, w, col) => { const c = document.createElement('canvas'), m = 4; c.width = Math.ceil((r * 2 + m * 2) * K); c.height = Math.ceil((r * 0.62 + m * 2) * K); const g = c.getContext('2d'); g.scale(K, K); g.lineCap = 'round'; for (const [q, a] of [[1, 1], [0.62, 0.65]]) { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w * q; g.beginPath(); g.ellipse(r + m, r * 0.6 + m, (r - 2) * q, r * 0.56 * q, 0, Math.PI * 1.06, Math.PI * 1.94); g.stroke(); } return { c, r, w: c.width / K, h: c.height / K, m }; };
    this.arcs = [arc(17, 2, '#fffbe0'), arc(21, 2.4, '#fffbe0'), arc(22, 3.2, '#8fd0c0')]; }
  put(ctx, n, x, y, rot = 0, sx = 1, sy = 1) { const p = this.p[n]; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(sx, sy); ctx.drawImage(p.lit, p.x, p.y, p.lw, p.lh); ctx.drawImage(p.cv, p.x, p.y, p.w, p.h); ctx.restore(); }
  // how loud the crowd is, 0…1; a big blow also puts up the gulls
  react(k, x) { this.cheer = Math.max(this.cheer, k); if (k > 0.65 && this.gulls.length < 7) this.flush(x); }
  flush(x = 480, n = 4) { for (let i = 0; i < n; i++) this.gulls.push({ x: (i % 2 ? 704 : 258) + (rnd() - 0.5) * 90, y: 348 - rnd() * 14, vx: (i % 2 ? 1 : -1) * (60 + rnd() * 70), vy: -90 - rnd() * 60, s: 0.7 + rnd() * 0.4, ph: rnd() * TAU }); }

  update(dt, t) {
    this.cheer = Math.max(0, this.cheer - dt * 0.55); this.next -= dt;
    if (this.next < 0) { this.next = 7 + rnd() * 7; const d = rnd() < 0.5 ? 1 : -1, y = 90 + rnd() * 120; for (let i = 0; i < 2 + Math.floor(rnd() * 3); i++) this.gulls.push({ x: 480 - d * (420 + i * 34), y: y + (i % 2) * 18, vx: d * (44 + rnd() * 10), vy: (rnd() - 0.5) * 6, s: 0.6 + rnd() * 0.3, ph: rnd() * TAU }); }
    for (const b of this.gulls) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy *= 1 - 0.7 * dt; b.ph += dt * (7 + Math.max(0, -b.vy) * 0.12); } this.gulls = this.gulls.filter((b) => b.x > -120 && b.x < 1080 && b.y > -300);
    const w = wind(t); [[208, 52], [330, 38], [852, 10]].forEach(([x, y], i) => this.flags[i].step(x, y, dt, w * (1 + i * 0.12) + 0.05 * Math.sin(t * 5 + i * 2)));
  }
  // behind the fighters, above the baked picture
  draw(ctx, t) {
    // the sun's outer ring of rays turns a hair at a time
    ctx.save(); ctx.globalAlpha = 0.3; ctx.globalCompositeOperation = 'multiply'; ctx.translate(556, 168); ctx.rotate(t * 0.05); const r = this.p.rays; ctx.drawImage(r.cv, r.x, r.y, r.w, r.h); ctx.restore();
    // three rows of crests, each rising where its neighbour falls
    const rows = [[374, 34, 0, 0.55, 1.9], [406, 42, 0, 0.6, 2.4], [434, 42, 1, 0.62, 3]];
    rows.forEach(([y, step, k, a, amp], j) => { if (j === 1) this.crowd(ctx, t); const A = this.arcs[k]; for (let x = -96 + (j % 2) * step / 2, i = 0; x < 1060; x += step, i++) { const s = Math.sin(t * (1.15 + j * 0.2) + i * 0.75 + j * 2); ctx.globalAlpha = a * (0.45 + 0.55 * (s * 0.5 + 0.5)); ctx.drawImage(A.c, x - A.r - A.m + Math.sin(t * 0.6 + j * 2.4) * 4 * (j % 2 ? 1 : -1), y - A.r * 0.6 - A.m + s * amp, A.w, A.h); } });
    ctx.globalAlpha = 1;
    ctx.lineJoin = ctx.lineCap = 'round'; for (const b of this.gulls) {      // gulls: one cut each, wings beating about the shoulder
      const f = Math.sin(b.ph), d = Math.sign(b.vx) * b.s, X0 = (x) => b.x + x * d, Y0 = (y) => b.y + y * b.s, w = -9 - 9 * f, q = -4 - 14 * f; ctx.beginPath(); ctx.moveTo(X0(11), Y0(-1)); ctx.quadraticCurveTo(X0(5), Y0(-5), X0(1), Y0(-3)); ctx.quadraticCurveTo(X0(-4), Y0(w), X0(-21), Y0(q)); ctx.quadraticCurveTo(X0(-9), Y0(w * 0.35), X0(-5), Y0(1)); ctx.lineTo(X0(-13), Y0(4)); ctx.quadraticCurveTo(X0(0), Y0(6), X0(3), Y0(2.5)); ctx.quadraticCurveTo(X0(8), Y0(w * 0.3), X0(20), Y0(q * 0.9)); ctx.quadraticCurveTo(X0(9), Y0(w * 0.85), X0(4), Y0(-3)); ctx.closePath();
      ctx.strokeStyle = '#6a3a22'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#fffaf0'; ctx.fill();
    }
    ctx.globalAlpha = 1; const at = [[208, 52], [330, 38], [852, 10]]; this.flags.forEach((f, i) => f.draw(ctx, ...at[i]));
    ctx.fillStyle = '#c87a1e'; for (const m of this.motes) { const y = m.y - ((t * 7 * m.s) % 330), yy = y < 110 ? y + 330 : y, a = Math.sin((yy - 110) / 330 * Math.PI); ctx.globalAlpha = 0.5 * a * (0.6 + 0.4 * Math.sin(t * 2 + m.ph)); ctx.beginPath(); ctx.arc(m.x + Math.sin(t * 0.5 + m.ph) * 16, yy, 1 + m.s * 0.9, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
  }
  // the tide between the piles: drawn with the pier, at the fighters' scale
  tide(ctx, t) {
    const D = this.arcs[2]; for (let j = 0; j < 2; j++) for (let x = -100 + j * 22, i = 0; x < 1070; x += 44, i++) { const s = Math.sin(t * 1.5 + i * 0.9 + j * 2.6); ctx.globalAlpha = 0.3 + 0.32 * (s * 0.5 + 0.5); ctx.drawImage(D.c, x - D.r - D.m, G + 66 + j * 34 - D.r * 0.6 - D.m + s * 3.2, D.w, D.h); }
    ctx.globalAlpha = 1;
  }
  crowd(ctx, t) {
    const e = this.cheer; ctx.globalAlpha = 0.86;
    for (const b of this.boats) {
      const y = 384 + Math.sin(t * 1.05 + b.ph) * 2.4, a = Math.sin(t * 0.85 + b.ph) * 0.03; ctx.save(); ctx.translate(b.x, y); ctx.rotate(a); ctx.scale(b.dir, 1); this.put(ctx, 'hut', -18, -4);
      for (let i = 0; i < 3; i++) { const x = [12, 28, 44][i], hop = Math.abs(Math.sin(t * (9 + i) + i * 1.3 + b.ph)) * 8 * e, turn = Math.sin(t * 0.9 + i * 2 + b.ph) * 0.05, up = Math.min(1, e * 1.8); for (const s of [-1, 1]) if (up > 0.04) this.put(ctx, 'arm', x + s * 6, -9 - hop, s * (2.5 - up * 2.1 + Math.sin(t * 11 + i * 2) * 0.22 * up), 1, 1); this.put(ctx, 'man' + i, x, -1 - hop, turn); }
      this.put(ctx, 'hull', 0, 0); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
export const wind = (t) => 0.2 + 0.13 * Math.sin(t * 0.7) + 0.08 * Math.sin(t * 1.9 + 1);
