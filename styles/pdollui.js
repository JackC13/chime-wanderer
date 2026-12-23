// 紙娃娃 UI: live preview (idle → main-hand attack → guard), slot bar, option cards with live thumbnails,
// random outfit. Phone-first: portrait stacks stage over panel, landscape puts them side by side.
import { POSES, MOVE_POSES, lerpPose } from '../src/poses.js';
import { solveFigure } from '../src/render.js';
import { ITEMS, SLOTS, MOVESETS, DEFAULT, byId, outfitPlates, makeLayer, drawDoll } from '../src/doll.js';
import { rng, TAU } from './old/pkit.js';

const dpr = Math.min(devicePixelRatio || 1, 2);
const q = new URLSearchParams(location.search);
const S = 1.12;                                  // hero scale used on the classics board
const GAME_K = Math.min(844 / 960, 390 / 540);   // css px per world unit in the game (844×390 landscape phone)
window.__errors = window.__errors || [];

// tint variants per slot for the random button (item rows keep their own default tint)
const TINTS = { body: ['#8aa0b8', '#b88a6a', '#9aa47a'], lower: ['#6a4a3a', '#3a4a6a', '#7a7060'], shoes: [], gloves: [], main: [], off: [] };
let outfit = { ...DEFAULT, tints: {} };
if (q.has('o')) { try { Object.assign(outfit, JSON.parse(decodeURIComponent(q.get('o')))); } catch { /* ignore */ } }
let slot = 'main';

// ---------- animation ----------
const ease = { lin: (t) => t, out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t, io: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)) };
const LOOP = 3.4;
function keysFor(ms) {
  const mv = MOVE_POSES[MOVESETS[ms].pose], P = POSES;
  return [[0, P.idle], [0.7, P.idle], [1.0, mv.wind, 'out'], [1.1, mv.strike, 'in'], [1.45, mv.strike], [1.85, P.idle, 'io'], [2.1, P.idle], [2.3, P.guard, 'out'], [2.9, P.guard], [3.2, P.idle, 'io'], [LOOP, P.idle]];
}
function poseAt(keys, tAbs) {
  const t = ((tAbs % LOOP) + LOOP) % LOOP;
  for (let i = 1; i < keys.length; i++) { const [t1, p1, e] = keys[i], [t0, p0] = keys[i - 1]; if (t <= t1) { const p = lerpPose(p0, p1, ease[e || 'lin'](Math.min(1, (t - t0) / (t1 - t0 || 1)))); const b = Math.sin((tAbs / 2.4) * TAU); p[10] += b * 1.3; p[0] += b * 0.015; return { p, t }; } }
  return { p: POSES.idle.slice(), t };
}

// ---------- lit paper screen ----------
function paintScreen(g, w, h) {
  const gr = g.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.45, Math.max(w, h) * 0.75);
  gr.addColorStop(0, '#fff8e6'); gr.addColorStop(0.45, '#f6deb0'); gr.addColorStop(1, '#a8703e');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(5); g.lineWidth = 0.8;
  for (let i = 0; i < (w * h) / 900; i++) { const x = r() * w, y = r() * h, a = r() * TAU, l = 3 + r() * 9; g.strokeStyle = r() < 0.7 ? 'rgba(120,70,30,0.07)' : 'rgba(255,255,240,0.12)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
}

