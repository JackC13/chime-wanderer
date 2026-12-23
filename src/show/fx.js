// ?show=1 — what a blow does to the world: a knife-cut star at the point of contact, scraps of the struck man's own dyed
// hide, dust off the planks, water kicked up under the pier. Same calls as src/fx.js, so the fight does not know.
// Every kind of blow has its own cut shape: a needle (first punch), a sickle (second), a split board (崩岩), water through the
// planks (震地), a bell (回砸), a fan along the floor (a sweep). They stand behind the men or are thin, so the pose stays in view.
// Everything is in the fighters' plane (src/show/plane.js): the calls that come from the game are put there by X().
// Nothing here moves the camera or lights the whole screen. Vermilion stays reserved for warnings: blows are gold, ink and cream.
import { CONFIG as C } from '../config.js';
import { FX } from '../fx.js';
import { serif } from '../lantern.js';
import { TAU } from '../pkit.js';
import { rnd } from './motion.js';

const G = C.arena.groundY, INK = '#24100a';
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; };
// ---------- baked once ----------
const SP = new Map(), R0 = 100;
function star(kind) {
  let s = SP.get(kind); if (s) return s; const big = kind === 'heavy', n = big ? 15 : 10; let q = 77 + n; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const ray = Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n, along = Math.pow(Math.abs(Math.cos(a)), 1.4); return [a + (r() - 0.5) * 0.12, i % 2 ? 0.36 + r() * 0.07 : 0.58 + 0.4 * along * (big ? 1 : 0.85) + r() * 0.12]; });
  s = canvas(R0 * 2, R0 * 2, (g) => {
    g.translate(R0, R0); g.lineJoin = 'round'; const path = (k) => { g.beginPath(); for (const [a, d] of ray) g.lineTo(Math.cos(a) * d * k * R0 * 0.86, Math.sin(a) * d * k * R0 * 0.7); g.closePath(); };
    path(1); g.strokeStyle = '#fff6d2'; g.lineWidth = 13; g.stroke(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.fillStyle = '#f0a01c'; g.fill(); path(0.72); g.fillStyle = '#ffd95e'; g.fill(); path(0.5); g.fillStyle = '#ffffff'; g.fill();
  }); SP.set(kind, s); return s;
}
const jade = () => SP.get('jade') || (SP.set('jade', canvas(200, 200, (g) => { g.translate(100, 100); g.lineJoin = 'round'; const fan = (r0, r1) => { g.beginPath(); g.arc(0, 0, r1, -1.15, 1.15); g.arc(0, 0, r0, 1.15, -1.15, true); g.closePath(); };      // a shield-rim of cut jade
  fan(58, 84); g.strokeStyle = '#fff6d2'; g.lineWidth = 11; g.stroke(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); g.fillStyle = '#4fb79a'; g.fill(); g.fillStyle = '#eafff2'; for (let i = -3; i <= 3; i++) { g.save(); g.rotate(i * 0.31); g.beginPath(); g.moveTo(64, 0); g.quadraticCurveTo(71, -6, 79, 0); g.quadraticCurveTo(71, 6, 64, 0); g.fill(); g.restore(); } })), SP.get('jade'));
