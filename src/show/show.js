// ?show=1 — the director of the show sample: stage 1 (巡者 against 魯智深) only. It watches the fight and dresses it.
// It never writes to a fighter, a timer, a hit box or the AI. The one thing of the fight's it touches is how long the
// picture is HELD on a blow (game.hitstop): held ticks run no fight logic, so the fight's own frames stay the same.
// Without the flag this file is not even loaded. With it, every other stage and 連續闖關 stay as they were (`on` is false).
import { CONFIG as C } from '../config.js';
import { MOVE_POSES } from '../poses.js';
import { serif } from '../lantern.js';
import { say, cut, drawPlate } from '../skin.js';
import { buzz } from '../prefs.js';
import { prop } from '../props.js';
import { shortName } from '../screens.js';
import { Figure, CLOTH, rnd } from './motion.js';
import { ShowFX, warmFx } from './fx.js';
import { Shore, wind } from './stage.js';
import { ShowSound } from './sound.js';
import { PIECES } from './music.js';
import { Plane } from './plane.js';

const G = C.arena.groundY, H = C.hitstop, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), SCENES = new Set(['intro', 'fight', 'ko', 'reward']);
export const HOLD = { light: 5, heavy: 11, block: 5, ko: 24 };                 // game: light 3, heavy 7, block 4, ko 18
const LAND = 34, STAMP = 82, KO_SIGN = 0.95;                                    // intro ticks; seconds after the KO
const HIDE = [['#fff0cd', '#1f6fb0', '#e8c88a', '#d9a35c'], ['#e06a16', '#8c3f16', '#f3ae12', '#1f8f74']];   // what each man is cut from
const PAPER = ['#ffd95e', '#fff0cd', '#4fb79a', '#f0a01c', '#7fc4d8'];
const WARN = new Set(['warn', 'gong', 'alarm', 'knock', 'chime', 'pluck', 'pluck3', 'pillarRise', 'phase']);
const isTail = (p) => p.key?.startsWith('base:6:') || p.key === 'base:6', isSash = (p) => p.bone === 'torso' && p.layer === 'rear' && p.swing === 0.08;
const SOUND = 'chime-wanderer.sound.v1', SONG = 'chime-wanderer.music.v1', SONGS = [[1, '一'], [2, '二'], [3, '三'], [0, '關']];

class Cloth {                                      // the loose strips of one puppet, drawn under its plates (src/doll.js calls under())
  constructor(list) { this.list = list; this.x = this.y = 0; this.f = 1; this.dt = 0; this.wind = 0; this.sash = true; }
  under(g, K, LX, LY, B, S) {
    for (const c of this.list) {
      if (c.sash && !this.sash) continue; const b = B[c.bone], ca = Math.cos(b.a), sa = Math.sin(b.a), ax = this.x + this.f * (b.x + ca * c.at[0] - sa * c.at[1]) * S, ay = this.y + (b.y + sa * c.at[0] + ca * c.at[1]) * S;
      if (this.dt > 0) c.step(ax, ay, this.dt, -this.f * c.back + this.wind); g.setTransform(K * this.f, 0, 0, K, (LX - this.x * this.f) * K, (LY - this.y) * K); c.draw(g, ax, ay);
    }
  }
}

