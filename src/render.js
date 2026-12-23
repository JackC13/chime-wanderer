// Rendering: dusk-island stage, code-drawn stick fighters, HUD, touch controls, screens.
import { CONFIG as C } from './config.js';
import { lerpPose } from './poses.js';
import { newJoints, solveInto } from './joints.js';
import { BACKDROPS, drawDark } from './backdrops.js';
import { outfitPlates, trimPlates, makeLayer, drawDoll, weaponRot } from './doll.js';
import { bossPlates, trimBosses } from './bosspuppet.js';
import { prop, warmProps, dyePool } from './props.js';
import { stepCam, puppetZoom } from './camera.js';
import { serif, drawBurst, burstSprite, drawLanternHud, buttonSprite, VERMILION, GLYPH } from './lantern.js';
import { Screens } from './screens.js';
import { bakeDeck, drawDeck } from './deck.js';

const TAU = Math.PI * 2;

// ---------- figure ----------
// a fresh joint set for a pose (style boards; the game itself solves into reused ones)
export function solveFigure(pose, S) { return solveInto(pose, S, newJoints()); }

const drawSmallBell = (ctx, x, y, s, rot) => prop(ctx, 'bell', x, y, s, s, rot);

// ---------- per-frame scratch (the draw path must not allocate) ----------
const GHOST_A = [0.4, 0.25, 0.1];
const DOLL = { shadow: false, rods: false, blend: 'source-over', sway: 0, t: 0, tint: null, tintA: 0.6, alpha: 1, bow: null, draw: false, air: 0, jig: 0, skip: null, roll: false };
const isHound = (s) => s.move.proj?.hound;       // while 哮天犬 is out hunting it is not also sitting at his heel
const TRAIL = 6, BURSTS = ['', 'bang', 'spark', 'eye', 'flash'];
function rstate(f) {
  return f._rs || (f._rs = { J: newJoints(), pose: new Array(12).fill(0), tx: new Float32Array(TRAIL), ty: new Float32Array(TRAIL), hx: new Float32Array(TRAIL), hy: new Float32Array(TRAIL), tn: 0, mf: -1 });
}
const DASH = [6, 6], NODASH = [];
const HELP = new Map();             // def → keyboard help line (move names follow the equipped weapon)
const helpLine = (def) => {
  let h = HELP.get(def);
  if (!h) { const M = def.moves, A = def.actions; h = `A/D 移動  W 跳  S 蹲  J ${M[A.light].name}  K ${M[A.heavy].name}  U ${M[A.special].name}  L/Space 閃避  I/Shift 防禦  Esc 暫停`; HELP.set(def, h); }
  return h;
};
const INK = '#24120a';                       // lamp-black ink
const STITCH_D = [4, 4], STICK_HINT = ['左側任意處', '拖曳移動'];
const DEBUG = typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');

// ---------- renderer ----------
export class Renderer {
  constructor(canvas, view) {
    this.canvas = canvas; this.view = view;
    this.ctx = canvas.getContext('2d');
    this.bg = document.createElement('canvas');
    this.scr = new Screens(this);
  }

  rebuild() { this.bgKey = null; this.deckCv = null; this.scr.drop(); }   // resize → repaint the cached backdrop / deck on next draw
  // the world transform: view units → device px, offset to the screen rect (portrait deck: the top screen)
  base(ctx) { const v = this.view, k = v.s * v.dpr; ctx.setTransform(k, 0, 0, k, (v.px || 0) * v.dpr, (v.py || 0) * v.dpr); }
  // portrait deck: static body, pad and button sprites baked per layout; redrawn only on resize / 左手模式
  deckBake(game) {
    const L = game.input.deck;
    if (!this.deckCv || this.deckCv.L !== L) {
      const t0 = performance.now();
      this.deckCv = bakeDeck(L, this.view.dpr, this.canvas.width, this.canvas.height); this.deckCv.L = L;
      this.deckCv.bakeMs = performance.now() - t0;
    }
    return this.deckCv;
  }

