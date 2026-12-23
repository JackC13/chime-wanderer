// Portrait control deck (view.mode 'deck'): the fight plays in a screen at the top, the rest of the phone is the 燈影
// control deck (its look: LANTERN in src/lantern.js): dark lantern paper, unlit until a thumb brings the lamp up behind it.
// Everything is code-drawn. Per layout the static body, the pad and two sprites per button (up / pressed) are baked
// to offscreen canvases; per frame the deck is a handful of drawImage calls + ripples + the status band.
import { CONFIG as C } from './config.js';
import { PREFS } from './prefs.js';
import { LANTERN } from './lantern.js';
import { hintLines } from './skin.js';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- geometry ----------------------------------------
// One source of truth for main.js (screen rect) and input.js (hit areas). CSS px of the canvas.
// The screen is width-fit and between 16:9 and square (CONFIG.deck.maxAspect): whatever the deck doesn't need goes to the fight
// (taller screens show more sky above the HUD; the world is still the same 960-wide stage).
export function deckGeometry(cw, ch, ins, lefty) {
  const D = C.deck, m = D.bezel, W = cw;
  const sw = cw - ins.l - ins.r - 2 * m;
  const u = Math.min(1.15, (cw - ins.l - ins.r) / D.unit);
  const need = (D.statusH + D.ctrlH) * u;
  const avail = ch - ins.t - ins.b - 2 * m;
  const sh = Math.max(sw * 9 / 16, Math.min(sw * (D.maxAspect || 0.8), avail - need - m));
  const screen = { x: ins.l + m, y: ins.t + m, w: sw, h: sh };
  const top = screen.y + sh + m, bottom = ch - ins.b;
  // status band: [震動] [stamina · combo] [暫停] over a hint strip
  const sx = ins.l + 10 * u, sW = W - ins.l - ins.r - 20 * u, rowH = 30, hintH = 50 * Math.max(1, u * 0.95);
  const status = { x: sx, y: top + 6, w: sW, h: rowH + 8 + hintH };
  const pillW = 66;
  const pills = [
    { id: 'haptic', x: sx, y: status.y, w: pillW, h: rowH },
    { id: 'pause', x: sx + sW - pillW, y: status.y, w: pillW, h: rowH },
  ];
  const gauge = { x: sx + pillW + 12, y: status.y + 3, w: sW - 2 * pillW - 24, h: rowH - 6 };
  const hint = { x: sx, y: status.y + rowH + 8, w: sW, h: hintH };
  // controls: anchored to the bottom (thumb reach), lifted a little when the phone is tall
  const cell = D.cell * u, half = cell * 1.5, R = Math.max(28, D.btnR * u), sp = Math.max(2 * R + 4, D.spread * u);
  const zoneTop = status.y + status.h + 10, zoneBot = bottom - 6;
  const slack = Math.max(0, (zoneBot - zoneTop) - D.ctrlH * u);
  const cy = zoneBot - 22 * u - sp - R - Math.min(slack * 0.55, 80);
  const mg = 14 * u, flip = lefty ? (x) => W - x : (x) => x, sgn = lefty ? -1 : 1;
  const padX = flip(ins.l + mg + half + 4), bx = flip(W - ins.r - mg - sp - R * 1.1);
  const mk = (action, label, ox, oy, r) => ({ action, label, x: bx + sgn * ox, y: cy + oy, r, id: null });
  const btns = [
    mk('light', '輕', sp, 0, R * 1.1), mk('heavy', '重', 0, sp, R), mk('guard', '防', -sp, 0, R), mk('dodge', '閃', 0, -sp, R),
    mk('special', '震', -1.22 * sp, -1.36 * sp, Math.max(28, R * 0.92)),
  ];
  // the controls tray (one framed panel across the deck; the pad well and the button plaque group the thumbs)
  const gTop = Math.max(zoneTop, Math.min(btns[4].y - btns[4].r - 16, cy - half - 18)), gBot = Math.min(zoneBot, cy + sp + R + 18 * u);
  const tray = { x: ins.l + 6, y: gTop, w: W - ins.l - ins.r - 12, h: gBot - gTop };
  return { u, screen, top, bottom, W, H: ch, ins, status, pills, gauge, hint, cell, half, cx: padX, cy, btns, tray, mid: W / 2, lefty };
}