export class Show {
  constructor(game, renderer, sfx, view) {
    this.game = game; this.r = renderer; this.view = view; this.t = 0; this.last = 0; this.figs = [new Figure(0), new Figure(1)]; this.shore = new Shore(); this.snd = new ShowSound(sfx); this.plane = new Plane(view); this.loom = [{ k: 0 }, { k: 0 }]; this.edge = [-1e9, 1e9]; this.night = 0; this.blowPose = ''; this.hearT = 0;
    this.ov = { trail: [1, 1], hold: [0, 0], cap: [0, 0], fill: 1, beat: 0 }; this.reset(); warmFx();
    let m = 'all', p = null; try { m = localStorage.getItem(SOUND) || 'all'; p = localStorage.getItem(SONG); } catch { /* private mode */ } if (p === null) p = m === 'sfx' ? 0 : 1; this.setMode(m === 'off' ? 'off' : 'all'); this.snd.choose(PIECES[p] ? +p : 0);
  }
  get on() { const g = this.game; return g.stageIndex === 0 && !g.run && SCENES.has(g.scene); }
  get fx() { return this.game.fx; }
  setMode(m) { this.mode = this.snd.mode = m === 'off' ? 'off' : 'all'; this.snd.sfx.enabled = this.mode !== 'off'; try { localStorage.setItem(SOUND, this.mode); } catch { /* private mode */ } }
  // 配樂: changes at once. Where no fight is running (設定, the pause screen) it plays on so that it can be judged
  song(n) { this.snd.choose(n); if (n && this.mode === 'off') this.setMode('all'); this.hearT = n ? 24 : 0; this.hearIn = this.game.scene; try { localStorage.setItem(SONG, n); } catch { /* private mode */ } }
  X(x) { return this.plane.X(x); }
  reset() {
    this.plane.reset(); this.loom[0].k = this.loom[1].k = 0; this.night = 0; this.hearT = 0; this.ended = false;
    for (const f of this.figs) f.reset(); this.cloth = [new Cloth(CLOTH.hero()), new Cloth(CLOTH.lu())]; this.cloth[0].list[2].sash = true; this.shore.reset();
    this.trace = [[], []]; this.dim = 0; this.dimK = 0; this.dimT = 0; this.dimX = 480; this.combo = { n: 0, dmg: 0, at: -9 }; this.air = [false, false]; this.was = ['', '']; this.foot = [0, 0]; this.signed = false; this.rw = null; if (this.snd.music) { this.snd.music.cut(); this.snd.music.rewind(); }
    const o = this.ov; o.hold.fill(0); o.cap.fill(0); o.trail[0] = o.trail[1] = 1; o.fill = 0;
  }
  pan(x) { return clamp((x - 480) / 420, -0.5, 0.5); }

  // ---------- what the fight just did ----------
  blow(a, t, m, cx, cy, dmg, was) {
    const g = this.game, i = t === g.player ? 0 : 1, F = this.figs[i], A = this.figs[1 - i], heavy = m.kind === 'heavy', dir = a.facing, fx = this.fx, o = this.ov, tx = this.X(t.x), big = m.pose === 'heavy' || m.smear && heavy && !m.counter, room = dir > 0 ? C.arena.right - t.x : t.x - C.arena.left, wall = room < 70 ? 1 : 0; cx = this.X(cx);
    if (dmg > 0) { o.hold[i] = 0.42; o.cap[i] = 0.12; }
    if (g.scene === 'ko' && was !== 'ko') {
      F.struck('fly', true, wall); g.hitstop = HOLD.ko; fx.scatter(cx, cy, dir, 30, HIDE[i], 1.25, 1.25); fx.quake(tx, dir, 5, 26, 1.4, true); this.plane.jolt(1.4, dir); this.nightX = tx; this.shore.react(1, cx); this.snd.hit('cheer'); buzz([70, 40, 120]);
    } else if (a.state === 'stagger') {            // 完美格擋: the attacker is thrown back off the guard
      F.guarded(true); A.struck('snap', false); this.plane.jolt(0.5, -dir); fx.scatter(cx, cy, -dir, 14, ['#4fb79a', '#bff8e6', '#fff0cd'], 0.9, 1); this.shore.react(0.7, cx); this.snd.hit('cheer'); buzz(35);
    } else if (t.state === 'blockstun' && t.t === 0) { F.guarded(heavy); g.hitstop = HOLD.block; fx.kick(tx - dir * 6, 3, 0.8, dir); if (heavy) this.shore.react(0.25, cx); }
    else if (t.armorFlash === 8) { F.shake = 3; F.rim = 2; fx.scatter(cx, cy, dir, 5, HIDE[i], 0.8, 0.7); }
    else if ((t.state === 'hitstun' || t.state === 'knockdown') && t.t === 0) {
      F.struck(cy > G - 50 ? 'swept' : m.counter ? 'tumble' : heavy ? 'fly' : t.combo % 2 ? 'snap' : 'spun', heavy, wall); if (wall) fx.kick(tx + dir * 26, 6, 1.4, -dir); g.hitstop = heavy ? HOLD.heavy : HOLD.light; fx.scatter(cx, cy, dir, heavy ? 17 : 7, HIDE[i], heavy ? 1.1 : 0.85, heavy ? 1.1 : 0.8);
      if (heavy) { fx.kick(tx, 6, 1.3, dir); if (big) { fx.quake(tx - dir * 12, dir, 5, 34, 1.5, true); fx.splash(tx, 1); } this.plane.jolt(1, dir); this.spot(cx, 0.4, 0.5); this.shore.react(i ? 0.72 : 0.4, cx); if (i) this.snd.hit('cheer'); buzz(i ? 28 : 45); } else if (i && t.combo > 1) this.shore.react(0.45, cx);
    }
    if (i && dmg > 0 && t.state !== 'blockstun') { const k = this.combo; if (t.combo <= 1) { k.n = 0; k.dmg = 0; } k.n = Math.max(k.n + 1, t.combo); k.dmg += dmg; k.at = this.t; }
  }
  spot(x, k, sec) { this.dimX = x; this.dimK = k; this.dimT = sec; }

