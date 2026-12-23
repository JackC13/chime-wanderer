// Shared for all three style samples: character part sets, the demo timeline, the stage view.
// Poses + the leg IK come straight from the game (src/poses.js, solveFigure in src/render.js),
// so every style below is "the same skeleton, different skin" — that is the production path.
import { POSES, MOVE_POSES, lerpPose } from '../src/poses.js';
import { solveFigure } from '../src/render.js';

export const W = 844, H = 390;                  // phone landscape frame (css px)
const s = Math.min(W / 960, H / 540);           // same fit as src/main.js
export const VIEW = { s, w: W / s, h: H / s, ox: (W / s - 960) / 2, oy: (H / s - 540) / 2 };
export const GROUND = 456;
export const ZOOM_PIVOT = { x: W / 2, y: 300 };  // css px; zoom 1 = the game's own framing

// world → css px for a given zoom (used by every renderer for its base transform)
export function viewMatrix(zoom) {
  const k = s * zoom;
  return [k, ZOOM_PIVOT.x * (1 - zoom), ZOOM_PIVOT.y * (1 - zoom)];   // css = world * k + [tx, ty]
}

// ---------- vector helpers ----------
const V = (x, y) => ({ x, y });
const add = (a, b) => V(a.x + b.x, a.y + b.y);
const mul = (a, k) => V(a.x * k, a.y * k);
const sub = (a, b) => V(a.x - b.x, a.y - b.y);
const norm = (a) => { const d = Math.hypot(a.x, a.y) || 1; return V(a.x / d, a.y / d); };

// ---------- characters ----------
// Materials are named per character; each style maps a material to its own colours.
// Ramps are [highlight, mid, shadow, deep] — hue-shifted the way pixel artists build them.
export const CHARS = {
  hero: {
    name: '巡者', S: 1, outline: '#1a1226',
    ramps: {
      skin:  ['#ffe0bd', '#f2bd8f', '#cc8763', '#8e4f48'],
      vest:  ['#8ff0d8', '#2fb0a8', '#1d6f7c', '#173f52'],
      shirt: ['#fffbea', '#efe3c4', '#c4b48e', '#8a7a62'],
      pants: ['#7b8fc8', '#46559a', '#2c3468', '#1c1c40'],
      wrap:  ['#f4ecd6', '#cfc2a2', '#9a8a70', '#5e5244'],
      stone: ['#e4e0d2', '#b4ae9c', '#7e7868', '#4c4640'],
      gold:  ['#fff3a6', '#f4c34c', '#c4832a', '#7a461c'],
      hair:  ['#6a5a86', '#3e3352', '#2a2238', '#1a1226'],
      boot:  ['#a07a5a', '#6e4e3a', '#4a3226', '#2a1c18'],
    },
    ink: { ink: '#1f2b45', accent: '#d08a1e',
      tone: { skin: 0.22, vest: 0.88, shirt: 0.1, pants: 0.7, wrap: 0.38, stone: 0.5, gold: -1, hair: 0.95, boot: 0.9 } },
    parts: heroParts,
  },
  boss: {
    name: '岩伯', S: 1.15, outline: '#2a120a',
    ramps: {
      skin:  ['#ffd2a6', '#e09a6c', '#ad6342', '#6b3428'],
      coat:  ['#ffa766', '#cc6630', '#8e401f', '#55231a'],
      apron: ['#c49a62', '#8e663e', '#5e4228', '#38241a'],
      beard: ['#ffffff', '#ebe4d8', '#bdb0a0', '#7c706a'],
      pants: ['#9aa08c', '#686e60', '#454a40', '#2a2c28'],
      glove: ['#d8ccb4', '#a3967e', '#6e6452', '#443c34'],
      rope:  ['#fff0c8', '#e0c88e', '#a88e5c', '#6a5434'],
      boot:  ['#9a6a48', '#6a4630', '#452c20', '#281812'],
    },
    ink: { ink: '#3a2316', accent: '#b8442a',
      tone: { skin: 0.22, coat: 0.8, apron: 0.55, beard: -2, pants: 0.7, glove: 0.5, rope: 0.15, boot: 0.92 } },
    parts: bossParts,
  },
};

