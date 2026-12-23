// The old cut (before the 燈影 re-cut), kept only for the style boards in styles/. The game does not load this file.
// (C) 平塗卡通 figure renderer — flat cel shading on the shared skeleton (src/poses.js + solveInto).
// Every body part is a capsule / circle / polygon in fighter-local space (facing right, origin at the
// feet). Each part gets: a bold dark outline (drawn per body group, so there are no seams inside a group),
// one flat base colour and ONE hard shadow tone on the side away from the light.
//
// Mobile budget: nothing in here allocates per frame. Joints, the primitive buffer and the frame vectors
// are preallocated module state; shading uses shrunken/offset shapes instead of clip() except on polygons.
const TAU = Math.PI * 2;

// ---------- joints (allocation-free solve; same maths as the old solveFigure) ----------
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

// ---------- materials: [base, shadow] for front parts, [base, shadow] one step darker for parts behind the body ----------
const mat = (lit, shade, backLit, backShade, hi) => ({ lit, shade, backLit: backLit || shade, backShade: backShade || shade, hi: hi || null });

// 巡者 — 礪岩流 traveller from 潮腳. Tide-teal sleeveless vest over a cream wrap shirt, saffron sash with
// the small bronze bell from the silent home tower knotted at the back, whetstone knuckle guards and a
// rope-tied whetstone slab on the lead shoulder, navy trousers bound at the shin, indigo hair, gold tide-band.
const HERO = {
  outline: '#1a1226',
  skin:  mat('#f6c9a0', '#d39572', '#d39572', '#a86a55'),
  vest:  mat('#30b5a8', '#1d7f82', '#1d7f82', '#155a62'),
  shirt: mat('#f6edd4', '#cdbf9c'),
  sash:  mat('#f4c14c', '#c98a2a'),
  flap:  mat('#226c78', '#164a56', '#1c5a66', '#123c46'),
  pants: mat('#4b5ba3', '#2f3872', '#323c78', '#222852'),
  wrap:  mat('#efe4c8', '#c2b190', '#c2b190', '#91826a'),
  stone: mat('#aab1b8', '#717884', '#8a9099', '#555b66', '#e8eef2'),
  boot:  mat('#7c5439', '#523525', '#5c3d2a', '#3a261a'),
  hair:  mat('#40355a', '#28213c'),
  bronze: mat('#eaa94f', '#a86a26'),
  rope:  mat('#dcbb7c', '#a3804a'),
  parts: heroParts, face: heroFace,
};

// ① 石階匠・岩伯 — old stair-mason of 潮腳. Bald, broad white beard and brows, indigo sweat-band knotted
// behind, rust work coat with the sleeves rolled to cream cuffs, leather apron with a chisel in the pocket,
// rope belt with a wooden mallet hanging at the back, a quilted stone-carrier pad on the rear shoulder,
// leather knee pads, straw gaiters, heavy work gloves. Wide, low, barrel-bellied silhouette.
const GANPA = {
  outline: '#2a120a',
  skin:  mat('#eba97a', '#b9714c', '#b9714c', '#8c4f36', '#ffd9b8'),
  coat:  mat('#d2693a', '#98452a', '#a24c2e', '#6e2e1c'),
  cuff:  mat('#f1c99c', '#c49468', '#c49468', '#94704c'),
  apron: mat('#a97c4b', '#77532f'),
  beard: mat('#f7f2ea', '#cbc1b2'),
  band:  mat('#4c5f90', '#33416b'),
  pants: mat('#7e8471', '#565b4c', '#5e6352', '#3e4236'),
  knee:  mat('#a07a50', '#6e5236', '#86663f', '#57412a'),
  gaiter: mat('#dbc186', '#aa8d57', '#b39a66', '#7e6a40'),
  glove: mat('#b5a78b', '#7e725c', '#8c8068', '#5c5444', '#e2d8c2'),
  boot:  mat('#6c4731', '#462d20', '#4e3424', '#301e14'),
  rope:  mat('#e8d199', '#ae9362'),
  wood:  mat('#bb8b55', '#825a30', '#8f6a3e', '#5e4122'),
  iron:  mat('#a3acb6', '#66707c'),
  pad:   mat('#d8a84a', '#a6792b', '#b28a3c', '#7e5a22'),
  parts: ganpaParts, face: ganpaFace,
};

