// ?show=1 — how the puppets move (drawing only: nothing here is read by the fight).
//   Figure: the pose the rules ask for, followed by springs, so every change of pose leads, overshoots and settles; plus idle
//           life, feet that hold the floor, turns, jumps and landings with weight, bodies that answer each kind of blow in their
//           own way, falls that bounce, and the entrance. (The moves themselves: src/show/keys.js)
//   Chain:  a strip of cloth that trails behind whatever it is tied to.
import { CONFIG as C } from '../config.js';
import { POSES, MOVE_POSES, lerpPose } from '../poses.js';
import { keysFor, play } from './keys.js';

const G = C.arena.groundY, TAU = Math.PI * 2, N = 12, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let seed = 4177; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;       // our own dice: the fight's stay untouched

// ---------- struck: [lean, head, front arm ×2, back arm ×2, front foot ×2, back foot ×2, hip height] ----------
const HIT = {
  snap: [-0.5, -0.62, 1.5, 0.5, -0.9, 0.5, 26, 7, -26, 0, 52],            // a straight punch: the head goes first, a foot leaves the floor
  spun: [-0.1, 0.62, 2.1, 0.5, 1.3, 0.7, 20, 0, -22, 5, 50],              // the second one takes him round
  fold: [0.34, 0.75, 1.75, 0.15, 1.45, 0.25, 40, 9, 14, 3, 47],              // a hammer: shut like a book …
  fly: [-0.6, -0.4, 2.3, 0.3, -1.6, 0.4, 34, 22, 6, 12, 50],              // … and carried off his feet
  skid: [0.3, -0.1, 1, 0.7, -1, 0.5, 38, 0, -26, 0, 37],                  // lands and slides
  swept: [0.6, 0.3, 1.7, 0.4, -1.2, 0.6, -24, 26, -30, 20, 40],           // both legs taken away
};
const BOW = [0.3, 0.3, 1.25, 1.35, 1.1, 1.55, 12, 0, -16, 0, 55, 0], FIST_UP = [-0.12, -0.28, 3.05, 0.08, 0.35, 1.5, 18, 0, -22, 0, 57, 0];
const FLEX = [-0.16, -0.12, 1.75, 1.75, -1.35, -1.75, 24, 0, -30, 0, 50, 0], TUCK = [0.3, 0.2, 2.5, 0.7, 2.2, 0.8, 16, 22, -10, 18, 48, 0], SQUASH = [0.62, -0.3, 0.9, 0.3, -0.6, 0.4, 28, 0, -32, 0, 34, 0];
const UP = [0.02, -0.3, 2.9, 0.3, 2.5, 0.5, 6, -6, -10, -8, 58], APEX = [0.42, 0.1, 1.5, 1.2, 0.9, 1.4, 18, 30, -4, 24, 50], DOWN = [-0.1, 0.25, 2.5, 0.4, -1.9, 0.3, 24, 2, -14, 10, 57];       // jump: thrown up, gathered, reaching for the floor
// spring per state: [stiffness rad/s, damping]. Blows must arrive on the frame the rules say, so attacks follow almost rigidly.
const FOLLOW = { idle: [21, 0.46], walk: [46, 0.8], guard: [46, 0.5], blockstun: [40, 0.42], hitstun: [44, 0.6], stagger: [22, 0.36], knockdown: [16, 0.35], ko: [13, 0.32], getup: [30, 0.7], land: [44, 0.5], air: [30, 0.7], win: [19, 0.55], dodge: [70, 0.9], exhausted: [20, 0.5] };
const STRIDE = 27, mix11 = (p, a, k) => { for (let n = 0; n < 11; n++) p[n] += (a[n] - p[n]) * k; };