// Part primitives, all in fighter-local world units (facing right, origin at the feet, y down):
//   { k:'cap', a, b, r0, r1 }  tapered capsule  — shaded as a cylinder
//   { k:'circ', c, r }         sphere
//   { k:'poly', pts, axis:[a,b], hw:[w0,w1] }  — shaded as a cylinder around axis
// plus m (material), g (group: no inner outline inside a group), back (behind the body → darker)
function frames(J) {
  const u = norm(sub(J.chest, J.hip)), n = V(-u.y, u.x);            // torso up / forward
  const f = V(Math.cos(J.ha), Math.sin(J.ha)), up = V(Math.sin(J.ha), -Math.cos(J.ha));
  const T = (base, fw, upv) => add(base, add(mul(n, fw), mul(u, upv)));
  const Hd = (fw, upv) => add(J.head, add(mul(f, fw), mul(up, upv)));
  return { u, n, f, up, T, Hd };
}

function heroParts(J, S, o) {
  const { u, T, Hd } = frames(J), P = [], sw = o.sway || 0;
  const cap = (a, b, r0, r1, m, g, back) => P.push({ k: 'cap', a, b, r0: r0 * S, r1: r1 * S, m, g, back });
  const circ = (c, r, m, g, back) => P.push({ k: 'circ', c, r: r * S, m, g, back });
  const poly = (pts, m, g, axis, hw, back) => P.push({ k: 'poly', pts, m, g, axis, hw: hw && hw.map((w) => w * S), back });
  const ankle = (fp) => V(fp.x - 1 * S, fp.y - 4 * S), toe = (fp) => V(fp.x + 9 * S, fp.y - 2 * S);
  // back arm
  cap(J.sh, J.eB, 5.5, 5, 'skin', 'aB', 1); cap(J.eB, J.hB, 5.5, 6.2, 'wrap', 'aB', 1); circ(J.hB, 6.5, 'stone', 'aB', 1);
  // back leg (loose trousers tied at the shin)
  cap(J.hip, J.kB, 9, 7.5, 'pants', 'lB', 1); cap(J.kB, ankle(J.fB), 7.5, 4.5, 'pants', 'lB', 1);
  cap(V(ankle(J.fB).x, ankle(J.fB).y - 5 * S), ankle(J.fB), 4.6, 4.6, 'wrap', 'lB', 1);
  cap(ankle(J.fB), toe(J.fB), 4, 3, 'boot', 'lB', 1);
  // hips + front leg
  circ(T(J.hip, 0, 3 * S), 11.5, 'pants', 'body');
  cap(J.hip, J.kF, 9, 7.5, 'pants', 'lF'); cap(J.kF, ankle(J.fF), 7.5, 4.5, 'pants', 'lF');
  cap(V(ankle(J.fF).x, ankle(J.fF).y - 5 * S), ankle(J.fF), 4.6, 4.6, 'wrap', 'lF');
  cap(ankle(J.fF), toe(J.fF), 4, 3, 'boot', 'lF');
  // torso: sleeveless vest over a cream wrap shirt, gold sash
  poly([T(J.hip, -10.5 * S, 4 * S), T(J.hip, 10 * S, 4 * S), T(J.chest, 12 * S, -2 * S), T(J.chest, 6 * S, 5 * S),
    T(J.chest, -7 * S, 6 * S), T(J.chest, -12.5 * S, 0)], 'vest', 'body', [J.hip, J.chest], [10.5, 13]);
  poly([T(J.chest, 3 * S, 5.5 * S), T(J.chest, 11.5 * S, -1 * S), T(J.chest, 7 * S, -15 * S)], 'shirt', 'body', [J.hip, J.chest], [10.5, 13]);
  cap(T(J.hip, -11 * S, 7 * S), T(J.hip, 10.5 * S, 7 * S), 3.4, 3.4, 'gold', 'body');
  const knot = T(J.hip, -11 * S, 7 * S);
  cap(knot, add(knot, V(-7 * S + sw * 0.5, 13 * S)), 2.6, 2.0, 'gold', 'body');
  // neck + head: dark swept-back hair, gold headband with two tails
  cap(T(J.chest, 1 * S, 2 * S), J.head, 4.8, 4.5, 'skin', 'hd');
  circ(J.head, 11, 'skin', 'hd');
  circ(Hd(-4.6 * S, 3.2 * S), 9.8, 'hair', 'hd');
  poly([Hd(-6 * S, 9 * S), Hd(-19 * S, 6 * S), Hd(-11 * S, 1 * S), Hd(-18 * S, -5 * S), Hd(-8 * S, -6 * S)], 'hair', 'hd');
  cap(Hd(-10.5 * S, 3.2 * S), Hd(10.2 * S, 4.6 * S), 2.4, 2.2, 'gold', 'hd');
  const k0 = Hd(-10.5 * S, 3.2 * S);
  cap(k0, add(k0, V(-11 * S, 4 * S + sw)), 2.2, 1.6, 'gold', 'hd');
  cap(k0, add(k0, V(-14 * S, 10 * S + sw * 1.3)), 2.0, 1.4, 'gold', 'hd');
  // front arm: shoulder of the vest, bare upper arm, wrapped forearm, stone-dust fist
  circ(J.sh, 7.2, 'vest', 'aF');
  cap(J.sh, J.eF, 6, 5.5, 'skin', 'aF'); cap(J.eF, J.hF, 5.6, 6.6, 'wrap', 'aF'); circ(J.hF, 7.6, 'stone', 'aF');
  void u;
  return P;
}