  // one tick of the fight has just run
  tick(held) {
    const g = this.game, fx = this.fx; if (!this.on) return;
    if (g.scene === 'intro') {
      const T = g.introT; if (T === LAND) { const x = this.X(g.boss.x); fx.quake(x, 1, 5, 30, 1.5, true); this.plane.jolt(1, 1); fx.kick(x, 12, 1.9); fx.splash(x, 1.5); fx.sift(x, 12); this.snd.hit('land', this.pan(g.boss.x)); this.shore.react(0.8, x); this.cloth[1].list.forEach((c) => c.p && c.q.forEach((_, i) => { if (i % 2) c.q[i] += 9; })); }
      if (T === LAND + 9) this.snd.hit('pose', this.pan(g.boss.x)); if (T === STAMP) this.snd.hit('go'); if (T < 50 && T % 10 === 5) { fx.kick(this.X(g.player.x) + this.figs[0].dx, 1, 0.6, -1); this.snd.hit('step', this.pan(g.player.x)); }
    }
    if (held) return;
    [g.player, g.boss].forEach((f, i) => {
      const up = f.airborne, X = this.X(f.x), F = this.figs[i]; if (this.air[i] && !up) {
        const down = f.state === 'ko' || f.state === 'knockdown'; if (down) { this.figs[i].bounce(f.state === 'ko' ? 430 : 300); fx.kick(X, 11, 1.6); fx.splash(X, 1.2); fx.sift(X, 10); if (f.state === 'ko' || i) fx.quake(X, 1, 4, 16, 1.5, true); this.snd.hit('land', this.pan(f.x)); this.shore.react(0.5, f.x); } else { fx.kick(X, 7, 1); fx.sift(X, 3); F.land(15); }
      } else if (up && !this.air[i] && f.state === 'air') { fx.kick(X, 6, 0.9); F.vsy = 9; } this.air[i] = up;
      if (F.trod) { F.trod = false; if (f.state === 'walk') { fx.kick(X - f.facing * 8, i ? 2 : 1, i ? 0.9 : 0.6); if (i) fx.sift(X, 2); this.snd.hit('step', this.pan(f.x)); } }
      if (this.was[i] === 'walk' && f.state !== 'walk' && F.pace > 0.7) fx.kick(X + f.facing * 14, 2, 0.7, f.facing); if (f.state === 'dodge' && this.was[i] !== 'dodge') fx.kick(X, 5, 0.9, -f.dodgeDir); this.was[i] = f.state;
      if (F.thud) { F.thud = false; fx.kick(X, 6, 1.2, -f.facing); fx.sift(X, 5); this.snd.hit('step', this.pan(f.x)); }
    });
  }
  swing(f, m) { const i = f === this.game.player ? 0 : 1; if (m.shockwave) { this.figs[i].v[10] -= 420; return; } this.figs[i].lunge(m.kind === 'heavy' ? 19 : 11); if (m.kind === 'heavy') { const X = this.X(f.x); this.fx.kick(X, 3, 1, -f.facing); if (m.smear && !m.counter) { this.fx.quake(X + f.facing * 46, f.facing, 3, 15, 1.4); this.plane.jolt(0.35, f.facing); } } }