export class Figure {
  constructor(i) { this.i = i; this.x = new Float64Array(N); this.v = new Float64Array(N); this.want = new Array(N).fill(0); this.raw = new Array(N).fill(0); this.pose = new Array(N).fill(0); this.key = new Array(15).fill(0); this.reset(); }
  reset() { this.x.set(POSES.idle); this.v.fill(0); this.ox = this.oy = this.vox = this.drop = this.vdrop = 0; this.shake = 0; this.rim = 0; this.hit = null; this.air = 0; this.flap = this.vflap = 0; this.sway = this.vsway = 0; this.lx = null; this.dx = 0; this.dy = 0; this.winT = 0; this.still = 0; this.dir = 1; this.sx = this.sy = 1; this.vsy = 0; this.turn = 1; this.turnT = 9; this.face = 0; this.lag = this.vlag = 0; this.gx = null; this.ph = 0; this.pace = 0; this.hx = 0; this.step = 0; this.over = false; }
  // on the very frame of contact: the body is already in its reaction while time stands still.  kind: snap · spun · fly · tumble · swept
  struck(kind, heavy, wall = 0) {
    const first = kind === 'fly' || kind === 'tumble' ? 'fold' : kind; this.hit = { k: kind, t: 0, heavy, wall };
    for (let n = 0; n < 11; n++) { this.x[n] += (HIT[first][n] - this.x[n]) * 0.94; this.v[n] = 0; }
    this.ox = heavy ? -44 : -14; this.vox = 0; this.shake = heavy ? 5.5 : 3; this.rim = heavy ? 3 : 2; this.vflap += heavy ? 16 : 9; this.sy = heavy ? 0.9 : 1.04; this.vsy = 0; this.hx = 0;
  }
  guarded(heavy) { this.shake = heavy ? 3.5 : 2.2; this.x[0] -= 0.24; this.x[10] -= 6; this.v[2] += 4; this.v[4] += 5; this.vflap += 6; this.sy = 0.93; this.ox -= heavy ? 12 : 7; }
  lunge(px) { this.vflap -= px * 0.3; }           // the hips do the work now (src/show/keys.js); the clothes still have to catch up