export const CEL = { hero: HERO, ganpa: GANPA };

// ---------- primitive buffer ----------
const K_CIRC = 0, K_CAP = 1, K_POLY = 2, MAXP = 64, MAXV = 8;
const PR = [];
for (let i = 0; i < MAXP; i++) PR.push({ k: 0, ax: 0, ay: 0, bx: 0, by: 0, r0: 0, r1: 0, m: null, g: 0, back: false, hi: false, n: 0, sz: 0, xs: new Float32Array(MAXV), ys: new Float32Array(MAXV) });
let np = 0, G = 0, BACK = false;

function circ(x, y, r, m, hi) { const q = PR[np++]; q.k = K_CIRC; q.ax = x; q.ay = y; q.r0 = r; q.m = m; q.g = G; q.back = BACK; q.hi = !!hi; }
function cap(ax, ay, bx, by, r0, r1, m) { const q = PR[np++]; q.k = K_CAP; q.ax = ax; q.ay = ay; q.bx = bx; q.by = by; q.r0 = r0; q.r1 = r1; q.m = m; q.g = G; q.back = BACK; q.hi = false; }
function capP(a, b, r0, r1, m) { cap(a.x, a.y, b.x, b.y, r0, r1, m); }
let PQ = null;
function polyBegin(m, sz) { const q = PQ = PR[np++]; q.k = K_POLY; q.n = 0; q.m = m; q.sz = sz; q.g = G; q.back = BACK; q.hi = false; }
function pv(x, y) { const q = PQ; q.xs[q.n] = x; q.ys[q.n] = y; q.n++; }

// frame vectors: torso up (U) / forward (N), head forward (F) / up (H); helpers write into _x/_y
let Ux = 0, Uy = -1, Nx = 1, Ny = 0, Fx = 1, Fy = 0, Hx = 0, Hy = -1, _x = 0, _y = 0;
function setFrame(J) {
  let dx = J.chest.x - J.hip.x, dy = J.chest.y - J.hip.y; const d = Math.hypot(dx, dy) || 1;
  Ux = dx / d; Uy = dy / d; Nx = -Uy; Ny = Ux;
  Fx = Math.cos(J.ha); Fy = Math.sin(J.ha); Hx = Math.sin(J.ha); Hy = -Math.cos(J.ha);
}
function T(b, fw, up) { _x = b.x + Nx * fw + Ux * up; _y = b.y + Ny * fw + Uy * up; }
let HEAD = null;
function Hd(fw, up) { _x = HEAD.x + Fx * fw + Hx * up; _y = HEAD.y + Fy * fw + Hy * up; }