function bossParts(J, S, o) {
  const { T, Hd } = frames(J), P = [], sw = o.sway || 0;
  const cap = (a, b, r0, r1, m, g, back) => P.push({ k: 'cap', a, b, r0: r0 * S, r1: r1 * S, m, g, back });
  const circ = (c, r, m, g, back) => P.push({ k: 'circ', c, r: r * S, m, g, back });
  const poly = (pts, m, g, axis, hw, back) => P.push({ k: 'poly', pts, m, g, axis, hw: hw && hw.map((w) => w * S), back });
  const ankle = (fp) => V(fp.x - 1 * S, fp.y - 5 * S), toe = (fp) => V(fp.x + 10 * S, fp.y - 3 * S);
  // back arm: rolled coat sleeve, bare forearm, stone-grey work glove
  cap(J.sh, J.eB, 7.4, 6.6, 'coat', 'aB', 1); cap(J.eB, J.hB, 6.2, 6.4, 'skin', 'aB', 1); circ(J.hB, 7.8, 'glove', 'aB', 1);
  // back leg
  cap(J.hip, J.kB, 9.5, 8, 'pants', 'lB', 1); cap(J.kB, ankle(J.fB), 8, 6.5, 'pants', 'lB', 1);
  cap(ankle(J.fB), toe(J.fB), 5.2, 4, 'boot', 'lB', 1);
  circ(T(J.hip, 0, 3 * S), 13, 'pants', 'body');
  cap(J.hip, J.kF, 9.5, 8, 'pants', 'lF'); cap(J.kF, ankle(J.fF), 8, 6.5, 'pants', 'lF');
  cap(ankle(J.fF), toe(J.fF), 5.2, 4, 'boot', 'lF');
  // barrel torso in a rust work coat, belly, leather apron, rope belt
  poly([T(J.hip, -14 * S, 2 * S), T(J.hip, 13 * S, 2 * S), T(J.chest, 15 * S, -4 * S), T(J.chest, 8 * S, 6 * S),
    T(J.chest, -9 * S, 7 * S), T(J.chest, -16 * S, -2 * S)], 'coat', 'body', [J.hip, J.chest], [14, 16]);
  circ(T(J.hip, 7 * S, 17 * S), 14, 'coat', 'body');
  poly([T(J.chest, 9 * S, -6 * S), T(J.chest, 16 * S, -8 * S), T(J.hip, 21 * S, 6 * S), T(J.hip, 20 * S, -16 * S),
    T(J.hip, 4 * S, -18 * S), T(J.hip, 2 * S, 4 * S)], 'apron', 'body', [T(J.hip, 0, -16 * S), J.chest], [10, 8]);
  cap(T(J.hip, -14 * S, 6 * S), T(J.hip, 20 * S, 7 * S), 2.8, 2.8, 'rope', 'body');
  const knot = T(J.hip, -13 * S, 6 * S);
  cap(knot, add(knot, V(-3 * S + sw * 0.4, 12 * S)), 2.2, 1.8, 'rope', 'body');
  // head: bald, white beard + bushy brow, back fringe
  cap(T(J.chest, 2 * S, 2 * S), J.head, 6.8, 6, 'skin', 'hd');
  circ(J.head, 11, 'skin', 'hd');
  poly([Hd(-11.2 * S, 1 * S), Hd(-6 * S, -2 * S), Hd(-5 * S, -8 * S), Hd(-10 * S, -7 * S)], 'beard', 'hd');
  poly([Hd(10.6 * S, -0.5 * S), Hd(8 * S, -19 * S), Hd(3 * S, -23 * S), Hd(1 * S, -14 * S), Hd(-5 * S, -6 * S), Hd(-1 * S, -1 * S)],
    'beard', 'hd', [Hd(2 * S, 0), Hd(5 * S, -20 * S)], [7, 4]);
  cap(Hd(2 * S, 4.6 * S), Hd(11.4 * S, 3.6 * S), 2.4, 2.0, 'beard', 'hd');
  // front arm
  circ(J.sh, 8.4, 'coat', 'aF');
  cap(J.sh, J.eF, 7.4, 6.6, 'coat', 'aF'); cap(J.eF, J.hF, 6.2, 6.6, 'skin', 'aF'); circ(J.hF, 8.6, 'glove', 'aF');
  return P;
}