// ---------------------------------------------------------------- helpers -----------------------------------------
const rrPath = (g, x, y, w, h, r) => {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
const rr = (g, x, y, w, h, r) => { g.beginPath(); rrPath(g, x, y, w, h, r); };
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };

// ---------------------------------------------------------------- cache + live ------------------------------------
function sprite(K, w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w * K); cv.height = Math.ceil(h * K);
  const g = cv.getContext('2d'); g.setTransform(K, 0, 0, K, (w / 2) * K, (h / 2) * K); draw(g);
  return { cv, w, h };
}
// static deck layer + pad + button sprites for one (layout, dpr); main canvas size in device px
export function bakeDeck(L, dpr, cw, ch) {
  const T = LANTERN, K = dpr;
  const body = document.createElement('canvas'); body.width = cw; body.height = ch;
  const g = body.getContext('2d'); g.setTransform(K, 0, 0, K, 0, 0);
  T.body(g, L);
  const ps = (L.half + 16) * 2;
  g.save(); g.translate(L.cx, L.cy); T.pad(g, L); g.restore();
  const arm = sprite(K, ps, ps, (s) => T.arm(s, L));
  const btn = new Map();
  for (const b of L.btns) {
    const s = (b.r + 14) * 2;
    btn.set(b, [sprite(K, s, s, (s2) => T.button(s2, b, false)), sprite(K, s, s, (s2) => T.button(s2, b, true))]);
  }
  return { body, arm, btn, K, fx: [], last: new Map(), lastPad: '' };
}

// the largest size at which the whole hint fits its panel (laid out once per hint, not per frame)
export function fitHint(baked, ctx, text, Hn, FONT) {
  let f = baked.hintFit;
  if (f?.text !== text) for (const px of [16, 15, 14, 13.5, 13]) {
    const lh = px * (px < 14.5 ? 1.2 : 1.3), lines = hintLines(ctx, text, Hn.w - 20, `700 ${px}px ${FONT}`);
    f = baked.hintFit = { text, px, lh, lines, ok: lines.length * lh <= Hn.h - 4 }; if (f.ok) break;
  }
  return f;
}

