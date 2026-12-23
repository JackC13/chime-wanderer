// Portrait fight camera (drawing only: it reads the fight, the fight never reads it).
// Close in it shows CONFIG.deck.cam.near units, corner to corner it backs off until both fighters, their weapons and
// everything in flight fit. The floor stays at the same height on the glass, so a zoom reads as leaning in or out.
// Three ways to film it (設定 → 鏡頭, or the pause screen; PREFS.cam):
//   calm    平穩: one window that stays put. Only when somebody nears its edge does it make a single unhurried move.
//   fixed   固定: one zoom that shows both corners. No zoom, no pan.
//   dynamic 動態: follows the distance closely, up to CONFIG.deck.cam.near.
import { CONFIG as C } from './config.js';
import { PREFS } from './prefs.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// w, h: the fight screen in CSS px. s: CSS px per world unit; x, y: the world point at the screen's top-left corner.
export function makeCam(w, h) {
  const D = C.deck.cam, G = C.arena.groundY, floor = h - clamp(h * 0.32 - 54, 46, 90);   // floor line, CSS px from the top
  const min = w / (C.view.w + 2 * D.margin), top = Math.max(min, Math.min(w / D.near, floor / D.headroom));
  const sky = Math.ceil(floor / min - G) + 2;
  return {
    w, h, floor, min, top, s: 0, x: 0, y: 0, mode: '', gw: 0, gc: 0, seen: 0, vw: { v: 0 }, vc: { v: 0 }, goal: 0, wait: 0, at: 0, ext: [{ l: 60, r: 60 }, { l: 60, r: 60 }], raw: [{ l: 0, r: 0 }, { l: 0, r: 0 }], nudge: [0, 0],
    // the stage as the backdrop code sees it: big enough for the widest view
    stage: { ox: D.margin, oy: sky, w: C.view.w + 2 * D.margin, h: Math.ceil(h / min) + 4, s: top, dpr: 1 },
  };
}

// the closest the chosen camera ever comes: puppets are baked for that size
// (cam.k, cam.calm, cam.off: ?show=1 stands the fighters nearer than the scenery, k times its scale, src/show/plane.js. Unset, nothing changes)
export const puppetZoom = (cam) => (PREFS.cam === 'dynamic' ? cam.top : PREFS.cam === 'fixed' ? cam.min : Math.min(cam.top, cam.w / (cam.calm || C.deck.cam.calm).near)) * (cam.k || 1);

// How far each puppet's picture spreads from its feet, in units at scale 1: [behind, in front]. Measured from the drawn
// pixels of all seven fights; a long shaft (look.poleTip) adds to the front, the swing's own hitbox adds to an attack.
const REACH = { idle: [50, 58], attack: [56, 90], dodge: [84, 88], hitstun: [72, 76], knockdown: [128, 80], getup: [128, 80], ko: [128, 80] };
// wings, a hound at heel, a long staff on the ground: what sticks out behind these puppets beyond REACH (same units)
const BEHIND = { erlangYing: { all: 100, hitstun: 128, dodge: 128, knockdown: 162, getup: 162, ko: 162 }, erlangDan: { all: 76 }, wukong: { all: 68, attack: 86, hitstun: 98, dodge: 86, knockdown: 172, getup: 172, ko: 172 } };
const LONG = 85;                                                   // shafts longer than this stick out in front even at rest
const passed = (s, game) => (game.player.x - s.x) * s.vx < 0;       // a shot flying away from the player
const box = { lo: 0, hi: 0, tlo: 0, thi: 0 };
const add = (l, r, room) => { box.tlo = Math.min(box.tlo, l); box.thi = Math.max(box.thi, r); box.lo = Math.min(box.lo, l - room); box.hi = Math.max(box.hi, r + room); };
function frame(cam, game, alpha, k, gone) {
  const D = C.deck.cam; box.lo = box.tlo = Infinity; box.hi = box.thi = -Infinity;
  for (let i = 0; i < 2; i++) {
    const f = i ? game.boss : game.player, e = cam.ext[i], S = (f.def.scale || 1) * (cam.k || 1), R = REACH[f.state] || REACH.idle, tip = f.def.look.poleTip || 0;
    let back = R[0] + (tip > 60 && f.state === 'attack' ? 38 : i ? 20 : 0), front = Math.max(R[1], tip > LONG ? tip + (f.state === 'attack' ? 70 : 58) : 0);
    const B = BEHIND[f.def.look.puppet]; if (B) back = Math.max(back, B[f.state] ?? B.all);
    const hb = f.state === 'attack' && f.move?.hitbox;             // (the tower-wide 一棒擎天 has no end to show)
    if (hb && hb.w < 600) front = Math.max(front, Math.min(200, (hb.x + hb.w) / S + 10));
    if (f.facing < 0) { const t = back; back = front; front = t; }
    cam.raw[i].l = back * S; cam.raw[i].r = front * S;
    // eased, so a pose change slides the frame instead of snapping it
    e.l += (back * S - e.l) * (back * S > e.l ? k : k * 0.3); e.r += (front * S - e.r) * (front * S > e.r ? k : k * 0.3);
    const x = f.prevX + (f.x - f.prevX) * alpha + (cam.off ? cam.off[i] : 0); add(x - e.l, x + e.r, D.room);
  }
  for (const s of game.shots) if (gone || !passed(s, game)) add(s.x - s.w / 2 - 20, s.x + s.w / 2 + 20, 0);
  for (const b of game.bells) add(b.x - 24, b.x + 24, (b.radius || 60) - 14);        // (with room for its ring on the floor)
  const a = -D.margin, z = C.view.w + D.margin;
  for (const k in box) box[k] = clamp(box[k], a, z);
  return box;
}