// ---------- part sets ----------
function heroParts(J, S, sw) {
  const M = HERO, hip = J.hip; HEAD = J.head;
  // back arm
  G = 1; BACK = true;
  capP(J.sh, J.eB, 5.5 * S, 5 * S, M.skin); capP(J.eB, J.hB, 5.6 * S, 6.2 * S, M.wrap); circ(J.hB.x, J.hB.y, 6.8 * S, M.stone, true);
  // back leg
  G = 2; leg(J.kB, J.fB, S, M.pants, M.wrap, M.boot, 4, 9, 2);
  // back waist flap (sways)
  G = 3;
  polyBegin(M.flap, 6 * S);
  T(hip, -3 * S, 6 * S); pv(_x, _y); T(hip, -12 * S, 6 * S); pv(_x, _y);
  T(hip, -19 * S, -19 * S); pv(_x + sw * 0.8, _y); T(hip, -8 * S, -21 * S); pv(_x + sw * 0.6, _y);
  // hips + front leg
  G = 4; BACK = false;
  T(hip, 0, 3 * S); circ(_x, _y, 11.5 * S, M.pants);
  leg(J.kF, J.fF, S, M.pants, M.wrap, M.boot, 4, 9, 2);
  // torso: vest, open collar showing the wrap shirt, sash, back knot with the home bell charm
  G = 5;
  polyBegin(M.vest, 11 * S);
  T(hip, -10.5 * S, 4 * S); pv(_x, _y); T(hip, 10 * S, 4 * S); pv(_x, _y); T(J.chest, 12 * S, -2 * S); pv(_x, _y);
  T(J.chest, 6 * S, 5 * S); pv(_x, _y); T(J.chest, -7 * S, 6 * S); pv(_x, _y); T(J.chest, -12.5 * S, 0); pv(_x, _y);
  polyBegin(M.shirt, 4 * S);
  T(J.chest, 3 * S, 5.5 * S); pv(_x, _y); T(J.chest, 11.5 * S, -1 * S); pv(_x, _y); T(J.chest, 7 * S, -15 * S); pv(_x, _y);
  T(hip, -11 * S, 7 * S); const kx = _x, ky = _y; T(hip, 10.5 * S, 7 * S); cap(kx, ky, _x, _y, 3.6 * S, 3.6 * S, M.sash);
  const ex = kx - 7 * S + sw * 0.5, ey = ky + 13 * S;
  cap(kx, ky, ex, ey, 2.6 * S, 2.0 * S, M.sash);
  circ(ex, ey + 3.2 * S, 3.4 * S, M.bronze, true);
  // head: neck, swept-back indigo hair with a front tuft, gold tide-band with two tails
  G = 6;
  T(J.chest, 1 * S, 2 * S); cap(_x, _y, J.head.x, J.head.y, 4.8 * S, 4.5 * S, M.skin);
  circ(J.head.x, J.head.y, 11 * S, M.skin);
  Hd(-4.6 * S, 3.2 * S); circ(_x, _y, 9.8 * S, M.hair);
  polyBegin(M.hair, 5 * S);
  Hd(-6 * S, 9 * S); pv(_x, _y); Hd(-20 * S, 6 * S); pv(_x, _y); Hd(-11 * S, 1 * S); pv(_x, _y);
  Hd(-18 * S, -5 * S); pv(_x, _y); Hd(-8 * S, -6 * S); pv(_x, _y);
  polyBegin(M.hair, 3 * S);
  Hd(-4 * S, 10.5 * S); pv(_x, _y); Hd(7 * S, 12.5 * S); pv(_x, _y); Hd(6 * S, 8 * S); pv(_x, _y);
  Hd(-10.5 * S, 3.2 * S); const bx = _x, by = _y; Hd(10.2 * S, 4.6 * S); cap(bx, by, _x, _y, 2.5 * S, 2.3 * S, M.sash);
  cap(bx, by, bx - 11 * S, by + 4 * S + sw, 2.2 * S, 1.6 * S, M.sash);
  cap(bx, by, bx - 14 * S, by + 10 * S + sw * 1.3, 2.0 * S, 1.4 * S, M.sash);
  // front arm: bare upper arm, wrapped forearm, whetstone knuckles
  G = 7;
  capP(J.sh, J.eF, 6 * S, 5.5 * S, M.skin); capP(J.eF, J.hF, 5.6 * S, 6.6 * S, M.wrap); circ(J.hF.x, J.hF.y, 7.6 * S, M.stone, true);
  // whetstone shoulder slab, rope-tied
  G = 8;
  let ax = J.eF.x - J.sh.x, ay = J.eF.y - J.sh.y; const d = Math.hypot(ax, ay) || 1; ax /= d; ay /= d;
  const px = -ay, py = ax, sx = J.sh.x, sy = J.sh.y;
  polyBegin(M.stone, 6 * S);
  pv(sx - ax * 6 * S - px * 8 * S, sy - ay * 6 * S - py * 8 * S); pv(sx - ax * 7 * S + px * 7 * S, sy - ay * 7 * S + py * 7 * S);
  pv(sx + ax * 9 * S + px * 7.5 * S, sy + ay * 9 * S + py * 7.5 * S); pv(sx + ax * 11 * S - px * 6.5 * S, sy + ay * 11 * S - py * 6.5 * S);
  cap(sx + ax * 3 * S - px * 8.4 * S, sy + ay * 3 * S - py * 8.4 * S, sx + ax * 3 * S + px * 8.2 * S, sy + ay * 3 * S + py * 8.2 * S, 1.5 * S, 1.5 * S, M.rope);
}

