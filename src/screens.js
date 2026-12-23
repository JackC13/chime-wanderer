// The canvas screens outside the fight (title, ending) in the look of docs/art/ar-title.png: a lamp-lit cloth with big
// puppets on a red floor strip, dark cut paper round it. Laid out in UI units (view.ui, see src/main.js); what stands still
// is baked once per layout, only the puppets and the bell are drawn every frame.
import { CONFIG as C } from './config.js';
import { POSES } from './poses.js';
import { newJoints, solveInto } from './joints.js';
import { outfitPlates, makeLayer, drawDoll } from './doll.js';
import { bossPlates, trimBosses } from './bosspuppet.js';
import { makePlate } from './pkit.js';
import { begin, end, lay, cloth, cloud, sea, rock, pc, rect, bellDef, L, X } from './scenery.js';
import { texture } from './lampkit.js';
import { ENDING, ENDING_RING0, ENDING_RING, FINAL_TEXT } from './stages.js';
import { INK, CREAM, DIM, LINE, mix, f, drawPlate, say, cut, board, drawBoard, rowBell, wrapText, hintLines } from './skin.js';

const TAU = Math.PI * 2, NUM = '一二三四五六七';
const UPRIGHT = [0, 0.05, 1.2, 1.98, 0.9, 0.9, 18, 0, -20, 0, 55, 0], HOLD = { erlang: UPRIGHT, wukong: [0.02, 0, 1.1, 1.9, 0.45, 2, 18, 0, -20, 0, 55, 0] };     // a long weapon stands upright (as on the approved board)
const k0 = (btns) => Math.min(...btns.map((b) => b.x));
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
export const shortName = (n) => n.split('·').pop().trim();

// ---------- the lit stage every one of these screens stands on ----------
// v: { s, dpr, w, h, ox, oy } (as the renderer's view); o: { cx, G floor line, x1 right end of the cloth, beam: y | null }
export function paintLitStage(ctx, v, { cx, G, beam = null, x0 = -400, x1 = 2400, under = false }) {
  ctx.setTransform(v.s * v.dpr, 0, 0, v.s * v.dpr, 0, 0); begin(ctx, v);
  ctx.save(); ctx.beginPath(); ctx.rect(x0, -400, x1 - x0, 2400); ctx.clip();
  const R = Math.max(240, G * 0.62);
  cloth([[0, '#fffbe9'], [0.4, '#fce3a6'], [0.72, '#dfa258'], [1, '#6e3416']], { x: cx, y: G - R * 0.42, rx: R * 1.25, ry: R * 1.12 });
  const L0 = Math.max(x0, -v.ox - 30), L1 = Math.min(x1, v.w - v.ox + 30);
  if (beam !== null) { lay(cloud('red', L0 + 74, beam + 46, 112, 1), { a: 0.75, u: 1 }); lay(cloud('green', L1 - 74, beam + 70, 108, -1), { a: 0.7, u: 1 }); }
  lay([rock('iron', L([[L0 - 20, G - 40], [L0 + 34, G - 116], [L0 + 66, G - 96], [L0 + 104, G - 128], [L0 + 150, G - 60], [L0 + 170, G], [L0 - 20, G]]), 3), rock('iron', L([[L1 - 160, G], [L1 - 116, G - 88], [L1 - 80, G - 76], [L1 - 40, G - 122], [L1 + 20, G - 60], [L1 + 20, G]]), 5, -1)], { a: 0.4, u: 0.8 });
  for (let i = 0; i < 3; i++) lay(sea(i === 1 ? 'green' : 'blue', L0 - 20, L1 + 20, G - 60 + i * 21, G + 12, 23, i * 23), { a: 0.72, u: 0.9 });
  if (beam !== null) lay(pc('brown', rect(L0 - 20, beam, L1 - L0 + 40, 17), { rim: 1.6, holes: (q) => { for (let x = cx - 26 * 40; x < L1 + 20; x += 26) { X.lozenge(q, x, beam + 8.5, 8, 4); X.dot(q, x + 13, beam + 8.5, 1.7); } } }), { solid: true, u: 1 });
  lay(pc('red', rect(L0 - 20, G, L1 - L0 + 40, 15), { rim: 1.6, holes: (q) => { for (let x = cx - 24 * 40; x < L1 + 20; x += 24) { X.ruyi(q, x, G + 7, 4); X.dot(q, x + 12, G + 7.5, 1.7); } } }), { solid: true, u: 1 });
  if (under) { ctx.fillStyle = '#160a08'; ctx.fillRect(L0 - 20, G + 15, L1 - L0 + 40, 900); ctx.fillStyle = 'rgba(214,98,32,0.36)'; ctx.beginPath(); X.surf(ctx, L0 - 20, L1 + 20, v.h - v.oy + 2, 8, 2); ctx.fill('evenodd'); }
  ctx.restore(); end();
}
// dark cut paper; edge: 'top' (a scalloped hem at y) or 'left' (at x)
export function paintPaper(ctx, v, edge, at, low = true) {
  ctx.setTransform(v.s * v.dpr, 0, 0, v.s * v.dpr, 0, 0); ctx.save(); ctx.translate(v.ox, v.oy);
  const l = -v.ox - 2, t = -v.oy - 2, r = v.w - v.ox + 2, b = v.h - v.oy + 2, top = edge === 'top';
  const P = (o) => { ctx.beginPath(); if (top) { ctx.moveTo(l, b); for (let x = l; x <= r; x += 2) ctx.lineTo(x, at + o - Math.abs(Math.sin((x + 4) / 30 * Math.PI)) * 7); ctx.lineTo(r, b); } else { ctx.moveTo(r, t); for (let y = t; y <= b; y += 2) ctx.lineTo(at + o - Math.abs(Math.sin((y + 4) / 30 * Math.PI)) * 7, y); ctx.lineTo(r, b); } ctx.closePath(); };
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10 * v.s * v.dpr; P(0); ctx.fillStyle = '#1b0c09'; ctx.fill(); ctx.restore();
  const g = top ? ctx.createLinearGradient(0, at, 0, b) : ctx.createLinearGradient(at, 0, r, 0); g.addColorStop(0, '#26120d'); g.addColorStop(1, '#0f0605'); P(8); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.stroke();
  ctx.save(); P(8); ctx.clip(); texture(ctx, 'cloth', l, t, r - l, b - t, 0.5, 0.7);
  if (low) { ctx.fillStyle = 'rgba(214,98,32,0.36)'; ctx.beginPath(); X.surf(ctx, top ? l : at, r, b - 2, 8, 2); ctx.fill('evenodd'); }
  ctx.restore(); ctx.restore();
}