// ---------- stage ----------
const view = document.getElementById('view'), vctx = view.getContext('2d');
let V = null;   // { w, h, K, bg, layer, plates, miniK, miniLayer, miniPlates, ox, gy }
function layoutStage() {
  const box = view.parentElement.getBoundingClientRect(), w = Math.max(200, box.width), h = Math.max(200, box.height);
  view.width = Math.round(w * dpr); view.height = Math.round(h * dpr); view.style.width = w + 'px'; view.style.height = h + 'px';
  // fit the world box x ∈ [-95, 175], y ∈ [-245, 22] (raised 朴刀 to staff thrust)
  const K = Math.min(w / 270, h / 267) * dpr;
  const bg = document.createElement('canvas'); bg.width = view.width; bg.height = view.height; paintScreen(bg.getContext('2d'), bg.width, bg.height);
  const miniK = GAME_K * dpr;
  V = { w: view.width, h: view.height, K, bg, layer: makeLayer(K), ox: (view.width - 270 * K) / 2 + 95 * K, gy: view.height - 22 * K - (view.height - 267 * K) / 2, miniK, miniLayer: makeLayer(miniK) };
  refreshPlates();
}
function refreshPlates() {
  if (!V) return;
  V.plates = outfitPlates(outfit, V.K * S);
  V.miniPlates = outfitPlates(outfit, V.miniK * S);
  V.keys = keysFor(byId('main', outfit.main).moveset);
}
let tNow = q.has('t') ? +q.get('t') : 0, last = performance.now(), paused = q.has('pause'), msAvg = 0, frames = 0;
function drawStage() {
  const c = vctx, { K } = V;
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(V.bg, 0, 0);
  const { p, t } = poseAt(V.keys, tNow), J = solveFigure(p, S), sway = Math.sin(tNow * 6) * 2;
  // floor line + big preview
  c.setTransform(K, 0, 0, K, V.ox, V.gy);
  c.fillStyle = 'rgba(90,50,24,0.35)'; c.fillRect(-400, 0, 900, 2);
  drawDoll(c, V.layer, V.plates, J, S, 0, 0, { sway, t: tNow });
  // tell glow on the attack for readability: a lamp pushed up behind the striking hand
  // game-scale inset (bottom-right): the same puppet at the real in-game size
  const mk = V.miniK, mw = 150 * dpr, mh = 128 * dpr, mx = V.w - mw - 8 * dpr, my = 8 * dpr;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = 'rgba(255,246,224,0.92)'; c.strokeStyle = '#6a4a2e'; c.lineWidth = 1.5 * dpr; c.beginPath(); c.roundRect(mx, my, mw, mh, 8 * dpr); c.fill(); c.stroke();
  c.save(); c.beginPath(); c.roundRect(mx, my, mw, mh, 8 * dpr); c.clip();
  c.setTransform(mk, 0, 0, mk, mx + mw * 0.36, my + mh - 14 * dpr);
  drawDoll(c, V.miniLayer, V.miniPlates, J, S, 0, 0, { sway, t: tNow, rods: false });
  c.restore();
  c.setTransform(1, 0, 0, 1, 0, 0); c.font = `${11 * dpr}px system-ui, "PingFang TC", sans-serif`; c.fillStyle = 'rgba(246,232,204,0.92)'; c.fillRect(mx + 3 * dpr, my + mh - 19 * dpr, c.measureText('遊戲實際大小').width + 10 * dpr, 16 * dpr); c.fillStyle = '#6a4a2e'; c.fillText('遊戲實際大小', mx + 8 * dpr, my + mh - 7 * dpr);
  const phase = t < 0.7 ? '待機' : t < 2.1 ? `主手攻擊（${MOVESETS[byId('main', outfit.main).moveset].name}）` : t < 3.2 ? '格擋' : '待機';
  c.fillStyle = 'rgba(60,24,8,0.75)'; c.font = `${13 * dpr}px system-ui, "PingFang TC", sans-serif`; c.fillText(phase, 12 * dpr, 22 * dpr);
}
function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!paused) tNow += dt;
  const t0 = performance.now(); drawStage(); const d = performance.now() - t0; msAvg = msAvg ? msAvg * 0.95 + d * 0.05 : d;
  if (++frames % 30 === 0) document.getElementById('ms').textContent = msAvg.toFixed(2);
  requestAnimationFrame(tick);
}