// thigh, shin, shin binding, boot (hip = CUR_HIP).  aUp = ankle height, toeF = toe reach, toeUp = toe height
function leg(k, f, S, pants, bind, boot, aUp, toeF, toeUp) {
  capP(CUR_HIP, k, 9 * S, 7.5 * S, pants);
  const ax = f.x - 1 * S, ay = f.y - aUp * S;
  cap(k.x, k.y, ax, ay, 7.5 * S, 4.8 * S, pants);
  cap(k.x + (ax - k.x) * 0.5, k.y + (ay - k.y) * 0.5, ax, ay, 5.7 * S, 5.0 * S, bind);
  cap(ax, ay, f.x + toeF * S, f.y - toeUp * S, 4.6 * S, 3.4 * S, boot);
}
let CUR_HIP = null;

function heroFace(ctx, J, S, M) {
  HEAD = J.head;
  Hd(6.4 * S, 1.2 * S); eye(ctx, _x, _y, S, M.outline);
  ctx.strokeStyle = M.outline; ctx.lineWidth = 1.9 * S;
  Hd(3 * S, 4.9 * S); ctx.beginPath(); ctx.moveTo(_x, _y); Hd(9.4 * S, 4.4 * S); ctx.lineTo(_x, _y); ctx.stroke();
  ctx.strokeStyle = M.skin.backShade; ctx.lineWidth = 1.3 * S;
  Hd(6 * S, -5.4 * S); ctx.beginPath(); ctx.moveTo(_x, _y); Hd(9 * S, -5.2 * S); ctx.lineTo(_x, _y); ctx.stroke();
}

