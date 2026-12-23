// ?show=1 — how the picture is built in depth, and where the fighters stand in it (drawing only).
//   scenery   the baked island, a long way off: it hardly moves
//   lamp      the fighters' own great soft shadows on the cloth, and two lanterns that answer the blows
//   deck      the pier and the tide under it, at the fighters' scale
//   fighters  k times the scenery's scale. At fighting range they stand exactly as far apart, for their size, as the rules say, so
//             reach looks like what it is; only the empty ground beyond is squeezed. That is what lets them be large in a view that
//             holds still. (Zooming the old camera in to the same size made it move four times as often: docs/juice-report.md)
//   front     mooring posts and rope, nearer than the men, always below the floor line
// "figure units": what everything on the fighters' plane is drawn in; 1 = 1 of the rules' units at a fighter's own scale.
import { CONFIG as C } from '../config.js';
import { PREFS } from '../prefs.js';
import { makePlate } from '../pkit.js';
import { L, pc } from '../scenery.js';

const G = C.arena.groundY, NEAR = 140, ROOM = 96, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mixv = (a, b, t) => a + (b - a) * t;
// distance between the two in figure units: true at NEAR and inside, with elbow room in a clinch so that nobody hides anybody
export const apart = (d, k) => { const a = Math.abs(d), f = a < ROOM ? a + 0.5 * (ROOM - a) * Math.tanh(a / 20) : a < NEAR ? a : NEAR + (a - NEAR) / k; return Math.sign(d) * f; };
const CALM = { ...C.deck.cam.calm, near: 900, body: [50, 58], room: 4, spare: 1.03 };
const FAR = { calm: 1.42, fixed: 1.6, dynamic: 1 };

export class Plane {
  constructor(view) { this.view = view; this.k = 1; this.off = [0, 0]; this.px = [0, 0]; this.x = [0, 0]; this.was = null; this.sil = [null, null]; this.lamp = [lampOf(-1), lampOf(1)]; }
  reset() { this.was = null; for (const l of this.lamp) { l.a = l.v = 0; l.glow = 1; } }
  // before the camera steps. on: this fight is ours
  frame(on, p, b, alpha) {
    const c = this.view.cam, m = PREFS.cam; this.k = !on ? 1 : !c ? 1.28 : m === 'dynamic' ? 1 : m === 'fixed' ? 2.35 : 2.05; if (c) { c.k = on && this.k !== 1 ? this.k : 0; c.calm = c.k ? CALM : null; c.off = c.k ? this.off : null; } if (!on) return;
    const k = this.k, x = [p, b].map((f) => f.prevX + (f.x - f.prevX) * alpha), e = apart(x[1] - x[0], k) * k - (x[1] - x[0]), o = this.off;
    if (!this.was || Math.abs(x[0] - this.was[0]) > 90 || Math.abs(x[1] - this.was[1]) > 90) { o[0] = -e / 2; o[1] = e / 2; }
    else {                                          // whoever moved takes up the difference: a man standing still stays still on the glass
      const ma = Math.abs(x[0] - this.was[0]) + 1e-4, mb = Math.abs(x[1] - this.was[1]) + 1e-4, de = e - (o[1] - o[0]); o[0] -= de * ma / (ma + mb); o[1] += de * mb / (ma + mb); const mid = (o[0] + o[1]) / 2 * Math.min(1, (ma + mb) * 0.012); o[0] -= mid; o[1] -= mid;
    }
    const lo = Math.min(x[0] + o[0], x[1] + o[1]), hi = Math.max(x[0] + o[0], x[1] + o[1]), A = C.arena.left + 52, Z = C.arena.right - 52, s = lo < A ? A - lo : hi > Z ? Z - hi : 0; o[0] += s; o[1] += s;       // and nobody is drawn where nobody can stand
    this.was = x; this.px = [x[0] + o[0], x[1] + o[1]]; this.x = x; this.p = p;
  }
  at(f, nudge = 0) { return (this.px[f === this.p ? 0 : 1] + nudge) / this.k; }
  // a place in the fight → figure units (between the two men: in proportion; beside one: as far from him as it really is)
  X(x) { const [a, b] = this.x, [A, B] = this.px.map((q) => q / this.k); if (this.k === 1 || !this.was) return x / this.k; const l = Math.min(a, b), r = Math.max(a, b); if (x > l && x < r) return mixv(A, B, (x - a) / (b - a)); return Math.abs(x - a) < Math.abs(x - b) ? A + x - a : B + x - b; }
  into(ctx) { ctx.translate(0, G); ctx.scale(this.k, this.k); ctx.translate(0, -G); }
  // the piece of the figure plane that is on the glass: [left, right, top]
  window() { const v = this.view, c = v.cam, k = this.k; return c ? [c.x / k, (c.x + v.pw / c.s) / k, G - (G - c.y) / k] : [-v.ox / k, (v.w - v.ox) / k, G - (G + v.oy) / k]; }