  // ---------- once per picture, before it is drawn ----------
  frame(alpha) {
    const g = this.game, step = clamp(g.time - this.last, 0, 0.1); this.last = g.time; const on = this.on, still = g.paused || g.freezeT > 0; this.plane.frame(on, g.player, g.boss, alpha); const c = this.view.cam; this.edge = c && on ? [-C.deck.cam.margin / this.plane.k, (C.view.w + C.deck.cam.margin) / this.plane.k] : [-1e9, 1e9]; const real = still ? 0 : step, low = Math.min(g.player.hp / g.player.def.hp, g.boss.hp / g.boss.def.hp) < 0.3;
    if (on && g.scene === 'ko' && !this.ended) { this.ended = true; this.snd.live() && this.snd.music.finish(); } if (this.hearT > 0) { this.hearT -= step; if (g.scene !== this.hearIn || (!g.paused && g.fighting)) this.hearT = 0; }
    this.snd.frame((on && !still && g.fighting) || this.hearT > 0, low && g.scene === 'fight' ? 2 : 1, on && !still); if (!on) return;
    const dt = g.hitstop > 0 ? 0 : real * g.timeScale; this.t += real * g.timeScale; this.dt = real; this.clock = (this.clock || 0) + real;
    [g.player, g.boss].forEach((f, i) => { this.figs[i].update(f, g, alpha, dt, real, this.plane.at(f)); const m = f.state === 'attack' && f.move, L = this.loom[i], T = m ? (m.tell || 0) + m.startup : 0, u = m ? Math.min(1, f.mf / T) : 0, to = g.scene === 'ko' && f === g.winner ? 0.7 : !m || f.mf > T + m.active + 6 ? 0 : (m.kind === 'heavy' ? 1 : i ? 0.42 : 0.12) * u * u; L.k += (to - L.k) * (1 - Math.exp(-real * (to > L.k ? 16 : 4.5))); });
    { const a = g.scene === 'ko' && !g.timeUpInfo && g.koTime < 0.92 ? 1 : 0; this.night += (a - this.night) * (1 - Math.exp(-real * (a ? 9 : 5))); if (this.night < 0.01) this.night = 0; } this.shore.update(real, this.t);
    this.dimT -= real; const to = this.dimT > 0 ? this.dimK : 0; this.dim += (to - this.dim) * (1 - Math.exp(-real * (to ? 11 : 5)));
    const o = this.ov; o.fill = g.scene === 'intro' ? clamp((g.introT - 24) / 44, 0, 1) : 1; o.fill = 1 - (1 - o.fill) * (1 - o.fill);
    [g.player, g.boss].forEach((f, i) => { const v = clamp(f.hp / f.def.hp, 0, 1); o.cap[i] = Math.max(0, o.cap[i] - real); if ((o.hold[i] -= real) <= 0) o.trail[i] = Math.max(v, o.trail[i] - real * 0.75); o.trail[i] = Math.max(o.trail[i], v); });
    const s = Math.ceil(g.timer / 60); o.beat = g.scene === 'fight' && s <= 10 ? Math.pow(1 - (1 - (g.timer / 60) % 1), 3) : 0;
    if (g.scene === 'ko' && !this.signed && g.koTime > KO_SIGN) { this.signed = true; this.snd.hit('stamp'); if (g.winner === g.player) { this.shore.react(1, 480); this.snd.hit('cheer'); this.rain(); } }
    if (this.rw && g.scene === 'reward') { const R = this.rw; R.t += real; while (R.cue.length && R.t > R.cue[0][0]) this.snd.hit(R.cue.shift()[1]); }
  }
  rain() { const [x0, x1, y] = this.plane.window(), w = x1 - x0; for (let i = 0; i < 44; i++) this.fx.scatter(x0 + rnd() * w, y - 10 - rnd() * 150, 0, 1, PAPER, 1.25, 0.25); for (const p of this.fx.chips.slice(-44)) { p.life = 260; p.vy = Math.abs(p.vy) * 0.3; } }