function ganpaParts(J, S, sw) {
  const M = GANPA, hip = J.hip; HEAD = J.head; CUR_HIP = hip;
  // back arm: rolled rust sleeve, cream cuff, bare forearm, work glove
  G = 1; BACK = true;
  capP(J.sh, J.eB, 7.6 * S, 6.8 * S, M.coat);
  cap(J.sh.x + (J.eB.x - J.sh.x) * 0.72, J.sh.y + (J.eB.y - J.sh.y) * 0.72, J.eB.x, J.eB.y, 7.8 * S, 7.4 * S, M.cuff);
  capP(J.eB, J.hB, 6.2 * S, 6.4 * S, M.skin); circ(J.hB.x, J.hB.y, 8 * S, M.glove, true);
  // back leg + knee pad
  G = 2; masonLeg(J.kB, J.fB, S, M);
  // mallet on the rope belt (back hip) and the stone-carrier pad behind the rear shoulder
  G = 3;
  T(hip, -15 * S, 6 * S); const mx = _x, my = _y, hx = mx - 5 * S + sw * 0.4, hy = my + 19 * S;
  cap(mx, my, hx, hy, 1.9 * S, 1.9 * S, M.wood);
  cap(hx - 7 * S, hy + 1 * S, hx + 5 * S, hy - 1 * S, 4.8 * S, 4.8 * S, M.wood);
  G = 4;
  T(J.chest, -10 * S, 1 * S); circ(_x, _y, 9.5 * S, M.pad);
  // hips + front leg
  G = 5; BACK = false;
  T(hip, 0, 3 * S); circ(_x, _y, 13 * S, M.pants);
  masonLeg(J.kF, J.fF, S, M);
  // barrel torso: coat, belly, leather apron + chisel, rope belt and its knot
  G = 6;
  polyBegin(M.coat, 13 * S);
  T(hip, -14 * S, 2 * S); pv(_x, _y); T(hip, 13 * S, 2 * S); pv(_x, _y); T(J.chest, 15 * S, -4 * S); pv(_x, _y);
  T(J.chest, 8 * S, 6 * S); pv(_x, _y); T(J.chest, -9 * S, 7 * S); pv(_x, _y); T(J.chest, -16 * S, -2 * S); pv(_x, _y);
  T(hip, 7 * S, 17 * S); circ(_x, _y, 14 * S, M.coat);
  polyBegin(M.apron, 9 * S);
  T(J.chest, 9 * S, -6 * S); pv(_x, _y); T(J.chest, 16 * S, -8 * S); pv(_x, _y); T(hip, 21 * S, 6 * S); pv(_x, _y);
  T(hip, 20 * S, -16 * S); pv(_x, _y); T(hip, 4 * S, -18 * S); pv(_x, _y); T(hip, 2 * S, 4 * S); pv(_x, _y);
  T(hip, 15 * S, -3 * S); const cx0 = _x, cy0 = _y; T(hip, 18 * S, 11 * S); cap(cx0, cy0, _x, _y, 1.7 * S, 1.5 * S, M.iron);
  T(hip, 12 * S, -1 * S); const px0 = _x, py0 = _y; T(hip, 21 * S, -1 * S); cap(px0, py0, _x, _y, 2.4 * S, 2.4 * S, M.apron);
  T(hip, -14 * S, 6 * S); const rx = _x, ry = _y; T(hip, 20 * S, 7 * S); cap(rx, ry, _x, _y, 2.9 * S, 2.9 * S, M.rope);
  cap(rx + 1 * S, ry, rx - 3 * S + sw * 0.4, ry + 12 * S, 2.2 * S, 1.8 * S, M.rope);
  // head: thick neck, bald crown, white back fringe, bulb nose, broad beard, heavy brow, indigo sweat-band
  G = 7;
  T(J.chest, 2 * S, 2 * S); cap(_x, _y, J.head.x, J.head.y, 6.8 * S, 6 * S, M.skin);
  circ(J.head.x, J.head.y, 11 * S, M.skin, true);
  polyBegin(M.beard, 3 * S);
  Hd(-11.4 * S, 2 * S); pv(_x, _y); Hd(-6 * S, -2 * S); pv(_x, _y); Hd(-5 * S, -8.5 * S); pv(_x, _y); Hd(-10.5 * S, -7 * S); pv(_x, _y);
  Hd(11.4 * S, 0.8 * S); circ(_x, _y, 3.2 * S, M.skin);
  polyBegin(M.beard, 6 * S);
  Hd(11 * S, -1.5 * S); pv(_x, _y); Hd(9 * S, -14 * S); pv(_x, _y); Hd(5 * S, -24 * S); pv(_x + sw * 0.3, _y);
  Hd(1 * S, -17 * S); pv(_x, _y); Hd(-4 * S, -20 * S); pv(_x + sw * 0.4, _y); Hd(-5.5 * S, -6 * S); pv(_x, _y); Hd(-1 * S, -1 * S); pv(_x, _y);
  Hd(2 * S, 4.6 * S); const bx = _x, by = _y; Hd(11.4 * S, 3.4 * S); cap(bx, by, _x, _y, 2.6 * S, 2.1 * S, M.beard);
  Hd(-10.4 * S, 6.6 * S); const wx = _x, wy = _y; Hd(7.6 * S, 8.8 * S); cap(wx, wy, _x, _y, 2.5 * S, 2.5 * S, M.band);
  cap(wx, wy, wx - 8 * S, wy + 6 * S + sw, 2.3 * S, 1.5 * S, M.band);
  cap(wx, wy, wx - 10 * S, wy + 1 * S + sw * 0.7, 2.1 * S, 1.4 * S, M.band);
  // front arm
  G = 8;
  circ(J.sh.x, J.sh.y, 8.6 * S, M.coat);
  capP(J.sh, J.eF, 7.6 * S, 6.8 * S, M.coat);
  cap(J.sh.x + (J.eF.x - J.sh.x) * 0.72, J.sh.y + (J.eF.y - J.sh.y) * 0.72, J.eF.x, J.eF.y, 7.8 * S, 7.4 * S, M.cuff);
  capP(J.eF, J.hF, 6.2 * S, 6.6 * S, M.skin); circ(J.hF.x, J.hF.y, 8.8 * S, M.glove, true);
}

