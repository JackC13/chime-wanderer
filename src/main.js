// Entry: canvas sizing, fixed 60 Hz accumulator loop, decoupled rendering.
import { CONFIG as C } from './config.js';
import { Input } from './input.js';
import { Game } from './game.js';
import { Renderer } from './render.js';
import { Sfx } from './audio.js';
import { EquipUI } from './equipui.js';
import { RewardUI } from './rewardui.js';
import { RunUI } from './runui.js';
import { HelpUI } from './helpui.js';
import { installSkin } from './skin.js';
import { onPrefChange, PREFS } from './prefs.js';
import { deckGeometry } from './deck.js';
import { makeCam } from './camera.js';

const canvas = document.getElementById('game');
const view = { w: C.view.w, h: C.view.h, s: 1, dpr: 1, ox: 0, oy: 0 };
const sfx = new Sfx();
const input = new Input(canvas, view);
const game = new Game(input, sfx, view);
const renderer = new Renderer(canvas, view);
installSkin();
const helpUI = new HelpUI(game);
const equipUI = new EquipUI(game);
const rewardUI = new RewardUI(game);
const runUI = new RunUI(game);
// ?show=1 → the richer-looking fight, stage 1 only (src/show/): loaded only when asked for
if (new URLSearchParams(location.search).get('show') === '1') (await import('./show/show.js')).install({ game, renderer, sfx, view, equipUI });

// Audio unlock + full screen need a real user activation. For touch that is touchend / pointerup (NOT
// pointerdown / touchstart), and the canvas cancels the click, so listen on the window in the capture phase
// for every activation-capable event — also covers the DOM overlays (equip / reward buttons).
let fsTried = false;
function activate() {
  sfx.unlock();
  // full screen on phones, once (no orientation lock: portrait plays on the control deck, landscape on the overlay)
  if (!fsTried && input.touchMode && !game.fighting && !document.fullscreenElement && document.documentElement.requestFullscreen) {
    fsTried = true;
    document.documentElement.requestFullscreen().catch(() => {});
  }
}
input.onFirstGesture = () => sfx.unlock();
for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, activate, { capture: true, passive: true });

// Safe-area insets (notch / home bar) in CSS px, read from the --sat/--sar/--sab/--sal custom properties
// (= env(safe-area-inset-*), or faked with ?inset=top,right,bottom,left for testing on a desktop).
const fake = new URLSearchParams(location.search).get('inset');
if (fake) { const [t, r, b, l] = fake.split(',').map((v) => `${Number(v) || 0}px`); const st = document.documentElement.style; st.setProperty('--sat', t); st.setProperty('--sar', r); st.setProperty('--sab', b); st.setProperty('--sal', l); }
const probe = document.createElement('div');
probe.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:var(--sat) var(--sar) var(--sab) var(--sal)';
document.body.appendChild(probe);
function insets() { const cs = getComputedStyle(probe), px = (k) => parseFloat(cs[k]) || 0; return { t: px('paddingTop'), r: px('paddingRight'), b: px('paddingBottom'), l: px('paddingLeft') }; }