  // ---------- drawing: called from src/render.js, in stage units unless noted ----------
  scenery(ctx, backdrop, dark) { this.plane.scenery(ctx, this.r, backdrop, this.shore, this, dark); }
  front(ctx) { this.plane.front(ctx, this); this.r.base(ctx); }
  keep(f, x, y, layer) { const i = f === this.game.player ? 0 : 1; this.plane.keep(i, layer, x, f, this.figs[i]); }
  under(ctx) {
    if (this.dim > 0.01) { const s = glow(); ctx.globalAlpha = this.dim; ctx.drawImage(s, this.dimX - 1500, G - 1590, 3000, 3000); ctx.globalAlpha = 1; }
    if (this.night > 0) this.theatre(ctx);
    this.fx.drawBack(ctx, prop);
  }
  // the last blow: the lamp goes down everywhere but behind the two, and they are what they are made of, shadows on a cloth
  theatre(ctx) { const [l, r, t] = this.plane.window(), n = this.night, x = this.nightX ?? 240; ctx.fillStyle = '#1a0710'; ctx.globalAlpha = 0.8 * n; ctx.fillRect(l - 20, t - 20, r - l + 40, G - t + 300); const s = this.plane.pool; if (s) { ctx.globalAlpha = n; for (const R of [250, 170]) ctx.drawImage(s, x - R, G - 96 - R, R * 2, R * 2); } ctx.globalAlpha = 1; }
  fig(f) { return this.figs[f === this.game.player ? 0 : 1]; }
  // what drawPuppet needs on top of its own options
  dress(o, f, x, y) {
    const i = f === this.game.player ? 0 : 1, F = this.figs[i], c = this.cloth[i], out = f.state === 'ko' && f.grounded; c.x = x; c.y = y; c.f = f.facing; c.dt = this.dt * (this.game.hitstop > 0 ? 0.25 : this.game.timeScale); c.wind = wind(this.t) * 0.13;
    c.sash = !!i || !!this.r.dollState?.plates?.some(isSash); o.cloth = c; o.hide = i ? null : hideHero; o.flap = F.flap; o.sway += F.sway; o.rods = !out && !(f.state === 'ko');
    if (F.rim > 0) { o.tint = '#fff2c4'; o.tintA = 0.5; } else if (o.tint === '#ffffff') o.tint = null; if (this.night > 0.03) { o.tint = '#180604'; o.tintA = 0.94 * this.night; } return o;
  }
  // the path of whatever is doing the hitting, kept for a few pictures after the blow has gone out
  swipe(ctx, f, J, x, y) {
    const i = f === this.game.player ? 0 : 1, T = this.trace[i], m = f.move; if (f.state !== 'attack' || !m || m.shockwave) { if (T.length && f.state !== 'attack') T.length = 0; return; }
    const st = (m.tell || 0) + m.startup, q = f.mf; if (q < st - 3 || q > st + m.active + 5) { T.length = 0; return; }
    if (this.game.hitstop <= 0 && q <= st + m.active && !(f.hitDone && T.length > 3)) { const P = MOVE_POSES[m.pose]?.strike, foot = m.pose === 'sweep' || J.fF.y < -40 * f.def.scale, h = foot ? J.fF : J.hB.x > J.hF.x + 6 ? J.hB : J.hF; if (P && (!T.length || Math.hypot(T[T.length - 2] - x - h.x * f.facing, T[T.length - 1] - y - h.y) > 2)) { T.push(x + h.x * f.facing, y + h.y); T.at = this.clock; } if (T.length > 18) T.splice(0, 2); }
    const heavy = m.kind === 'heavy', k = 1 - (this.clock - (T.at || 0)) / 0.16; if (k > 0) this.fx.drawArc(ctx, T, x, y - 92 * f.def.scale, (heavy ? 17 : 7) * f.def.scale * k, heavy ? '#ffe08a' : '#fff3d0');
  }