  // 皮影 puppets: plates baked once per (puppet, resolution); one offscreen layer reused every frame.
  doll(game) {
    // portrait: baked at the closest the chosen camera ever comes, and scaled down as it backs off
    const v = this.view, K = (v.cam ? puppetZoom(v.cam) : v.s * (this.show?.on ? this.show.plane.k : 1)) * v.dpr, D = this.dollState || (this.dollState = { outfit: null, K: 0, plates: null, layer: null, set: '' });
    if (D.K !== K) { D.layer = makeLayer(K); D.outfit = null; D.K = K; D.set = ''; }
    if (D.outfit !== game.outfit) { D.plates = outfitPlates(game.outfit, K * C.player.scale); D.outfit = game.outfit; }
    return D;
  }
  // Everything this fight can show is baked on its first intro frame (every stance and borrowed shape too), and the plates
  // of the fight before are let go: nothing is baked while the two are fighting.
  prebake(game) {
    const D = this.doll(game), def = game.boss.def, set = def.look.puppet || '';
    if (D.set === set && D.setDef === def && D.setOutfit === game.outfit) return;
    D.set = set; D.setDef = def; D.setOutfit = game.outfit;
    const keys = new Set([def.look.puppet]); for (const k in def.stances || {}) keys.add(def.stances[k].puppet || def.look.puppet); keys.delete(undefined);
    trimPlates(D.plates); trimBosses([...keys], D.K);
    for (const k of keys) bossPlates(k, D.K, def.scale);
    for (const k in def.stances || {}) if (def.stances[k].tail) bossPlates(def.stances[k].puppet, D.K, def.scale, true);
    warmProps(); for (const k of BURSTS) burstSprite(k, null); for (const k in def.stances || {}) { dyePool(def.stances[k].color); burstSprite('', def.stances[k].color); burstSprite('spark', def.stances[k].color); }
  }
  drawPuppet(ctx, game, J, S, o, key) {
    const D = this.doll(game);
    // key → a 皮影 boss or 小兵 (src/bosspuppet.js); none → the player's outfit
    const plates = key ? bossPlates(key, D.K, S, !!o.tail) : D.plates, bow = plates.design?.bow;
    DOLL.bow = bow || null; DOLL.draw = !!o.draw; DOLL.air = o.air || 0; DOLL.jig = o.jig || 0; DOLL.skip = o.skip || null; DOLL.roll = !!o.roll;
    DOLL.sway = o.sway || 0; DOLL.t = game.time; DOLL.tint = o.tint || null; DOLL.tintA = o.tintA ?? 0.6; DOLL.alpha = o.alpha ?? 1;
    DOLL.shadow = o.shadow ?? false; DOLL.rods = o.rods ?? DOLL.shadow; DOLL.cloth = o.cloth || null; DOLL.hide = o.hide || null; DOLL.flap = o.flap || 0;
    drawDoll(ctx, D.layer, plates, J, S, 0, 0, DOLL);
  }
  // boss tell, in parts, so it catches the eye without hiding the pose that says which move is coming:
  //   behind the puppet a vermilion sunburst whose long rays reach past the outline (ink edge, pale rim: it reads on red
  //   dye, black armour and the bright screen alike); on the striking part itself a white-hot spark; and in the first
  //   frames a white ring that snaps outwards from it. 張飛's 長坂橋 roar is rings of breath from the mouth.
  // Local space (facing right, feet at 0,0).
  drawTell(ctx, J, look, S, at, k, mf, ring, front) {
    const W = S * this.warnK(), pop = mf < 7 ? 1 + 0.5 * (1 - mf / 7) : 1, rot = mf * 0.02;
    let px, py, r = (23 + 5 * k) * W;
    if (at === 'roar') { px = J.head.x + J.headR * 0.9; py = J.head.y + J.headR * 0.35; }
    else if (at === 'belt') { px = J.hip.x + 2 * S; py = J.hip.y - 6 * S; r = (29 + 5 * k) * W; }
    else if (at === 'foot') { px = J.fF.x; py = J.fF.y - 4 * S; }
    else if (at === 'back') { px = J.hB.x; py = J.hB.y; }
    else if (at === 'sky') { px = J.hF.x; py = J.hF.y; }   // 一棒擎天: with the growing staff itself (drawPillar)
    else if (at === 'eye') {                         // 二郎's third eye opens on his brow
      const ca = Math.cos(J.ha), sa = Math.sin(J.ha), R0 = J.headR;
      px = J.head.x + ca * 0.5 * R0 + sa * 0.6 * R0; py = J.head.y + sa * 0.5 * R0 - ca * 0.6 * R0; r = (25 + 4 * k) * W;
    }
    else if (at === 'head') { px = J.head.x + Math.sin(J.ha) * J.headR * 1.5; py = J.head.y - Math.cos(J.ha) * J.headR * 1.5; r = (27 + 5 * k) * W; }
    else if (at === 'tip' && look.poleTip) {
      const dx = J.hF.x - J.eF.x, dy = J.hF.y - J.eF.y, d = Math.hypot(dx, dy) || 1, q = look.poleTip * S / d;
      px = J.eF.x + dx * q; py = J.eF.y + dy * q;
      if (look.puppet === 'wukong') { const c = Math.cos(0.3), n = Math.sin(0.3), w = look.poleTip * S / d; px = J.hF.x + (dx * c - dy * n) * w; py = J.hF.y + (dx * n + dy * c) * w; }   // 金箍棒 is held at a slant: light its own gold end
    } else { px = J.hF.x; py = J.hF.y; }
    if (!front) { drawBurst(ctx, px, py, r * pop, '', ring, rot); return; }
    if (at === 'roar') {
      ctx.save(); ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {                    // shout rings: ink-rimmed red paper arcs flying off the mouth
        const u = ((mf * 0.06) + i / 3) % 1, q = (18 + u * 70) * S;
        ctx.globalAlpha = Math.min(1, (1 - u) * 1.5);
        ctx.strokeStyle = INK; ctx.lineWidth = (12 - u * 5) * S; ctx.beginPath(); ctx.arc(px, py, q, -0.75, 0.75); ctx.stroke();
        ctx.strokeStyle = VERMILION; ctx.lineWidth = (8 - u * 3.5) * S; ctx.stroke();
        ctx.strokeStyle = '#fff2b8'; ctx.lineWidth = 2.4 * S; ctx.stroke();
      }
      ctx.restore();
    }
    if (at === 'eye') drawBurst(ctx, px, py, 5.6 * (0.85 + 0.25 * k) * W, 'eye', ring, J.ha);
    else drawBurst(ctx, px, py, (4.6 + 1.6 * k) * W * pop, 'spark', ring, -rot);
    if (mf < 9) { ctx.globalAlpha *= 1 - mf / 9; drawBurst(ctx, px, py, (16 + 4.4 * mf) * W, 'flash'); ctx.globalAlpha = 1; }
  }
  // warnings shrink less than the fighters when the camera backs off
  warnK() { const c = this.view.cam; return c ? Math.max(1, Math.min(1.55, 0.66 / (c.s * (c.k || 1)))) : 1; }

  // 二郎's stance: a pool of the stance dye on the planks under him, a ring of petals cut out of it; while he switches,
  // a column of it rising through him (the third eye is shut for the whole switch — the opening)
  drawStanceAura(ctx, x, y, f, col, game) {
    const G = C.arena.groundY, S = f.def.scale;
    ctx.globalAlpha = 0.85 + 0.1 * Math.sin(game.time * 3);
    ctx.beginPath(); ctx.ellipse(x, G + 2, 72 * S, 11, 0, 0, TAU); ctx.fillStyle = col; ctx.globalAlpha *= 0.4; ctx.fill(); ctx.globalAlpha = 0.95; ctx.strokeStyle = INK; ctx.lineWidth = 5.4; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    ctx.drawImage(dyePool(col), x - 78 * S, G + 3 - 14, 156 * S, 28);
    if (f.switchT > 0) {
      const k = Math.sin(Math.PI * (1 - f.switchT / f.def.switchFrames)), h = f.def.hurt.h;
      ctx.globalAlpha = 0.85 * k; ctx.drawImage(dyePool(col, false), x - 88 * S, y - h * 1.5, 176 * S, h * 1.9);
    }
    ctx.globalAlpha = 1;
  }

  // 悟空: 筋斗雲 under his feet: a white cut cloud with a smaller gold one drifting behind it
  drawCloud(ctx, x, y, k, t) {
    ctx.globalAlpha = 0.95 * k;
    prop(ctx, 'cloudG', x + 16 + Math.sin(t * 1.7) * 6, y - 5 + Math.sin(t * 2.6) * 1.5, 0.8 * k);
    prop(ctx, 'cloud', x - 4 + Math.sin(t * 1.3) * 3, y + 4 + Math.sin(t * 3) * 1.5, 0.92 * k);
    ctx.globalAlpha = 1;
  }