const puff = () => SP.get('puff') || (SP.set('puff', canvas(96, 64, (g) => { g.lineJoin = 'round'; g.beginPath(); g.moveTo(6, 54); g.bezierCurveTo(-2, 34, 20, 30, 24, 34); g.bezierCurveTo(22, 10, 54, 4, 60, 26); g.bezierCurveTo(78, 16, 96, 38, 88, 54); g.closePath(); g.strokeStyle = 'rgba(255,246,214,0.9)'; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#7a5230'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#e3c08c'; g.fill(); g.strokeStyle = '#a87a48'; g.lineWidth = 2.6; g.beginPath(); g.arc(46, 34, 11, 0.4, 5); g.stroke(); })), SP.get('puff'));
const inked = (g, col, w = 7) => { g.lineJoin = 'round'; g.strokeStyle = '#fff6d2'; g.lineWidth = w * 1.9; g.stroke(); g.strokeStyle = INK; g.lineWidth = w; g.stroke(); g.fillStyle = col; g.fill(); };
const bake = (k, w, h, draw) => SP.get(k) || (SP.set(k, canvas(w, h, draw)), SP.get(k));
const needle = () => bake('needle', 300, 110, (g) => { g.translate(120, 55); g.beginPath(); for (const [x, y] of [[170, 0], [26, 9], [14, 34], [4, 10], [-104, 0], [4, -10], [14, -34], [26, -9]]) g.lineTo(x, y); g.closePath(); inked(g, '#ffe07a', 5); g.beginPath(); for (const [x, y] of [[96, 0], [18, 4], [-50, 0], [18, -4]]) g.lineTo(x, y); g.closePath(); g.fillStyle = '#fff'; g.fill(); });
const sickle = () => bake('sickle', 180, 260, (g) => { g.translate(60, 130); g.beginPath(); g.moveTo(-34, -112); g.quadraticCurveTo(116, -66, 82, 34); g.quadraticCurveTo(58, 96, -12, 114); g.quadraticCurveTo(40, 66, 38, 8); g.quadraticCurveTo(30, -66, -34, -112); g.closePath(); inked(g, '#f6b52e', 6); g.beginPath(); g.moveTo(18, -76); g.quadraticCurveTo(82, -36, 66, 26); g.quadraticCurveTo(62, -34, 18, -76); g.fillStyle = '#fff'; g.fill(); });
// 崩岩: the picture splits upward from the floor, like a board under an axe
const split = () => bake('split', 300, 360, (g) => { g.translate(150, 350); const P = [[-118, 0], [-128, -96], [-88, -58], [-82, -196], [-46, -110], [-26, -318], [-2, -178], [30, -338], [44, -132], [92, -228], [88, -78], [134, -120], [120, 0]]; g.beginPath(); for (const [x, y] of P) g.lineTo(x, y); g.closePath(); inked(g, '#ef8f1a', 9); g.beginPath(); for (const [x, y] of P) g.lineTo(x * 0.74, y * 0.76); g.closePath(); g.fillStyle = '#ffd24c'; g.fill(); g.beginPath(); for (const [x, y] of P) g.lineTo(x * 0.46, y * 0.5); g.closePath(); g.fillStyle = '#fffbe6'; g.fill(); });
const bellShape = (g, k) => { g.beginPath(); g.moveTo(-16 * k, -104 * k); g.quadraticCurveTo(0, -128 * k, 16 * k, -104 * k); g.bezierCurveTo(62 * k, -92 * k, 58 * k, -8 * k, 86 * k, 44 * k); g.quadraticCurveTo(0, 74 * k, -86 * k, 44 * k); g.bezierCurveTo(-58 * k, -8 * k, -62 * k, -92 * k, -16 * k, -104 * k); g.closePath(); };
const bigBell = () => bake('bell', 260, 260, (g) => { g.translate(130, 150); bellShape(g, 1.12); inked(g, '#2f9a86', 8); bellShape(g, 0.92); g.fillStyle = '#ffd95e'; g.fill(); bellShape(g, 0.76); g.fillStyle = '#fff8d8'; g.fill(); g.strokeStyle = '#c8801c'; g.lineWidth = 5; for (const y of [-46, -4]) { g.beginPath(); g.moveTo(-54 - y * 0.16, y); g.quadraticCurveTo(0, y + 16, 54 + y * 0.16, y); g.stroke(); } });
const fan = () => bake('fan', 260, 110, (g) => { g.translate(20, 96); g.beginPath(); for (const [x, y] of [[0, 0], [30, -46], [54, -18], [92, -78], [112, -24], [168, -62], [176, -14], [232, -18], [196, 4]]) g.lineTo(x, y); g.closePath(); inked(g, '#e9c489', 6); });
// 震地: a tongue of the tide, thrown up between the planks
const jet = () => bake('jet', 150, 330, (g) => { g.translate(75, 322); g.beginPath(); g.moveTo(-34, 0); g.bezierCurveTo(-26, -90, -44, -150, -22, -214); g.bezierCurveTo(-52, -216, -62, -252, -36, -262); g.bezierCurveTo(-40, -296, 2, -314, 14, -284); g.bezierCurveTo(46, -300, 66, -262, 42, -244); g.bezierCurveTo(60, -222, 38, -200, 22, -210); g.bezierCurveTo(36, -140, 24, -80, 36, 0); g.closePath(); inked(g, '#2a9aa0', 7); g.lineCap = 'round'; for (const [x, w, c] of [[-14, 7, '#8fe0d0'], [2, 9, '#d8fbf0'], [16, 5, '#8fe0d0']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, -8); g.bezierCurveTo(x + 5, -90, x - 9, -130, x * 0.7, -206); g.stroke(); } g.fillStyle = '#f4fff8'; for (const [x, y, r] of [[-30, -240, 13], [-6, -276, 17], [24, -262, 14], [30, -230, 9], [0, -238, 15]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } });
const board = () => bake('board', 96, 56, (g) => { g.translate(8, 14); g.beginPath(); g.rect(0, 0, 80, 26); inked(g, '#b8742f', 5); g.strokeStyle = '#6a3a14'; g.lineWidth = 3; g.beginPath(); g.moveTo(8, 9); g.lineTo(46, 9); g.moveTo(34, 18); g.lineTo(72, 18); g.stroke(); });
const SHAPE = { jab: 'needle', punch: 'needle', jab2: 'sickle', heavy: 'split', counter: 'bell', sweep: 'fan' };
export function warmFx() { star('hit'); star('heavy'); jade(); puff(); needle(); sickle(); split(); bigBell(); fan(); jet(); board(); }

export class ShowFX extends FX {
  constructor(show) { super(); this.show = show; }
  get on() { return !!this.show?.on; }
  get flash() { return this.on ? 0 : this._flash; } set flash(v) { this._flash = v; }        // no full-screen flash in this look
  reset() { super.reset(); this.stars = []; this.chips = []; this.puffs = []; this.drops = []; this.rip = []; this.ridge = []; this.nums = []; this.jets = []; this.boards = []; }
  X(x) { return this.show.plane.X(x); }
  offset() { const o = super.offset(); if (this.on) { o.x = o.y = 0; o.zoom = 1; } return o; }  // the picture stands still; the puppets take the blow
  burst(x, y, dir, kind) { if (!this.on) return super.burst(x, y, dir, kind); const shape = kind === 'block' ? 'jade' : SHAPE[this.show.blowPose] || (this.show.blowPose === 'special' ? 'none' : kind === 'heavy' ? 'split' : 'sickle'); this.stars.push({ x: this.X(x), y, dir, kind, shape, t: 0, r: (kind === 'heavy' ? 88 : kind === 'block' ? 44 : 50) * (0.94 + rnd() * 0.12), rot: (rnd() - 0.5) * 0.24, max: shape === 'bell' ? 30 : kind === 'heavy' ? 21 : kind === 'block' ? 14 : 11 }); }
  sparks(x, y, dir, count, life, col) { if (!this.on) return super.sparks(x, y, dir, count, life, col); this.scatter(this.X(x), y, dir, count, [col, '#ffd95e'], 0.75, 0.6); }
  dust(x, y, n) { if (!this.on) return super.dust(x, y, n); this.kick(this.X(x), Math.min(7, n), 1); }
  ring(x, y, col, r, life) { super.ring(this.on ? this.X(x) : x, y, col, r, life); }
  wave(x, y, dir) { if (!this.on) return super.wave(x, y, dir); x = this.X(x); for (let i = 0; i < 5; i++) this.jets.push({ x: x + dir * (18 + i * 33), t: -i * 2, h: [0.52, 0.72, 0.86, 0.66, 0.42][i], d: i % 2 ? 1 : -1 }); this.quake(x + dir * 14, dir, 6, 20, 1.6); for (let i = 0; i < 6; i++) this.ridge.push({ x: x + dir * i * 27, dir, t: -i * 1.6, h: 0.95 - i * 0.08 }); this.kick(x + dir * 60, 6, 1.5); this.splash(x + dir * 50, 1); this.sift(x + dir * 60, 8); }
  text(x, y, str, size, col, o) { if (this.on) x = this.X(x); if (this.on && /^\d+$/.test(str)) { this.nums.push({ x, y: y - 62, s: str, size: size * 1.35, col, t: 0, vx: (rnd() - 0.5) * 1.2, tilt: (rnd() - 0.5) * 0.24 }); return; } super.text(x, y, str, size, col, o); }

  // scraps of paper: thrown, then they flutter down, lie on the planks a while and are gone
  scatter(x, y, dir, n, cols, size = 1, force = 1, up = 0) { for (let i = 0; i < n; i++) { const a = (dir ? 0 : -Math.PI / 2) + (rnd() - 0.5) * (dir ? 2.3 : 2.8), v = (4 + rnd() * 9) * force; this.chips.push({ x, y, vx: Math.cos(a) * v * (dir || 1), vy: Math.sin(a) * v - 2.4 * force - up, r: rnd() * TAU, vr: (rnd() - 0.5) * 0.5, f: rnd() * TAU, vf: 0.12 + rnd() * 0.22, w: (3 + rnd() * 4.4) * size, h: (2 + rnd() * 2.6) * size, cut: rnd(), col: cols[Math.floor(rnd() * cols.length)], life: 70 + rnd() * 70 }); } if (this.chips.length > 96) this.chips.splice(0, this.chips.length - 96); }
  kick(x, n, k = 1, dir = 0) { for (let i = 0; i < n; i++) { const s = dir || (i % 2 ? 1 : -1); this.puffs.push({ x: x + (rnd() - 0.5) * 14 * k, y: G + 1, vx: s * (0.7 + rnd() * 2.2) * k, s: (0.16 + rnd() * 0.17) * k, d: s, t: 0, max: 20 + rnd() * 14 }); } if (this.puffs.length > 26) this.puffs.splice(0, this.puffs.length - 26); }
  splash(x, k = 1) { for (let i = 0; i < 7 * k + 2; i++) this.drops.push({ x: x + (rnd() - 0.5) * 60 * k, y: G + 70, vx: (rnd() - 0.5) * 3, vy: -3 - rnd() * 3.4 * Math.min(1.4, k), r: 1.6 + rnd() * 2 }); this.rip.push({ x, t: 0, k }); if (this.drops.length > 40) this.drops.splice(0, 12); }
  // the planks jump one after another; `both`: outwards from the blow
  quake(x, dir, n, h, late = 1, both = false) { for (let i = 0; i < n; i++) for (const s of both && i ? [1, -1] : [1]) this.boards.push({ x: x + dir * s * i * 27, t: -i * late, h: h * (1 - i / (n + 2)), r: (rnd() - 0.5) * 0.5 + dir * s * 0.12, max: 17 + h * 0.22 }); }
  sift(x, n) { for (let i = 0; i < n; i++) this.drops.push({ x: x + (rnd() - 0.5) * 120, y: G + 17, vx: 0, vy: rnd() * 0.6, r: 1 + rnd() * 1.2, dry: 1, wait: rnd() * 9 }); }

  update() {
    super.update(); if (!this.on) return;
    for (const s of this.stars) s.t++; this.stars = this.stars.filter((s) => s.t < s.max);
    const slow = this.show.game.hitstop > 0 ? 0.25 : 1;           // the scraps hang in the air while the blow is held
    for (const c of this.chips) {
      if (c.rest) { c.life--; continue; } const d = slow;
      c.x += c.vx * d; c.y += c.vy * d; c.vx *= 1 - 0.085 * d; c.vy = c.vy * (1 - 0.075 * d) + 0.24 * d; c.vx += Math.sin(c.f) * 0.09 * d; c.r += c.vr * d; c.f += c.vf * d; if (slow === 1) c.life -= c.y > G - 6 ? 1 : 0.3;
      if (c.y > G - 1 && c.vy > 0) { c.y = G - 0.5 + c.cut * 2; c.rest = 1; c.life = Math.min(c.life, 46 + c.cut * 50); }
    }
    this.chips = this.chips.filter((c) => c.life > 0);
    for (const p of this.puffs) { p.t++; p.x += p.vx; p.vx *= 0.91; } this.puffs = this.puffs.filter((p) => p.t < p.max);
    for (const d of this.drops) { if (d.wait > 0) { d.wait--; continue; } d.x += d.vx; d.y += d.vy; d.vy += d.dry ? 0.12 : 0.26; } this.drops = this.drops.filter((d) => d.y < G + (d.dry ? 74 : 80));
    for (const j of this.jets) { j.t++; if (j.t === 9) this.splash(j.x, 0.5); } this.jets = this.jets.filter((j) => j.t < 40); for (const b of this.boards) b.t++; this.boards = this.boards.filter((b) => b.t < b.max);
    for (const r of this.rip) r.t++; this.rip = this.rip.filter((r) => r.t < 34); for (const r of this.ridge) r.t++; this.ridge = this.ridge.filter((r) => r.t < 22);
    for (const n of this.nums) { n.t++; n.x += n.vx; } this.nums = this.nums.filter((n) => n.t < 46);
  }

  // under the fighters: water below the pier, dust, rock teeth, scraps already lying down
  drawBack(ctx, prop) {
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const r of this.rip) { const k = r.t / 34; ctx.globalAlpha = (1 - k) * 0.8; ctx.strokeStyle = '#ffeec0'; ctx.lineWidth = 2.4 * (1 - k) + 0.6; for (const q of [1, 0.6]) { ctx.beginPath(); ctx.ellipse(r.x, G + 74, (14 + 74 * k) * q * r.k, (3 + 7 * k) * q, 0, 0, TAU); ctx.stroke(); } }
    ctx.globalAlpha = 1; for (const d of this.drops) { if (d.wait > 0) continue; ctx.fillStyle = d.dry ? '#d9a868' : '#bfe6d2'; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TAU); ctx.fill(); if (!d.dry) { ctx.strokeStyle = '#12404c'; ctx.lineWidth = 0.9; ctx.stroke(); } }
    for (const r of this.ridge) { if (r.t < 0) continue; const k = r.t < 4 ? r.t / 4 : 1 - Math.pow((r.t - 4) / 18, 2); prop(ctx, r.h > 0.8 ? 'shard' : 'shard2', r.x, G + 1, r.dir * 0.9, Math.max(0.02, k) * r.h * 1.25, r.dir * 0.16); }
    for (const j of this.jets) { if (j.t < 0) continue; const k = j.t < 8 ? Math.sin(j.t / 8 * Math.PI / 2) * 1.06 : 1 - Math.pow((j.t - 8) / 32, 2.2), q = 0.62 * (0.86 + 0.14 * k); ctx.save(); ctx.translate(j.x, G + 60); ctx.scale(j.d * q, Math.max(0.02, k) * j.h); ctx.globalAlpha = Math.min(1, (40 - j.t) / 8); ctx.drawImage(jet(), -75, -322); ctx.restore(); } ctx.globalAlpha = 1;
    for (const b of this.boards) { if (b.t < 0) continue; const u = b.t / b.max, y = Math.sin(Math.PI * u) * b.h; ctx.fillStyle = '#1c0a06'; ctx.fillRect(b.x - 13, G + 0.5, 26, 11); ctx.save(); ctx.translate(b.x, G + 5 - y); ctx.rotate(b.r * Math.sin(Math.PI * u)); ctx.drawImage(board(), -15.5, -8.5, 31, 18); ctx.restore(); }
    const s = puff(); for (const p of this.puffs) { const k = p.t / p.max, q = p.s * (0.6 + 0.9 * Math.sqrt(k)); ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 1.5) * 0.92; ctx.translate(p.x, p.y - 7 * k); ctx.scale(q * p.d, q); ctx.drawImage(s, -48, -58); ctx.restore(); }
    for (const c of this.chips) if (c.rest) this.chip(ctx, c);
    for (const s of this.stars) if (s.shape === 'split' || s.shape === 'bell' || s.shape === 'fan') this.big(ctx, s);      // behind the men, so the struck pose stays in view
    ctx.globalAlpha = 1;
  }
  big(ctx, s) {
    const k = s.t / s.max, up = s.t < 2 ? 0.55 + s.t * 0.3 : s.t < 5 ? 1.15 - (s.t - 2) * 0.05 : 1, end = clampU((k - 0.45) / 0.55); ctx.save(); ctx.globalAlpha = Math.min(1, (1 - end) * 1.7);
    if (s.shape === 'split') { ctx.translate(s.x + s.dir * 10, G + 3); ctx.scale(s.dir * 0.56 * (0.8 + 0.2 * up) * (1 - end * 0.3), 0.58 * up * (1 - end * end * 0.8)); ctx.drawImage(split(), -150, -350); }
    else if (s.shape === 'bell') { const q = 0.42 + 0.42 * (1 - Math.pow(1 - k, 3)); ctx.translate(s.x + s.dir * 14, G - 92); ctx.rotate(Math.sin(s.t * 0.62) * 0.2 * (1 - k)); ctx.scale(q, q); ctx.drawImage(bigBell(), -130, -150); }
    else { ctx.translate(s.x - s.dir * 30, G + 4); ctx.scale(s.dir * 0.62 * up, 0.62 * up * (1 - end)); ctx.drawImage(fan(), -20, -96); } ctx.restore();
  }
  star(ctx, s, size) {
    const k = s.t / s.max, block = s.kind === 'block', grow = s.t < 1 ? 0.62 : s.t < 3 ? 1.22 : s.t < 5 ? 1.06 : 1, end = clampU((k - 0.5) / 0.5), q = s.r / R0 * grow * (1 - end * end * 0.75) * size;
    ctx.save(); ctx.globalAlpha = Math.min(1, (1 - end) * 1.6); ctx.translate(s.x, s.y); ctx.scale((block ? -s.dir : s.dir) * q, q); ctx.rotate(block ? 0 : s.rot + k * 0.25); ctx.drawImage(block ? jade() : star(s.kind === 'heavy' ? 'heavy' : 'hit'), -R0, -R0); ctx.restore();
  }
  chip(ctx, c) {
    const f = c.rest ? 0.8 : Math.cos(c.f), sx = Math.abs(f) < 0.18 ? 0.18 : f, a = Math.min(1, c.life / 16), cs = Math.cos(c.rest ? 0 : c.r), sn = Math.sin(c.rest ? 0 : c.r), w = c.w * sx, h = c.rest ? c.h * 0.45 : c.h; ctx.globalAlpha = a; ctx.beginPath();
    const P = (x, y) => ctx.lineTo(c.x + x * cs - y * sn, c.y + x * sn + y * cs); P(-w, -h); P(w * 0.2, -h * 1.25); P(w, -h * c.cut); P(w * 0.7, h); P(-w * c.cut, h * 0.7); ctx.closePath(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = c.col; ctx.fill();
  }
  // a swing's path: a tapering crescent of cream paper with an ink edge, along the last places the fist has been. A fist moves a
  // long way in one tick, so the places between are filled in round the shoulder (cx, cy): a curve, not a fold
  drawArc(ctx, raw, cx, cy, w, col) {
    if (raw.length < 4) return; const pts = []; let a0 = null, r0 = 0; for (let i = 0; i < raw.length; i += 2) { const dx = raw[i] - cx, dy = raw[i + 1] - cy, r = Math.hypot(dx, dy); let a = Math.atan2(dy, dx); if (a0 !== null) { while (a - a0 > Math.PI) a -= TAU; while (a - a0 < -Math.PI) a += TAU; for (let k = 1; k <= 6; k++) { const u = k / 6, q = a0 + (a - a0) * u, d = r0 + (r - r0) * u; pts.push(cx + Math.cos(q) * d, cy + Math.sin(q) * d); } } else pts.push(raw[i], raw[i + 1]); a0 = a; r0 = r; } if (pts.length > 40) pts.splice(0, pts.length - 40); for (let k = 0; k < 4; k++) for (let i = 2; i < pts.length - 2; i++) pts[i] = pts[i] * 0.5 + (pts[i - 2] + pts[i + 2]) * 0.25;
    const n = pts.length / 2; if (n < 3) return; ctx.beginPath(); const at = (i, s) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), tx = pts[b * 2] - pts[a * 2], ty = pts[b * 2 + 1] - pts[a * 2 + 1], d = Math.hypot(tx, ty) || 1, r = w * Math.pow(i / (n - 1), 1.3) * s; ctx.lineTo(pts[i * 2] - ty / d * r, pts[i * 2 + 1] + tx / d * r); };
    for (let i = 0; i < n; i++) at(i, 1); for (let i = n - 1; i >= 0; i--) at(i, -0.55); ctx.closePath(); ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = col; ctx.fill();
  }
  draw(ctx, textK = 1, prop = null) {
    if (!this.on) return super.draw(ctx, textK, prop);
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const s of this.stars) {
      const k = s.t / s.max, block = s.kind === 'block';
      if (s.shape === 'needle' || s.shape === 'sickle') { const n = s.shape === 'needle', grow = s.t < 1 ? 0.7 : s.t < 3 ? 1.15 : 1, e = clampU((k - 0.35) / 0.65), q = 0.4 * grow; ctx.save(); ctx.globalAlpha = 1 - e * e; ctx.translate(s.x + s.dir * (n ? 6 + 26 * k : 10), s.y); ctx.scale(s.dir * q * (n ? 1 + 0.4 * k : 1), q * (n ? 1 - e * 0.85 : 1)); ctx.rotate(s.rot * (n ? 0.5 : 1) + (n ? 0 : (k - 0.4) * 0.9)); ctx.drawImage(n ? needle() : sickle(), n ? -120 : -60, n ? -55 : -130); ctx.restore(); }
      else if (s.kind === 'heavy' && s.shape !== 'none') {      // slivers driven on past the body
        ctx.save(); ctx.translate(s.x, s.y); ctx.scale(s.dir, 1); ctx.globalAlpha = 1 - k; for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 1.7, d = s.r * (0.75 + 1.15 * Math.sqrt(k)), l = s.r * (0.62 - 0.45 * k) * (i % 2 ? 0.7 : 1), c = Math.cos(a), n2 = Math.sin(a), e = 3.2 * (1 - k) + 0.6; ctx.beginPath(); ctx.moveTo(c * d, n2 * d); ctx.lineTo(c * (d + l * 0.35) - n2 * e, n2 * (d + l * 0.35) + c * e); ctx.lineTo(c * (d + l), n2 * (d + l)); ctx.lineTo(c * (d + l * 0.35) + n2 * e, n2 * (d + l * 0.35) - c * e); ctx.closePath(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke(); ctx.fillStyle = '#ffe7a0'; ctx.fill(); } ctx.restore();
      }
      if (block) this.star(ctx, s, 1);
    }
    for (const c of this.chips) if (!c.rest) this.chip(ctx, c); ctx.globalAlpha = 1;
    for (const r of this.rings) { const k = 1 - r.life / r.max; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (1.2 * k) + 4, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 7 * (1 - k) + 2; ctx.stroke(); ctx.strokeStyle = r.color; ctx.lineWidth = 4 * (1 - k) + 1; ctx.stroke(); }
    ctx.globalAlpha = 1; const keep = [this.bursts, this.parts, this.rings, this.waves]; this.bursts = this.parts = this.rings = this.waves = NONE; super.draw(ctx, textK * 1.1, prop); [this.bursts, this.parts, this.rings, this.waves] = keep;      // the called-out words
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const n of this.nums) {
      const pop = n.t < 2 ? 1.75 : n.t < 5 ? 1.75 - (n.t - 1) * 0.22 : 1, u = n.t / 46, y = n.y - 34 * Math.sin(Math.min(1, u * 1.5) * Math.PI / 2) + Math.max(0, u - 0.6) * 30; ctx.save(); ctx.globalAlpha = Math.min(1, (1 - u) * 3); ctx.translate(n.x, y); ctx.rotate(n.tilt); const px = Math.round(n.size * textK); ctx.scale(pop, pop); ctx.font = serif(px); ctx.lineWidth = px * 0.3; ctx.strokeStyle = '#fff6d2'; ctx.strokeText(n.s, 0, 0); ctx.lineWidth = px * 0.19; ctx.strokeStyle = INK; ctx.strokeText(n.s, 0, 0); ctx.fillStyle = n.col; ctx.fillText(n.s, 0, 0); ctx.restore();
    }
  }
}
const NONE = [], clampU = (v) => Math.max(0, Math.min(1, v));