  // ---------- scenery ----------
  // bg: the baked island (R.bg at R.bgS px a unit). Everything above the floor line comes from far away, everything below it is the pier
  scenery(ctx, R, B, shore, show, dark) {
    const v = this.view, c = v.cam, dpr = v.dpr, st = c ? c.stage : { ox: v.ox, oy: v.oy, w: v.w, h: v.h }, s0 = c ? c.s : v.s, K = R.bgS * dpr, Y = v.py + (c ? c.floor : (v.oy + G) * v.s), W = v.pw, k = this.k, f = c ? FAR[PREFS.cam] || 1 : 1.12;
    ctx.imageSmoothingQuality = 'medium';
    const cx = c ? c.x + W / c.s / 2 : st.w / 2 - st.ox, sf = s0 * f, half = W / sf / 2, fc = clamp(480 + (cx - 480) * 0.62, half - st.ox, st.w - st.ox - half), fx = fc - half;
    const put = (x, y0, y1, s, X0) => { const sy = Math.max(0, (y0 + st.oy) * K), a = (y1 + st.oy) * K - sy; ctx.drawImage(R.bg, (x + st.ox) * K, sy, W / s * K, a, X0 * dpr, (Y + (sy / K - st.oy - G) * s) * dpr, W * dpr, a / K * s * dpr); };
    const top = G - (Y - v.py) / sf; put(fx, top, G, sf, v.px);
    ctx.save(); ctx.beginPath(); ctx.rect(v.px * dpr, v.py * dpr, W * dpr, (Y - v.py) * dpr); ctx.clip(); const far = () => ctx.setTransform(sf * dpr, 0, 0, sf * dpr, (v.px - fx * sf) * dpr, (Y - G * sf) * dpr);
    far(); shore.bake(R.bgS * dpr); shore.draw(ctx, show.t); ctx.save(); ctx.translate(-st.ox, -st.oy); B.living(ctx, R.show.game, st); ctx.restore();
    ctx.setTransform(dpr, 0, 0, dpr, v.px * dpr, v.py * dpr); dark(); this.near = () => { const q = s0 * k; ctx.setTransform(q * dpr, 0, 0, q * dpr, (v.px - (c ? c.x * c.s : -v.ox * v.s)) * dpr, (Y - G * q) * dpr); };
    this.near(); this.shadows(ctx, show); this.lanterns(ctx, show); ctx.restore();
    // the pier: its own middle is the island's middle
    const s1 = s0 * k, left = (c ? c.x : -v.ox), wx = 480 + (left - 480) / k; ctx.save(); ctx.beginPath(); ctx.rect(v.px * dpr, Y * dpr - 1, W * dpr, (v.ph - Y + v.py) * dpr + 1); ctx.clip(); put(wx, G - 1, Math.min(G + (v.ph - Y + v.py) / s1, st.h - st.oy), s1, v.px);
    ctx.setTransform(s1 * dpr, 0, 0, s1 * dpr, (v.px - wx * s1) * dpr, (Y - G * s1) * dpr); shore.tide(ctx, show.t); ctx.restore(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ---------- the lamp behind the cloth ----------
  keep(i, layer, x, f, fig) { let s = this.sil[i]; const w = layer.sm.width, h = layer.sm.height; if (!s || s.cv.width !== w) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; s = this.sil[i] = { cv, g: cv.getContext('2d') }; } const g = s.g; g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; SOFT.forEach(([a, b], n) => { g.globalAlpha = 1 / (n + 1); g.drawImage(layer.sm, a, b); }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-in'; g.fillStyle = '#4a1c10'; g.fillRect(0, 0, w, h); s.x = x; s.d = f.facing * fig.turn; s.y = f.prevY + fig.dy; s.on = true; }
  shadows(ctx, show) {
    const [l, r, t] = this.window(), mid = (l + r) / 2; ctx.imageSmoothingQuality = 'low';
    this.sil.forEach((s, i) => { if (!s?.on) return; const F = show.loom[i], z = 1.55 + 0.75 * F.k, a = 0.13 + 0.42 * F.k; ctx.save(); ctx.globalAlpha = a; ctx.translate(s.x + (s.x - mid) * 0.18 - s.d * 16 * F.k, G + 6 + (s.y - G) * z); ctx.scale(s.d * z, z); ctx.drawImage(s.cv, -210, -315, 440, 365); ctx.restore(); }); ctx.globalAlpha = 1;
  }
  // two paper lanterns on the near beam: they swing and flare when somebody is hit hard
  jolt(k, dir) { for (const l of this.lamp) { l.v += dir * k * 3.4; l.glow = Math.max(l.glow, 1 + k * 1.3); } }
  lanterns(ctx, show) {
    const [l, r, t] = this.window(), dt = show.dt || 0, w = r - l, big = this.view.cam ? 1 : 0.9; if (this.lit !== big) { this.lit = big; this.pl = plate(LANTERN(), 2.2); this.pool = pool(); }
    this.lamp.forEach((q, i) => { q.v += (-26 * q.a - 1.5 * q.v + Math.sin(show.t * 1.1 + i * 2) * 0.12) * dt; q.a += q.v * dt; q.glow += (1 + 0.05 * Math.sin(show.t * 7 + i) - q.glow) * Math.min(1, dt * 3.2); const x = i ? r - w * 0.075 : l + w * 0.075, y = Math.max(t + (this.view.cam ? 96 : 70), t), n = q.glow; ctx.save(); ctx.translate(x, y); ctx.rotate(q.a);
      ctx.globalAlpha = clamp(0.3 + 0.42 * (n - 1), 0, 0.85); const R = 74 + 46 * (n - 1); ctx.drawImage(this.pool, -R, 50 - R, R * 2, R * 2); ctx.globalAlpha = 1; ctx.strokeStyle = '#2a1008'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(0, 24); ctx.stroke(); const p = this.pl; ctx.drawImage(p.lit, p.x, p.y, p.lw, p.lh); ctx.drawImage(p.cv, p.x, p.y, p.w, p.h); if (n > 1.06) { ctx.globalAlpha = clamp((n - 1) * 0.6, 0, 0.8); ctx.drawImage(this.pool, -30, 14, 60, 70); } ctx.restore(); });
  }

  // ---------- nearer than the men ----------
  front(ctx, show) {
    const v = this.view, c = v.cam, Y = v.py + (c ? c.floor : (v.oy + G) * v.s), q = (c ? c.s : v.s) * this.k * 1.3, W = v.pw, cx = c ? c.x + W / c.s / 2 : 480, dpr = v.dpr, H = v.ph + v.py - Y; if (H < 16) return;
    ctx.save(); ctx.beginPath(); ctx.rect(v.px * dpr, (Y + 5) * dpr, W * dpr, (H - 5) * dpr); ctx.clip(); ctx.setTransform(q * dpr, 0, 0, q * dpr, (v.px + W / 2 - (cx - 480) * q / this.k * 1.25) * dpr, Y * dpr);
    const w = W / q, n = 2, gap = w * 0.94, bob = Math.sin(show.t * 1.3) * 1.2; if (!this.post) this.post = plate(POST(), 2.4); const p = this.post, low = H / q; ctx.lineCap = 'round';
    for (let i = -n; i <= n; i++) { const x = (i - 0.5) * gap, a = x + gap; for (const [lw, col] of [[7, '#0c0403'], [3.4, '#5a3a22']]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x, 17); ctx.quadraticCurveTo((x + a) / 2, low * 0.86 + 12 + bob, a, 17); ctx.stroke(); } }
    for (let i = -n; i <= n + 1; i++) { const x = (i - 0.5) * gap; ctx.drawImage(p.lit, p.x + x, p.y, p.lw, p.lh); ctx.drawImage(p.cv, p.x + x, p.y, p.w, p.h); }
    ctx.restore();
  }
}
const plate = (list, K) => makePlate({ pieces: list.map((p) => ({ ...p, col: p.c })) }, K);
const SOFT = [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4], [1.7, 1.7], [-1.7, 1.7], [1.7, -1.7], [-1.7, -1.7]];      // the lamp is not a point: soft edges, blurred while still small
const lampOf = () => ({ a: 0, v: 0, glow: 1 });
const LANTERN = () => [pc('#3a1a0c', L([[-9, 20, 1], [9, 20, 1], [7, 25, 1], [-7, 25, 1]]), { rim: 1.2 }), pc('#f0b13c', L([[-10, 26, 1], [10, 26, 1], [18, 40], [18, 58], [10, 72, 1], [-10, 72, 1], [-18, 58], [-18, 40]]), { rim: 1.6, slits: [[1.5, (q) => { for (const x of [-11, -4, 4, 11]) { q.moveTo(x * 0.7, 28); q.quadraticCurveTo(x * 1.35, 49, x * 0.7, 70); } }]] }), pc('#3a1a0c', L([[-8, 73, 1], [8, 73, 1], [6, 78, 1], [-6, 78, 1]]), { rim: 1.2 }), pc('#1f6f80', L([[-2.6, 79, 1], [2.6, 79, 1], [3.8, 98, 1], [0, 93, 1], [-3.8, 98, 1]]), { rim: 1 })];
const POST = () => [pc('#2c140c', L([[-11, 12], [0, 7], [11, 12], [12, 90, 1], [-12, 90, 1]]), { rim: 1.5, slits: [[1.6, (q) => { q.moveTo(-5, 24); q.lineTo(-6, 80); q.moveTo(4, 30); q.lineTo(5, 86); }]] }), pc('#7a5230', L([[-13, 15, 1], [13, 15, 1], [13.6, 22, 1], [-13.6, 22, 1]]), { rim: 1.2, slits: [[1.1, (q) => { for (let x = -10; x < 12; x += 5) { q.moveTo(x, 16); q.lineTo(x + 3, 21); } }]] })];
function pool() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, 'rgba(255,236,170,0.95)'); q.addColorStop(0.4, 'rgba(255,196,96,0.45)'); q.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return c; }