  // f: the fighter; X: where he stands on the fighters' plane; dt: seconds of fight time (0 while the picture is held), real: seconds on the clock
  update(f, g, alpha, dt, real, X) {
    const p = this.want, raw = lerpPose(f.prevPose, f.pose, alpha, this.raw), t = g.show.t, st = f.state, boss = this.i === 1, held = g.hitstop > 0; for (let n = 0; n < N; n++) p[n] = raw[n];
    let [w, z] = FOLLOW[st] || [40, 0.7], hx = 0, tall = 1, spin = 1, rot = raw[11]; this.dx = this.dy = 0; this.still = st === 'idle' ? this.still + dt : 0;
    if (st !== 'hitstun') this.hit = this.hit && this.hit.t < 0.05 && held ? this.hit : null;
    // ground covered, as drawn. Feet are driven by it, so they hold the floor; starting and stopping take a moment, as weight does
    const go = this.gx === null || Math.abs(X - this.gx) > 60 ? 0 : (X - this.gx) * f.facing; this.gx = X; const walking = st === 'walk'; if (dt > 0) this.pace += ((walking ? Math.sign(go) * Math.min(1, Math.abs(go) / dt / 90) : 0) - this.pace) * (1 - Math.exp(-dt * (walking ? 9 : 7)));
    if (walking || (st === 'idle' && Math.abs(this.pace) > 0.12)) this.ph += (go || this.pace * 80 * dt) / STRIDE;
    { const L = st === 'walk' || st === 'idle' ? 30 : 70; this.lag -= go; const h = Math.min(dt, 0.033); this.vlag += (-L * L * this.lag - 2 * 0.9 * L * this.vlag) * h; this.lag = clamp(this.lag + this.vlag * h, -13, 13); }
    if (st === 'idle' && g.scene !== 'ko') {
      if (boss) {                                 // a heavy man at ease: weight from leg to leg, belly breathing, now and then the neck
        const a = Math.sin(t * 2.5), b = Math.sin(t * 1.25 + 0.6); p[0] += 0.05 * b; p[1] -= 0.05 * b; p[10] += 2.2 * a - 1; p[2] += 0.12 * Math.sin(t * 2.5 - 0.7); p[4] -= 0.14 * Math.sin(t * 2.5 - 1); hx = 5 * b; tall = 1 + 0.012 * a;
        const q = (t % 6.5) / 0.95; if (this.still > 1 && q < 1) { p[1] += 0.42 * Math.sin(q * TAU); p[2] += 0.12 * Math.sin(q * TAU); }
      } else {                                    // light on his feet: a small bounce from foot to foot, fists circling
        const a = Math.abs(Math.sin(t * 4.1)), b = Math.sin(t * 4.1); p[10] += 4.2 * a - 3; p[0] += 0.05 * b; p[2] += 0.16 * Math.sin(t * 4.1 - 0.8); p[3] += 0.14 * Math.cos(t * 4.1); p[4] += 0.16 * Math.cos(t * 4.1 - 0.5); p[7] += Math.max(0, b) * 4; p[9] += Math.max(0, -b) * 4; hx = 4 * b; tall = 1 + 0.018 * (a - 0.5);
      }
    }
    if (st === 'walk' || (st === 'idle' && Math.abs(this.pace) > 0.12 && g.scene !== 'ko')) this.gait(p, boss, st === 'walk' ? Math.max(0.35, Math.abs(this.pace)) : Math.abs(this.pace));
    if (st === 'air') { const u = clamp(-f.vy / 15.5, -1, 1), a = clamp(1 - Math.abs(u) * 2.2, 0, 1); for (let n = 0; n < 11; n++) p[n] = (u > 0 ? UP : DOWN)[n]; mix11(p, APEX, a * a * (3 - 2 * a)); tall = 1 + 0.13 * Math.abs(u) * (u > 0 ? 1 : 0.7); hx = f.vx * f.facing * 1.2; }
    else if (st === 'dodge') { tall = 0.94; }
    else if (st === 'attack' && f.move) {
      const m = f.move, mp = MOVE_POSES[m.pose], tell = (m.tell || 0) + m.startup, mf = Math.max(0, f.mf - 1 + alpha), P = mf <= tell ? mf / tell : mf <= tell + m.active ? 1 + (mf - tell) / m.active : 2 + (mf - tell - m.active) / Math.max(1, m.recovery);
      if (m.vault || m.air || m.multi || m.shots) { w = 120; z = 0.85; } else { const q = play(keysFor(m.pose, mp, m.kind === 'heavy'), Math.min(3, P), this.key); for (let n = 0; n < 11; n++) p[n] = q[n]; hx = q[11]; this.dy = q[12]; tall = q[13]; spin = q[14]; w = P < 0.12 ? 60 : P > 2 ? 70 : 150; z = 0.9; }
    } else if (st === 'hitstun' && this.hit) this.reel(this.hit, f, p, raw, dt, (R) => { hx = R[0]; this.dy = R[1]; tall = R[2]; spin = R[3]; rot = R[4]; });
    else if (st === 'knockdown' || st === 'ko') {
      const fly = !f.grounded; if (fly && !this.air) { this.over = this.wallAt(f, X, g); } this.air = fly ? Math.min(1, this.air + dt * 3.6) : 0;
      if (fly) { this.dy = -(st === 'ko' ? 62 : 44) * Math.sin(Math.PI * this.air); p[2] = 1.2 + this.air; p[4] = 0.4 - this.air; p[6] = 26; p[8] = -16; p[7] = 14 - 8 * this.air; p[1] = -0.5; if (st === 'knockdown' && !this.over) rot = raw[11] - TAU * this.air * (this.air < 0.98 ? 1 : 0); tall = 1.06; } else if (this.air === 0 && st === 'knockdown') { /* down */ }
      if (this.over) rot = -rot;                    // back against the edge of the stage: he pitches forward instead, and stays in the picture
      if (st === 'ko' && !fly) p[10] += Math.sin(t * 2) * 0.5;
    } else if (st === 'getup' && this.over) rot = -rot; else if (st === 'stagger') { hx = Math.sin(f.t * 0.35) * 7; p[0] += Math.sin(f.t * 0.35 - 0.8) * 0.22; p[2] += Math.sin(f.t * 0.5) * 0.7; p[4] -= Math.sin(f.t * 0.45) * 0.7; }
    if (st !== 'knockdown' && st !== 'ko' && st !== 'getup') this.over = false;
    if (st === 'win') {                           // salute the beaten man, then the fist goes up
      this.winT += real; const u = this.winT, T = boss ? FLEX : u < 0.62 ? BOW : FIST_UP; for (let n = 0; n < 11; n++) p[n] = T[n]; if (boss) p[0] += Math.sin(t * 9) * 0.04, p[1] += Math.sin(t * 9 + 1) * 0.08; else if (u > 0.62) { p[10] += Math.sin(t * 5) * 1.6; p[2] += Math.sin(t * 5) * 0.07; }
    } else this.winT = 0;
    let glide = null; if (g.scene === 'intro') glide = this.enter(g, alpha, p, boss);
    if (glide) { [w, z] = glide; hx = 0; }

    // springs, in small steps (a held picture lets them creep: a freeze that is not quite dead)
    const run = held ? real * 0.12 : dt, n1 = Math.max(1, Math.ceil(run / (1 / 240))), h = run / n1, quick = st === 'attack' || st === 'hitstun';
    for (let s = 0; s < n1; s++) {
      for (let n = 0; n < 11; n++) { const leg = n >= 6 && n < 10, W = leg ? Math.max(w, 52) : n === 1 ? w * 0.8 : n === 3 || n === 5 ? w * 0.85 : w, Z = leg ? 0.95 : z; this.v[n] += (W * W * (p[n] - this.x[n]) - 2 * Z * W * this.v[n]) * h; this.x[n] += this.v[n] * h; }
      this.vox += (-560 * this.ox - 30 * this.vox) * h; this.ox += this.vox * h; this.hx += (hx - this.hx) * (1 - Math.exp(-(quick ? 120 : 14) * h)); this.vsy += (900 * (tall - this.sy) - 27 * this.vsy) * h; this.sy = clamp(this.sy + this.vsy * h, 0.74, 1.24);
      if (this.drop < 0 || this.vdrop) { this.vdrop += 2300 * h; this.drop += this.vdrop * h; if (this.drop > 0) { this.drop = 0; this.vdrop = this.vdrop > 150 ? -this.vdrop * 0.42 : 0; } }
    }
    for (let n = 0; n < 11; n++) this.pose[n] = this.x[n]; this.pose[11] = rot; if (st !== 'air') { if (this.pose[7] < 0) this.pose[7] = 0; if (this.pose[9] < 0) this.pose[9] = 0; } if (st === 'knockdown' || st === 'ko') { this.pose[7] = this.x[7]; this.pose[9] = this.x[9]; }
    this.pose[6] -= this.hx; this.pose[8] -= this.hx; this.sx = 1 / Math.sqrt(this.sy);           // the feet stay where they are planted while the hips go
    // a cut-out turns by swinging edge-on: never in one frame
    if (this.face && this.face !== f.facing) { this.turnT = 0; this.lag = -this.lag; } this.face = f.facing; this.turnT += real; const tq = clamp(this.turnT / 0.15, 0, 1), flip = tq < 1 ? -Math.cos(Math.PI * tq) : 1; spin *= flip; if (tq < 1) this.dy -= 7 * Math.sin(Math.PI * tq); this.turn = Math.abs(spin) < 0.1 ? 0.1 * (Math.sign(spin) || 1) : spin;
    // tremble while the blow is held; hems and tassels swing with the speed of the body
    this.shake *= Math.pow(0.0009, real); const sh = this.shake > 0.3 ? this.shake * (Math.floor(t * 60) % 2 ? 1 : -1) : 0;
    this.dx += this.ox + this.lag + this.hx * f.def.scale; this.dy += this.drop; const Xd = X + this.dx, vx = this.lx === null || real <= 0 ? 0 : clamp((Xd - this.lx) / real, -700, 700) * f.facing; this.lx = Xd; const hs = Math.min(real, 0.033);
    this.vflap += (-150 * this.flap - 9 * this.vflap - vx * 0.32) * hs; this.flap = clamp(this.flap + this.vflap * hs, -1.1, 1.1); this.vsway += (-120 * this.sway - 7 * this.vsway - vx * 0.9) * hs; this.sway = clamp(this.sway + this.vsway * hs, -9, 9);
    this.dx = this.dx * f.facing + sh;            // local → world
    if (this.rim > 0) this.rim -= real * 60;
    return this;
  }
  // heel, roll, push off: the standing foot goes back exactly as fast as the body goes forward
  gait(p, boss, k) {
    const u = this.ph / 2, foot = (q) => { q -= Math.floor(q); if (q < 0.5) return [STRIDE * (1 - 4 * q), 0]; const s = (q - 0.5) * 2; return [-STRIDE + 2 * STRIDE * (s * s * (3 - 2 * s)), Math.sin(Math.PI * s) * (boss ? 10 : 13)]; }, a = foot(u / 2), b = foot(u / 2 + 0.5), c = Math.sin(this.ph / 2 * Math.PI), n = Math.floor(u), low = Math.abs(Math.cos(this.ph / 2 * Math.PI));
    p[6] += (-3 + a[0] - p[6]) * k; p[7] = a[1] * k; p[8] += (-3 + b[0] - p[8]) * k; p[9] = b[1] * k; p[10] += (boss ? -5 : -4) * low * k + (boss ? 1 : 2.4) * k; p[0] += (this.pace > 0 ? 0.17 : -0.14) * k + (boss ? 0.08 * c * k : 0.03 * c * k); p[1] -= 0.08 * Math.sign(this.pace) * k; p[2] += 0.5 * c * k; p[4] -= 0.55 * c * k; p[3] -= 0.25 * k;
    if (n !== this.step) { this.step = n; this.trod = true; }
  }
  // what the blow does to him, over the stun the rules give: R = [hips, height, stretch, turn, roll]
  reel(h, f, p, raw, dt, set) {
    h.t += dt; const all = Math.max(8, h.all || (h.all = f.timer + f.t)) / 60, u = clamp(h.t / all, 0, 1), back = clamp((u - 0.62) / 0.38, 0, 1), arc = Math.sin(Math.PI * clamp(u / 0.62, 0, 1)); let q = HIT[h.k] || HIT.fold, R = [0, 0, 1, 1, 0];
    if (h.k === 'snap') R = [-9 * (1 - back), 0, 1.03, 1, 0]; else if (h.k === 'spun') R = [-7 * (1 - back), -4 * arc, 1, Math.cos(TAU * clamp(u / 0.8, 0, 1)), 0]; else if (h.k === 'swept') R = [-4, -20 * arc, 1, 1, -0.5 * arc];
    else if (h.k === 'fly') { q = u < 0.1 ? HIT.fold : u < 0.6 ? HIT.fly : HIT.skid; R = [-15 * (1 - back), -34 * arc, 1 + 0.08 * arc, 1, -0.32 * arc]; if (u > 0.6 && !h.down) { h.down = 1; this.sy = 0.86; this.thud = true; } }
    else { q = u < 0.08 ? HIT.fold : u < 0.6 ? TUCK : HIT.skid; const v = clamp((u - 0.04) / 0.58, 0, 1); R = [-10 * (1 - back), -58 * arc, 1, 1, -TAU * v]; if (u > 0.62 && !h.down) { h.down = 1; this.sy = 0.82; this.thud = true; } }      // 回砸: head over heels
    if (h.wall) { R[0] *= 0.2; R[2] = 1 + 0.12 * Math.max(0, 1 - u * 4); }
    for (let n = 0; n < 11; n++) p[n] = q[n] + (raw[n] - q[n]) * back; set(R);
  }
  wallAt(f, X, g) { const [l, r] = g.show.plane.window(), d = f.facing > 0 ? X - Math.max(l, g.show.edge[0]) : Math.min(r, g.show.edge[1]) - X; return d < 165 * f.def.scale; }
  bounce(v) { this.vdrop = -v; this.drop = -0.01; this.v[2] += 9; this.v[4] -= 8; this.v[1] -= 6; this.v[7] += v * 0.35; this.sy = 0.84; }
  land(v) { this.v[10] -= 420 + v * 14; this.sy = 0.8; this.vsy = 0; this.v[2] -= 7; this.v[4] += 9; this.v[0] += 3; }
  // round start, inside the 110 frames it always had: he walks on, the monk drops out of the sky and strikes a pose
  enter(g, alpha, p, boss) {
    const T = g.introT + alpha;
    if (boss) {
      const land = 34; if (T < land) { const u = clamp((T - 12) / (land - 12), 0, 1); this.dy = -470 * (1 - u * u); for (let n = 0; n < 11; n++) p[n] = TUCK[n]; return [60, 0.9]; }
      const q = T < land + 9 ? SQUASH : T < 84 ? FLEX : null; if (q) for (let n = 0; n < 11; n++) p[n] = q[n]; if (T > 58 && T < 70) p[1] += Math.sin((T - 58) * 0.9) * 0.3; return T < land + 9 ? [70, 0.6] : [24, 0.5];
    }
    const walk = 50; if (T < walk) { const u = T / walk, e = 1 - (1 - u) * (1 - u) * 0.55 - (1 - u) * 0.45, x = -190 * (1 - e); if (this.wx !== undefined && x > this.wx) this.ph += (x - this.wx) / STRIDE; this.wx = x; this.dx = x; this.pace = 1; this.gait(p, false, 1); return [60, 0.85]; }
    this.wx = undefined; if (T < 78) for (let n = 0; n < 11; n++) p[n] = BOW[n]; return [30, 0.6];
  }
}