function masonLeg(k, f, S, M) {
  capP(CUR_HIP, k, 9.5 * S, 8 * S, M.pants);
  const ax = f.x - 1 * S, ay = f.y - 5 * S;
  cap(k.x, k.y, ax, ay, 8 * S, 6.5 * S, M.pants);
  cap(k.x + (ax - k.x) * 0.45, k.y + (ay - k.y) * 0.45, ax, ay, 7.6 * S, 7 * S, M.gaiter);
  circ(k.x + 1.5 * S, k.y, 4.8 * S, M.knee);
  cap(ax, ay, f.x + 10 * S, f.y - 3 * S, 5.6 * S, 4.3 * S, M.boot);
}

function ganpaFace(ctx, J, S, M) {
  HEAD = J.head;
  Hd(6.4 * S, 1.6 * S); eye(ctx, _x, _y, S * 0.9, M.outline);
}

function eye(ctx, x, y, S, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, 1.6 * S, 2.4 * S, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 0.1 * S, y - 1.7 * S, 0.9 * S, 0.9 * S);
}

// ---------- path builders ----------
function capPath(ctx, ax, ay, bx, by, r0, r1) {
  const L = Math.hypot(bx - ax, by - ay);
  if (L < Math.abs(r0 - r1) + 0.01) { ctx.moveTo(ax + Math.max(r0, r1), ay); ctx.arc(ax, ay, Math.max(r0, r1), 0, TAU); return; }
  const th = Math.atan2(by - ay, bx - ax), al = Math.acos((r0 - r1) / L);
  ctx.arc(bx, by, r1, th - al, th + al);
  ctx.arc(ax, ay, r0, th + al, th - al + TAU);
  ctx.closePath();
}
function primPath(ctx, q, ox, oy, shrink) {
  if (q.k === K_CIRC) { const r = q.r0 - shrink; ctx.moveTo(q.ax + ox + r, q.ay + oy); ctx.arc(q.ax + ox, q.ay + oy, r, 0, TAU); return; }
  if (q.k === K_CAP) { capPath(ctx, q.ax + ox, q.ay + oy, q.bx + ox, q.by + oy, q.r0 - shrink, q.r1 - shrink); return; }
  ctx.moveTo(q.xs[0] + ox, q.ys[0] + oy);
  for (let i = 1; i < q.n; i++) ctx.lineTo(q.xs[i] + ox, q.ys[i] + oy);
  ctx.closePath();
}

// light comes from the low dusk sun on the right of the stage (world space)
const LWX = 0.55, LWY = -0.835;
const OL = 3;                      // outline half-width in world units (~2.6 css px on a phone)

/**
 * Draw a cel figure. ctx is already translated to the feet and mirrored by `facing`.
 * o: { facing, flash, tint, tintOutline, glow, glowAt, alpha, sway }
 */