const LIVE = ['fight', 'ko', 'reward', 'result', 'intro'];
const cuts = (cam, game) => !cam.s || !LIVE.includes(game.scene) || game.frame < 2;            // a new fight: jump straight to the shot
// 一棒擎天: the warning and the sweep are read on a still picture
const pillar = (f) => f.state === 'attack' && f.moveName === 'pillar' && f.mf <= (f.move.tell || 0) + f.move.startup + f.move.active;

// Critically damped ease towards a goal (t ≈ the time it takes): starts and stops softly, never passes the goal.
function ease(q, x, goal, t, dt) {
  const w = 2 / t, k = w * dt, e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k), d = x - goal, m = (q.v + w * d) * dt;
  q.v = (q.v - w * m) * e;
  const n = goal + (d + m) * e;
  if ((goal > x) === (n > goal)) { q.v = 0; return goal; }
  return n;
}

// What 平穩 watches: where the two stand and where their own speed is taking them. Swings, pokes and poses don't count.
const need = { lo: 0, hi: 0 };
function watch(cam, game, K) {
  need.lo = Infinity; need.hi = -Infinity;
  const add = (l, r) => { need.lo = Math.min(need.lo, l); need.hi = Math.max(need.hi, r); };
  for (let i = 0; i < 2; i++) {
    const f = i ? game.boss : game.player, S = (f.def.scale || 1) * (cam.k || 1), X = f.x + (cam.off ? cam.off[i] : 0), a = f.facing > 0 ? K.body[0] : K.body[1], z = K.body[0] + K.body[1] - a, v = (f.x - f.prevX) * 60, go = Math.sign(v) * Math.max(0, Math.abs(v) - K.walk) * K.look;
    add(X - a * S - K.room + Math.min(0, go), X + z * S + K.room + Math.max(0, go));
  }
  for (const s of game.shots) if (!passed(s, game)) add(s.x - s.w / 2 - 20, s.x + s.w / 2 + 20);
  for (const b of game.bells) { const r = (b.radius || 60) + 10; add(b.x - r, b.x + r); }
  const D = C.deck.cam; need.lo = clamp(need.lo, -D.margin, C.view.w + D.margin); need.hi = clamp(need.hi, -D.margin, C.view.w + D.margin);
  return need;
}

function quiet(cam, game, b, dt, mode, was) {
  const D = C.deck.cam, K = cam.calm || D.calm, wide = C.view.w + 2 * D.margin, snap = cuts(cam, game), fixed = mode === 'fixed', mid = C.view.w / 2;
  const hold = (c, w) => clamp(c, w / 2 - D.margin, C.view.w + D.margin - w / 2);
  let w = cam.w / (cam.s || 1), c = cam.x + w / 2;
  if (was !== mode) { cam.vw.v = cam.vc.v = 0; cam.wait = cam.seen = 0; }
  if (fixed) { cam.gw = D.fixed; cam.gc = mid; }
  else {
    const n = watch(cam, game, K), near = Math.max(K.near, cam.w / cam.top), nw = n.hi - n.lo, full = Math.min(wide, Math.max(near, nw, Math.min(nw * K.spare, C.view.w)));
    if (snap || was !== mode) { cam.gw = full; cam.gc = hold((n.lo + n.hi) / 2, full); cam.wait = cam.seen = 0; }
    else if (!pillar(game.boss)) {
      if (n.lo < cam.gc - cam.gw / 2 - 0.5 || n.hi > cam.gc + cam.gw / 2 + 0.5) {      // somebody reaches the edge: re-centre, and widen only if it takes that
        if (n.hi - n.lo > cam.gw) cam.gw = full;
        cam.gc = hold((n.lo + n.hi) / 2, cam.gw); cam.wait = cam.seen = 0;
      } else if (full * K.band < cam.gw || (full === near && cam.gw > near * 1.1)) {   // plenty to spare: wait it out, then lean in once
        cam.wait += dt; cam.seen = Math.max(cam.seen, full);
        if (cam.wait > K.hold) { cam.gw = cam.seen; cam.gc = hold((n.lo + n.hi) / 2, cam.gw); cam.wait = cam.seen = 0; }
      } else cam.wait = cam.seen = 0;
    }
  }
  if (snap) { w = cam.gw; c = cam.gc; cam.vw.v = cam.vc.v = 0; }
  else if (fixed || !pillar(game.boss)) {
    w = ease(cam.vw, w, cam.gw, cam.gw > w ? K.out : K.in, dt);
    c = ease(cam.vc, c, cam.gc, cam.gw > w + 1 ? K.out : K.pan, dt);
  }
  if (!fixed) {                                                    // never lose anyone, however fast they move
    if (b.thi - b.tlo > w) { w = b.thi - b.tlo; cam.gw = Math.max(cam.gw, w); }
    const c1 = clamp(c, b.thi - w / 2, b.tlo + w / 2);
    if (c1 !== c) { if (dt) cam.vc.v = (c1 - c) / dt * 0.3; c = c1; }
  }
  c = hold(c, w);
  cam.s = cam.w / w; cam.x = c - w / 2; cam.y = C.arena.groundY - cam.floor / cam.s; cam.goal = cam.s;
}