// ---------- cloth: a short chain of points hung from the puppet, in stage units ----------
export class Chain {
  // bone, at: where it is tied (src/doll.js bone frame); n × seg long, w wide; back: how hard the air pushes it behind him
  constructor(o) { Object.assign(this, { n: 6, seg: 6, w: 2.2, back: 0.05, col: '#fff0cd', ink: '#2a1308', heavy: 0.3, flare: 0.5 }, o); this.p = null; this.acc = 0; }
  step(ax, ay, dt, wind) {
    if (!this.p || Math.hypot(ax - this.p[0], ay - this.p[1]) > 260) { this.p = []; this.q = []; for (let i = 0; i < this.n; i++) { this.p.push(ax - i, ay + i * this.seg); } this.q = this.p.slice(); }
    const p = this.p, q = this.q, n = this.n; this.acc = Math.min(0.07, this.acc + dt);
    while (this.acc >= 1 / 60) {
      this.acc -= 1 / 60; const dx = (ax - p[0]) , dy = (ay - p[1]); p[0] += dx; p[1] += dy;
      for (let i = 1; i < n; i++) { const a = i * 2, x = p[a], y = p[a + 1], u = i / n; p[a] += clamp((x - q[a]) * 0.93, -14, 14) + wind * (0.5 + u); p[a + 1] += clamp((y - q[a + 1]) * 0.93, -14, 14) + this.heavy; q[a] = x; q[a + 1] = y; }
      for (let k = 0; k < 4; k++) for (let i = 1; i < n; i++) { const a = i * 2, x = p[a] - p[a - 2], y = p[a + 1] - p[a - 1], d = Math.hypot(x, y) || 1, e = (d - this.seg) / d; if (i === 1) { p[a] -= x * e; p[a + 1] -= y * e; } else { p[a] -= x * e * 0.5; p[a + 1] -= y * e * 0.5; p[a - 2] += x * e * 0.5; p[a - 1] += y * e * 0.5; } }
      for (let i = 1; i < n; i++) if (p[i * 2 + 1] > G - 1) p[i * 2 + 1] = G - 1;
    }
  }
  // draws in stage units; the first point is wherever the knot is on this very frame
  draw(g, ax, ay) {
    const p = this.p; if (!p) return; const n = this.n, L = BUF; let m = 0;
    for (let i = 0; i < n; i++) { const x = i ? p[i * 2] : ax, y = i ? p[i * 2 + 1] : ay, x0 = i > 1 ? p[i * 2 - 2] : ax, y0 = i > 1 ? p[i * 2 - 1] : ay, x1 = i < n - 1 ? p[i * 2 + 2] : x * 2 - x0, y1 = i < n - 1 ? p[i * 2 + 3] : y * 2 - y0, d = Math.hypot(x1 - x0, y1 - y0) || 1, r = this.w * (1 - this.flare / 2 + this.flare * i / (n - 1)); L[m++] = x; L[m++] = y; L[m++] = -(y1 - y0) / d * r; L[m++] = (x1 - x0) / d * r; }
    g.beginPath(); g.moveTo(L[0] + L[2], L[1] + L[3]); for (let i = 1; i < n; i++) { const a = i * 4, b = a - 4; g.quadraticCurveTo(L[b] + L[b + 2], L[b + 1] + L[b + 3], (L[a] + L[a + 2] + L[b] + L[b + 2]) / 2, (L[a + 1] + L[a + 3] + L[b + 1] + L[b + 3]) / 2); }
    const e = (n - 1) * 4, tx = L[e + 3], ty = -L[e + 2]; g.lineTo(L[e] + L[e + 2], L[e + 1] + L[e + 3]); g.lineTo(L[e] - tx, L[e + 1] - ty); g.lineTo(L[e] - L[e + 2], L[e + 1] - L[e + 3]);      // swallow-tail end
    for (let i = n - 1; i > 0; i--) { const a = i * 4, b = a - 4; g.quadraticCurveTo(L[a] - L[a + 2], L[a + 1] - L[a + 3], (L[a] - L[a + 2] + L[b] - L[b + 2]) / 2, (L[a + 1] - L[a + 3] + L[b + 1] - L[b + 3]) / 2); } g.closePath();
    g.lineJoin = 'round'; g.strokeStyle = '#fff0c0'; g.lineWidth = 3.4; g.stroke(); g.strokeStyle = this.ink; g.lineWidth = 1.9; g.stroke(); g.fillStyle = this.col; g.fill();
  }
}
const BUF = new Float64Array(64);
// what hangs on whom. Sizes in puppet units (1 unit ≈ 0.66 css px in the usual view)
export const CLOTH = {
  hero: () => [new Chain({ bone: 'head', at: [-11, -5], n: 7, seg: 6.4, w: 2, back: 0.1, heavy: 0.22 }), new Chain({ bone: 'head', at: [-11, -3], n: 6, seg: 6, w: 1.8, back: 0.07, heavy: 0.26 }), new Chain({ bone: 'torso', at: [-9, 32], n: 6, seg: 7, w: 2.7, col: '#d8231a', back: 0.05, heavy: 0.34 })],
  lu: () => [new Chain({ bone: 'torso', at: [-13, 33], n: 6, seg: 8, w: 4.2, col: '#e06a16', back: 0.05, heavy: 0.36, flare: 0.8 }), new Chain({ bone: 'torso', at: [-13, 36], n: 5, seg: 7.4, w: 1.9, col: '#8c3f16', back: 0.03, heavy: 0.4 }), new Chain({ bone: 'torso', at: [21, -28], n: 5, seg: 5.6, w: 1.9, col: '#1f8f74', back: 0.06, heavy: 0.28 }), new Chain({ bone: 'torso', at: [18, -25], n: 5, seg: 5, w: 1.7, col: '#f3ae12', back: 0.05, heavy: 0.3 })],
};