  // 悟空's phase change: wrapped in billowing cloud (he can't be hit)
  drawVeil(ctx, x, y, f, game) {
    const k = Math.max(0, Math.min(1, f.veil / 12, (f.def.phaseFrames - f.veil) / 10)), t = game.time;
    for (let i = 4; i >= 0; i--) {
      ctx.globalAlpha = k; const s = (1.12 - i * 0.1) * (0.6 + 0.4 * k), d = i % 2 ? -1 : 1;
      prop(ctx, i % 2 ? 'cloudG' : 'cloud', x + Math.sin(t * 2 + i * 1.7) * 22, y - 6 - i * 34, s * d, s);
    }
    ctx.globalAlpha = 1;
  }

  // 一棒擎天: the staff grows from the floor up past the top of the screen (tell + startup, a red shin-high band
  // across the floor shows what it will sweep), topples in the last 10 frames and lies across the whole tower
  drawPillar(ctx, f, x, y) {
    const m = f.move, T = (m.tell || 0) + m.startup, mf = f.mf, G = C.arena.groundY, px = x + f.facing * 26;
    const fall = 10, k = Math.min(1, mf / (T - fall));
    let ang = -Math.PI / 2, len = 180 + 1000 * k, alpha = 1;
    if (mf >= T - fall) ang = -Math.PI / 2 * Math.max(0, (T - mf) / fall);
    if (mf > T + m.active) alpha = Math.max(0, 1 - (mf - T - m.active) / 22);
    if (alpha <= 0) return;
    ctx.save();
    if (mf < T) {                                     // the danger band
      ctx.globalAlpha = 0.42 + 0.18 * Math.sin(mf * 0.6); ctx.fillStyle = VERMILION; ctx.fillRect(x - 1400, G - 46, 2800, 46);
      ctx.globalAlpha = 0.95; ctx.fillStyle = '#fff2a8'; ctx.fillRect(x - 1400, G - 48, 2800, 3); ctx.fillStyle = INK; ctx.fillRect(x - 1400, G - 50, 2800, 2);
    }
    ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.rect(x - 1600, -2000, 3200, G + 2010); ctx.clip();
    const py = G - 28; ctx.translate(px, py); ctx.rotate(f.facing > 0 ? ang : -Math.PI - ang);
    const w = 9 + 13 * k, half = ang === -Math.PI / 2 ? 0 : len;   // standing: grows up from the floor; falling: spans both ways
    ctx.fillStyle = '#fff0c0'; ctx.fillRect(-half - 5, -w / 2 - 5, len + half + 10, w + 10);        // the lamp behind the cut
    ctx.fillStyle = INK; ctx.fillRect(-half - 3, -w / 2 - 3, len + half + 6, w + 6);
    ctx.fillStyle = '#c8241a'; ctx.fillRect(-half, -w / 2, len + half, w);
    ctx.fillStyle = 'rgba(255,190,110,0.35)'; ctx.fillRect(-half, -w * 0.2, len + half, w * 0.3);
    ctx.strokeStyle = '#ffd880'; ctx.lineWidth = 2.4; ctx.beginPath();                                // gold thread wound round it
    for (let q = -half + 80; q < len - 70; q += 34) { ctx.moveTo(q, -w / 2 + 1); ctx.lineTo(q + 11, w / 2 - 1); } ctx.stroke();
    for (const e of [len - 60, -half]) {
      ctx.fillStyle = INK; ctx.fillRect(e - 2, -w / 2 - 5, 64, w + 10); ctx.fillStyle = '#eb9a10'; ctx.fillRect(e, -w / 2 - 3, 60, w + 6);
      ctx.fillStyle = '#fff0c0'; ctx.beginPath(); for (let i = 0; i < 3; i++) { const c = e + 12 + i * 18; ctx.moveTo(c - 5, 0); ctx.lineTo(c, -w * 0.3); ctx.lineTo(c + 5, 0); ctx.lineTo(c, w * 0.3); ctx.closePath(); } ctx.fill();
    }
    ctx.restore();
  }

  // 甘寧's belt bells: three small leather bells jangling at his hip while jingleT runs (every move's tell, and the
  // ring before his roll-behind, which has no glow of its own)
  drawBeltBells(ctx, J, S, f, game) {
    const k = Math.min(1, f.jingleT / 6);           // rays behind him: they stand out on both sides of the waist
    if (!(f.state === 'attack' && f.move?.glow)) drawBurst(ctx, J.hip.x + 2 * S, J.hip.y - 6 * S, 29 * S * k * this.warnK(), '', null, game.frame * 0.02);
  }

  // The travel card already shows the next island.
  backdropKey(game) { return (game.scene === 'travel' ? game.stages[game.stageIndex + 1] : game.stage).backdrop; }

  paintBackground(key) {
    // portrait: the whole stage (wider and taller than any zoom can show) is baked once, at the closest zoom the chosen
    // camera ever makes, and draw() cuts the camera's window out of it; view.cam.stage is the "view" the backdrop code is given
    const v = this.view, sv = v.cam ? Object.assign(v.cam.stage, { s: puppetZoom(v.cam), dpr: v.dpr }) : v;
    this.bg.width = Math.round(sv.w * sv.s * v.dpr); this.bg.height = Math.round(sv.h * sv.s * v.dpr);
    const g = this.bg.getContext('2d');
    g.setTransform(sv.s * v.dpr, 0, 0, sv.s * v.dpr, 0, 0);
    BACKDROPS[key].paint(g, sv);
    this.bgKey = key; this.bgS = sv.s;
  }
  // world units → device px (portrait: through the camera; elsewhere the plain view)
  world(ctx) {
    const v = this.view, c = v.cam;
    if (!c) { ctx.translate(v.ox, v.oy); return; }
    const k = c.s * v.dpr; ctx.setTransform(k, 0, 0, k, (v.px - c.x * c.s) * v.dpr, (v.py - c.y * c.s) * v.dpr);
  }

