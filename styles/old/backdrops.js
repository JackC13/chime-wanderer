// Stage backdrops, one per island: backlit 皮影 paper screens (ported from the classics board, styles/cboard.js).
// Each has paint(g, v) — the static screen, cached to an offscreen canvas — and living(ctx, game, v) — the
// animated bits drawn every frame (the island's bell, lamp flicker, fog / dust / wave marks). Code-drawn only.
import { CONFIG as C } from '../../src/config.js';
import { spline, deco, ellipse, bellShape, pathPoly, M, rng, rgba, TAU } from './pkit.js';

const EDGE = '#3a1e10';
const L = -500;

// Bell swing after a win (game.bellSwing counts frames since the KO), else a faint idle sway.
const bellSwing = (game, t) => (game.bellSwing ? Math.sin(game.bellSwing * 0.09) * 0.22 * Math.exp(-game.bellSwing / 400) : Math.sin(t * 0.7) * 0.01);

// dyed paper laid over the lit screen (multiply), with cut-through holes that glow, and a thin ink edge
function cutPaper(g, col, alpha, pathFn, holes) {
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha; g.fillStyle = col; g.beginPath(); pathFn(); g.fill('evenodd'); g.restore();
  if (holes) { g.save(); g.beginPath(); pathFn(); g.clip(); g.fillStyle = 'rgba(255,242,212,0.85)'; g.beginPath(); holes(); g.fill('evenodd'); g.restore(); }
  g.save(); g.strokeStyle = rgba(EDGE, 0.7); g.lineWidth = 1; g.beginPath(); pathFn(); g.stroke(); g.restore();
}
// the screen itself: an oil lamp behind the centre, paper fibres, faint panel seams
function screenBase(g, v, tint, hot) {
  const ox = v.ox, oy = v.oy, R = v.w + 500;
  const lamp = g.createRadialGradient(ox + 480, oy + 250, 20, ox + 480, oy + 250, 720);
  lamp.addColorStop(0, hot); lamp.addColorStop(0.4, tint[0]); lamp.addColorStop(0.8, tint[1]); lamp.addColorStop(1, tint[2]);
  const top = Math.min(0, oy - 500), H = v.h + 1000 - top;     // the portrait stage is taller than the design box: always fill it all
  g.fillStyle = lamp; g.fillRect(L, top, R - L, H);
  const r = rng(7); g.lineWidth = 0.7;
  for (let i = 0; i < 1300; i++) { const x = L + r() * (R - L), y = Math.min(0, oy - 80) + r() * (v.h + 160), a = r() * TAU, l = 3 + r() * 9; g.strokeStyle = r() < 0.7 ? 'rgba(120,70,30,0.07)' : 'rgba(255,255,240,0.12)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.strokeStyle = 'rgba(120,70,30,0.1)'; g.lineWidth = 1.5; for (let x = ox - 160; x < R; x += 240) { g.beginPath(); g.moveTo(x, top); g.lineTo(x, top + H); g.stroke(); }
}
// stage deck (cut plank strip), the bright pool where the fight happens, and a warm vignette
function screenFinish(g, v, deck) {
  const ox = v.ox, oy = v.oy, R = v.w + 500, ground = oy + C.arena.groundY, top = Math.min(0, oy - 500), H = v.h + 1000 - top;
  cutPaper(g, deck, 0.82, () => g.rect(L, ground, R - L, v.h - ground + 500), () => { for (let row = 0; row < Math.max(6, (v.h - ground) / 22); row++) for (let x = L + (row % 2 ? 35 : 0); x < R; x += 70) g.rect(x + 8, ground + 10 + row * 22, 46, 2.4); });
  const pool = g.createRadialGradient(ox + 480, ground - 80, 10, ox + 480, ground - 80, 340);
  pool.addColorStop(0, 'rgba(255,248,228,0.8)'); pool.addColorStop(1, 'rgba(255,248,228,0)');
  g.fillStyle = pool; g.fillRect(L, top, R - L, H);
  const vg = g.createRadialGradient(ox + 480, oy + 270, 260, ox + 480, oy + 270, 760);
  vg.addColorStop(0, 'rgba(60,20,0,0)'); vg.addColorStop(1, 'rgba(60,20,0,0.45)'); g.fillStyle = vg; g.fillRect(L, top, R - L, H);
}
const waveStrip = (g, R, y, i, col, a, ground) => {
  const top = []; for (let x = L; x <= R; x += 4) top.push({ x, y: y - 5 * Math.sin((x + i * 40) / 26) - 3 * Math.sin((x + i * 13) / 9) });
  const poly = [...top, { x: R, y: ground + 6 }, { x: L, y: ground + 6 }];
  cutPaper(g, col, a, () => pathPoly(g, poly), () => { for (let x = L + 40 + i * 30; x < R; x += 170) M.wave(g, x, y + 16, 9, 0, 1); });
};

// the island's bell: a cut-paper bell hung from a cord, drawn live so it can swing when it rings. Baked once
// per (design, resolution) to a sprite; per frame it's one multiply drawImage (+ a lit wash while it rings).
const bellCache = new Map();
function paperBell(ctx, v, x, y, swing, h, w, dye, cut, lit) {
  const K = (v.s || 1) * (v.dpr || 1), key = dye + h + 'x' + w + '@' + K;
  let b = bellCache.get(key);
  if (!b) {
    const cv = document.createElement('canvas'), W = w + 20, H = h + 30;
    cv.width = Math.ceil(W * K); cv.height = Math.ceil(H * K);
    const g = cv.getContext('2d'); g.setTransform(K, 0, 0, K, (W / 2) * K, 8 * K);
    const shape = bellShape(0, 10, h, w);
    g.strokeStyle = rgba(EDGE, 0.8); g.lineWidth = 2; g.beginPath(); g.moveTo(0, -6); g.lineTo(0, 12); g.stroke();
    cutPaper(g, dye, 0.78, () => pathPoly(g, shape), () => cut(g, h));
    bellCache.set(key, (b = { cv, W, H, shape }));
  }
  ctx.save(); ctx.translate(x, y); ctx.rotate(swing);
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(b.cv, -b.W / 2, -8, b.W, b.H);
  if (lit > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = lit * 0.5; ctx.fillStyle = '#ffd890'; ctx.beginPath(); pathPoly(ctx, b.shape); ctx.fill(); }
  ctx.restore();
}
const ringGlow = (game) => (game.bellSwing ? Math.exp(-game.bellSwing / 90) : 0);
// lamp flicker behind the screen (one cheap additive wash)
function flicker(ctx, v, t, k = 1) {
  const a = (0.025 + 0.02 * Math.sin(t * 7.3) * Math.sin(t * 2.1)) * k;
  if (a <= 0) return;
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,200,120,${a})`; ctx.fillRect(0, 0, v.w, v.h);
  ctx.globalCompositeOperation = 'source-over';
}

// ① 潮腳 — dusk pier: a cut-paper sun, cloud scrolls, wave strips, the bell under a carved timber frame
const dusk = {
  paint(g, v) {
    const ox = v.ox, oy = v.oy, R = v.w + 500, horizon = oy + 300, ground = oy + C.arena.groundY;
    screenBase(g, v, ['#fbe2b0', '#d99c5e', '#8a5030'], '#fff7e0');
    const sx = ox + 700, sy = horizon - 44;
    cutPaper(g, '#ff9a6a', 0.55, () => { for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU, rr = i % 2 ? 46 : 60; i ? g.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr) : g.moveTo(sx + rr, sy); } g.closePath(); });
    cutPaper(g, '#ff6a40', 0.45, () => g.arc(sx, sy, 34, 0, TAU), () => { M.ruyi(g, sx, sy, 16); });
    for (const [cx, cy, w] of [[150, 96, 180], [820, 120, 170], [-90, 140, 120]]) { const x = ox + cx, y = oy + cy; cutPaper(g, '#c9a4d8', 0.5, () => pathPoly(g, deco(spline([[x - w / 2, y + 6], [x - w * 0.3, y - 8], [x, y - 18], [x + w * 0.25, y - 10], [x + w / 2, y + 4], [x + w * 0.2, y + 12], [x - w * 0.3, y + 12]]), 'scallop', 12, 3.4)), () => M.cloud(g, x, y, 7, 0, 1)); }
    for (const [x, w, h] of [[80, 120, 40], [890, 150, 50]]) cutPaper(g, '#8c6ca8', 0.5, () => pathPoly(g, spline([[ox + x - w, horizon + 6], [ox + x - w * 0.45, horizon - h * 0.8], [ox + x, horizon - h], [ox + x + w * 0.5, horizon - h * 0.7], [ox + x + w, horizon + 6]])));
    [['#b4cce6', 0, 0.42], ['#9ab8e0', 46, 0.34], ['#88a8d8', 104, 0.3]].forEach(([c, y0, a], i) => waveStrip(g, R, horizon + y0, i, c, a, ground));
    const bx = ox + 480, top = oy + 150;
    for (const x of [bx - 132, bx + 118]) cutPaper(g, '#6a3a20', 0.85, () => g.rect(x, top, 14, ground - top));
    cutPaper(g, '#5a2e18', 0.88, () => { g.moveTo(bx - 176, top - 4); g.quadraticCurveTo(bx - 90, top - 20, bx, top - 46); g.quadraticCurveTo(bx + 90, top - 20, bx + 176, top - 4); g.lineTo(bx + 160, top + 4); g.lineTo(bx - 160, top + 4); g.closePath(); }, () => { for (let i = -2; i <= 2; i++) M.cloud(g, bx + i * 44, top - 14 - (2 - Math.abs(i)) * 6, 5, 0, i < 0 ? -1 : 1); });
    screenFinish(g, v, '#8a5a34');
  },
  living(ctx, game, v) {
    const t = game.time, horizon = v.oy + 300;
    // little wave marks riding the sea strips
    ctx.strokeStyle = 'rgba(255,246,226,0.55)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const y = horizon + 20 + (i % 3) * 46, x = ((i * 173 + t * (10 + (i % 3) * 5)) % (v.w + 80)) - 40;
      ctx.beginPath(); ctx.arc(x, y, 6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
    paperBell(ctx, v, v.ox + 480, v.oy + 158, bellSwing(game, t), 80, 74, '#e09a3c', (g, h) => M.ruyi(g, 0, h * 0.42, 10), ringGlow(game));
    flicker(ctx, v, t);
  },
};

// ② 霧港 — night harbour in fog: a moored junk, a line of red paper lanterns (dark until 燕青 is beaten), fog bands
const LANTERNS = 7;
const mist = {
  paint(g, v) {
    const ox = v.ox, oy = v.oy, R = v.w + 500, horizon = oy + 310, ground = oy + C.arena.groundY;
    screenBase(g, v, ['#e4e6dc', '#a8b4b8', '#4e5c68'], '#fbf6e6');
    cutPaper(g, '#f2e4b0', 0.5, () => g.arc(ox + 230, oy + 110, 34, 0, TAU), () => { M.cloud(g, ox + 220, oy + 112, 9, 0, 1); });
    for (const [x, w, h] of [[120, 170, 60], [760, 190, 76], [1060, 120, 40]]) cutPaper(g, '#7e8ea0', 0.42, () => pathPoly(g, spline([[ox + x - w, horizon + 6], [ox + x - w * 0.4, horizon - h * 0.9], [ox + x, horizon - h], [ox + x + w * 0.5, horizon - h * 0.6], [ox + x + w, horizon + 6]])));
    const bx = ox + 760, by = horizon + 24;
    cutPaper(g, '#4e4a52', 0.7, () => { g.moveTo(bx - 110, by - 14); g.quadraticCurveTo(bx, by + 20, bx + 120, by - 22); g.lineTo(bx + 100, by + 6); g.lineTo(bx - 90, by + 8); g.closePath(); }, () => { for (let i = 0; i < 6; i++) M.dot(g, bx - 70 + i * 28, by - 2, 3); });
    cutPaper(g, '#a87a5a', 0.55, () => { g.moveTo(bx - 6, by - 16); g.lineTo(bx - 70, by - 150); g.lineTo(bx + 40, by - 160); g.lineTo(bx + 30, by - 16); g.closePath(); }, () => { for (let i = 1; i < 6; i++) { const y = by - 16 - i * 26; g.rect(bx - 6 - i * 11 + 4, y - 2.5, 34 + i * 12, 4); } });
    [['#b8c6cc', 0, 0.4], ['#98aab4', 52, 0.32]].forEach(([c, y0, a], i) => waveStrip(g, R, horizon + y0, i, c, a, ground));
    for (const [y, a] of [[oy + 250, 0.35], [oy + 330, 0.3]]) cutPaper(g, '#f4f2ea', a, () => pathPoly(g, deco(spline([[L, y + 18], [L, y], [R, y - 4], [R, y + 18]]), 'scallop', 40, 10)));
    // lantern line across the dock + a stone gate whose lintel holds the harbour bell
    const ly = oy + 120; g.strokeStyle = rgba(EDGE, 0.7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(ox - 40, ly - 20); g.quadraticCurveTo(ox + 480, ly + 50, ox + 1000, ly - 20); g.stroke();
    for (let i = 0; i < LANTERNS; i++) { const [x, y] = lanternAt(v, i); cutPaper(g, '#e2502e', 0.6, () => pathPoly(g, ellipse(x, y + 20, 13, 15, 0, 30)), () => M.ruyi(g, x, y + 19, 6)); }
    for (const x of [ox + 40, ox + 920]) cutPaper(g, '#4a3a34', 0.8, () => g.rect(x - 7, oy + 260, 14, ground - oy - 260));
    const gx = ox + 480, gt = oy + 168;
    cutPaper(g, '#5a5a62', 0.62, () => { g.rect(gx - 128, gt, 16, ground - gt); g.rect(gx + 112, gt, 16, ground - gt); g.rect(gx - 150, gt - 14, 300, 16); }, () => { for (let i = -2; i <= 2; i++) M.lozenge(g, gx + i * 52, gt - 6, 6, 3); });
    screenFinish(g, v, '#6a6054');
  },
  living(ctx, game, v) {
    const t = game.time, ground = v.oy + C.arena.groundY;
    paperBell(ctx, v, v.ox + 480, v.oy + 160, bellSwing(game, t), 70, 62, '#5f9a8a', (g, h) => { M.cloud(g, -8, h * 0.45, 7, 0, -1); M.cloud(g, 8, h * 0.45, 7, 0, 1); }, ringGlow(game));
    // the lanterns come back on after the win (the lamplighter's festival lanterns)
    if (game.bellSwing > 0 && game.winner === game.player) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < LANTERNS; i++) {
        const [x, y] = lanternAt(v, i), k = 0.8 + 0.2 * Math.sin(t * 9 + i * 1.7), r = 40;
        const gl = ctx.createRadialGradient(x, y + 20, 2, x, y + 20, r);
        gl.addColorStop(0, `rgba(255,190,110,${0.7 * k})`); gl.addColorStop(1, 'rgba(255,150,80,0)');
        ctx.fillStyle = gl; ctx.fillRect(x - r, y + 20 - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    // drifting fog (pale paper haze in front of the screen, behind the fighters)
    for (let i = 0; i < 5; i++) {
      const w = 260 + (i % 3) * 90, y = ground - 40 - (i % 3) * 70 - (i > 2 ? 140 : 0);
      const x = ((i * 233 + t * (10 + i * 3)) % (v.w + w * 2)) - w;
      const fog = ctx.createRadialGradient(x, y, 10, x, y, w / 2);
      fog.addColorStop(0, 'rgba(244,242,234,0.3)'); fog.addColorStop(1, 'rgba(244,242,234,0)');
      ctx.fillStyle = fog; ctx.beginPath(); ctx.ellipse(x, y, w / 2, 40, 0, 0, TAU); ctx.fill();
    }
    flicker(ctx, v, t, 0.7);
  },
};
function lanternAt(v, i) {
  const ly = v.oy + 120, t = (i + 0.5) / LANTERNS, x = v.ox - 40 + t * 1040;
  return [x, (1 - t) * (1 - t) * (ly - 20) + 2 * (1 - t) * t * (ly + 50) + t * t * (ly - 20)];
}

// ③ 高塔 — high terrace by a many-eaved bell tower; geese crossing; the bell hangs from a carved beam
const tower = {
  paint(g, v) {
    const ox = v.ox, oy = v.oy, R = v.w + 500, ground = oy + C.arena.groundY;
    screenBase(g, v, ['#f6e4c4', '#d8b48a', '#7a5a4a'], '#fffaf0');
    for (const [cx, cy, w] of [[200, 90, 200], [700, 70, 160]]) { const x = ox + cx, y = oy + cy; cutPaper(g, '#d8b8a0', 0.45, () => pathPoly(g, deco(spline([[x - w / 2, y + 6], [x - w * 0.2, y - 16], [x + w * 0.25, y - 10], [x + w / 2, y + 4], [x, y + 12]]), 'scallop', 12, 3.4)), () => M.cloud(g, x, y, 7, 0, 1)); }
    for (let i = 0; i < 7; i++) { const x = ox + 300 + (i - 3) * 26, y = oy + 70 + Math.abs(i - 3) * 13; cutPaper(g, '#4e3e4a', 0.6, () => { g.moveTo(x - 9, y); g.quadraticCurveTo(x, y - 6, x + 9, y - 2); g.quadraticCurveTo(x, y - 1, x - 9, y); }); }
    const tx = ox + 820;
    for (let k = 0; k < 5; k++) {
      const y = oy + 80 + k * 70, w = 70 + k * 12;
      cutPaper(g, '#7a3a2a', 0.65, () => g.rect(tx - w * 0.35, y, w * 0.7, 70), () => { g.rect(tx - 8, y + 18, 16, 30); });
      cutPaper(g, '#4e2a22', 0.8, () => { g.moveTo(tx - w, y + 6); g.quadraticCurveTo(tx - w * 0.4, y - 2, tx, y - 22); g.quadraticCurveTo(tx + w * 0.4, y - 2, tx + w, y + 6); g.lineTo(tx + w * 0.8, y + 10); g.lineTo(tx - w * 0.8, y + 10); g.closePath(); });
      for (const s of [-1, 1]) cutPaper(g, '#e0a040', 0.7, () => pathPoly(g, bellShape(tx + s * w * 0.95, y + 10, 14, 12)));
    }
    const bx = ox + 480, top = oy + 118;
    cutPaper(g, '#5a2e22', 0.82, () => { g.rect(bx - 118, top - 6, 12, ground - top - 50); g.rect(bx + 106, top - 6, 12, ground - top - 50); g.moveTo(bx - 150, top - 4); g.quadraticCurveTo(bx, top - 30, bx + 150, top - 4); g.lineTo(bx + 140, top + 6); g.lineTo(bx - 140, top + 6); g.closePath(); }, () => { for (let i = -1; i <= 1; i++) M.ruyi(g, bx + i * 60, top - 6, 5); });
    cutPaper(g, '#8a4a30', 0.7, () => g.rect(L, ground - 56, R - L, 8), () => { for (let x = L; x < R; x += 34) M.lozenge(g, x, ground - 52, 4, 2.4); });
    for (let x = ox - 60; x < ox + 1020; x += 68) cutPaper(g, '#8a4a30', 0.7, () => g.rect(x, ground - 48, 8, 48), () => M.dot(g, x + 4, ground - 24, 2));
    screenFinish(g, v, '#7a4a32');
  },
  living(ctx, game, v) {
    const t = game.time, horizon = v.oy + 330;
    for (let i = 0; i < 4; i++) {
      const w = 220 + (i % 3) * 80, y = horizon - 150 + (i % 3) * 55;
      const x = ((i * 271 + t * (8 + i * 4)) % (v.w + w * 2)) - w;
      const g = ctx.createRadialGradient(x, y, 6, x, y, w / 2);
      g.addColorStop(0, 'rgba(255,250,240,0.3)'); g.addColorStop(1, 'rgba(255,250,240,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, w / 2, 26, 0, 0, TAU); ctx.fill();
    }
    paperBell(ctx, v, v.ox + 480, v.oy + 126, bellSwing(game, t), 72, 64, '#e0a040', (g, h) => { M.dot(g, -12, h * 0.5, 3); M.dot(g, 0, h * 0.5, 3); M.dot(g, 12, h * 0.5, 3); M.cloud(g, 0, h * 0.25, 6, 0, 1); }, ringGlow(game));
    flicker(ctx, v, t);
  },
};

// ④ 採石島 — terraced quarry cliffs with crackle-cut rock, stacked blocks, a stone bell on a timber frame
const quarry = {
  paint(g, v) {
    const ox = v.ox, oy = v.oy, R = v.w + 500, ground = oy + C.arena.groundY;
    screenBase(g, v, ['#f6dcb0', '#d49a5a', '#7a4a2a'], '#fff4dc');
    const terr = (y, col, a, seed) => { const poly = [{ x: L, y: ground + 4 }]; let x = L, yy = y; const r = rng(seed); while (x < R) { poly.push({ x, y: yy }); x += 60 + r() * 80; poly.push({ x, y: yy }); yy = y + (r() - 0.5) * 50; } poly.push({ x: R, y: yy }, { x: R, y: ground + 4 });
      cutPaper(g, col, a, () => pathPoly(g, poly), () => { for (let x = L + (seed * 37) % 160; x < R; x += 190) { M.crackle(g, x, y - 26, x + 60, y + 4, 16, 2.6, seed + x); } }); };
    terr(oy + 170, '#c49268', 0.4, 3); terr(oy + 250, '#b07c54', 0.34, 5); terr(oy + 330, '#9a6a46', 0.3, 9);
    for (const [x, y, w, h] of [[60, 380, 70, 40], [80, 345, 50, 35], [880, 390, 80, 40], [895, 352, 50, 38]]) cutPaper(g, '#7e7468', 0.7, () => g.rect(ox + x, oy + y, w, h), () => M.dot(g, ox + x + w / 2, oy + y + h / 2, 3));
    const bx = ox + 480, top = oy + 150;
    cutPaper(g, '#5a3a24', 0.8, () => { g.rect(bx - 120, top, 12, ground - top); g.rect(bx + 108, top, 12, ground - top); g.rect(bx - 140, top - 10, 280, 12); });
    screenFinish(g, v, '#6e4a2e');
  },
  living(ctx, game, v) {
    const t = game.time, ground = v.oy + C.arena.groundY;
    paperBell(ctx, v, v.ox + 480, v.oy + 150, bellSwing(game, t), 74, 66, '#8a8a8a', (g) => M.crackle(g, -30, 20, 30, 66, 14, 2.4, 4), ringGlow(game));
    // dust motes drifting up the quarry (they swirl when the bell rings)
    const stir = game.bellSwing ? 2 * Math.exp(-game.bellSwing / 240) : 0;
    ctx.fillStyle = 'rgba(90,50,20,0.4)';
    for (let i = 0; i < 16; i++) {
      const sp = 6 + (i % 5) * 3, x = ((i * 157 + t * sp * (1 + stir)) % (v.w + 40)) - 20;
      const y = ground - 30 - ((i * 61 + t * (4 + i % 3) * 3) % 320);
      ctx.fillRect(x + Math.sin(t * 1.5 + i) * 6, y, 2.5, 2.5);
    }
    flicker(ctx, v, t);
  },
};

// ⑤ 風浪島 — a wind-torn sea: storm clouds raked by the wind, three bands of tall curling waves, a rocky islet
// with a 長江 raider's junk under a brocade (錦帆) sail; the island's bell hangs from a timber frame lashed to the
// rocks, and a string of small brass bells rattles in the wind (甘寧's bells — they swing harder after the win)
const gale = {
  paint(g, v) {
    const ox = v.ox, oy = v.oy, R = v.w + 500, ground = oy + C.arena.groundY, horizon = oy + 290;
    screenBase(g, v, ['#e4ecea', '#9ab4c0', '#3e5664'], '#fbfaf0');
    // storm clouds raked sideways by the wind
    for (const [cx, cy, w] of [[120, 70, 260], [560, 50, 300], [930, 96, 220], [-160, 110, 200]]) {
      const x = ox + cx, y = oy + cy;
      cutPaper(g, '#6e8494', 0.5, () => pathPoly(g, deco(spline([[x - w / 2, y + 10], [x - w * 0.3, y - 12], [x, y - 22], [x + w * 0.3, y - 14], [x + w / 2, y + 4], [x + w * 0.2, y + 16], [x - w * 0.2, y + 18]]), 'scallop', 22, 6)),
        () => { M.cloud(g, x - w * 0.18, y, 9, 0, 1); M.cloud(g, x + w * 0.2, y + 2, 8, 0, -1); });
    }
    // wind streaks: long tapering cut slits
    g.save(); g.globalCompositeOperation = 'multiply'; g.strokeStyle = 'rgba(70,96,112,0.35)'; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const x = ox - 120 + i * 140, y = oy + 150 + (i % 3) * 34; g.lineWidth = 2.4 - (i % 3) * 0.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 70, y - 10, x + 150, y - 2); g.stroke(); }
    g.restore();
    // the rocky islet + timber bell frame on the left of centre, the junk with its brocade sail on the right
    cutPaper(g, '#5e6a6e', 0.62, () => pathPoly(g, spline([[ox + 250, horizon + 20], [ox + 300, horizon - 40], [ox + 360, horizon - 62], [ox + 430, horizon - 70], [ox + 520, horizon - 60], [ox + 600, horizon - 30], [ox + 660, horizon + 20]])),
      () => M.crackle(g, ox + 330, horizon - 50, ox + 590, horizon - 10, 22, 3, 55));
    const bx = ox + 480, top = oy + 120;
    cutPaper(g, '#4a3424', 0.82, () => { g.rect(bx - 96, top, 11, horizon - 50 - top); g.rect(bx + 85, top, 11, horizon - 50 - top); g.moveTo(bx - 124, top - 2); g.quadraticCurveTo(bx, top - 24, bx + 124, top - 2); g.lineTo(bx + 116, top + 8); g.lineTo(bx - 116, top + 8); g.closePath(); },
      () => { M.cloud(g, bx - 60, top - 6, 4, 0, 1); M.cloud(g, bx + 60, top - 6, 4, 0, -1); });
    const jx = ox + 800, jy = horizon + 30;
    cutPaper(g, '#3e3a40', 0.72, () => { g.moveTo(jx - 120, jy - 18); g.quadraticCurveTo(jx, jy + 22, jx + 126, jy - 26); g.lineTo(jx + 106, jy + 8); g.lineTo(jx - 96, jy + 8); g.closePath(); }, () => { for (let i = 0; i < 6; i++) M.dot(g, jx - 76 + i * 30, jy - 2, 3.4); });
    cutPaper(g, '#c8502e', 0.62, () => { g.moveTo(jx - 4, jy - 20); g.quadraticCurveTo(jx - 60, jy - 90, jx - 84, jy - 168); g.quadraticCurveTo(jx - 10, jy - 160, jx + 54, jy - 176); g.quadraticCurveTo(jx + 30, jy - 96, jx + 34, jy - 20); g.closePath(); },
      () => { for (let i = 1; i < 6; i++) { const y = jy - 20 - i * 27; g.rect(jx - 46 - i * 6, y, 84 + i * 2, 2.6); } M.ruyi(g, jx - 8, jy - 104, 9); });
    // three bands of tall curling waves
    [['#b4cce0', -6, 0.44], ['#93b2cc', 40, 0.38], ['#7898b8', 92, 0.34]].forEach(([c, y0, a], i) => waveStrip(g, R, horizon + y0, i + 3, c, a, ground));
    for (let i = 0; i < 5; i++) { const x = ox - 40 + i * 230, y = horizon + 56 + (i % 2) * 34; cutPaper(g, '#5e84a8', 0.5, () => M.wave(g, x, y, 26, 0, i % 2 ? -1 : 1)); }
    // rope rail along the deck edge with posts (a ship's deck — the fight is aboard)
    for (let x = ox - 60; x < ox + 1040; x += 110) cutPaper(g, '#5a3a24', 0.75, () => g.rect(x, ground - 46, 9, 46), () => M.dot(g, x + 4.5, ground - 36, 1.8));
    g.save(); g.globalCompositeOperation = 'multiply'; g.strokeStyle = 'rgba(70,40,20,0.7)'; g.lineWidth = 2.2;
    for (let x = ox - 60; x < ox + 930; x += 110) { g.beginPath(); g.moveTo(x + 4, ground - 40); g.quadraticCurveTo(x + 59, ground - 26, x + 114, ground - 40); g.stroke(); }
    g.restore();
    screenFinish(g, v, '#4e5a5e');
  },
  living(ctx, game, v) {
    const t = game.time, horizon = v.oy + 290, ground = v.oy + C.arena.groundY;
    // spray flecks blowing across, faster after the win
    const gust = 1 + (game.bellSwing ? 1.5 * Math.exp(-game.bellSwing / 300) : 0);
    ctx.fillStyle = 'rgba(250,252,255,0.55)';
    for (let i = 0; i < 18; i++) {
      const sp = 40 + (i % 5) * 14, x = ((i * 173 + t * sp * gust) % (v.w + 60)) - 30, y = horizon - 30 + ((i * 47) % 150) + Math.sin(t * 2 + i) * 6;
      ctx.fillRect(x, y, 5, 1.6);
    }
    // the string of brass bells on the frame's beam: rattling in the wind
    const bx = v.ox + 480, top = v.oy + 120;
    for (let i = 0; i < 5; i++) {
      const x = bx - 70 + i * 35, sw = Math.sin(t * 5 + i * 1.3) * 0.25 * gust;
      ctx.save(); ctx.strokeStyle = 'rgba(58,30,16,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, top + 8); ctx.lineTo(x + Math.sin(sw) * 12, top + 20); ctx.stroke(); ctx.restore();
      if (i !== 2) drawLittleBell(ctx, x + Math.sin(sw) * 12, top + 22, 0.5, sw);
    }
    paperBell(ctx, v, bx, top + 8, bellSwing(game, t), 70, 62, '#c88a3a', (g, h) => { M.wave(g, -10, h * 0.55, 6, 0, 1); M.wave(g, 10, h * 0.55, 6, 0, -1); M.ruyi(g, 0, h * 0.28, 6); }, ringGlow(game));
    void ground;
    flicker(ctx, v, t);
  },
};
// ⑥ 懸橋島 — a rope suspension bridge slung across a gorge between two cliff islands: layered cut-paper peaks with
// cloud scrolls, the near cliffs framing the sides, two sagging hand-cables (drawn live: they sway, harder after
// the win) with hanger ropes down to the plank deck, a timber 牌樓 arch mid-bridge for the bell, a hawk circling far off
const bridge = {
  paint(g, v) {
    const ox = v.ox, oy = v.oy, R = v.w + 500, ground = oy + C.arena.groundY;
    screenBase(g, v, ['#eef0dc', '#b2bc98', '#4a5640'], '#fffbe8');
    // three ranges of peaks, far → near
    [[oy + 230, '#9aa88a', 0.36, 21, 70], [oy + 280, '#7e8e70', 0.4, 33, 95], [oy + 330, '#66765a', 0.44, 47, 120]].forEach(([y, col, a, seed, amp]) => {
      const r = rng(seed), poly = [{ x: L, y: ground + 4 }]; let x = L;
      while (x < R) { poly.push({ x, y: y - r() * 30 }); x += 50 + r() * 70; poly.push({ x, y: y - amp * (0.5 + r() * 0.5) }); x += 50 + r() * 70; }
      poly.push({ x: R, y }, { x: R, y: ground + 4 });
      cutPaper(g, col, a, () => pathPoly(g, poly), () => { for (let cx = L + seed * 7; cx < R; cx += 260) M.cloud(g, cx, y - amp * 0.3, 7, 0, (cx / 260) % 2 ? 1 : -1); });
    });
    // cloud bands drifting across the gorge
    for (const [cx, cy, w] of [[180, 300, 300], [700, 320, 360], [-200, 330, 260]]) {
      const x = ox + cx, y = oy + cy;
      cutPaper(g, '#f4f2e2', 0.55, () => pathPoly(g, deco(spline([[x - w / 2, y + 8], [x - w * 0.25, y - 10], [x + w * 0.2, y - 8], [x + w / 2, y + 6], [x, y + 14]]), 'scallop', 18, 5)), () => M.cloud(g, x, y + 2, 8, 0, 1));
    }
    // the near cliffs: tall crackle-cut rock on both edges, with the bridge's anchor posts
    const up = Math.min(oy - 80, -40);                   // (they climb past the top of the view, however tall it is)
    for (const [x0, x1, seed] of [[ox - 260, ox + 40, 61], [ox + 920, ox + 1220, 67]]) {
      const left = x0 < ox, edge = left ? x1 : x0, out = left ? x0 : x1;
      const sg = left ? 1 : -1;
      cutPaper(g, '#3e4636', 0.86, () => pathPoly(g, spline([[out, up], [edge - sg * 72, up], [edge - sg * 34, oy - 60], [edge + sg * 4, oy + 60], [edge - sg * 22, oy + 150], [edge + sg * 8, oy + 250], [edge - sg * 6, ground - 60], [edge, ground + 4], [out, ground + 4]], false)),
        () => { for (let i = 0; i < 4; i++) M.cloud(g, edge - sg * (40 + (i % 2) * 50), oy + 30 + i * 80, 6, 0, sg); M.crackle(g, edge - sg * 120, oy + 90, edge - sg * 30, oy + 170, 14, 2, seed); });
      cutPaper(g, '#5a3a24', 0.85, () => g.rect(edge - (left ? 10 : -2), ground - 150, 9, 150), () => M.dot(g, edge - (left ? 6 : -6), ground - 138, 2));
    }
    // the 牌樓 arch on the bridge that holds the bell
    const bx = ox + 480, top = oy + 118;
    cutPaper(g, '#5a3424', 0.84, () => {
      g.rect(bx - 92, top + 6, 11, ground - top - 6); g.rect(bx + 81, top + 6, 11, ground - top - 6);
      g.moveTo(bx - 130, top + 4); g.quadraticCurveTo(bx - 60, top - 6, bx, top - 4); g.quadraticCurveTo(bx + 60, top - 6, bx + 130, top + 4);
      g.lineTo(bx + 140, top - 10); g.lineTo(bx + 112, top + 16); g.lineTo(bx - 112, top + 16); g.lineTo(bx - 140, top - 10); g.closePath();
    }, () => { M.ruyi(g, bx, top + 6, 5); M.cloud(g, bx - 70, top + 6, 3.4, 0, 1); M.cloud(g, bx + 70, top + 6, 3.4, 0, -1); });
    // deck: a plank strip with rope lashings (the arena floor)
    screenFinish(g, v, '#5e4630');
    g.save(); g.globalCompositeOperation = 'multiply'; g.strokeStyle = 'rgba(60,34,16,0.55)'; g.lineWidth = 1.6;
    for (let x = L; x < R; x += 38) { g.beginPath(); g.moveTo(x, ground + 2); g.lineTo(x, ground + 26); g.stroke(); }
    g.restore();
  },
  living(ctx, game, v) {
    const t = game.time, ground = v.oy + C.arena.groundY, ox = v.ox;
    const sway = Math.sin(t * 0.9) * 3 + (game.bellSwing ? Math.sin(game.bellSwing * 0.08) * 10 * Math.exp(-game.bellSwing / 300) : 0);
    // a hawk circling over the far peaks (二郎 化鷹)
    const hx = ox + 480 + Math.cos(t * 0.35) * 300, hy = v.oy + 150 + Math.sin(t * 0.7) * 26, fl = Math.sin(t * 5) * 0.5;
    ctx.save(); ctx.translate(hx, hy); ctx.fillStyle = 'rgba(52,46,40,0.6)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -6 - fl * 6, -18, -2 - fl * 8); ctx.quadraticCurveTo(-8, 0, 0, 3); ctx.quadraticCurveTo(8, 0, 18, -2 - fl * 8); ctx.quadraticCurveTo(8, -6 - fl * 6, 0, 0); ctx.fill();
    ctx.restore();
    // the two hand-cables: sagging from the anchor posts, hanger ropes down to the deck
    ctx.save(); ctx.lineCap = 'round';
    for (const [y0, sag, w] of [[ground - 150, 70, 3.4], [ground - 118, 52, 2.6]]) {
      const x0 = ox + 34, x1 = ox + 926, mid = (x0 + x1) / 2, yM = y0 + sag + sway;
      ctx.strokeStyle = 'rgba(58,30,16,0.85)'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mid, yM + sag, x1, y0); ctx.stroke();
      if (w > 3) {
        ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(58,30,16,0.6)';
        for (let i = 1; i < 16; i++) {
          const u = i / 16, x = (1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * mid + u * u * x1, y = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * (yM + sag) + u * u * y0;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, ground); ctx.stroke();
        }
      }
    }
    ctx.restore();
    paperBell(ctx, v, ox + 480, v.oy + 124, bellSwing(game, t), 72, 64, '#9a8a5a', (g, h) => { M.cloud(g, -10, h * 0.55, 6, 0, 1); M.cloud(g, 10, h * 0.55, 6, 0, -1); M.lozenge(g, 0, h * 0.3, 3, 6); }, ringGlow(game));
    // mist wisps drifting along the gorge
    ctx.fillStyle = 'rgba(255,255,248,0.16)';
    for (let i = 0; i < 6; i++) { const x = ((i * 211 + t * (10 + i * 3)) % (v.w + 300)) - 150, y = v.oy + 300 + (i % 3) * 28; ctx.beginPath(); ctx.ellipse(x, y, 90, 9, 0, 0, TAU); ctx.fill(); }
    flicker(ctx, v, t);
  },
};
// ⑦ 主鐘塔 — the top chamber of the master bell tower: a gold-dusk sky and a sea of cloud seen through two round
// moon-gate windows, heavy timber posts and beams, and THE great bell hanging over the floor from a carved crossbeam,
// with its log striker (撞木) slung beside it. Drawn live: the great bell swings and glows when it's struck — after
// the win, at each of 大聖's phase changes and when 一棒擎天 hits the floor (game.ringT).
const belltower = {
  paint(g, v) {
    const ox = v.ox, oy = v.oy, R = v.w + 500, ground = oy + C.arena.groundY;
    screenBase(g, v, ['#fbe6b8', '#e0a860', '#6a3a24'], '#fffae6');
    const up = Math.min(oy - 60, -20);                    // walls and posts run past the top of the view, however tall it is
    // through the moon gates: sun disc, cloud sea, far peaks
    for (const cx of [ox + 150, ox + 810]) {
      const cy = oy + 200, r = 120;
      cutPaper(g, '#f4c86a', 0.32, () => g.arc(cx, cy - 30, 34, 0, TAU));
      cutPaper(g, '#d8a060', 0.4, () => pathPoly(g, spline([[cx - r, cy + 30], [cx - 60, cy - 10], [cx - 20, cy + 10], [cx + 30, cy - 24], [cx + r, cy + 20], [cx + r, cy + r], [cx - r, cy + r]])));
      for (let i = 0; i < 3; i++) cutPaper(g, '#fff0d0', 0.5, () => pathPoly(g, deco(spline([[cx - r + i * 30, cy + 50 + i * 18], [cx - 20 + i * 10, cy + 36 + i * 18], [cx + r - 20, cy + 52 + i * 18], [cx, cy + 64 + i * 18]]), 'scallop', 14, 4)), () => M.cloud(g, cx - 30 + i * 30, cy + 54 + i * 18, 6, 0, i % 2 ? 1 : -1));
      // the wall around the round window (cut paper with the window hole open)
      cutPaper(g, '#6a3424', 0.78, () => { const w0 = cx < ox + 480 ? L : cx - 220, w1 = cx < ox + 480 ? cx + 220 : R; g.rect(w0, up, w1 - w0, ground - up); g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, TAU, true); },
        () => { for (let a = 0; a < 12; a++) { const t = a / 12 * TAU; M.lozenge(g, cx + Math.cos(t) * (r + 16), cy + Math.sin(t) * (r + 16), 3, 5); } });
      g.save(); g.strokeStyle = rgba(EDGE, 0.85); g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); g.restore();
    }
    // centre: the dark inner chamber behind the bell, posts and the carved crossbeam
    cutPaper(g, '#4a2418', 0.5, () => g.rect(ox + 330, up, 300, ground - up), () => { for (let y = oy + 30; y < ground - 40; y += 60) M.ruyi(g, ox + 480, y, 6); });
    for (const x of [ox + 300, ox + 640]) cutPaper(g, '#3e1e14', 0.86, () => g.rect(x, up, 22, ground - up), () => { M.dot(g, x + 11, oy + 90, 3); M.dot(g, x + 11, ground - 90, 3); });
    cutPaper(g, '#3e1e14', 0.88, () => { g.moveTo(ox + 250, oy + 26); g.quadraticCurveTo(ox + 480, oy - 4, ox + 710, oy + 26); g.lineTo(ox + 700, oy + 46); g.quadraticCurveTo(ox + 480, oy + 22, ox + 260, oy + 46); g.closePath(); },
      () => { M.cloud(g, ox + 360, oy + 30, 7, 0, 1); M.ruyi(g, ox + 480, oy + 24, 8); M.cloud(g, ox + 600, oy + 30, 7, 0, -1); });
    // the tower's roof timbers, high above the bell (a phone held upright sees this far up)
    for (let y = oy - 150, i = 0; y > up; y -= 150, i++) cutPaper(g, '#3e1e14', 0.8, () => g.rect(L, y, R - L, 18), () => { for (let x = ox - 20 + (i % 2) * 40; x < ox + 1000; x += 80) M.lozenge(g, x, y + 9, 7, 3.4); });
    // floor: a balustrade along the back of the platform
    cutPaper(g, '#7a3a26', 0.75, () => g.rect(L, ground - 52, R - L, 9), () => { for (let x = L; x < R; x += 40) M.lozenge(g, x, ground - 47.5, 4.4, 2.6); });
    for (let x = ox - 70; x < ox + 1040; x += 62) cutPaper(g, '#7a3a26', 0.72, () => g.rect(x, ground - 44, 8, 44), () => M.dot(g, x + 4, ground - 22, 2));
    screenFinish(g, v, '#6e3a24');
  },
  living(ctx, game, v) {
    const t = game.time, ox = v.ox, oy = v.oy;
    const dt = game.ringT != null && game.frame >= game.ringT ? game.frame - game.ringT : 1e9, hit = Math.exp(-dt / 70);
    const swing = bellSwing(game, t) + (dt < 600 ? Math.sin(dt * 0.08) * 0.1 * Math.exp(-dt / 220) : 0);
    // the log striker on its two ropes, kicked back when the bell is struck
    const kick = (dt < 400 ? Math.sin(dt * 0.07) * 26 * Math.exp(-dt / 160) : 0) + (game.bellSwing ? Math.sin(game.bellSwing * 0.07) * 20 * Math.exp(-game.bellSwing / 300) : 0);
    const sx = ox + 640 + kick, sy = oy + 170;
    ctx.save(); ctx.strokeStyle = 'rgba(58,30,16,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ox + 600, oy + 40); ctx.lineTo(sx - 30, sy); ctx.moveTo(ox + 700, oy + 40); ctx.lineTo(sx + 50, sy); ctx.stroke();
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(110,60,32,0.85)'; ctx.beginPath(); ctx.ellipse(sx + 10, sy + 4, 62, 11, 0, 0, TAU); ctx.fill();
    ctx.restore();
    // THE great bell
    paperBell(ctx, v, ox + 480, oy + 36, swing, 210, 186, '#b8862e', (g, h) => {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) M.dot(g, -36 + i * 24, h * 0.3 + j * 15, 3.2);   // 鐘乳 studs
      M.cloud(g, -46, h * 0.72, 9, 0, 1); M.cloud(g, 46, h * 0.72, 9, 0, -1); M.ruyi(g, 0, h * 0.78, 10);
      M.lozenge(g, 0, h * 0.58, 5, 9);
    }, Math.max(ringGlow(game), hit));
    if (hit > 0.05) {                                 // a ring of sound rolling off the lip
      ctx.save(); ctx.strokeStyle = `rgba(255,230,160,${0.6 * hit})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(ox + 480, oy + 250, 100 + dt * 2.5, 20 + dt * 0.5, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
    // dust drifting in the window light
    ctx.fillStyle = 'rgba(255,240,200,0.5)';
    for (let i = 0; i < 14; i++) { const x = ((i * 139 + t * (6 + i % 4 * 3)) % (v.w + 40)) - 20, y = oy + 80 + ((i * 53 + t * 5) % 300); ctx.fillRect(x, y, 2, 2); }
    flicker(ctx, v, t);
  },
};
function drawLittleBell(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = '#d8962e'; ctx.strokeStyle = '#2a1308'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-6, -2); ctx.quadraticCurveTo(-9, 8, -12, 18); ctx.lineTo(12, 18); ctx.quadraticCurveTo(9, 8, 6, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2a1308'; ctx.beginPath(); ctx.arc(0, 20, 3, 0, TAU); ctx.fill();
  ctx.restore();
}

export const BACKDROPS = { dusk, mist, tower, quarry, gale, bridge, belltower };