  // ---------- signs (glass px, src/screens.js helpers) ----------
  drawIntro(ctx, scr) {
    const g = this.game, T = g.introT, Q = scr.glass(ctx), cx = Q.w / 2, st = g.stage; ctx.save();
    if (T >= LAND + 2 && T < STAMP) {
      const u = clamp((T - LAND - 2) / 6, 0, 1), out = clamp((STAMP - T) / 6, 0, 1), k = 1 + 0.35 * (1 - u) * (1 - u), w = Math.min(Q.w - 24, 270), h = 72, y = 62; ctx.globalAlpha = Math.min(1, u * 2) * out;
      ctx.translate(cx, y + h / 2); ctx.scale(k, k); ctx.translate(-cx, -y - h / 2); drawPlate(ctx, 'sheet', cx - w / 2, y, w, h, Q.K); cut(ctx, shortName(st.boss.name), cx, y + 27, 34, { K: Q.K }); say(ctx, `${st.bell}・鐘守　限時 ${Math.round(g.timer / 60)} 秒，比血量`, cx, y + 56, 14, '#ffdf9e');
    } else if (T >= STAMP) { const u = T - STAMP, k = u < 3 ? 1.5 - u * 0.2 : u < 6 ? 0.92 + (u - 3) * 0.027 : 1; ctx.globalAlpha = clamp((C.round.introFrames - T) / 6, 0, 1); scr.boardAt(ctx, '開始', cx, Q.h * 0.33, 54, Q.K, k); }
    ctx.restore(); this.r.base(ctx);
  }
  drawBanner(ctx, scr) {
    const g = this.game, u = g.koTime - KO_SIGN; if (u < 0) return; const Q = scr.glass(ctx), k = u < 0.07 ? 1.7 - u * 10 : u < 0.16 ? 0.94 + (u - 0.07) * 0.7 : 1; ctx.save(); ctx.globalAlpha = Math.min(1, u * 14 + 0.2);
    scr.boardAt(ctx, g.koText, Q.w / 2, Q.h * 0.31, 62, Q.K, k); ctx.restore(); this.r.base(ctx);
  }
  drawCombo(ctx, x0, y) {                          // HUD px; the numbers belong to the man being hit, the count to the player
    const c = this.combo, u = this.t - c.at; if (c.n < 2 || u > 1.3) return; const k = u < 0.05 ? 1.55 : u < 0.13 ? 1.55 - (u - 0.05) * 6.8 : 1, px = Math.min(40, 27 + c.n * 2); ctx.save(); ctx.globalAlpha = clamp((1.3 - u) * 5, 0, 1); ctx.translate(x0 + 2, y + 6); ctx.rotate(-0.05); ctx.scale(k, k);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const put = (s, x, yy, p, col) => { ctx.font = serif(p); ctx.lineWidth = p * 0.24; ctx.strokeStyle = '#1c0a05'; ctx.strokeText(s, x, yy); ctx.fillStyle = col; ctx.fillText(s, x, yy); };
    put(String(c.n), 0, 0, px, '#ffd95e'); const w = ctx.measureText(String(c.n)).width; put('連擊', w + 6, 4, 19, '#fff0cd'); put(`共 ${c.dmg}`, 1, px * 0.5 + 14, 14, '#ffc24a'); ctx.restore();
  }