export class Screens {
  constructor(R) { this.R = R; this.J = newJoints(); this.pose = POSES.idle.slice(); this.bakes = new Map(); this.bellAt = -9; }
  drop() { this.bakes.clear(); }                                 // resize
  let() { if (this.bakes.size) this.bakes.clear(); this.pup = null; }   // a fight starts: give the memory back
  baked(key, paint) {
    let c = this.bakes.get(key); if (c) return c; this.bakes.clear();
    const cv = this.R.canvas; c = canvas(cv.width, cv.height); paint(c.getContext('2d')); this.bakes.set(key, c); return c;
  }
  sceneView() { const v = this.R.view, U = v.ui; return { s: U.s, dpr: v.dpr, w: v.w * v.s / U.s, h: v.h * v.s / U.s, ox: U.ox / U.s, oy: U.oy / U.s }; }

  // ---------- puppets, at this screen's own size ----------
  puppet(ctx, game, key, S, x, y, facing, z, ph, t) {
    const U = this.R.view.ui, K = U.s * this.R.view.dpr * z, P = this.pup && this.pup.K === K ? this.pup : (this.pup = { K, layer: makeLayer(K), boss: null });
    let plates;
    if (key) { if (P.boss !== key) { trimBosses([key], K); if (this.R.dollState) this.R.dollState.set = ''; P.boss = key; } plates = bossPlates(key, K, S); }
    else { if (P.outfit !== game.outfit) { P.outfit = game.outfit; P.plates = outfitPlates(game.outfit, K * S); } plates = P.plates; }
    const p = this.pose, b = Math.sin(t * 2.2 + ph); for (let i = 0; i < 12; i++) p[i] = (HOLD[key] || POSES.idle)[i];
    p[10] += b * 1.2; p[0] += b * 0.015; p[2] += b * 0.03;
    const q = ctx.createRadialGradient(x, y - 78 * z, 8, x, y - 78 * z, 92 * z); q.addColorStop(0, 'rgba(255,244,206,0.66)'); q.addColorStop(0.6, 'rgba(255,236,186,0.32)'); q.addColorStop(1, 'rgba(255,232,180,0)');
    ctx.fillStyle = q; ctx.fillRect(x - 92 * z, y - 170 * z, 184 * z, 170 * z);      // clean lamp behind each one
    ctx.fillStyle = 'rgba(30,8,2,0.42)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 34 * z * S, 4.5, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.scale(facing * z, z);
    drawDoll(ctx, P.layer, plates, solveInto(p, S, this.J), S, 0, 0, { sway: Math.sin(t * 2.4 + ph) * 0.8, t, shadow: true, rods: false, bow: plates.design?.bow });
    ctx.restore();
  }
  bell(ctx, h, x, y, rot, glow) {
    const K = this.R.view.ui.s * this.R.view.dpr, key = h.toFixed(1) + '@' + K.toFixed(3); if (this.bellKey !== key) { this.bellKey = key; this.bellP = makePlate(bellDef(h, 'gold', 0), K); }
    const p = this.bellP; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(p.lit, p.x, p.y, p.lw, p.lh); ctx.drawImage(p.cv, p.x, p.y, p.w, p.h);
    if (glow > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, glow) * 0.45; ctx.drawImage(p.lit, p.x, p.y, p.lw, p.lh); }
    ctx.restore();
  }

  button(ctx, b, K) {
    const ink = drawPlate(ctx, b.lit ? 'lit' : 'dim', b.x, b.y, b.w, b.h, K), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    if (b.cut) cut(ctx, b.cut, cx, cy, b.px, { dark: b.lit, gap: b.px * 0.7 });
    else if (b.sub) { say(ctx, b.label, cx, cy - 10, b.px || 18, ink, 900); say(ctx, b.sub, cx, cy + 12, 15.5, b.lit ? ink : DIM, 700); }
    else say(ctx, b.label, cx, cy + 0.5, b.px || 18, ink, 900);
  }

  // ---------- title ----------
  titleLayout(game) {
    const U = this.R.view.ui, W = U.w, H = U.h, port = W < 600, P = game.progress, best = P.d.run?.best, first = !P.d.fights && !P.d.run.runs, k = {};
    const sub = best ? (best.cleared ? '最佳　四島全破' : `最佳　勝 ${best.wins} 場`) : '';
    const rows = (x, w, yGo, hGo, yRow, hRow) => {
      const g = 9, wSet = 74, wHelp = Math.round((w - wSet - 2 * g) * 0.46), wRun = w - wSet - wHelp - 2 * g;
      return [{ id: 'go', cut: '鳴鐘', px: 30, lit: true, x, y: yGo, w, h: hGo },
        { id: 'rogue', label: '連續闖關', sub, x, y: yRow, w: wRun, h: hRow },
        { id: 'help', label: '操作說明', sub: first ? '先看這裡' : '', lit: first, x: x + wRun + g, y: yRow, w: wHelp, h: hRow },
        { id: 'set', label: '設定', x: x + w - wSet, y: yRow, w: wSet, h: hRow }];
    };
    if (port) {
      const w = W - 36, yRow = H - 66, yGo = yRow - 74, yLab = yGo - 24, yBell = yLab - 78;
      Object.assign(k, { port, G: yBell - 34, cx: W / 2, x1: 9999, board: [W / 2, 0, Math.min(76, (W - 88) / 4.42)], purse: 20, bells: [9, yBell, (W - 18) / 7], lab: [W / 2, yLab], btns: rows(18, w, yGo, 62, yRow, 54) });
      const tall = k.G; k.board[1] = tall > 520 ? 108 : 90; if (tall < 460) k.board[2] *= 0.88;
      k.beam = k.board[1] + k.board[2] * 0.71 + (tall > 520 ? 20 : 8); k.z = Math.max(1.05, Math.min(1.45, (tall - k.beam - 40) / 215)); k.bell = Math.min(172, Math.max(92, (tall - k.beam) * (tall < 460 ? 0.45 : 0.5))); k.px = [W * 0.235, W * 0.79];
    } else {
      const pw = Math.max(348, W * 0.42), x = W - pw + 10, w = pw - 22, y = Math.max(0, (H - 405) / 2) + 14;
      Object.assign(k, { port, G: H - 30, x1: W - pw - 6, purse: y + 14, bells: [x, y + 62, w / 7], lab: [x + w / 2, y + 150], btns: rows(x, w, y + 178, 72, y + 274, 58) });
      k.cx = k.x1 / 2; k.board = [k.cx, 54, Math.min(66, (k.x1 - 70) / 4.42)]; k.beam = 108; k.z = Math.min(1.3, (H - 170) / 190); k.bell = 128; k.px = [k.x1 * 0.2, k.x1 * 0.8]; k.pw = pw;
    }
    return k;
  }
  drawTitle(ctx, game) {
    const R = this.R, v = R.view, U = v.ui, K = U.s * v.dpr, t = game.time, k = this.titleLayout(game), sel = game.titleAt, st = game.stages[sel], P = game.progress;
    const bg = this.baked('title', (g) => {
      const V = this.sceneView(); g.fillStyle = '#120605'; g.fillRect(0, 0, 1e5, 1e5);
      paintLitStage(g, V, { cx: k.cx, G: k.G, beam: k.beam, x1: k.port ? 9999 : k.x1 + 12, under: !k.port }); paintPaper(g, V, k.port ? 'top' : 'left', k.port ? k.G + 22 : k.x1);
      g.setTransform(K, 0, 0, K, U.ox * v.dpr, U.oy * v.dpr);
      const [bx, by, bs] = k.board; g.fillStyle = 'rgba(28,8,4,0.6)'; g.strokeStyle = '#1c0a05'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(bx + s * bs * 1.75, -60); g.lineTo(bx + s * bs * 1.75, by - bs * 0.6); g.stroke(); }
      if (k.port) { const q = g.createLinearGradient(0, -U.oy / U.s, 0, 46); q.addColorStop(0, 'rgba(20,6,3,0.92)'); q.addColorStop(0.6, 'rgba(20,6,3,0.7)'); q.addColorStop(1, 'rgba(20,6,3,0)'); g.fillStyle = q; g.fillRect(-60, -U.oy / U.s - 2, U.w + 120, 50 + U.oy / U.s); }
      drawBoard(g, '鳴鐘巡者', bx, by, bs, K);
      const [x0, y0, cw] = k.bells; g.strokeStyle = '#8a5020'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 - 9, y0 - 1); g.quadraticCurveTo(x0 + cw * 3.5, y0 + 7, x0 + cw * 7 + 9, y0 - 1); g.stroke();   // the cord they hang from
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0); R.uiBegin(ctx);
    // the great bell swings when it is rung
    if (this.sel !== sel) { this.sel = sel; this.selAt = t; }
    const dt = t - (game.titleRing || -9), sw = dt < 4 ? Math.sin(dt * 7) * 0.09 * Math.exp(-dt * 1.4) : Math.sin(t * 0.7) * 0.006;
    this.bell(ctx, k.bell, k.cx, k.beam + 16, sw, dt < 3 ? Math.exp(-dt * 1.5) : 0);
    this.puppet(ctx, game, null, C.player.scale, k.px[0], k.G + 1, 1, k.z, 0, t);
    ctx.save(); ctx.globalAlpha = Math.min(1, 0.25 + (t - this.selAt) * 4);
    this.puppet(ctx, game, st.boss.look.puppet, st.boss.scale, k.px[1], k.G + 1, -1, k.z, 1.7, t); ctx.restore();
    // purse and bells rung
    const xs = k.port ? [16, U.w - 16] : [k.bells[0] + 4, U.w - 16];
    say(ctx, `已鳴 ${P.d.cleared.length ? NUM[P.d.cleared.length - 1] : '零'} ／ 七`, xs[0], k.purse, 16.5, '#ffdf9e', 700, 'left'); say(ctx, `鐘羽 ${P.feathers}`, xs[1], k.purse, 16.5, '#ffdf9e', 700, 'right');
    // seven bells to choose from
    const [x0, y0, cw] = k.bells, hits = [];
    game.stages.forEach((sg, i) => {
      const open = game.titleOpen(i), on = i === sel, x = x0 + cw * (i + 0.5), y = y0 + 4 - Math.abs(i - 3) * 0.8;
      rowBell(ctx, x, y, i, !open ? 'lock' : P.cleared(sg.id) ? 'rung' : 'open', on); hits.push({ id: 'bell', i, open, x: x0 + cw * i, y: y0 - 8, w: cw, h: 66 });
    });
    say(ctx, `${st.bell}　${st.island}　${shortName(st.boss.name)}`, k.lab[0], k.lab[1], 18, CREAM, 700);
    for (const b of k.btns) this.button(ctx, b, K);
    game.titleBtns = [...hits, ...k.btns]; R.uiEnd(ctx);
  }

  // wrapped, centred lines; returns the y below the last one
  para(ctx, text, x, y, maxW, px, col = CREAM, w = 600, lh = px * 1.45) { for (const l of wrapText(ctx, text, maxW, f(px, w))) { say(ctx, l, x, y, px, col, w); y += lh; } return y; }

  // ---------- over the fight: laid out in HUD px (1 css px on a phone, larger on a big window) ----------
  glass(ctx) { const v = this.R.view, u = v.mode === 'deck' ? 1 : Math.max(1, Math.min(2.2, v.s / 0.8)); ctx.setTransform(u * v.dpr, 0, 0, u * v.dpr, (v.px || 0) * v.dpr, (v.py || 0) * v.dpr); return { w: v.pw / u, h: v.ph / u, K: u * v.dpr }; }
  // a board that lands: a touch larger for the first moments
  boardAt(ctx, t, x, y, size, K, k = 1, o) { const b = board(t, size, K, o); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.drawImage(b.cv, b.x, b.y, b.w, b.h); ctx.restore(); return b; }

  drawIntro(ctx, game) {
    const t = game.introT / C.round.introFrames, G = this.glass(ctx), cx = G.w / 2, st = game.stage, r = game.run, minion = r && st.minion; ctx.save();
    if (t < 0.65) {
      ctx.globalAlpha = Math.min(1, t * 6, (0.65 - t) * 14 + 0.2);
      const w = Math.min(G.w - 20, 348), y = Math.min(66, G.h - 150), h = 142; drawPlate(ctx, 'sheet', cx - w / 2, y, w, h, G.K);
      say(ctx, r ? `連續闖關 ${r.at + 1}／${r.total}　${st.island}` : `${st.bell}　${st.island}`, cx, y + 23, 16, '#ffdf9e');
      cut(ctx, minion ? '小兵' : '鳴鐘之戰', cx, y + 58, 38, { K: G.K });
      say(ctx, `${minion ? '' : '鐘守　'}${st.boss.name}`, cx, y + 96, 18, CREAM, 900);
      say(ctx, `限時 ${Math.round(game.timer / 60)} 秒　時間到比剩餘血量（%）`, cx, y + 122, 14, DIM);
    } else { const u = (t - 0.65) / 0.35; ctx.globalAlpha = Math.min(1, (1 - u) * 4); this.boardAt(ctx, '開始', cx, G.h * 0.46, 58, G.K, 1 + 0.12 * Math.max(0, 1 - u * 6)); }
    ctx.restore(); this.R.base(ctx);
  }
  drawBanner(ctx, game) {
    const G = this.glass(ctx), cx = G.w / 2, T = game.timeUpInfo, k = 1 + 0.12 * Math.max(0, 1 - game.koTime * 8);
    this.boardAt(ctx, game.koText, cx, G.h * (T ? 0.4 : 0.44), T ? 54 : 72, G.K, k, T ? { dye: 'black' } : undefined);
    if (T) { const tx = `剩餘血量　巡者 ${T.p}%　${T.boss} ${T.b}%`; ctx.font = f(17, 700); const w = Math.min(G.w - 16, ctx.measureText(tx).width + 36), y = G.h * 0.4 + 50; drawPlate(ctx, 'sheet', cx - w / 2, y, w, 38, G.K); say(ctx, tx, cx, y + 19, 17); }
    this.R.base(ctx);
  }
  // 二郎's stance switch / 大聖's 七十二變: the new stance or disguise name, for ~1.1 s
  drawBigName(ctx, game) {
    const n = game.bigName, life = 1.1; if (!n) return; const t = game.time - n.at; if (t < 0 || t > life) return;
    const G = this.glass(ctx), px = 34, y = Math.max(86, G.h * 0.36); ctx.save(); ctx.globalAlpha = Math.min(1, t * 8, (life - t) * 4);
    ctx.font = f(px, 900); const w = Math.min(G.w - 12, ctx.measureText(n.text).width + 56); drawPlate(ctx, 'sheet', (G.w - w) / 2, y - 31, w, 62, G.K); say(ctx, n.text, G.w / 2, y + 1, px, mix(n.color, '#fff2c8', 0.5), 900); ctx.restore(); this.R.base(ctx);
  }
  // landscape: the hint under the HUD, broken at its dash when one line is too long (portrait puts it on the deck)
  drawHint(ctx, game) {
    const h = game.hint; if (!h || game.time > h.until || game.paused) return;
    const G = this.glass(ctx), v = this.R.view, max = Math.min(620, G.w - 210 - ((v.safe?.l || 0) + (v.safe?.r || 0)) * v.s), px = 17;
    if (this.hintT !== h.text || this.hintM !== max) { this.hintT = h.text; this.hintM = max; this.hintL = hintLines(ctx, h.text, max, f(px, 700)); ctx.font = f(px, 700); this.hintW = Math.max(...this.hintL.map((l) => ctx.measureText(l).width)) + 40; }
    const n = this.hintL.length, H = 14 + n * 23, y = 66; ctx.save(); ctx.globalAlpha = Math.min(1, (h.until - game.time) * 2);
    drawPlate(ctx, 'sheet', (G.w - this.hintW) / 2, y, this.hintW, H, G.K); this.hintL.forEach((l, i) => say(ctx, l, G.w / 2, y + 7 + 23 * (i + 0.5), px)); ctx.restore(); this.R.base(ctx);
  }

  // ---------- pause ----------
  drawPause(ctx, game) {
    const R = this.R; R.dimAll(ctx, 'rgba(12,5,3,0.74)'); const U = R.uiBegin(ctx), K = U.s * R.view.dpr, W = U.w, H = U.h, cx = W / 2, btns = game.menuButtons(), top = Math.min(...btns.map((b) => b.y)), low = Math.max(...btns.map((b) => b.y + b.h)), pw = Math.min(660, W - 10), seg = btns.filter((b) => b.seg), r = game.run;
    if (r) {                                           // where you are, HP and the cards you hold
      const y0 = 8, p = game.player, cards = r.cardsHeld(); drawPlate(ctx, 'sheet', cx - pw / 2, y0, pw, Math.min(H - y0 - 4, low + 14 - y0), K);
      let y = y0 + 44; drawBoard(ctx, '暫停', cx, y, 38, K); y += 46;
      y = this.para(ctx, game.stageLabel(), cx, y, pw - 40, 16.5, CREAM, 700, 23);
      say(ctx, `血 ${Math.max(0, Math.ceil(p.hp))}／${p.def.hp}　已勝 ${r.wins} 戰`, cx, y + 2, 16.5, '#ffcf7a'); y += 30;
      say(ctx, cards.length ? `手上的牌 ${cards.length} 張` : '還沒有牌　每勝一場選一張', cx, y, 16, DIM); y += 20;
      ctx.font = f(16, 700); const rows = []; let row = [], rw = 0;
      for (const c of cards) { const w = ctx.measureText(c.name).width + 40; if (rw + w + 8 > pw - 24 && row.length) { rows.push(row); row = []; rw = 0; } row.push({ c, w }); rw += w + 8; } if (row.length) rows.push(row);
      const max = Math.max(1, Math.floor((top - 8 - y) / 36)), over = rows.length > max, shown = rows.slice(0, over ? Math.max(1, max - 1) : max);
      shown.forEach((q, j) => { let x = cx - (q.reduce((a, t) => a + t.w + 8, -8)) / 2; for (const t of q) { this.chip(ctx, t.c, x, y + j * 36, t.w); x += t.w + 8; } });
      if (over) say(ctx, `還有 ${rows.slice(shown.length).flat().length} 張`, cx, y + shown.length * 36 + 14, 16, DIM);
    } else {
      const y0 = Math.max(4, top - 168); drawPlate(ctx, 'sheet', cx - pw / 2, y0, pw, low + 20 - y0, K); drawBoard(ctx, '暫停', cx, y0 + 62, 50, K);
      const t = game.stageLabel(); ctx.font = f(17, 700); if (ctx.measureText(t).width > pw - 40) { const [a, b] = t.split('　'); say(ctx, a, cx, top - 50, 17); say(ctx, b, cx, top - 25, 17, DIM); } else say(ctx, t, cx, top - 34, 17);
    }
    for (const b of btns) this.button(ctx, { ...b, lit: b.id === 'resume' || b.on, sub: '' }, K);
    if (seg.length) say(ctx, '鏡頭', seg[0].x - 30, seg[0].y + seg[0].h / 2, 17, DIM);
    R.uiEnd(ctx);
  }
  // a held card: the tier shows in the cut of the tag (straight / scalloped / saw-toothed) as well as the dye
  chip(ctx, c, x, y, w) {
    const h = 29, [bg, fg, line, amp, per] = { common: ['#f0dcae', INK, '#7a4a20', 0, 9], rare: ['#a82418', '#fff0d0', '#ffd08a', 1.8, 8], legend: ['#e2a22c', '#2a0e04', '#fff0b8', 3.4, 7] }[c.r];
    ctx.beginPath(); const n = Math.max(2, Math.round(w / per)); const e = (i) => (c.r === 'legend' ? (i % 1 ? amp : 0) : amp * (1 - Math.sin(Math.PI * (i % 1))));
    for (let i = 0; i <= n * 4; i++) ctx.lineTo(x + w * i / (n * 4), y + e(i / 4 === n ? 0 : c.r === 'legend' ? (i % 4 === 2 ? 0.5 : i % 4 ? 0 : 0) : i / 4));
    for (let i = n * 4; i >= 0; i--) ctx.lineTo(x + w * i / (n * 4), y + h - e(i / 4 === n ? 0 : c.r === 'legend' ? (i % 4 === 2 ? 0.5 : 0) : i / 4));
    ctx.closePath(); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 1.3; ctx.stroke();
    say(ctx, c.glyph, x + 17, y + h / 2 + 0.5, 17, fg, 900); say(ctx, c.name, x + 30, y + h / 2 + 0.5, 16, fg, 700, 'left');
  }

  // ---------- ending: seven bells ring one after another, then 大聖's words; the numbers are behind 戰績 ----------
  endLayout(ctx, game) {
    const U = this.R.view.ui, W = U.w, H = U.h, port = W < 600, btns = game.menuButtons(), key = W + '|' + H; if (this.endK?.key === key) return this.endK;
    const [win, tail] = game.stage.text.win.split('　'), paras = [[win, '#ffd98a'], [tail, CREAM], ...ENDING.lines.map((l) => [l, CREAM]), [FINAL_TEXT, DIM]].filter((p) => p[0]), k = { key, port }; let px = 17, h;
    k.tw = port ? W - 32 : W - k0(btns) - 14; k.tx = port ? W / 2 : k0(btns) + k.tw / 2;
    for (;;) { k.px = px; k.lh = px * 1.42; k.rows = paras.map(([t, c]) => ({ l: wrapText(ctx, t, k.tw, f(px, 600)), c })); h = k.rows.reduce((a, r) => a + r.l.length * k.lh + 7, 0); if (px <= 15.5 || h < (port ? H * 0.4 : btns[0].y - 30)) break; px -= 0.5; }
    k.ty = port ? btns[0].y - 14 - h : Math.max(24, (btns[0].y - h) / 2); k.x1 = port ? 9999 : k0(btns) - 16; k.G = port ? k.ty - 38 : H - 30; const sw = port ? W : k.x1; k.cx = sw / 2;
    const s = Math.min(64, (sw - 70) / 4.42) * (k.G < 370 ? 0.8 : 1); k.board = [k.cx, 14 + s * 0.71, s]; k.beam = k.board[1] + s * 0.71 + 8; k.bh = Math.min(50, (sw / 7) * 0.86); k.cw = (sw - 12) / 7;
    k.z = Math.max(0.8, Math.min(1.35, (k.G - k.beam - k.bh - 46) / 172)); k.pxs = [sw * 0.3, sw * 0.72]; return (this.endK = k);
  }
  drawEnding(ctx, game) {
    const R = this.R, v = R.view, U = v.ui, K = U.s * v.dpr, T = game.endT || 0, t = game.time; R.uiBegin(ctx); const k = this.endLayout(ctx, game), btns = game.menuButtons(), fade = (a, n = 26) => Math.max(0, Math.min(1, (T - a) / n));
    const bg = this.baked('ending', (g) => {
      const V = this.sceneView(); g.fillStyle = '#120605'; g.fillRect(0, 0, 1e5, 1e5);
      paintLitStage(g, V, { cx: k.cx, G: k.G, beam: k.beam, x1: k.port ? 9999 : k.x1 + 12, under: !k.port }); paintPaper(g, V, k.port ? 'top' : 'left', k.port ? k.G + 22 : k.x1);
      g.setTransform(K, 0, 0, K, U.ox * v.dpr, U.oy * v.dpr); drawBoard(g, ENDING.title, ...k.board, K);
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0); R.uiBegin(ctx);
    game.stages.forEach((sg, i) => {
      const ring = T - (ENDING_RING0 + i * ENDING_RING), won = game.runStats.some((r) => r.stage === sg.id) || game.progress?.cleared(sg.id), on = ring >= 0 && won, x = k.cx + (i - 3) * k.cw, y = k.beam + 20 + (9 - (i - 3) ** 2) * (k.port ? 1.6 : 1.4);
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, k.beam + 14); ctx.lineTo(x, y); ctx.stroke();
      if (on) { const q = ctx.createRadialGradient(x, y + k.bh * 0.65, 0, x, y + k.bh * 0.65, k.bh); q.addColorStop(0, 'rgba(255,250,214,0.95)'); q.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = q; ctx.fillRect(x - k.bh, y - k.bh * 0.4, k.bh * 2, k.bh * 2.1); }
      ctx.save(); if (!on) ctx.globalAlpha = 0.42; this.bell(ctx, k.bh, x, y, on ? Math.sin(ring * 0.11) * 0.22 * Math.exp(-ring / 130) : 0, on ? 0.35 + Math.exp(-ring / 40) : 0); ctx.restore();
    });
    this.puppet(ctx, game, null, C.player.scale, k.pxs[0], k.G + 1, 1, k.z, 0, t); this.puppet(ctx, game, game.stage.boss.look.puppet, game.stage.boss.scale, k.pxs[1], k.G + 1, -1, k.z, 1.7, t);
    let y = k.ty + k.lh / 2; const t0 = ENDING_RING0 + game.stages.length * ENDING_RING;
    k.rows.forEach((r, i) => { ctx.globalAlpha = fade(t0 - 60 + i * 34); for (const l of r.l) { say(ctx, l, k.tx, y, k.px, r.c, 600); y += k.lh; } y += 7; }); ctx.globalAlpha = 1;
    if (game.endStats) this.drawStats(ctx, game, k, K, btns);
    for (const b of btns) this.button(ctx, { ...b, lit: b.id === 'retry' }, K);
    R.uiEnd(ctx);
  }
  drawStats(ctx, game, k, K, btns) {
    const U = this.R.view.ui, W = U.w, x0 = 8, w = (k.port ? W : k.x1) - 16, y0 = 8, h = (k.port ? btns[0].y - 12 : U.h - 8) - y0, runs = game.runStats, n = game.stages.length; drawPlate(ctx, 'sheet', x0, y0, w, h, K);
    const col = [0.5, 0.66, 0.79, 0.92].map((a) => x0 + w * a), head = y0 + (k.port ? 88 : 30), foot = 62, rh = Math.min(76, (y0 + h - foot - head - 14) / n); if (k.port) say(ctx, '戰績', x0 + w / 2, y0 + 34, 28, CREAM, 900);
    [['用時', ''], ['連擊', ''], ['完美', '格擋'], ['完美', '閃避']].forEach(([a, b], i) => { if (b) { say(ctx, a, col[i], head - 10, 15.5, DIM); say(ctx, b, col[i], head + 8, 15.5, DIM); } else say(ctx, a, col[i], head + 8, 15.5, DIM); });
    game.stages.forEach((sg, i) => {
      const r = runs.find((q) => q.stage === sg.id), y = head + 22 + rh * (i + 0.5), c = !!r || game.progress?.cleared(sg.id); ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 + 14, y - rh / 2); ctx.lineTo(x0 + w - 14, y - rh / 2); ctx.stroke();
      const kb = Math.min(0.9, (rh - 4) / 34); rowBell(ctx, x0 + 34, y - 17 * kb, i, c ? 'rung' : 'open', false, kb); const nm = shortName(sg.boss.name);
      if (rh > 46) { say(ctx, sg.island, x0 + 62, y - 10, 17, CREAM, 700, 'left'); say(ctx, nm, x0 + 62, y + 11, 15.5, DIM, 600, 'left'); } else say(ctx, `${sg.island} ${nm}`, x0 + 60, y, 15.5, CREAM, 700, 'left');
      if (r) [`${(r.frames / 60).toFixed(1)}`, r.maxCombo, r.perfectBlocks, r.perfectDodges].forEach((q, j) => say(ctx, String(q), col[j], y, 17, CREAM, 700)); else say(ctx, c ? '先前已鳴' : '本次未戰', (col[1] + col[2]) / 2, y, 15.5, DIM);
    });
    const sum = (q) => runs.reduce((a, r) => a + r[q], 0), y = head + 22 + rh * n + 12; ctx.strokeStyle = LINE; ctx.beginPath(); ctx.moveTo(x0 + 14, y - 12); ctx.lineTo(x0 + w - 14, y - 12); ctx.stroke();
    say(ctx, '合計', x0 + 62, y + 14, 17, '#ffcf7a', 900, 'left'); [`${(sum('frames') / 60).toFixed(1)}`, Math.max(0, ...runs.map((r) => r.maxCombo)), sum('perfectBlocks'), sum('perfectDodges')].forEach((q, j) => say(ctx, String(q), col[j], y + 14, 17, '#ffcf7a', 900));
  }

  // ---------- the walk between two bells, over the next island's stage ----------
  drawTravel(ctx, game) {
    const R = this.R, t = game.travelT, T = C.round.travelSec, from = game.stage, to = game.stages[game.stageIndex + 1], s = game.stats; R.dimAll(ctx, 'rgba(40,14,4,0.24)');
    const U = R.uiBegin(ctx), K = U.s * R.view.dpr, W = U.w, H = U.h, cx = W / 2, pw = Math.min(620, W - 20), port = W < 600, y0 = port ? H * 0.1 : 22, floor = H - 64, bh = port ? 118 : 88;
    const page = (a, h, fn) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; drawPlate(ctx, 'sheet', cx - pw / 2, y0, pw, h, K); fn(); ctx.restore(); };
    const tall = (txt, px, lh) => wrapText(ctx, txt, pw - 44, f(px, 600)).length * lh, sum = `用時 ${(s.frames / 60).toFixed(1)} 秒　最高 ${s.maxCombo} 連擊　完美格擋 ${s.perfectBlocks}　完美閃避 ${s.perfectDodges}`;
    page(Math.min(1, t * 3) * Math.max(0, Math.min(1, (T * 0.55 - t) * 3)), 112 + tall(from.text.win, 17, 25) + tall(sum, 15.5, 23), () => {
      drawBoard(ctx, '鐘鳴', cx, y0 + 52, 44, K); let y = this.para(ctx, from.text.win, cx, y0 + 108, pw - 44, 17, CREAM, 600, 25);
      this.para(ctx, sum, cx, y + 8, pw - 44, 15.5, DIM, 600, 23);
    });
    page(Math.max(0, Math.min(1, (t - T * 0.5) * 3)), bh + (port ? 84 : 62) + tall(to.travel || '', 17, 25), () => {
      const i = game.stageIndex + 1, y = y0 + 18; if (port) rowBell(ctx, cx, y, i, 'open', true, 2.4); else rowBell(ctx, cx, y, i, 'open', true, 1.7);
      say(ctx, `${to.bell}　${to.island}`, cx, y + bh + (port ? 16 : 4), 24, CREAM, 900); this.para(ctx, to.travel || '沿著棧橋前進……', cx, y + bh + (port ? 58 : 38), pw - 44, 17, '#ffdf9e', 600, 25);
    });
    const x = 60 + (t / T) * (W - 120), ph = t * 9, n = Math.sin(ph), p = this.pose;
    p[0] = 0.12; p[1] = 0; p[2] = 0.85 - n * 0.25; p[3] = 1.75; p[4] = 0.45 + n * 0.25; p[5] = 2; p[6] = 14 + n * 13; p[7] = Math.max(0, Math.cos(ph)) * 7; p[8] = -22 - n * 13; p[9] = Math.max(0, -Math.cos(ph)) * 7; p[10] = 54; p[11] = 0;
    this.walker(ctx, game, x, floor, port ? 1.3 : 0.9, p, t);
    if (t > 0.6) { const l = game.input.touchMode ? '點一下略過' : 'Enter 略過'; ctx.font = f(16, 700); const w = ctx.measureText(l).width + 34; drawPlate(ctx, 'dim', W - w - 10, H - 46, w, 36, K); say(ctx, l, W - 10 - w / 2, H - 27.5, 16); }
    R.uiEnd(ctx);
  }
  walker(ctx, game, x, y, z, pose, t) {
    const K = this.R.view.ui.s * this.R.view.dpr * z, S = C.player.scale, P = this.pup && this.pup.K === K ? this.pup : (this.pup = { K, layer: makeLayer(K), boss: null }); if (P.outfit !== game.outfit) { P.outfit = game.outfit; P.plates = outfitPlates(game.outfit, K * S); }
    ctx.save(); ctx.translate(x, y); ctx.scale(z, z); drawDoll(ctx, P.layer, P.plates, solveInto(pose, S, this.J), S, 0, 0, { sway: Math.sin(t * 6) * 2, t, shadow: true, rods: false }); ctx.restore();
  }
}