// ---------- panel ----------
const slotBar = document.getElementById('slots'), optBox = document.getElementById('opts');
const FOCUS = { main: [-45, -200, 125, 8], off: [-25, -140, 65, -50], body: [-30, -145, 42, -56], lower: [-42, -78, 46, 6], shoes: [-30, -30, 34, 8], gloves: [-12, -135, 62, -64] };
function renderSlots() {
  slotBar.innerHTML = SLOTS.map((s) => `<button class="slot${s.key === slot ? ' on' : ''}" data-s="${s.key}"><span class="nm">${s.name}</span><span class="cur">${byId(s.key, outfit[s.key]).name}</span></button>`).join('');
  slotBar.querySelectorAll('button').forEach((b) => (b.onclick = () => { slot = b.dataset.s; renderSlots(); renderOpts(); }));
}
const thumbLayers = new Map();
function renderOpts() {
  const items = ITEMS.filter((i) => i.slot === slot);
  optBox.innerHTML = items.map((it) => `<button class="opt${outfit[slot] === it.id ? ' on' : ''}" data-id="${it.id}"><canvas></canvas><span>${it.name}</span>${it.moveset ? `<small>${MOVESETS[it.moveset].name}</small>` : ''}</button>`).join('');
  const [x0, y0, x1, y1] = FOCUS[slot], size = 76, k = (size / Math.max(x1 - x0, y1 - y0)) * dpr;
  let tl = thumbLayers.get(k); if (!tl) thumbLayers.set(k, (tl = makeLayer(k)));
  const J = solveFigure(slot === 'main' ? MOVE_POSES[MOVESETS.staff.pose].strike : POSES.guard, S);
  optBox.querySelectorAll('button').forEach((b) => {
    const cv = b.querySelector('canvas'); cv.width = size * dpr; cv.height = size * dpr; cv.style.width = cv.style.height = size + 'px';
    const g = cv.getContext('2d'); paintScreen(g, cv.width, cv.height);
    const o = { ...outfit, [slot]: b.dataset.id };
    const Jm = slot === 'main' ? solveFigure(MOVE_POSES[MOVESETS[byId('main', b.dataset.id).moveset].pose].strike, S) : J;
    g.setTransform(k, 0, 0, k, -x0 * k + (size * dpr - (x1 - x0) * k) / 2, -y0 * k + (size * dpr - (y1 - y0) * k) / 2);
    drawDoll(g, tl, outfitPlates(o, k * S), Jm, S, 0, 0, { rods: false, shadow: false });
    b.onclick = () => { outfit[slot] = b.dataset.id; delete outfit.tints[slot]; refreshPlates(); renderSlots(); renderOpts(); saveUrl(); };
  });
}
function saveUrl() { history.replaceState(null, '', '?o=' + encodeURIComponent(JSON.stringify(outfit))); document.getElementById('cur').textContent = SLOTS.map((s) => byId(s.key, outfit[s.key]).name).join(' · '); }
document.getElementById('rand').onclick = () => {
  for (const s of SLOTS) { const opts = ITEMS.filter((i) => i.slot === s.key); outfit[s.key] = opts[Math.floor(Math.random() * opts.length)].id; const tv = TINTS[s.key]; if (tv.length && Math.random() < 0.5) outfit.tints[s.key] = tv[Math.floor(Math.random() * tv.length)]; else delete outfit.tints[s.key]; }
  refreshPlates(); renderSlots(); renderOpts(); saveUrl();
};
document.getElementById('reset').onclick = () => { outfit = { ...DEFAULT, tints: {} }; refreshPlates(); renderSlots(); renderOpts(); saveUrl(); };
document.getElementById('pp').onclick = (e) => { paused = !paused; e.currentTarget.textContent = paused ? '▶' : '❚❚'; };

new ResizeObserver(() => layoutStage()).observe(view.parentElement);
layoutStage(); renderSlots(); renderOpts(); saveUrl();
requestAnimationFrame(tick);
window.__doll = { get outfit() { return outfit; }, drawStage, get ms() { return msAvg; } };
document.body.dataset.vw = innerWidth + 'x' + innerHeight + ' sw' + document.documentElement.scrollWidth;