  // the card after the fight comes on in beats; its buttons work from the first moment
  onReward(el, r) {
    if (!el.querySelector('.card')) return; const on = this.on; el.classList.toggle('juice', on); if (!on) return; const n = r.lines.length, cue = [[0.2, 'stamp']];
    const D = r.drops.length, late = 0.34 + D * 0.3; el.querySelectorAll('.drop').forEach((x, i) => { x.style.setProperty('--d', `${0.3 + i * 0.3}s`); cue.push([0.5 + i * 0.3, 'reveal']); });
    el.querySelectorAll('.pay li').forEach((x, i) => { x.style.animationDelay = `${0.35 + i * 0.12}s`; cue.push([0.37 + i * 0.12, 'tick']); });
    el.querySelectorAll('.chr').forEach((x, i) => { const d = Math.max(late, 0.35 + n * 0.12) + i * 0.2; x.style.setProperty('--d', `${d}s`); cue.push([d + 0.12, 'stamp']); });
    this.rw = { t: 0, cue: cue.sort((a, b) => a[0] - b[0]) };
  }
}
const hideHero = (p) => isTail(p) || isSash(p);
let GLOW = null;
function glow() { if (GLOW) return GLOW; GLOW = document.createElement('canvas'); GLOW.width = GLOW.height = 300; const g = GLOW.getContext('2d'), q = g.createRadialGradient(150, 150, 8, 150, 150, 46); q.addColorStop(0, 'rgba(30,10,20,0)'); q.addColorStop(0.35, 'rgba(30,10,20,0.25)'); q.addColorStop(1, 'rgba(30,10,20,1)'); g.fillStyle = q; g.fillRect(0, 0, 300, 300); return GLOW; }

const CSS = `#eqSet .seg.four{grid-template-columns:44px repeat(4,minmax(0,1fr))}#reward.juice .card{animation:jz-in .42s cubic-bezier(.2,1.35,.4,1) both}#reward.juice #rwTitle img{animation:jz-stamp .34s .16s cubic-bezier(.3,1.5,.5,1) both}
#reward.juice .pay li{animation:jz-row .28s ease-out both}#reward.juice .drop{animation:jz-drop .46s var(--d) cubic-bezier(.25,1.4,.4,1) both}#reward.juice .drop canvas{animation:jz-lit .6s calc(var(--d) + .16s) ease-out both}
#reward.juice .drop>:not(canvas){animation:jz-row .3s calc(var(--d) + .3s) ease-out both}#reward.juice .chr{animation:jz-row .28s var(--d) ease-out both}#reward.juice .chr .seal{animation:jz-stamp .3s calc(var(--d) + .1s) cubic-bezier(.3,1.5,.5,1) both}
@keyframes jz-in{from{opacity:0;transform:translateY(46px) scale(.96)}}@keyframes jz-stamp{from{opacity:0;transform:scale(1.9) rotate(-5deg)}}@keyframes jz-row{from{opacity:0;transform:translateX(-16px)}}@keyframes jz-drop{from{opacity:0;transform:translateY(-30px) rotate(-4deg)}}@keyframes jz-lit{from{filter:brightness(0)}60%{filter:brightness(1.5)}to{filter:none}}
@media (prefers-reduced-motion:reduce){#reward.juice *{animation:none!important}}`;