// Face marks every style draws its own way (local coords).
export function faceOf(J, S, who) {
  const { Hd } = frames(J);
  return who === 'hero'
    ? { eye: Hd(6.4 * S, 1.2 * S), brow: [Hd(3 * S, 4.6 * S), Hd(9 * S, 4.2 * S)], mouth: Hd(8.6 * S, -5.4 * S) }
    : { eye: Hd(6.6 * S, 1.0 * S), brow: null, mouth: null };
}

// ---------- the demo timeline ----------
// 4.4 s loop: idle → 巡者 崩岩 hits 岩伯 (hitstop, flash, shake, spark) → recover →
// 岩伯 直拳 with the game's glow tell → 巡者 guards (block spark) → idle.
export const LOOP = 4.4;
const ease = { lin: (t) => t, out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t, io: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)) };
const P = POSES, M = MOVE_POSES;
const HERO_KEYS = [
  [0, P.idle], [1.0, P.idle], [1.3, M.heavy.wind, 'out'], [1.38, M.heavy.strike, 'in'], [1.8, M.heavy.strike],
  [2.3, P.idle, 'io'], [2.62, P.idle], [2.72, P.guard, 'out'], [3.02, P.guard], [3.07, P.blockstun, 'out'], [3.3, P.guard, 'io'],
  [3.55, P.guard], [3.85, P.idle, 'io'], [LOOP, P.idle],
];
const BOSS_KEYS = [
  [0, P.idle], [1.38, P.idle], [1.42, P.hit, 'out'], [1.8, P.hit], [2.2, P.idle, 'io'], [2.6, P.idle],
  [2.92, M.punch.wind, 'out'], [3.02, M.punch.strike, 'in'], [3.38, M.punch.strike], [3.85, P.idle, 'io'], [LOOP, P.idle],
];
function track(keys, t) {
  for (let i = 1; i < keys.length; i++) {
    const [t1, p1, e] = keys[i], [t0, p0] = keys[i - 1];
    if (t <= t1) return lerpPose(p0, p1, (ease[e || 'lin'])(Math.min(1, (t - t0) / (t1 - t0 || 1))));
  }
  return keys[keys.length - 1][1].slice();
}
const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