// Layout modes (view.mode):
//  'land' — landscape / desktop: the world fills the canvas (960×540 fit, extra space extends the view)
//  'deck' — portrait phone in a fight: a width-fit screen at the top (view.px/py/pw/ph, CSS px) and the
//           control deck below it (view.deck, src/deck.js); the world is seen through a zooming camera (view.cam)
//  'full' — portrait phone outside the fight (title, causeway, ending): the backdrop covers the whole screen
// view.ui is the box the menu screens are laid out in (safe area; ≥ 720×405 landscape, ≥ 400×640 portrait).
const DECK_SCENES = new Set(['intro', 'fight', 'ko', 'reward', 'equip', 'runpick']);
let geo = null;
function measure() {
  const cw = innerWidth, ch = innerHeight;
  geo = { cw, ch, ins: insets(), portrait: input.touchMode && ch > cw };
}
function wantMode() {
  if (!geo.portrait) return 'land';
  return DECK_SCENES.has(game.scene) ? 'deck' : 'full';
}
function applyLayout(mode) {
  const { cw, ch, ins } = geo, D = C.deck;
  view.mode = mode; view.portrait = geo.portrait; view.deck = null;
  view.px = 0; view.py = 0; view.pw = cw; view.ph = ch;
  if (mode === 'deck') {
    // screen 16:9 … 5:4 (width-fit): what the control deck doesn't need goes to the fight (more sky above the HUD)
    const L = deckGeometry(cw, ch, ins, PREFS.lefty), S = L.screen;
    view.px = S.x; view.py = S.y; view.pw = S.w; view.ph = S.h;
    // view.s / w / h: a fixed box for the letters over the fight; the world itself is drawn through view.cam
    view.s = S.w * (D.zoom || 1) / C.view.w; view.w = S.w / view.s; view.h = S.h / view.s; view.ox = 0; view.oy = 0;
    view.cam = makeCam(S.w, S.h);
    view.deck = { x: 0, y: L.top, w: cw, h: ch - L.top, ins, screen: S, L };
  } else {
    view.cam = null;
    // landscape: fit the 960×540 design box (wider phones see more sea); portrait 'full': cover (crop the sides)
    view.s = mode === 'full' ? Math.max(cw / C.view.w, ch / C.view.h) : Math.min(cw / C.view.w, ch / C.view.h);
    view.w = cw / view.s; view.h = ch / view.s;
    view.ox = (view.w - C.view.w) / 2; view.oy = (view.h - C.view.h) / 2;
  }
  // safe area in view units for the landscape fight HUD + touch buttons (notch / rounded corners / home bar);
  // the portrait deck lays out its own insets
  view.safe = mode === 'land' ? { l: ins.l / view.s, r: ins.r / view.s, t: ins.t / view.s, b: ins.b / view.s } : { l: 0, r: 0, t: 0, b: 0 };
  // Cap the backing store (≈ max 1920 px on the long side) for phone performance.
  view.dpr = Math.min(devicePixelRatio || 1, 2, 1920 / Math.max(cw, ch));
  // UI box for the non-fight canvas screens: inside the safe area, at least B.w × B.h units
  const B = geo.portrait ? C.ui.portrait : C.ui;
  const aw = Math.max(1, cw - ins.l - ins.r), ah = Math.max(1, ch - ins.t - ins.b);
  const us = Math.min(aw / B.w, ah / B.h);
  view.ui = { s: us, w: aw / us, h: ah / us, ox: ins.l, oy: ins.t };
  canvas.width = Math.round(cw * view.dpr); canvas.height = Math.round(ch * view.dpr);
  canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
  input.layout();
  renderer.rebuild();
}
function resize() {
  const was = geo?.portrait, prev = geo && JSON.stringify(geo);
  measure();
  // phones fire resize for things that change nothing (toolbar flicker, orientationchange + resize pairs):
  // don't re-lay out then, because that would drop the thumb that's holding 防
  if (prev && prev === JSON.stringify(geo)) return;
  // turning the phone mid-fight: drop held touches and hold the fight still for a moment (no rotate prompt)
  if (was !== undefined && was !== geo.portrait && game.fighting) { input.releaseAll(); game.freeze(C.deck.rotateFreeze); }
  applyLayout(wantMode());
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 200));
onPrefChange((k) => { if (geo && k === 'lefty') applyLayout(view.mode); });   // 左手模式 → re-lay the deck
// backgrounded (home swipe, call, lock) → pause the fight and drop held touches (their touchend never arrives)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  input.releaseAll();
  if (game.fighting && !game.paused) game.togglePause();
});
resize();

const STEP = 1 / 60;
// ?perf or 設定 → 顯示幀率: fps + worst frame gap (jank) + draw ms over the last second; also on window.__perf
const PERF = new URLSearchParams(location.search).has('perf');
const perf = { n: 0, sum: 0, max: 0, gap: 0, at: performance.now(), avg: 0, peak: 0, worst: 0, fps: 0 };
window.__perf = perf;
let acc = 0, last = performance.now();
function tick(now) {
  const gap = now - last, dt = Math.min(0.1, gap / 1000);
  last = now;
  game.realUpdate(dt);
  if (view.mode !== wantMode()) applyLayout(wantMode());   // portrait: deck in the fight, full screen elsewhere
  equipUI.frame(dt);
  rewardUI.frame(dt);
  runUI.frame(dt);
  helpUI.frame();
  acc += dt * game.timeScale;
  let n = 0;
  while (acc >= STEP && n < 6) { game.step(); acc -= STEP; n++; }
  if (n === 6) acc = 0;
  if (PERF || PREFS.fps) {
    const t0 = performance.now(); renderer.draw(game, acc / STEP); const ms = performance.now() - t0;
    perf.n++; perf.sum += ms; perf.max = Math.max(perf.max, ms); perf.gap = Math.max(perf.gap, gap);
    if (now - perf.at > 1000) { perf.avg = perf.sum / perf.n; perf.peak = perf.max; perf.worst = perf.gap; perf.fps = perf.n * 1000 / (now - perf.at); perf.n = 0; perf.sum = 0; perf.max = 0; perf.gap = 0; perf.at = now; }
    const ctx = renderer.ctx, k = view.dpr, x = (geo.ins.l + 4) * k, y = canvas.height - (geo.ins.b + 22) * k;   // bottom-left, inside the safe area
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x, y, 214 * k, 18 * k);
    ctx.fillStyle = perf.fps < 50 || perf.worst > 50 ? '#ff9a7a' : '#9f9'; ctx.font = `${11 * k}px monospace`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(`${perf.fps.toFixed(0)} fps  worst ${perf.worst.toFixed(0)} ms  draw ${perf.avg.toFixed(1)}/${perf.peak.toFixed(1)}`, x + 5 * k, y + 9.5 * k);
  } else renderer.draw(game, acc / STEP);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

window.__game = game; // handy for console tuning
window.__renderer = renderer;   // __renderer.deckPerf = portrait deck draw ms (avg / peak over the last second)
// ?fight → skip title + equip and start the first fight (deck board iframes, quick tests)
if (new URLSearchParams(location.search).has('fight')) game.startRun();
// ?rogue → straight into a 連續闖關 run (screenshots, quick tests)
if (new URLSearchParams(location.search).has('rogue')) game.startRogue();