export function install({ game, renderer, sfx, view, equipUI }) {
  const s = new Show(game, renderer, sfx, view), wrap = (o, k, f) => { const was = o[k].bind(o); o[k] = (...a) => f(was, ...a); };
  game.show = renderer.show = s; game.fx = new ShowFX(s); const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  wrap(game, 'resetFight', (was) => { was(); s.reset(); });
  wrap(game, 'step', (was) => { const held = game.hitstop > 0; was(); s.tick(held); });
  wrap(game, 'onActive', (was, f, m) => { s.x = s.pan(f.x); s.blowPose = m.pose; was(f, m); if (s.on) s.swing(f, m); });
  wrap(game, 'applyHit', (was, a, t, box, m = a.move) => {
    if (!s.on) return was(a, t, box, m); const h = t.hurtbox(), cx = (Math.max(box.x, h.x) + Math.min(box.x + box.w, h.x + h.w)) / 2, cy = (Math.max(box.y, h.y) + Math.min(box.y + box.h, h.y + h.h)) / 2, hp = t.hp, scene = game.scene, done = a.hitDone; s.x = s.pan(cx); s.blowPose = m.pose;
    was(a, t, box, m); if (!t.isInvuln() || t.state === 'knockdown' || t.state === 'ko') if (a.hitDone !== done || t.t === 0) s.blow(a, t, m, cx, cy, hp - t.hp, scene);
  });
  const NAME = { hit: 'light', hitHeavy: 'heavy', block: 'block', whiff: 'swing', whiffHeavy: 'swingHeavy', win: 'win', lose: 'lose' };
  wrap(sfx, 'play', (was, name, arg) => { if (!s.on || !s.snd.live()) return was(name, arg); if (NAME[name]) return s.snd.hit(NAME[name], s.x || 0); if (WARN.has(name)) s.snd.band.dip(0.16, 0.5, 0.25); if (name === 'perfect') s.snd.band.dip(0.35, 0.3, 0.3); if (name === 'ko') s.snd.hit('ko', s.x || 0); if (name === 'shock') s.snd.hit('land', s.x || 0); was(name, arg); });
  wrap(renderer, 'draw', (was, g, alpha) => { s.frame(alpha); was(g, alpha); });
  // 設定 → 聲音, 配樂 (only here: the game itself has no such switches yet)
  const seg = (name, key, list, cur) => `<div class="seg${list.length > 3 ? ' four' : ''}" role="radiogroup" aria-label="${name}"><span>${name}</span>${list.map(([k, n]) => `<button class="bt${cur === k ? ' on' : ''}" data-${key}="${k}" aria-pressed="${cur === k}">${n}</button>`).join('')}</div>`;
  wrap(equipUI, 'renderSet', (was) => {
    was(); const el = equipUI.setEl, at = el.querySelector('#pfLeft'); if (!at) return; at.insertAdjacentHTML('beforebegin', seg('聲音', 'snd', [['all', '開'], ['off', '靜音']], s.mode) + seg('配樂', 'song', SONGS, s.snd.piece) + `<p class="hint">${Object.entries(PIECES).map(([k, p]) => `${'一二三'[k - 1]} ${p.name}`).join('　')}。按了就會放給你聽。</p>`);
    el.querySelectorAll('[data-snd]').forEach((b) => (b.onclick = () => { b.blur(); s.setMode(b.dataset.snd); sfx.play('ui'); equipUI.renderSet(); })); el.querySelectorAll('[data-song]').forEach((b) => (b.onclick = () => { b.blur(); sfx.play('ui'); s.song(+b.dataset.song); equipUI.renderSet(); }));
  });
  // the pause screen → 配樂, under what is already there
  wrap(game, 'menuButtons', (was) => { const L = was(); if (!s.on || !game.paused) return L; const U = view.ui, W = U.w, low = Math.max(...L.map((b) => b.y + b.h)), w = Math.min(82, (W - 100 - 24) / 4), x = (W - 4 * w - 24 - 60) / 2 + 60; return [...L, ...SONGS.map(([k, n], i) => ({ id: 'song-' + k, on: s.snd.piece === k, label: n, x: x + i * (w + 8), y: low + 14, w, h: 44, tap: () => { sfx.play('ui'); s.song(k); } }))]; });
  wrap(renderer.scr, 'drawPause', (was, ctx, g) => { was(ctx, g); if (!s.on) return; const U = renderer.uiBegin(ctx), b = game.menuButtons().find((x) => x.id === 'song-1'); say(ctx, '配樂', b.x - 30, b.y + 22, 17, '#d3b184'); renderer.uiEnd(ctx); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { s.hearT = 0; s.snd.frame(false, 0, false); } });
  return s;
}