  draw(game, alpha) {
    const ctx = this.ctx, v = this.view, deck = v.mode === 'deck' && game.input.deck, cam = v.cam;
    if (game.scene === 'title' || (game.scene === 'equip' && game.time - (game.titleRing ?? -9) < 0.6)) { this.scr.drawTitle(ctx, game); return; }
    if (game.scene === 'result') { this.scr.drawEnding(ctx, game); return; }
    const key = this.backdropKey(game);
    if (this.bgKey !== key || (cam && this.bgS !== puppetZoom(cam))) this.paintBackground(key);
    if (cam) stepCam(cam, game, alpha);
    const show = this.show?.on ? this.show : null;     // ?show=1, stage 1 (src/show/show.js); it paints its own scenery, in depth
    if (game.fighting) { this.scr.let(); this.prebake(game); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (deck) {                                        // portrait: the deck body everywhere, the fight clipped to the screen
      ctx.drawImage(this.deckBake(game).body, 0, 0);
      ctx.save(); ctx.beginPath(); ctx.rect(v.px * v.dpr, v.py * v.dpr, v.pw * v.dpr, v.ph * v.dpr); ctx.clip();
    }
    if (show) { show.scenery(ctx, BACKDROPS[key], () => drawDark(ctx, key, v.pw, v.ph, cam ? (cam.floor - 96) / v.ph : (v.oy + 340) / v.h, cam ? 82 : v.mode === 'land' ? 70 : 0)); this.base(ctx); } else if (cam) {
      ctx.imageSmoothingQuality = 'medium';            // puppets and backdrop are drawn at up to 2.3× reduction
      const st = cam.stage, k = this.bgS * v.dpr;
      ctx.drawImage(this.bg, (cam.x + st.ox) * k, (cam.y + st.oy) * k, v.pw / cam.s * k, v.ph / cam.s * k, v.px * v.dpr, v.py * v.dpr, v.pw * v.dpr, v.ph * v.dpr);
      ctx.save(); this.world(ctx); ctx.translate(-st.ox, -st.oy); BACKDROPS[key].living(ctx, game, st); ctx.restore();
      ctx.setTransform(v.dpr, 0, 0, v.dpr, v.px * v.dpr, v.py * v.dpr); drawDark(ctx, key, v.pw, v.ph, (cam.floor - 96) / v.ph, 82);
      this.base(ctx);
    } else {
      // travel: the stage grows a little from the top so its floor line lands under the walker's feet
      const U = this.ui(), z = game.scene === 'travel' ? Math.max(1, (U.oy + (U.h - 64) * U.s) / v.s / (v.oy + C.arena.groundY)) : 1, zx = (1 - z) * this.bg.width / 2;
      ctx.setTransform(z, 0, 0, z, zx, 0); ctx.drawImage(this.bg, 0, 0);
      this.base(ctx); ctx.translate((1 - z) * v.w / 2, 0); ctx.scale(z, z);
      BACKDROPS[key].living(ctx, game, v);             // the bell, drifting cloud
      this.base(ctx);
      drawDark(ctx, key, v.w, v.h, v.mode === 'full' ? 0.5 : (v.oy + 340) / v.h, v.mode === 'land' ? 70 : 0);
    }

    if (game.scene !== 'travel' && game.scene !== 'equip') {
      const sh = game.fx.offset();
      ctx.save();
      this.world(ctx);
      // the shake keeps its size on the glass whatever the zoom
      const still = cam && cam.mode !== 'dynamic', sk = cam ? v.s * 1.2 / cam.s * (still ? C.deck.cam.shake : 1) : 1; ctx.translate(sh.x * sk, sh.y * sk);
      if (sh.zoom !== 1 && !still) { const zx = cam ? cam.x + v.pw / cam.s / 2 : v.w / 2 - v.ox; ctx.translate(zx, 330); ctx.scale(sh.zoom, sh.zoom); ctx.translate(-zx, -330); }
      const p = game.player, b = game.boss;
      if (show) { show.plane.into(ctx); show.under(ctx); }
      this.drawShadow(ctx, b, alpha, cam?.nudge[1], show?.fig(b)); this.drawShadow(ctx, p, alpha, cam?.nudge[0], show?.fig(p));
      this.drawBells(ctx, game);
      const order = p.state === 'attack' ? [b, p] : [p, b];
      if (b.state !== 'attack' && p.state !== 'attack') order.reverse();
      for (const f of order) this.drawFighter(ctx, f, alpha, game);
      this.drawShots(ctx, game);
      game.fx.draw(ctx, cam ? Math.max(0.85, Math.min(1.7, 0.7 / (cam.s * (show ? show.plane.k : 1)))) : 1, prop);   // damage numbers stay readable at every zoom
      if (DEBUG) this.drawBoxes(ctx, game);
      ctx.restore(); if (show) show.front(ctx);
    }
    if (game.fx.flash > 0) { ctx.globalAlpha = Math.min(1, game.fx.flash); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, v.w, v.h); ctx.globalAlpha = 1; }
    if (game.slow?.kind === 'dodge') { ctx.fillStyle = 'rgba(70,60,110,0.22)'; ctx.fillRect(0, 0, v.w, v.h); }

    switch (game.scene) {
      case 'intro': case 'fight': this.drawHUD(ctx, game); this.scr.drawBigName(ctx, game);
        if (!deck) { this.drawTouch(ctx, game); this.scr.drawHint(ctx, game); }   // portrait: the hint goes on the deck
        if (game.scene === 'intro') { if (show) show.drawIntro(ctx, this.scr); else this.scr.drawIntro(ctx, game); }
        break;
      case 'ko': this.drawHUD(ctx, game); if (show && !game.timeUpInfo) show.drawBanner(ctx, this.scr); else this.scr.drawBanner(ctx, game); break;
      case 'reward': this.drawHUD(ctx, game); break;                 // 勝 / 敗 card is a DOM overlay (src/rewardui.js)
    }
    if (deck) {
      ctx.restore();
      const t0 = performance.now(); drawDeck(ctx, game, game.input.deck, v, this, this.deckBake(game));
      const ms = performance.now() - t0, P = this.deckPerf || (this.deckPerf = { n: 0, sum: 0, max: 0, avg: 0, peak: 0, at: t0 });
      P.n++; P.sum += ms; P.max = Math.max(P.max, ms);
      if (t0 - P.at > 1000) { P.avg = P.sum / P.n; P.peak = P.max; P.n = 0; P.sum = 0; P.max = 0; P.at = t0; }
      this.base(ctx);
    }
    // full-screen layers (over the deck too)
    if (game.scene === 'travel') this.scr.drawTravel(ctx, game); else if (game.fighting && game.paused) this.scr.drawPause(ctx, game);
  }