// spacing: the hammer fist lands on 岩伯's chest; his punch reaches 巡者's guard after a short step
const HERO_X = 396, HERO_STEP = 18;
const reachHeavy = solveFigure(M.heavy.strike, 1).hF.x;
const BOSS_X = HERO_X + HERO_STEP + reachHeavy + 16 * 1.15;
const reachPunch = solveFigure(M.punch.strike, 1.15).hF.x;
const guardHand = solveFigure(P.guard, 1).hF.x;
const BOSS_STEP = Math.max(0, BOSS_X - reachPunch - (HERO_X + guardHand + 4));
export const IMPACTS = [{ t: 1.38, kind: 'hit', amp: 6 }, { t: 3.02, kind: 'block', amp: 3 }];

function breathe(p, t, ph) {
  const b = Math.sin((t / 2.4) * Math.PI * 2 + ph);
  p[10] += b * 1.3; p[0] += b * 0.015; p[2] += b * 0.04; p[4] += b * 0.03;
  return p;
}

// Everything a renderer needs for loop time t (seconds, any value).
export function sample(tAbs) {
  const t = ((tAbs % LOOP) + LOOP) % LOOP;
  const hp = breathe(track(HERO_KEYS, t), tAbs, 0), bp = breathe(track(BOSS_KEYS, t), tAbs, 1.7);
  const heroX = HERO_X + HERO_STEP * (ramp(t, 1.02, 1.36) - ramp(t, 1.85, 2.4))
    - 5 * (ramp(t, 3.02, 3.08) - ramp(t, 3.15, 3.6));
  const kb = 14 * (ease.out(ramp(t, 1.38, 1.56)) - ease.io(ramp(t, 1.8, 2.5)));
  const bossX = BOSS_X + kb - BOSS_STEP * (ease.out(ramp(t, 2.62, 2.96)) - ease.io(ramp(t, 3.4, 3.95)));
  const hero = { who: 'hero', x: heroX, facing: 1, pose: hp, flash: 0, glow: 0, sway: Math.sin(tAbs * 6) * 2 - ramp(t, 1.2, 1.4) * 3 };
  const boss = {
    who: 'boss', x: bossX, facing: -1, pose: bp, flash: t >= 1.38 && t < 1.43 ? 1 : 0,
    glow: t > 2.62 && t < 3.02 ? 0.55 + 0.45 * Math.sin((t - 2.62) * 26) : 0, sway: Math.sin(tAbs * 5) * 1.5,
  };
  for (const f of [hero, boss]) {
    const C = CHARS[f.who];
    f.S = C.S; f.J = solveFigure(f.pose, C.S); f.prims = C.parts(f.J, C.S, f); f.face = faceOf(f.J, C.S, f.who);
    f.world = (p) => ({ x: f.x + p.x * f.facing, y: GROUND + p.y });       // local → stage coords (before VIEW.ox)
  }
  // sparks + shake (real time since the impact; ~2 frames of hitstop are baked into the held keys)
  const sparks = [];
  let shake = 0;
  for (const im of IMPACTS) {
    const age = t - im.t;
    if (age < 0 || age > 0.42) continue;
    const at = im.kind === 'hit' ? hero.world(hero.J.hF)
      : (() => { const a = hero.world(hero.J.hF), b = boss.world(boss.J.hF); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; })();
    sparks.push({ kind: im.kind, age, x: at.x, y: at.y, dir: im.kind === 'hit' ? 1 : -1 });
    shake += im.amp * Math.exp(-age / 0.05) * (Math.floor(age * 60) % 2 ? -1 : 1);
  }
  return { t, tAbs, fighters: [hero, boss], sparks, shake };
}