// A roll or a knock-back at the very edge can reach a few px past the glass before the camera has made room. The camera does
// not hurry for that: the picture of that puppet is laid up to NUDGE units further in instead (drawing only, eased).
const NUDGE = 16;
function tuckIn(cam, game, alpha, k) {
  const vw = cam.w / cam.s, room = NUDGE * (cam.k ? cam.k * 2.4 : 1);
  for (let i = 0; i < 2; i++) {
    const f = i ? game.boss : game.player, x = f.prevX + (f.x - f.prevX) * alpha + (cam.off ? cam.off[i] : 0), q = cam.raw[i], l = cam.x + 2 - (x - q.l), r = x + q.r - (cam.x + vw - 2);
    const want = f.state === 'attack' ? 0 : l > 0 && r <= 0 ? Math.min(room, l) : r > 0 && l <= 0 ? -Math.min(room, r) : 0;
    cam.nudge[i] += (want - cam.nudge[i]) * k; if (Math.abs(cam.nudge[i]) < 0.05) cam.nudge[i] = 0;
  }
}
export function stepCam(cam, game, alpha) { const at = cam.at || performance.now(); film(cam, game, alpha); tuckIn(cam, game, alpha, 1 - Math.exp(-Math.min(0.1, (cam.at - at) / 1000) * 24)); }
function film(cam, game, alpha) {
  const D = C.deck.cam, now = performance.now(), dt = Math.min(0.1, (now - (cam.at || now)) / 1000); cam.at = now;
  const mode = PREFS.cam, b = frame(cam, game, alpha, 1 - Math.exp(-dt * 20), mode === 'dynamic'), was = cam.mode; cam.mode = mode;
  if (mode !== 'dynamic') { quiet(cam, game, b, dt, mode, was); return; }
  if (was !== mode) cam.goal = cam.s;
  const want = clamp(cam.w / (b.hi - b.lo), cam.min, cam.top), soft = want === cam.top ? want : want * 0.98;
  const snap = cuts(cam, game), still = pillar(game.boss);
  if (snap) { cam.goal = cam.s = want; cam.wait = 0; } else if (!still) {
    if (want < cam.goal) { cam.goal = want; cam.wait = 0; }
    else if (cam.s < cam.goal * 0.985) cam.goal = Math.max(cam.goal, soft);          // already leaning in: follow through
    else if (want > cam.goal * D.band || (want === cam.top && want > cam.goal * 1.03)) { cam.wait += dt; if (cam.wait > D.hold) { cam.goal = soft; cam.wait = 0; } }
    else cam.wait = 0;
    cam.s += (cam.goal - cam.s) * (1 - Math.exp(-dt * (cam.goal < cam.s ? D.out : D.in)));
  }
  cam.s = Math.max(cam.min, Math.min(cam.s, cam.w / (b.thi - b.tlo)));                       // never lose anyone, however fast they move
  const vw = cam.w / cam.s, a = -D.margin, z = C.view.w + D.margin - vw, mid = clamp((b.lo + b.hi) / 2 - vw / 2, a, z);
  if (snap) cam.x = mid; else if (!still) cam.x += (mid - cam.x) * (1 - Math.exp(-dt * D.pan));
  cam.x = clamp(clamp(cam.x, b.thi - vw, b.tlo), a, z);
  cam.y = C.arena.groundY - cam.floor / cam.s;
}