  drawShadow(ctx, f, alpha, slide = 0, fig = null) {
    const x = (fig ? this.show.plane.at(f, slide) : f.prevX + (f.x - f.prevX) * alpha + slide) + (fig ? fig.dx : 0), y = f.prevY + (f.y - f.prevY) * alpha + (fig ? fig.dy : 0);
    const h = Math.max(0, C.arena.groundY - y), k = Math.max(0.3, 1 - h / 220);
    ctx.globalAlpha = 0.3 * k; ctx.fillStyle = '#3a1a0a';       // flat contact shadow (the puppet also casts its own onto the screen)
    ctx.beginPath(); ctx.ellipse(x, C.arena.groundY + 2, 36 * f.def.scale * k, 7 * k, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawFighter(ctx, f, alpha, game) {
    const S = f.def.scale, look = f.def.look, R = rstate(f);
    // perfect-dodge afterimages
    for (let i = 0; i < f.ghosts.length; i++) {
      const gh = f.ghosts[i];
      ctx.save(); ctx.globalAlpha = GHOST_A[i];
      ctx.translate(this.show?.on ? this.show.plane.X(gh.x) : gh.x, gh.y); ctx.scale(gh.facing, 1);
      this.drawPuppet(ctx, game, solveInto(gh.pose, S, R.J), S, { tint: look.ghost || '#b9a2ff', tintA: 0.85, alpha: 1, roll: true }, look.puppet);
      ctx.restore();
    }
    let x = f.prevX + (f.x - f.prevX) * alpha, y = f.prevY + (f.y - f.prevY) * alpha; const roll = f.state === 'dodge';
    const show = this.show?.on ? this.show : null, fig = show && show.fig(f), nudge = this.view.cam ? this.view.cam.nudge[f === game.player ? 0 : 1] : 0; x += nudge;      // (at the very edge of the glass: src/camera.js)
    if (fig) { x = show.plane.at(f, nudge) + fig.dx; y += fig.dy; } else if (game.hitstop > 0 && (f.flash > 0 || f.state === 'attack' || f.state === 'stagger')) { x += (Math.random() * 2 - 1); y += (Math.random() * 2 - 1) * 0.5; }
    const pose = fig ? fig.pose : lerpPose(f.prevPose, f.pose, alpha, R.pose);
    const J = solveInto(pose, S, R.J);

    // telegraph glow: boss attacks glow through tell + startup
    let glow = 0, glowAt = null;
    if (f.state === 'attack' && f.move.glow) {
      const st = (f.move.tell || 0) + f.move.startup;
      if (f.mf <= st) { glow = 0.55 + 0.45 * Math.sin(f.mf * 0.5); glowAt = f.move.glow; if (f.mf < 4) glow = 1; }
    }
    if (f.state === 'attack' && f.move.armor && f.mf >= f.move.armor.from && f.mf <= f.move.armor.to) { glow = Math.max(glow, 0.35); }

    const stc = f.stanceKey && f.def.stances ? f.def.stances[f.switchT > 0 && f.switchT < f.def.switchFrames / 2 ? f.switchTo : f.stanceKey] : null;
    if (stc) this.drawStanceAura(ctx, x, y, f, stc.color, game);
    if (f.stanceKey === 'yun' && !(f.switchT > 0) && f.def.stances?.yun) this.drawCloud(ctx, x, C.arena.groundY - 4, 1, game.time);
    if (f.stance) this.drawStanceMist(ctx, x, y, f, game);
    // unblockable telegraph (§6.5): a "!" sunburst beside the head, on the side the blow will come from and behind the puppet (the raised weapon stays in full view), and a red ring on the floor, the whole tell + startup
    if (f.state === 'attack' && f.move.unblockable && f.mf <= (f.move.tell || 0) + f.move.startup) {
      const hy = y - f.def.hurt.h - 46, pulse = 1 + 0.12 * Math.sin(f.mf * 0.7);
      const wk = this.warnK();
      ctx.save();
      ctx.beginPath(); ctx.ellipse(x, C.arena.groundY + 2, 70 + f.mf * 2, 11, 0, 0, TAU); ctx.fillStyle = 'rgba(226,40,20,0.38)'; ctx.fill();
      for (const [w, col] of [[8.5, INK], [5.6, '#fff0c0'], [3.8, VERMILION]]) { ctx.strokeStyle = col; ctx.lineWidth = w * wk; ctx.stroke(); }      // ink, a thread of light, red: it reads on wood, stone and tile
      const bx = x + f.facing * 46 * f.def.scale * Math.min(wk, 1.2);
      drawBurst(ctx, bx, hy + 14, 23 * pulse * wk * (f.mf < 7 ? 1 + 0.5 * (1 - f.mf / 7) : 1), 'bang'); if (f.mf < 9) { ctx.globalAlpha = 1 - f.mf / 9; drawBurst(ctx, bx, hy + 14, (18 + 5 * f.mf) * wk, 'flash'); }
      ctx.restore();
    }
    if (fig && !(f.def.smearTip && f.move?.smear)) show.swipe(ctx, f, J, x, y);
    ctx.save(); ctx.translate(x, y); if (fig) ctx.scale(f.facing * fig.turn * fig.sx, fig.sy); else ctx.scale(f.facing, 1);
    // smear trail for heavy blows (fixed ring of the last 6 fist positions)
    const tipL = f.def.smearTip;
    if (f.state === 'attack' && f.move.smear && tipL) {
      // 柴刀: weapon-tip smear — a filled ribbon between the hand path and the blade-tip path
      const st = f.move.startup + (f.move.tell || 0);
      if (f.mf >= st - 6 && f.mf <= st + f.move.active + 2) {
        if (R.mf === f.mf) { /* same logic frame (hitstop / render faster than 60 Hz): keep the ribbon */ } else {
        R.mf = f.mf;
        if (R.tn === TRAIL) { for (let i = 1; i < TRAIL; i++) { R.tx[i - 1] = R.tx[i]; R.ty[i - 1] = R.ty[i]; R.hx[i - 1] = R.hx[i]; R.hy[i - 1] = R.hy[i]; } R.tn--; }
        // tip = hand + smearTip along the weapon: the forearm direction, turned by the shaft's wrist cock (木棍 / 朴刀)
        const r = weaponRot(f.def.outfit?.main), cr = Math.cos(r), sr = Math.sin(r);
        const ex = J.hF.x - J.eF.x, ey = J.hF.y - J.eF.y, d = Math.hypot(ex, ey) || 1, k = tipL * S / d;
        const dx = ex * cr - ey * sr, dy = ex * sr + ey * cr;
        R.hx[R.tn] = J.hF.x; R.hy[R.tn] = J.hF.y; R.tx[R.tn] = J.hF.x + dx * k; R.ty[R.tn] = J.hF.y + dy * k; R.tn++;
        }
      } else { R.tn = 0; R.mf = -1; }
      for (let i = 1; i < R.tn; i++) {
        const a = i / (R.tn - 1);
        ctx.globalAlpha = a * 0.75; ctx.fillStyle = i === R.tn - 1 ? '#ffffff' : '#e6f2ff';
        ctx.beginPath(); ctx.moveTo(R.hx[i - 1], R.hy[i - 1]); ctx.lineTo(R.tx[i - 1], R.ty[i - 1]); ctx.lineTo(R.tx[i], R.ty[i]); ctx.lineTo(R.hx[i], R.hy[i]); ctx.closePath(); ctx.fill();
      }
      if (R.tn > 1) {                                  // bright edge along the tip path
        ctx.globalAlpha = 0.9; ctx.strokeStyle = '#fffbe8'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(R.tx[0], R.ty[0]); for (let i = 1; i < R.tn; i++) ctx.lineTo(R.tx[i], R.ty[i]); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (f.state === 'attack' && f.move.smear && !fig) {
      const st = f.move.startup + (f.move.tell || 0);
      if (f.mf >= st - 3 && f.mf <= st + f.move.active + 2) {
        if (R.tn === TRAIL) { for (let i = 1; i < TRAIL; i++) { R.tx[i - 1] = R.tx[i]; R.ty[i - 1] = R.ty[i]; } R.tn--; }
        R.tx[R.tn] = J.hF.x; R.ty[R.tn] = J.hF.y; R.tn++;
      } else R.tn = 0;
      if (R.tn > 1) {
        ctx.lineCap = 'round';
        for (let i = 1; i < R.tn; i++) {
          ctx.globalAlpha = (i / R.tn) * 0.6; ctx.strokeStyle = '#fff1d0'; ctx.lineWidth = 6 + i * 3;
          ctx.beginPath(); ctx.moveTo(R.tx[i - 1], R.ty[i - 1]); ctx.lineTo(R.tx[i], R.ty[i]); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    } else R.tn = 0;

    const tint = f.armorFlash > 0 ? '#ffd27a' : null;
    const sway = Math.sin(game.time * 6) * 2 - f.kb * 0.4;
    if (look.doll) {
      // hit flash → white, 崩岩 armor → amber (flash on the hit, a soft glow through the armor frames)
      const tc = f.flash > 0 ? '#ffffff' : tint || (glow > 0 ? '#ffd27a' : null);
      const o = { sway, roll, air: C.arena.groundY - y, tint: tc, tintA: f.flash > 0 ? 0.85 : tint ? 0.55 : glow * 0.5, shadow: true };
      this.drawPuppet(ctx, game, J, S, fig ? show.dress(o, f, x, y) : o);
    } else {
      // 皮影 boss: hit flash → white, armor → amber; the telegraph warms the whole puppet and lights a lamp behind
      // the striking part (same frames as before: tell + startup)
      const swk = f.switchT > 0 && stc ? Math.sin(Math.PI * (1 - f.switchT / f.def.switchFrames)) : 0;   // 二郎 switching: washed in the stance colour
      const tc = f.flash > 0 ? '#ffffff' : tint || (swk > 0 ? stc.color : glow > 0 ? '#ffcf70' : null);
      const tell = glow > 0 && glowAt, draw = f.state === 'attack' && f.move.pose === 'draw' && f.mf <= (f.move.tell || 0) + f.move.startup;
      if (tell) this.drawTell(ctx, J, look, S, glowAt, glow, f.mf, stc?.color, false);
      if (f.jingleT > 0) this.drawBeltBells(ctx, J, S, f, game);
      const o = { sway, roll, draw, jig: f.jingleT > 0 ? Math.sin(game.frame * 0.9) * 0.4 * Math.min(1, f.jingleT / 6) : 0, air: C.arena.groundY - y, tint: tc, tintA: f.flash > 0 ? 0.85 : tint ? 0.55 : swk > 0 ? 0.6 * swk : glow * 0.1, shadow: true, tail: stc?.tail && !(f.switchT > 0), skip: f.stanceKey === 'dan' && game.shots.some(isHound) ? 'ground' : null };
      this.drawPuppet(ctx, game, J, S, fig ? show.dress(o, f, x, y) : o, look.puppet);
      if (tell) this.drawTell(ctx, J, look, S, glowAt, glow, f.mf, stc?.color, true);
      if (f.state === 'attack' && f.move.bell && f.mf <= (f.move.tell || 0) + f.move.startup) drawSmallBell(ctx, J.hB.x, J.hB.y + 6 * S, 0.55 * S, Math.sin(f.mf * 0.4) * 0.3);
    }
    ctx.restore(); if (fig) show.keep(f, x, y, this.dollState.layer);
    if (f.moveName === 'pillar' && f.state === 'attack') this.drawPillar(ctx, f, x, y);
    if (f.veil > 0) this.drawVeil(ctx, x, y, f, game);
    if (f.slowT > 0) this.drawSlowed(ctx, x, y, f, game);
    if (f.broken && f.state !== 'ko') {
      const hy = y - f.def.hurt.h - 12; ctx.globalAlpha = 0.75 + 0.25 * Math.sin(game.time * 20);
      for (let i = 0; i < 3; i++) { const a = game.time * 5 + i * TAU / 3; prop(ctx, 'hit', x + Math.cos(a) * 26, hy + Math.sin(a) * 6, 0.24, 0.24, a); }
      ctx.globalAlpha = 1;
    }

    // exhausted marker
    if (f.state === 'exhausted') {
      const py = y - f.def.hurt.h - 10 + Math.sin(game.time * 8) * 3; ctx.font = serif(24); ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeText('喘', x, py); ctx.fillStyle = GLYPH; ctx.fillText('喘', x, py);
    }
  }

  // 繫鈴 slow: a gold ring at the feet, little bells ringing their way up round the legs
  drawSlowed(ctx, x, y, f, game) {
    const t = game.time, k = Math.min(1, f.slowT / 20);
    ctx.save(); ctx.globalAlpha = 0.8 * k;
    const w = 42 + Math.sin(t * 10) * 3;
    ctx.beginPath(); ctx.ellipse(x, y + 1, w, 9, 0, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#ffc24a'; ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = t * 3.4 + i * TAU / 3, u = ((t * 0.5 + i / 3) % 1); ctx.globalAlpha = 0.9 * k * Math.min(1, (1 - u) * 3, u * 5);
      prop(ctx, 'bell', x + Math.cos(a) * 28, y - 12 - u * 74, 0.42, 0.42, Math.sin(t * 14 + i) * 0.4);
    }
    ctx.restore();
  }

  // 鳴's 繫鈴 bells: arc through the air, then sit in a glowing ring that fills up until it rings.
  drawBells(ctx, game) {
    const G = C.arena.groundY;
    for (const b of game.bells) {
      if (b.t < b.flight) { drawSmallBell(ctx, b.x, b.y, 0.9, b.t * 0.35); continue; }
      const k = Math.min(1, (b.t - b.flight) / b.arm), rung = b.t > b.flight + b.arm;
      const fade = rung ? Math.max(0, 1 - (b.t - b.flight - b.arm) / 24) : 1;
      const pulse = k > 0.7 && !rung ? 0.5 + 0.5 * Math.sin(b.t * 0.9) : 0;
      ctx.save(); ctx.globalAlpha = fade;
      ctx.fillStyle = `rgba(216,30,16,${0.2 + 0.25 * k + 0.15 * pulse})`;
      ctx.beginPath(); ctx.ellipse(b.x, G + 2, b.radius, 14, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
      ctx.strokeStyle = VERMILION; ctx.lineWidth = 3.5; ctx.setLineDash([10, 5]); ctx.stroke(); ctx.setLineDash([]);
      if (!rung) {                                  // fill-up timer
        ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(b.x, G + 2, b.radius * k, 14 * k, 0, 0, TAU); ctx.stroke();
        if (k > 0.55) drawBurst(ctx, b.x, G - 9, (13 + 4 * pulse) * this.warnK(), '', null, b.t * 0.02);
      }
      drawSmallBell(ctx, b.x, G - 9, 0.9, rung ? Math.sin(b.t * 0.8) * 0.5 * fade : pulse * Math.sin(b.t * 1.7) * 0.25);
      ctx.restore();
    }
  }

  // Shots: a cut prop (stone, gold pellet, arrow) with three red slivers streaming behind it. Same position and size as
  // the rules use; the slivers are the part that says how fast it comes.
  drawShots(ctx, game) {
    const kind = game.boss?.def.look.shot, shot = kind === 'stone' || kind === 'pellet' ? kind : 'arrow';
    for (const s of game.shots) {
      if (s.move.proj?.hound) { this.drawHound(ctx, s); continue; }
      if (s.ground) { this.drawRockWave(ctx, s); continue; }
      const d = Math.sign(s.vx) || 1, q = shot === 'arrow' ? Math.max(0.8, s.w / 44) : Math.max(0.95, s.h * 0.075), fl = 1 + 0.12 * Math.sin(s.age * 1.7);
      if (shot === 'arrow') { prop(ctx, 'streak', s.x - d * 26 * q, s.y, d * q * fl, q * 0.9); prop(ctx, 'arrow', s.x, s.y, d * q, q); }
      else { prop(ctx, 'streak', s.x - d * 5 * q, s.y, d * q * fl, q * 1.1); prop(ctx, shot, s.x, s.y, q, q, s.age * 0.5 * d); }
    }
  }

  // 哮天犬 at full stretch: the body is one sheet, the legs four, pinned at the hips and shoulders
  drawHound(ctx, s) {
    const G = C.arena.groundY, d = Math.sign(s.vx), ph = s.age * 0.55, up = Math.abs(Math.sin(ph)) * 6;
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (s.life - s.age) / 8)); ctx.translate(s.x, G - 2 - up); ctx.scale(d, 1);
    prop(ctx, 'streak', -30, -8, 0.7, 0.6); prop(ctx, 'mist', -34, up, 0.5, 0.36);
    prop(ctx, 'leg', -13, -14, 0.92, 0.92, Math.sin(ph + 2.2) * 0.75); prop(ctx, 'leg', 14, -14, 0.92, 0.92, Math.sin(ph + 3.1) * 0.75);
    prop(ctx, 'leg', -18, -14, 0.96, 0.96, Math.sin(ph) * 0.75); prop(ctx, 'leg', 10, -14, 0.96, 0.96, Math.sin(ph + 1) * 0.75);
    prop(ctx, 'hound', 0, 0, 1); ctx.restore();
  }

  // 震地 wave: a ridge of cut rock bursting up out of the floor, rolling forward over a red band (you jump this one)
  drawRockWave(ctx, s) {
    const G = C.arena.groundY, d = Math.sign(s.vx), fade = Math.max(0, Math.min(1, (s.life - s.age) / 8));
    ctx.save(); ctx.globalAlpha = fade;
    ctx.beginPath(); ctx.ellipse(s.x, G + 2, s.w * 0.95, 8, 0, 0, TAU); ctx.fillStyle = 'rgba(216,30,16,0.6)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6.4; ctx.stroke(); ctx.strokeStyle = '#fff0c0'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = VERMILION; ctx.lineWidth = 2.6; ctx.stroke();
    for (let i = 4; i >= 0; i--) {
      const k = i / 4, px = s.x + d * (s.w / 2 - k * s.w * 1.1), h = (s.h + 8) * (1 - k * 0.5) * (0.78 + 0.22 * Math.abs(Math.sin(s.age * 0.9 + i * 1.7)));
      prop(ctx, i % 2 ? 'shard2' : 'shard', px, G + 1, d * (1.05 - k * 0.3), h / 32, d * 0.12);
    }
    for (let i = 0; i < 3; i++) { const t = (s.age * 3 + i * 9) % 20; prop(ctx, 'shard2', s.x + d * (12 - t) + i * 4, G - s.h - 8 + t * 1.2 - (i % 2) * 8, 0.24, 0.24, s.age * 0.3 + i); }
    ctx.restore();
  }

  // 霧構: mist pooling and curling around the boss's feet = "attacks now get back-stepped".
  drawStanceMist(ctx, x, y, f, game) {
    const t = game.time, S = f.def.scale;
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const a = t * 1.3 + i * (TAU / 6), z = Math.sin(a), s = (0.62 + 0.16 * (i % 3)) * S;
      ctx.globalAlpha = 0.72 + 0.2 * z; prop(ctx, 'mist', x + Math.cos(a) * 46 * S, y - 6 - (1 - z) * 8 - (i % 3) * 15 * S, Math.cos(a + 1.57) > 0 ? s : -s, s);
    }
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.ellipse(x, y + 2, 62 * S, 11, 0, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#b9cfc6'; ctx.lineWidth = 2.8; ctx.stroke();
    ctx.restore();
  }

  drawBoxes(ctx, game) {
    ctx.lineWidth = 1;
    for (const f of [game.player, game.boss]) {
      const h = f.hurtbox(); ctx.strokeStyle = f.isInvuln() ? '#8f8' : '#4af'; ctx.strokeRect(h.x, h.y, h.w, h.h);
      const a = f.activeHitbox(); if (a) { ctx.strokeStyle = '#f44'; ctx.strokeRect(a.x, a.y, a.w, a.h); }
    }
  }

  // ---------- HUD (燈影: src/lantern.js; laid out in "HUD px" = CSS px on a phone, larger on a big window) ----------
  drawHUD(ctx, game) {
    const v = this.view, deck = v.mode === 'deck', touch = game.input.touchMode && !deck;
    const u = deck ? 1 : Math.max(1, Math.min(2.2, v.s / 0.8)), K = u * v.dpr, S = v.safe, k = v.s / u;    // k: HUD px per view unit
    ctx.save(); ctx.setTransform(K, 0, 0, K, v.px * v.dpr, (v.py + S.t * v.s) * v.dpr);
    if (S.t > 0) { ctx.fillStyle = 'rgba(14,4,2,0.9)'; ctx.fillRect(0, -S.t * k, v.pw / u, S.t * k + 0.5); }
    const l = deck ? 13 : 20 + S.l * k, r = deck ? 13 : (touch ? 66 : 20) * (touch ? k : 1) + S.r * k + (touch ? 8 : 0);
    const x0 = drawLanternHud(ctx, game, v.pw / u, l, r, K, deck ? 999 : 300, this.show?.on ? this.show.ov : null);
    // combo counter (3+ only)
    const cs = game.comboShow;
    if (this.show?.on) this.show.drawCombo(ctx, x0, deck ? 82 : Math.max(82, 132 * k + 16)); else if (cs && cs.n >= C.combo.showFrom && game.time - cs.at < 1.2) {
      if (this.comboN !== cs.n) { this.comboN = cs.n; this.comboStr = `${cs.n} 連擊`; }
      const cy = deck ? 82 : Math.max(82, 132 * k + 16);      // landscape: under the hint panel
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.font = serif(25); ctx.lineWidth = 5; ctx.strokeStyle = '#1c0a05'; ctx.strokeText(this.comboStr, x0, cy);
      ctx.fillStyle = '#ffc24a'; ctx.fillText(this.comboStr, x0, cy);
    }
    ctx.restore();
    if (touch && game.fighting) {
      const pb = game.input.pauseBtn;
      ctx.fillStyle = 'rgba(28,10,5,0.92)'; ctx.beginPath(); ctx.arc(pb.x, pb.y, pb.r + 1, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#b0702c'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = GLYPH; ctx.fillRect(pb.x - 7, pb.y - 8, 5, 16); ctx.fillRect(pb.x + 2, pb.y - 8, 5, 16);
    }
    if (!deck && !touch && game.fighting) {
      ctx.globalAlpha = 0.82; ctx.fillStyle = '#1c0a05'; this.rrect(ctx, 8, v.h - 28, 690, 23, 4); ctx.fill(); ctx.globalAlpha = 1;
      ctx.font = serif(14, 700); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = GLYPH;
      ctx.fillText(helpLine(game.player.def), 18, v.h - 16, 670);
    }
  }

  drawTouch(ctx, game) {
    const inp = game.input;
    if (!inp.touchMode || game.paused) return;
    const v = this.view, R = C.touch.stickRadius;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const s = inp.stick;
    if (s) {
      ctx.globalAlpha = 0.5; ctx.fillStyle = '#1c0a05'; ctx.beginPath(); ctx.arc(s.bx, s.by, R, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffbe6e'; ctx.lineWidth = 2; ctx.setLineDash(STITCH_D); ctx.stroke(); ctx.setLineDash(NODASH);
      let dx = s.x - s.bx, dy = s.y - s.by; const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      const kx = s.bx + dx, ky = s.by + dy;
      ctx.fillStyle = '#1c0a05'; ctx.beginPath(); ctx.arc(kx, ky, 29, 0, TAU); ctx.fill();
      ctx.fillStyle = '#c8792c'; ctx.beginPath(); ctx.arc(kx, ky, 26, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffe7b4'; ctx.beginPath(); ctx.arc(kx, ky, 17, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 0.5; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.setLineDash(DASH);
      const hx = 120 + (v.safe?.l || 0), hy = v.h - 110 - (v.safe?.b || 0);
      ctx.beginPath(); ctx.arc(hx, hy, R, 0, TAU); ctx.stroke();
      ctx.strokeStyle = GLYPH; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash(NODASH);
      ctx.globalAlpha = 0.92; ctx.font = serif(16, 700); ctx.lineWidth = 4; ctx.strokeStyle = INK;
      ctx.fillStyle = GLYPH; for (let i = 0; i < 2; i++) { ctx.strokeText(STICK_HINT[i], hx, hy - 10 + i * 21); ctx.fillText(STICK_HINT[i], hx, hy - 10 + i * 21); }
      ctx.globalAlpha = 1;
    }
    const p = game.player, M = p.def.moves;
    for (let i = 0; i < inp.buttons.length; i++) {
      const b = inp.buttons[i], held = b.id !== null;
      const act = p.def.actions[b.action], cost = act ? M[act].stamina : b.action === 'dodge' ? C.dodge.stamina : 0;
      const ok = p.stamina >= cost, r = b.r;
      // a fighter standing behind the button (boss pinned in the right corner): fade it so the fight shows through
      const behind = !held && [p, game.boss].some((f) => { const fx = f.x + v.ox, top = f.y + v.oy - f.def.hurt.h * (f.def.scale || 1);
        return Math.abs(fx - b.x) < r + f.def.hurt.w * 0.6 && b.y + r > top && b.y - r < f.y + v.oy; });
      // dyed hide discs (the deck's own), a little see-through; the held one is lit from behind
      const sp = buttonSprite(b, v.s * v.dpr, held);
      ctx.globalAlpha = held ? 1 : (ok ? 0.88 : 0.42) * (behind ? 0.5 : 1);
      ctx.drawImage(sp.cv, b.x - sp.h, b.y - sp.h + (held ? 2 : 0), sp.h * 2, sp.h * 2);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- screens ----------
  rrect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // ---------- non-fight screens: drawn in the UI box (view.ui, set by main.js) ----------
  // UI units: the usable screen (inside the safe-area insets) scaled so the box is ≥ 720 × 405 units; at the
  // smallest phone that is ≈ 0.9 CSS px per unit, so 15-unit text never goes below 13 CSS px.
  ui() { return this.view.ui || { s: this.view.s, w: this.view.w, h: this.view.h, ox: 0, oy: 0 }; }
  uiBegin(ctx) { const v = this.view, U = this.ui(); ctx.setTransform(U.s * v.dpr, 0, 0, U.s * v.dpr, U.ox * v.dpr, U.oy * v.dpr); return U; }
  uiEnd(ctx) { this.base(ctx); }
  dimAll(ctx, style) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = style; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height); ctx.restore(); }
}
