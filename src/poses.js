// Key poses for the stick figure + per-state pose selection.
//
// A pose is a flat array (easy to interpolate), all in local space facing right:
//   0 lean   torso angle from vertical (+ = forward)
//   1 head   extra head tilt
//   2,3 front arm: shoulder angle (0 = straight down, +π/2 = forward), elbow bend
//   4,5 back arm
//   6,7 front foot target (x forward, y lift above ground)  → legs are solved with 2-bone IK
//   8,9 back foot target
//   10 hipH  hip height above the feet origin
//   11 rot   whole-body rotation around the hip (knockdown, roll)
import { CONFIG as C } from './config.js';

export const N = 12;

function mk(o) {
  return [
    o.lean ?? 0, o.head ?? 0,
    ...(o.aF ?? [0.85, 1.75]), ...(o.aB ?? [0.45, 2.0]),
    ...(o.fF ?? [14, 0]), ...(o.fB ?? [-22, 0]),
    o.hipH ?? 55, o.rot ?? 0,
  ];
}

export function lerpPose(a, b, t, out = new Array(N)) {
  for (let i = 0; i < N; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  return out;
}

const clamp01 = (t) => Math.max(0, Math.min(1, t));
const easeIn = (t) => t * t;
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

export const POSES = {
  idle:      mk({ lean: 0.12 }),
  guard:     mk({ lean: 0.02, head: 0.2, aF: [1.3, 1.75], aB: [1.05, 1.95], fF: [14, 0], fB: [-24, 0], hipH: 54 }),
  crouch:    mk({ lean: 0.55, head: -0.35, aF: [1.2, 1.6], aB: [0.9, 1.9], fF: [18, 0], fB: [-28, 0], hipH: 34 }),
  crouchGuard: mk({ lean: 0.45, head: -0.2, aF: [1.6, 1.6], aB: [1.4, 1.8], fF: [18, 0], fB: [-28, 0], hipH: 34 }),
  air:       mk({ lean: 0.1, aF: [1.2, 1.2], aB: [0.3, 1.6], fF: [14, 16], fB: [-10, 10], hipH: 54 }),
  land:      mk({ lean: 0.25, aF: [1.0, 1.5], aB: [0.5, 1.8], fF: [16, 0], fB: [-24, 0], hipH: 46 }),
  hit:       mk({ lean: -0.35, head: -0.35, aF: [0.5, 0.5], aB: [-0.3, 0.6], fF: [16, 0], fB: [-26, 0], hipH: 52 }),
  blockstun: mk({ lean: -0.12, head: 0.1, aF: [1.3, 1.75], aB: [1.05, 1.95], fF: [12, 0], fB: [-26, 0], hipH: 52 }),
  stagger:   mk({ lean: -0.3, head: -0.25, aF: [0.2, 0.4], aB: [-0.25, 0.4], fF: [18, 0], fB: [-26, 0], hipH: 50 }),
  exhausted: mk({ lean: 0.75, head: 0.3, aF: [0.35, 0.2], aB: [0.25, 0.2], fF: [16, 0], fB: [-20, 0], hipH: 44 }),
  down:      mk({ lean: 0, head: 0.1, aF: [2.6, 0.3], aB: [2.9, 0.3], fF: [6, -50], fB: [-6, -48], hipH: 10, rot: -Math.PI / 2 }),
  win:       mk({ lean: -0.05, head: -0.2, aF: [3.0, 0.1], aB: [0.4, 1.0], hipH: 56 }),
  backstep:  mk({ lean: -0.3, head: 0.15, aF: [1.1, 1.4], aB: [0.2, 1.2], fF: [30, 0], fB: [-30, 2], hipH: 44 }),
  dodge:     mk({ lean: 0.9, head: 0.4, aF: [1.4, 2.2], aB: [1.2, 2.2], fF: [10, 2], fB: [-8, 4], hipH: 30 }),
};

// wind = anticipation pose (end of startup ramps from it), strike = key pose held through active frames.
export const MOVE_POSES = {
  jab: {
    wind:   mk({ lean: 0.15, aF: [0.9, 2.0] }),
    strike: mk({ lean: 0.28, aF: [1.57, 0], aB: [0.35, 2.1], fF: [22, 0], fB: [-22, 0], hipH: 54 }),
  },
  jab2: {
    wind:   mk({ lean: 0.2, aB: [0.7, 2.1] }),
    strike: mk({ lean: 0.38, aB: [1.6, 0], aF: [0.6, 1.9], fF: [26, 0], fB: [-26, 0], hipH: 52 }),
  },
  heavy: { // 崩岩: two-fisted overhead hammer
    wind:   mk({ lean: -0.25, head: -0.2, aF: [3.5, 0.4], aB: [3.3, 0.5], fF: [12, 0], fB: [-26, 0], hipH: 58 }),
    strike: mk({ lean: 0.7, head: 0.2, aF: [1.25, 0.25], aB: [1.1, 0.3], fF: [34, 0], fB: [-30, 0], hipH: 42 }),
  },
  special: { // 震地: leap-and-pound the planks
    wind:   mk({ lean: -0.1, aF: [3.3, 0.2], aB: [2.6, 0.6], fF: [12, 8], fB: [-18, 4], hipH: 62 }),
    strike: mk({ lean: 0.95, head: 0.3, aF: [0.55, 0.05], aB: [0.2, 0.8], fF: [24, 0], fB: [-30, 0], hipH: 30 }),
  },
  counter: { // 回砸: one-arm smash after a perfect guard
    wind:   mk({ lean: -0.15, aF: [3.4, 0.3], aB: [0.6, 1.8], hipH: 56 }),
    strike: mk({ lean: 0.55, aF: [1.3, 0.15], aB: [0.3, 1.6], fF: [28, 0], fB: [-26, 0], hipH: 48 }),
  },
  dive: { // 落岩: knees tucked, then both fists driven down-forward like a dropped rock
    wind:   mk({ lean: -0.15, head: -0.1, aF: [3.2, 0.5], aB: [2.9, 0.6], fF: [16, 22], fB: [-8, 16], hipH: 54 }),
    strike: mk({ lean: 0.6, head: 0.25, aF: [1.0, 0.15], aB: [0.8, 0.3], fF: [20, 26], fB: [-6, 18], hipH: 52 }),
  },
  punch: { // 岩伯 直拳: leans forward as the tell
    wind:   mk({ lean: 0.32, head: 0.1, aF: [0.6, 2.3], aB: [0.6, 2.0], fF: [16, 0], fB: [-24, 0], hipH: 55 }),
    strike: mk({ lean: 0.3, aF: [1.57, 0.02], aB: [0.4, 2.0], fF: [26, 0], fB: [-26, 0], hipH: 56 }),
  },
  thrust: { // 羽 燈桿突刺 / 回身刺: draw the wick-pole back, then a long lunge
    wind:   mk({ lean: -0.18, head: 0.1, aF: [0.75, 2.1], aB: [2.2, 0.9], fF: [18, 0], fB: [-30, 0], hipH: 50 }),
    strike: mk({ lean: 0.5, head: -0.25, aF: [1.6, 0.0], aB: [-0.5, 0.7], fF: [44, 0], fB: [-36, 0], hipH: 42 }),
  },
  draw: { // 鳴 輕弦 / 連弦: bow arm straight out, string hand drawn back to the cheek, then released
    wind:   mk({ lean: -0.05, head: 0.05, aF: [1.62, 0.05], aB: [-1.8, 3.3], fF: [20, 0], fB: [-26, 0], hipH: 54 }),
    strike: mk({ lean: 0.02, aF: [1.6, 0.0], aB: [-1.0, 0.5], fF: [22, 0], fB: [-28, 0], hipH: 53 }),
  },
  throw: { // 瓊英 飛石 / 連珠石: stone cocked behind the ear, then an overhand whip (same timing as the old 'draw')
    wind:   mk({ lean: -0.2, head: 0.05, aF: [3.6, 1.3], aB: [1.3, 0.3], fF: [16, 0], fB: [-28, 0], hipH: 54 }),
    strike: mk({ lean: 0.32, head: -0.05, aF: [1.35, 0.1], aB: [-0.6, 0.9], fF: [26, 0], fB: [-26, 0], hipH: 50 }),
  },
  toss: { // 鳴 繫鈴: underhand lob with the string hand
    wind:   mk({ lean: 0.15, aF: [1.1, 1.2], aB: [-0.9, 0.5], fF: [18, 0], fB: [-28, 0], hipH: 50 }),
    strike: mk({ lean: -0.12, head: -0.15, aF: [0.9, 1.3], aB: [2.4, 0.2], fF: [24, 0], fB: [-24, 0], hipH: 55 }),
  },
  // ---- 柴刀 (blade move set; the blade lies along the front forearm, so aF steers the edge) ----
  slash: { // 斜劈: hatchet cocked over the shoulder, then a diagonal chop down-forward
    wind:   mk({ lean: -0.12, head: -0.1, aF: [3.3, 0.7], aB: [0.9, 1.6], fF: [14, 0], fB: [-24, 0], hipH: 55 }),
    strike: mk({ lean: 0.38, head: 0.15, aF: [1.05, 0.1], aB: [0.2, 1.9], fF: [26, 0], fB: [-24, 0], hipH: 50 }),
  },
  spin: { // 迴旋砍: wound back across the body, then a flat sweep at chest height
    wind:   mk({ lean: 0.25, head: 0.1, aF: [0.2, 2.4], aB: [1.4, 1.2], fF: [16, 0], fB: [-28, 0], hipH: 50 }),
    strike: mk({ lean: 0.3, aF: [1.75, 0.05], aB: [-0.4, 0.9], fF: [30, 0], fB: [-26, 0], hipH: 50 }),
  },
  cleave: { // 掄劈: both hands raise the hatchet high, then a full overhead chop
    wind:   mk({ lean: -0.3, head: -0.25, aF: [3.5, 0.5], aB: [3.2, 0.6], fF: [12, 0], fB: [-26, 0], hipH: 58 }),
    strike: mk({ lean: 0.7, head: 0.2, aF: [1.15, 0.15], aB: [1.0, 0.35], fF: [36, 0], fB: [-30, 0], hipH: 42 }),
  },
  chopGround: { // 劈地: hop, then bury the edge in the planks — the crack runs forward along the ground
    wind:   mk({ lean: -0.15, aF: [3.4, 0.4], aB: [2.4, 0.8], fF: [12, 8], fB: [-18, 4], hipH: 62 }),
    strike: mk({ lean: 1.0, head: 0.35, aF: [0.75, 0.05], aB: [0.3, 1.0], fF: [26, 0], fB: [-30, 0], hipH: 30 }),
  },
  recut: { // 反劈: after a perfect guard the low blade whips up and through (rising cut)
    wind:   mk({ lean: 0.35, aF: [0.3, 0.5], aB: [1.2, 1.6], fF: [18, 0], fB: [-26, 0], hipH: 46 }),
    strike: mk({ lean: -0.12, head: -0.15, aF: [2.55, 0.15], aB: [0.6, 1.6], fF: [28, 0], fB: [-26, 0], hipH: 56 }),
  },
  // ---- 木棍 (staff move set). Both hands on the shaft. The shaft is cocked at the wrist (src/doll.js weaponRot,
  // tip up), so the weapon angle = aF[0] + aF[1] + 0.5 (0 down, π/2 forward, π up); src/doll.js solves the back
  // arm onto the shaft every frame, so aB is ignored while a two-handed weapon is held.
  poke: { // 戳: shaft drawn back along the hip, then a straight lunge-thrust at chest height
    wind:   mk({ lean: -0.05, head: 0.05, aF: [0.45, 0.45], fF: [16, 0], fB: [-26, 0], hipH: 53 }),
    strike: mk({ lean: 0.34, head: -0.1, aF: [1.32, -0.02], fF: [38, 0], fB: [-32, 0], hipH: 46 }),
  },
  staffSweep: { // 橫掃: tip trailing low behind, then a skimming sweep along the floor out in front
    wind:   mk({ lean: 0.15, head: 0.1, aF: [-0.7, -0.15], fF: [18, 0], fB: [-30, 0], hipH: 46 }),
    strike: mk({ lean: 0.5, head: 0.2, aF: [0.78, -0.05], fF: [40, 0], fB: [-30, 0], hipH: 36 }),
  },
  overhead: { // 劈棍: staff whirled up over the head, then brought straight down in front
    wind:   mk({ lean: -0.28, head: -0.25, aF: [3.0, 0.3], fF: [12, 0], fB: [-26, 0], hipH: 58 }),
    strike: mk({ lean: 0.62, head: 0.2, aF: [0.85, -0.1], fF: [38, 0], fB: [-32, 0], hipH: 42 }),
  },
  vault: { // 撐地躍: plant the tip ahead (wind), swing over the pole with knees up (mid), strike down on landing (strike)
    wind:   mk({ lean: 0.42, head: -0.1, aF: [0.25, -0.1], fF: [22, 0], fB: [-26, 0], hipH: 40 }),
    mid:    mk({ lean: -0.3, head: 0.2, aF: [-0.45, -0.15], fF: [26, 34], fB: [8, 28], hipH: 54 }),
    strike: mk({ lean: 0.55, head: 0.25, aF: [0.65, -0.05], fF: [22, 16], fB: [-14, 10], hipH: 52 }),
  },
  flick: { // 挑棍: after a perfect guard the low tip snaps up under the chin
    wind:   mk({ lean: 0.38, aF: [0.45, -0.05], fF: [20, 0], fB: [-28, 0], hipH: 44 }),
    strike: mk({ lean: -0.18, head: -0.2, aF: [1.95, 0.1], fF: [30, 0], fB: [-26, 0], hipH: 56 }),
  },
  // ---- 朴刀 (polearm move set; two-handed like the staff, blade at the far end; weapon angle = aF sum + 0.45) ----
  drag: { // 拖刀: blade dragged low behind the step, then hauled up and through in a rising arc
    wind:   mk({ lean: 0.3, head: 0.1, aF: [-0.85, -0.15], fF: [26, 0], fB: [-24, 0], hipH: 48 }),
    strike: mk({ lean: 0.36, head: -0.05, aF: [1.3, 0.05], fF: [36, 0], fB: [-32, 0], hipH: 47 }),
  },
  turnCut: { // 迴身斬: body wound away with the blade high behind, then a full turn into a wide flat cut
    wind:   mk({ lean: -0.42, head: 0.3, aF: [3.1, 0.45], fF: [10, 0], fB: [-30, 0], hipH: 52 }),
    strike: mk({ lean: 0.44, head: 0.1, aF: [1.15, 0.0], fF: [40, 0], fB: [-30, 0], hipH: 45 }),
  },
  bigCleave: { // 掄劈: the 朴刀 hauled all the way up and back over the head, then a crushing full-body chop
    wind:   mk({ lean: -0.38, head: -0.3, aF: [3.35, 0.3], fF: [10, 0], fB: [-28, 0], hipH: 58 }),
    strike: mk({ lean: 0.8, head: 0.3, aF: [0.75, -0.08], fF: [42, 0], fB: [-34, 0], hipH: 36 }),
  },
  whirl: { // 旋風斬: blade swung flat round the body; during the active frames strike ↔ spin alternate per hit
    wind:   mk({ lean: 0.15, head: 0.1, aF: [-0.55, -0.15], fF: [20, 0], fB: [-26, 0], hipH: 46 }),
    strike: mk({ lean: 0.3, aF: [1.15, 0.0], fF: [30, 0], fB: [-24, 0], hipH: 46 }),
    spin:   mk({ lean: -0.15, head: 0.25, aF: [-1.45, -0.15], fF: [-6, 4], fB: [-20, 0], hipH: 48 }),
  },
  intercept: { // 截刀: blade upright in front (it took the blow), then a short chopping cut-through
    wind:   mk({ lean: 0.05, head: -0.1, aF: [0.9, 1.65], fF: [16, 0], fB: [-26, 0], hipH: 52 }),
    strike: mk({ lean: 0.5, head: 0.2, aF: [1.1, -0.05], fF: [36, 0], fB: [-30, 0], hipH: 44 }),
  },
  sweep: { // 岩伯 掃腿
    wind:   mk({ lean: 0.3, aF: [1.3, 1.6], aB: [0.8, 1.8], fF: [16, 0], fB: [-28, 0], hipH: 40 }),
    strike: mk({ lean: -0.25, head: 0.1, aF: [0.6, 1.0], aB: [-0.6, 0.8], fF: [62, 3], fB: [-14, 0], hipH: 30 }),
  },
};

function attackPose(f) {
  const m = f.move, mp = MOVE_POSES[m.pose], idle = POSES.idle;
  const st = (m.tell || 0) + m.startup, fr = f.mf;
  if (m.vault) {                                                     // 撐地躍: plant → over the pole → strike down
    const at = m.vault.at;
    if (fr <= at) return lerpPose(idle, mp.wind, easeOut(fr / at));
    if (fr <= st) return lerpPose(mp.wind, mp.mid, easeOut(clamp01((fr - at) / ((st - at) * 0.7))));
    return lerpPose(mp.mid, mp.strike, easeIn(clamp01((fr - st) / 6)));
  }
  if (m.multi && mp.spin && fr > st && fr <= st + m.active) {        // 旋風斬: strike ↔ spin once per hit
    const k = ((fr - st - 1) % m.multi) / m.multi;
    return lerpPose(mp.strike, mp.spin, Math.sin(k * Math.PI));
  }
  if (fr <= st) {
    const u = fr / st;
    if (u < 0.7) return lerpPose(idle, mp.wind, easeOut(u / 0.7));
    return lerpPose(mp.wind, mp.strike, easeIn((u - 0.7) / 0.3));   // snap into the hit
  }
  if (m.shots && fr <= st + m.active) {                             // 連弦: re-draw the string between shots
    const k = fr - st - 1, i = m.shots.findIndex((o, j) => k >= o && (j === m.shots.length - 1 || k < m.shots[j + 1]));
    const next = m.shots[i + 1];
    if (next !== undefined) return lerpPose(mp.strike, mp.wind, easeOut(clamp01((k - m.shots[i]) / (next - m.shots[i] - 2))));
  }
  if (fr <= st + m.active || m.air) return mp.strike.slice();   // 落岩 holds the strike until it lands
  const u = (fr - st - m.active) / m.recovery;
  if (u < 0.25) return mp.strike.slice();                            // hold the extreme a moment
  return lerpPose(mp.strike, idle, easeInOut((u - 0.25) / 0.75));
}

const TAU = Math.PI * 2;

export function targetPose(f) {
  const P = POSES;
  switch (f.state) {
    case 'idle': {
      const p = P.idle.slice(), b = Math.sin(f.age * TAU / 144);     // 2.4 s breathing
      p[10] += b * 1.5; p[0] += b * 0.02; p[2] += b * 0.04;
      return p;
    }
    case 'walk': {
      const p = P.idle.slice(), ph = f.walkPhase, s = Math.sin(ph);
      p[6] = 14 + s * 13; p[7] = Math.max(0, Math.cos(ph)) * 7;
      p[8] = -22 - s * 13; p[9] = Math.max(0, -Math.cos(ph)) * 7;
      p[10] = 55 - Math.abs(Math.cos(ph)) * 2;
      p[2] += s * 0.15; p[4] -= s * 0.15;
      return p;
    }
    case 'guard': return (f.ctrl.down ? P.crouchGuard : P.guard).slice();
    case 'crouch': return P.crouch.slice();
    case 'air': return P.air.slice();
    case 'land': return P.land.slice();
    case 'attack': return attackPose(f);
    case 'hitstun': return P.hit.slice();
    case 'blockstun': return P.blockstun.slice();
    case 'stagger': { const p = P.stagger.slice(); p[0] += Math.sin(f.t * 0.6) * 0.08; return p; }
    case 'exhausted': { const p = P.exhausted.slice(); p[10] += Math.sin(f.t * 0.5) * 2; return p; }
    case 'knockdown': case 'ko': return P.down.slice();
    case 'getup': return lerpPose(P.down, P.crouch, easeInOut(clamp01(f.t / C.hitstun.getup)));
    case 'win': { const p = P.win.slice(); p[2] += Math.sin(f.t * 0.12) * 0.15; return p; }
    case 'dodge': {
      if (f.def.dodge?.style === 'step') {
        const p = P.backstep.slice(), k = Math.sin(clamp01(f.t / C.dodge.frames) * Math.PI);
        p[10] -= k * 6; p[0] -= k * 0.15;
        return p;
      }
      const p = P.dodge.slice(), prog = clamp01((f.t / C.dodge.frames) * 1.3);
      p[11] = (f.dodgeDir === f.facing ? 1 : -1) * TAU * easeInOut(prog);
      return p;
    }
    default: return P.idle.slice();
  }
}

// How fast the displayed pose chases the target (1 = snap).
export function poseBlend(f) {
  switch (f.state) {
    case 'attack': case 'dodge': return 1;
    case 'hitstun': return f.t <= 1 ? 1 : 0.5;
    case 'knockdown': case 'ko': return 0.3;
    case 'walk': return 0.5;
    default: return 0.4;
  }
}
