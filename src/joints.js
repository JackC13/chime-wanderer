// The shared skeleton: a pose (src/poses.js) solved into joint positions, in fighter-local space (facing right, origin at
// the feet). Allocation-free: callers reuse one joint set per fighter.
const JOINT_KEYS = ['chest', 'head', 'sh', 'eF', 'hF', 'eB', 'hB', 'kF', 'fF', 'kB', 'fB'];
export function newJoints() {
  const J = { headR: 0, ha: 0, hip: { x: 0, y: 0 } };
  for (let i = 0; i < JOINT_KEYS.length; i++) J[JOINT_KEYS[i]] = { x: 0, y: 0 };
  return J;
}

function ikInto(hip, tx, ty, l1, l2, knee, foot) {
  let dx = tx - hip.x, dy = ty - hip.y, d = Math.hypot(dx, dy) || 0.001;
  const max = l1 + l2 - 0.01;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = hip.x + dx * a / d, my = hip.y + dy * a / d;
  knee.x = mx + (dy / d) * h; knee.y = my - (dx / d) * h;           // knee points forward (+x)
  foot.x = hip.x + dx; foot.y = hip.y + dy;
}

function armInto(sh, s, e, L1, L2, el, hand) {
  el.x = sh.x + Math.sin(s) * L1; el.y = sh.y + Math.cos(s) * L1;
  hand.x = el.x + Math.sin(s + e) * L2; hand.y = el.y + Math.cos(s + e) * L2;
}

export function solveInto(pose, S, J) {
  const hip = J.hip, lean = pose[0], ha = lean + pose[1];
  hip.x = 0; hip.y = -pose[10] * S;
  J.chest.x = hip.x + Math.sin(lean) * 44 * S; J.chest.y = hip.y - Math.cos(lean) * 44 * S;
  J.head.x = J.chest.x + Math.sin(ha) * 17 * S; J.head.y = J.chest.y - Math.cos(ha) * 17 * S;
  J.sh.x = J.chest.x; J.sh.y = J.chest.y + 3 * S;
  armInto(J.sh, pose[2], pose[3], 25 * S, 25 * S, J.eF, J.hF);
  armInto(J.sh, pose[4], pose[5], 25 * S, 25 * S, J.eB, J.hB);
  ikInto(hip, pose[6] * S, -pose[7] * S, 30 * S, 31 * S, J.kF, J.fF);
  ikInto(hip, pose[8] * S, -pose[9] * S, 30 * S, 31 * S, J.kB, J.fB);
  J.headR = 11 * S; J.ha = ha;
  const rot = pose[11]; J.rot = rot;
  if (rot) {
    const c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i < JOINT_KEYS.length; i++) {
      const p = J[JOINT_KEYS[i]], x = p.x - hip.x, y = p.y - hip.y;
      p.x = hip.x + x * c - y * s; p.y = hip.y + x * s + y * c;
    }
    J.ha += rot;
  }
  return J;
}