export function drawCel(ctx, J, ch, S, o) {
  np = 0; G = 0; BACK = false; CUR_HIP = J.hip;
  setFrame(J);
  ch.parts(J, S, o.sway || 0);
  const lx = LWX * (o.facing || 1), ly = LWY;
  const white = o.flash, tint = o.tint;
  const outline = white ? '#7d6fa6' : tint && o.tintOutline ? tint : ch.outline;
  const a0 = o.alpha ?? 1;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // telegraph: a flat warm halo hugging the whole silhouette (readable over any backdrop)
  if (o.glow > 0) {
    ctx.beginPath(); for (let i = 0; i < np; i++) primPath(ctx, PR[i], 0, 0, 0);
    ctx.globalAlpha = a0 * (0.25 + 0.3 * o.glow); ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = OL * 2 + 16 * S; ctx.stroke();
    ctx.globalAlpha = a0 * (0.5 + 0.45 * o.glow); ctx.strokeStyle = '#fff4b8'; ctx.lineWidth = OL * 2 + 8 * S; ctx.stroke();
    ctx.globalAlpha = a0;
  }

  for (let i = 0; i < np;) {
    let j = i; const g = PR[i].g;
    while (j < np && PR[j].g === g) j++;
    // group outline: one path for the whole group, stroked fat then filled → no inner seams
    ctx.beginPath(); for (let q = i; q < j; q++) primPath(ctx, PR[q], 0, 0, 0);
    ctx.lineWidth = OL * 2; ctx.strokeStyle = outline; ctx.stroke(); ctx.fillStyle = outline; ctx.fill();
    for (let q = i; q < j; q++) {
      const pr = PR[q], m = pr.m;
      let lit, shade;
      if (white) { lit = '#ffffff'; shade = '#e3eaff'; }
      else if (tint) { lit = tint; shade = tint; }
      else if (pr.back) { lit = m.backLit; shade = m.backShade; }
      else { lit = m.lit; shade = m.shade; }
      ctx.fillStyle = shade; ctx.beginPath(); primPath(ctx, pr, 0, 0, 0); ctx.fill();
      if (shade === lit) continue;
      ctx.fillStyle = lit;
      if (pr.k === K_POLY) {
        ctx.save(); ctx.clip();
        ctx.beginPath(); primPath(ctx, pr, lx * pr.sz, ly * pr.sz, 0); ctx.fill();
        ctx.restore();
      } else {
        const r = pr.k === K_CIRC ? pr.r0 : Math.min(pr.r0, pr.r1), d = r * 0.3;
        ctx.beginPath(); primPath(ctx, pr, lx * d, ly * d, d); ctx.fill();
        if (pr.hi && m.hi) {                                 // tiny specular tick on stone / glove / scalp
          ctx.fillStyle = m.hi; ctx.beginPath();
          ctx.ellipse(pr.ax + lx * r * 0.45, pr.ay + ly * r * 0.45, r * 0.3, r * 0.17, -0.6 * (o.facing || 1), 0, TAU); ctx.fill();
        }
      }
    }
    i = j;
  }
  if (!white && !tint) ch.face(ctx, J, S, ch);

  // the telegraphed limb: flat 8-point burst + white core, pulsing with glow
  if (o.glow > 0 && o.glowAt) {
    const p = o.glowAt === 'foot' ? J.fF : o.glowAt === 'back' ? J.hB : J.hF, r = (15 + 9 * o.glow) * S;
    ctx.globalAlpha = a0 * 0.92;
    star(ctx, p.x, p.y, r, r * 0.6, 8, o.glow * 0.7, '#ffd84d', ch.outline, 2.2);
    ctx.globalAlpha = a0;
    ctx.fillStyle = '#fff8dc'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.38, 0, TAU); ctx.fill();
  }
}

export function star(ctx, x, y, R, r, n, rot, fill, line, lw) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + (i / (n * 2)) * TAU, rr = i % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (line) { ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.stroke(); }
}