export function drawDeck(ctx, game, L, view, R, baked) {
  const inp = game.input, now = performance.now(), T = LANTERN, FONT = T.font, ink = T.ink, dpr = view.dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);            // (the body layer is already down — the renderer draws it first)
  // pad arms
  const P = inp.pad, h = P ? P.h : 0, v = P ? P.v : 0, a = baked.arm;
  const armAt = (rot) => { ctx.save(); ctx.translate(L.cx, L.cy); ctx.rotate(rot); ctx.drawImage(a.cv, -a.w / 2, -a.h / 2, a.w, a.h); ctx.restore(); };
  if (v < 0) armAt(0); if (h > 0) armAt(Math.PI / 2); if (v > 0) armAt(Math.PI); if (h < 0) armAt(-Math.PI / 2);
  const pk = h + ',' + v;
  if (pk !== baked.lastPad) { if (h || v) baked.fx.push({ x: L.cx + h * L.half * 0.62, y: L.cy + v * L.half * 0.62, r: L.cell * 0.4, t: now }); baked.lastPad = pk; }
  // buttons (dimmed when you can't afford them)
  const p = game.player, M = p.def.moves, active = game.fighting && !game.paused;
  for (const b of L.btns) {
    const held = b.id !== null, act = p.def.actions[b.action];
    const cost = act ? M[act].stamina : b.action === 'dodge' ? C.dodge.stamina : 0;
    const s = baked.btn.get(b)[held ? 1 : 0];
    ctx.globalAlpha = !active || p.stamina >= cost ? 1 : 0.5;
    ctx.drawImage(s.cv, b.x - s.w / 2, b.y - s.h / 2, s.w, s.h);
    ctx.globalAlpha = 1;
    if (held && baked.last.get(b) !== b.at) { baked.last.set(b, b.at); baked.fx.push({ x: b.x, y: b.y, r: b.r, t: now }); }
  }
  // press effect: the lamp blooms; 320 ms
  if (baked.fx.length) {
    ctx.save(); baked.fx = baked.fx.filter((f) => now - f.t < 320); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = T.bloom;
    for (const f of baked.fx) { const k = (now - f.t) / 320; ctx.globalAlpha = (1 - k) * 0.25; circ(ctx, f.x, f.y, f.r * (1 + k * 0.7)); ctx.fill(); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  // pills
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const pl of L.pills) {
    const on = pl.id === 'haptic' ? PREFS.haptics : game.paused, down = pl.at && now - pl.at < 140;
    const col = T.pill(ctx, pl, on, down);
    ctx.font = `800 14px ${FONT}`; ctx.fillStyle = col;
    const cx = pl.x + pl.w / 2, cy = pl.y + pl.h / 2 + (down ? 1.5 : 0);
    if (pl.id === 'pause' && !game.paused) {
      // ❚❚ drawn, not typed: the dingbat isn't in every phone font (tofu on some Androids)
      const tw = ctx.measureText('暫停').width, x0 = cx - (tw + 15) / 2;
      ctx.fillRect(x0, cy - 6, 4, 12); ctx.fillRect(x0 + 6.5, cy - 6, 4, 12);
      ctx.fillText('暫停', cx + 7.5, cy);
    } else if (pl.id === 'pause') {                    // a drawn triangle: the typed one turns into an emoji on some phones
      const x0 = cx - (ctx.measureText('繼續').width + 15) / 2; ctx.beginPath(); ctx.moveTo(x0, cy - 6); ctx.lineTo(x0 + 10, cy); ctx.lineTo(x0, cy + 6); ctx.fill(); ctx.fillText('繼續', cx + 7.5, cy);
    } else ctx.fillText(PREFS.haptics ? '震動 開' : '震動 關', cx, cy);
  }
  // gauge: the player's stamina (big, readable) + combo counter on the right
  const G = L.gauge, sf = Math.max(0, Math.min(1, p.stamina / p.staminaMax)), ex = p.state === 'exhausted';
  ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = ink.label; ctx.fillText('氣', G.x, G.y + G.h / 2 + 0.5);
  const cs = game.comboShow, combo = cs && cs.n >= 2 && game.time - cs.at < 1.6 ? cs.n : 0;
  const bx = G.x + 18, bw = G.w - 18 - (combo ? 54 : 0), bh = 10, by = G.y + G.h / 2 - bh / 2;
  ctx.fillStyle = ink.trough; rr(ctx, bx, by, bw, bh, 5); ctx.fill();
  if (sf > 0) { ctx.fillStyle = ex ? '#9a8a78' : sf < 0.25 && Math.floor(game.time * 8) % 2 ? '#ff6a4a' : ink.gauge[0]; rr(ctx, bx, by, Math.max(bh, bw * sf), bh, 5); ctx.fill(); ctx.fillStyle = ex ? '#6a5a4c' : ink.gauge[1]; ctx.fillRect(bx + 4, by + bh - 3, Math.max(0, bw * sf - 8), 2); }
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1; rr(ctx, bx, by, bw, bh, 5); ctx.stroke();
  if (combo) { ctx.textAlign = 'right'; ctx.font = `900 16px ${FONT}`; ctx.fillStyle = '#ffcf5a'; ctx.strokeStyle = '#2a1206'; ctx.lineWidth = 4; ctx.strokeText(`${combo} 連`, G.x + G.w, G.y + G.h / 2 + 1); ctx.fillText(`${combo} 連`, G.x + G.w, G.y + G.h / 2 + 1); }
  // hint strip: the stage's tutorial line; otherwise the bell and its keeper, faint
  const Hn = L.hint, hn = game.hint, showHint = hn && game.time < hn.until && !game.paused;
  ctx.textAlign = 'center';
  if (showHint) {
    const al = Math.min(1, (hn.until - game.time) * 2), { px, lh, lines } = fitHint(baked, ctx, hn.text, Hn, FONT), n = lines.length;
    ctx.font = `700 ${px}px ${FONT}`;
    ctx.globalAlpha = al; ctx.fillStyle = ink.text;
    for (let i = 0; i < n; i++) ctx.fillText(lines[i], Hn.x + Hn.w / 2, Hn.y + Hn.h / 2 + (i - (n - 1) / 2) * lh + 0.5);
    ctx.globalAlpha = 1;
  } else if (!game.paused) {                  // paused: the pause menu already names the bell (no double line)
    ctx.font = `700 14px ${FONT}`; ctx.fillStyle = ink.text; ctx.globalAlpha = 0.7;
    ctx.fillText(game.stageLabel(), Hn.x + Hn.w / 2, Hn.y + Hn.h / 2 + 0.5); ctx.globalAlpha = 1;
  }
}
