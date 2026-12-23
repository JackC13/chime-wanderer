// Input: keyboard + touch controls → one abstract Controls object.
// Touch has two layouts: landscape = floating stick + translucent buttons over the fight; portrait = the
// control deck under the screen (view.mode 'deck', drawn by src/deck.js): a fixed D-pad, a diamond of
// 輕 / 重 / 防 / 閃 + 震, and small 暫停 / 震動 pills. Presses are stamped with the logic frame and buffered
// (CONFIG.inputBuffer).
import { CONFIG as C } from './config.js';
import { PREFS, setPref, buzz } from './prefs.js';

export class Controls {
  constructor() { this.reset(); }
  reset() {
    this.moveX = 0; this.up = false; this.down = false; this.guard = false;
    this.press = {};
    this.guardDownAt = -999; this.guardUpAt = -999;
  }
  pressAt(action, frame) { this.press[action] = frame; }
  peek(action, now, buf) { const f = this.press[action]; return f !== undefined && now - f <= buf; }
  consume(action) { delete this.press[action]; }
  setGuard(on, frame) {
    if (on && !this.guard) this.guardDownAt = frame;
    if (!on && this.guard) this.guardUpAt = frame;
    this.guard = on;
  }
}

const KEYMAP = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyJ: 'light', KeyK: 'heavy', KeyL: 'dodge', Space: 'dodge',
  KeyI: 'guard', ShiftLeft: 'guard', ShiftRight: 'guard', KeyU: 'special',
};
const PRESS_ACTIONS = new Set(['light', 'heavy', 'dodge', 'special']);
const DEG = 180 / Math.PI;
// Thumb offset (any unit) → { h, v } ∈ −1..1 by angle bands around horizontal (CONFIG.touch upDeg / downDeg /
// sideDeg) with hysteresis on "up", so walking with a wobbly thumb never jumps; prev = last { h, v }.
export function thumbDir(dx, dy, prev) {
  const T = C.touch, ang = Math.atan2(-dy, Math.abs(dx)) * DEG;   // +90 straight up … 0 sideways … −90 down
  const upAt = prev.v < 0 ? T.upDeg - T.upHyst : prev.h ? T.upDeg + T.upHyst : T.upDeg;
  return { h: Math.abs(ang) <= T.sideDeg ? Math.sign(dx) : 0, v: ang >= upAt ? -1 : ang <= -T.downDeg ? 1 : 0, ang };
}

export class Input {
  constructor(canvas, view) {
    this.canvas = canvas; this.view = view;
    this.controls = new Controls();
    this.frame = 0;
    this.keys = new Set();
    this.taps = [];          // UI taps (view coords) when not captured by fight controls
    this.events = [];        // 'enter' | 'escape' | 'pause'
    this.fightControls = false;
    const q = new URLSearchParams(location.search);
    this.touchMode = q.has('touch') || matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    if (q.has('keys')) this.touchMode = false;
    this.stick = null; this.stickUpPrev = false; this.rawUpPrev = false; this.walkPrev = false; this.upGate = 0;
    this.buttons = []; this.pauseBtn = null;
    this.deck = null;          // portrait control deck layout (CSS px), see layoutDeck()
    this.pad = null;           // the D-pad pointer: { id, x, y, h, v } (h/v ∈ −1..1)
    this.onFirstGesture = null;
    this.layout();
    this.bind();
  }

  layout() {
    this.releaseAll();
    if (this.view.mode === 'deck') { this.layoutDeck(); return; }
    this.deck = null;
    const S = this.view.safe || { l: 0, r: 0, t: 0, b: 0 };      // keep clear of the notch / corners / home bar
    const W = this.view.w - S.r, H = this.view.h - S.b, m = 28;
    this.buttons = [
      { action: 'light',   label: '輕', x: W - 110 - m, y: H - 100, r: 54, id: null },
      { action: 'heavy',   label: '重', x: W - 240 - m, y: H - 70,  r: 40, id: null },
      { action: 'dodge',   label: '閃', x: W - 215 - m, y: H - 190, r: 36, id: null },
      { action: 'guard',   label: '防', x: W - 70 - m,  y: H - 220, r: 40, id: null },
      { action: 'special', label: '震', x: W - 175 - m, y: H - 295, r: 32, id: null },
    ];
    this.pauseBtn = { x: W - 34, y: 30 + S.t, r: 22 };
  }

  // Portrait deck: geometry from src/deck.js (canvas CSS px; 左手模式 mirrors it)
  layoutDeck() {
    this.deck = this.view.deck.L;
    for (const b of this.deck.btns) b.id = null;
    this.buttons = this.deck.btns;
    this.pauseBtn = { x: -999, y: -999, r: 0 };
  }

  toView(e) {
    const r = this.canvas.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top, v = this.view;
    return { x: (cx - (v.px || 0)) / v.s, y: (cy - (v.py || 0)) / v.s, cx, cy };
  }

  gesture() { if (this.onFirstGesture) this.onFirstGesture(); }

  bind() {
    addEventListener('keydown', (e) => {
      this.gesture();
      if (e.code === 'Enter') { this.events.push('enter'); return; }
      if (/^Digit[1-7]$/.test(e.code)) this.events.push(e.code.slice(5));     // 連續闖關 card pick 1–3, the title's bells 1–7
      if (e.code === 'Escape' || e.code === 'KeyP') { this.events.push('escape'); return; }
      const a = KEYMAP[e.code];
      if (!a) return;
      e.preventDefault();
      if (e.repeat) return;
      if (!this.fightControls && (a === 'left' || a === 'right')) this.events.push(a);   // title: the row of bells
      this.keys.add(a);
      if (PRESS_ACTIONS.has(a)) this.controls.pressAt(a, this.frame);
      if (a === 'up') this.controls.pressAt('jump', this.frame);
    });
    addEventListener('keyup', (e) => { const a = KEYMAP[e.code]; if (a) this.keys.delete(a); });
    addEventListener('blur', () => { this.keys.clear(); this.releaseAll(); });

    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.gesture();
      if (e.pointerType === 'touch') this.touchMode = true;
      try { c.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      const p = this.toView(e);
      if (this.deck && this.fightControls && this.pillDown(p)) return;   // (paused: the menu lies over the pills)
      if (this.fightControls && this.touchMode && (this.deck ? this.deckDown(e.pointerId, p) : this.controlDown(e.pointerId, p))) return;
      this.taps.push(p);
    });
    c.addEventListener('pointermove', (e) => {
      if (this.pad && this.pad.id === e.pointerId) { const p = this.toView(e); this.padMove(p.cx, p.cy); return; }
      const s = this.stick;
      if (!s || s.id !== e.pointerId) return;
      const p = this.toView(e), R = C.touch.stickRadius;
      s.x = p.x; s.y = p.y;
      const dx = s.x - s.bx, dy = s.y - s.by, d = Math.hypot(dx, dy);
      if (d > R * 1.25) { s.bx = s.x - dx / d * R * 1.25; s.by = s.y - dy / d * R * 1.25; } // base follows the thumb
    });
    const up = (e) => {
      if (this.stick && this.stick.id === e.pointerId) this.stick = null;
      if (this.pad && this.pad.id === e.pointerId) this.pad = null;
      for (const b of this.buttons) if (b.id === e.pointerId) b.id = null;
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    // One tap acts on one page. The canvas acts on the press; a page it opens is already under the finger when it lifts, and the
    // browser then clicks whatever is there (canceling touchstart does not reliably stop that: Chrome may send it uncancelable).
    // So a click that follows a press only counts on the page where that press began. Clicks without a press (keyboard, screen
    // readers, code) are let through.
    const page = (el) => { while (el?.parentElement && el.parentElement !== document.body) el = el.parentElement; return el; }, press = new Map(); let last = null;
    addEventListener('pointerdown', (e) => { press.set(e.pointerId, last = { page: page(e.target), up: Infinity }); if (press.size > 20) press.delete(press.keys().next().value); }, true);
    for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, (e) => { const p = press.get(e.pointerId); if (p) p.up = performance.now(); }, true);
    addEventListener('click', (e) => {
      const p = press.get(e.pointerId) || last;            // (older Safari: a click does not say which finger)
      if (e.isTrusted && e.detail > 0 && p && performance.now() - p.up < 800 && page(e.target) !== p.page) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    // Block scroll / double-tap zoom / pinch on iOS.
    c.addEventListener('touchstart', (e) => e.cancelable && e.preventDefault(), { passive: false });
    c.addEventListener('touchmove', (e) => e.cancelable && e.preventDefault(), { passive: false });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('dblclick', (e) => { if (e.target === c) e.preventDefault(); });
  }

  // ---- portrait deck ----
  // 暫停 / 震動 pills work whenever the deck is up (also while paused, so 暫停 resumes)
  pillDown(p) {
    const k = this.deck.pills.find((b) => p.cx >= b.x - 6 && p.cx <= b.x + b.w + 6 && p.cy >= b.y - 8 && p.cy <= b.y + b.h + 8);
    if (!k) return false;
    if (k.id === 'pause') this.events.push('pause');
    else { setPref('haptics', !PREFS.haptics); buzz(20); }
    k.at = performance.now();
    return true;
  }
  // a touch on the D-pad half of the deck drives the pad (direction from its fixed centre); the other half
  // takes the nearest action button
  deckDown(id, p) {
    const d = this.deck, x = p.cx, y = p.cy;
    if (y < d.status.y + d.status.h) return true;              // the screen / status band: swallow
    const padSide = PREFS.lefty ? x > d.mid : x < d.mid;
    if (padSide) {
      if (!this.pad) { this.pad = { id, x, y, h: 0, v: 0 }; this.padMove(x, y); }
      return true;
    }
    let best = null, bestD = Infinity;
    for (const b of d.btns) {
      const q = Math.hypot(x - b.x, y - b.y);
      if (q <= b.r * C.deck.hitScale && q / b.r < bestD) { best = b; bestD = q / b.r; }
    }
    if (best && best.id === null) {
      best.id = id; best.at = performance.now();
      if (best.action !== 'guard') this.controls.pressAt(best.action, this.frame);
      buzz(best.action === 'heavy' || best.action === 'special' ? 18 : 10);
    }
    return true;
  }
  padMove(x, y) {
    const P = this.pad, d = this.deck, D = C.deck;
    P.x = x; P.y = y;
    const dx = (x - d.cx) / d.half, dy = (y - d.cy) / d.half, m = Math.hypot(dx, dy);
    let h = 0, v = 0;
    if (m > D.dead) { const d = thumbDir(dx, dy, P); h = d.h; v = d.v; P.ang = d.ang; }
    if (h !== P.h || v !== P.v) { if (h || v) buzz(6); P.h = h; P.v = v; }
  }

  controlDown(id, p) {
    const pb = this.pauseBtn;
    if (Math.hypot(p.x - pb.x, p.y - pb.y) <= pb.r * 1.4) { this.events.push('pause'); return true; }
    if (p.x < this.view.w * C.touch.stickZone) {
      if (!this.stick) this.stick = { id, bx: p.x, by: p.y, x: p.x, y: p.y };
      return true;
    }
    let best = null, bestD = Infinity;
    for (const b of this.buttons) {
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      if (d <= b.r * C.touch.hitScale && d / b.r < bestD) { best = b; bestD = d / b.r; }
    }
    if (best) {
      best.id = id;
      if (best.action !== 'guard') this.controls.pressAt(best.action, this.frame);
    }
    return true; // swallow all touches during the fight
  }

  releaseAll() { this.stick = null; this.pad = null; for (const b of this.buttons) b.id = null; }

  // Called once per logic frame: fold held keys + touch state into Controls.
  sample() {
    const k = this.keys, c = this.controls, T = C.touch;
    let mx = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0);
    let down = k.has('down');
    let guard = k.has('guard');
    let stickUp = false, ang = 90;
    const s = this.stick;
    if (s) {
      const dx = (s.x - s.bx) / T.stickRadius, dy = (s.y - s.by) / T.stickRadius;
      let d = { h: 0, v: 0 };
      if (Math.hypot(dx, dy) > T.deadZone) {
        d = thumbDir(dx, dy, s.dir || d);                                  // angle band (no jump while walking)
        if (Math.abs(dx) < T.axisThreshold) d.h = 0;
        if (Math.abs(dy) < T.vertThreshold && !(s.dir?.v < 0 && d.v < 0)) d.v = 0;   // and far enough to count
        if (d.h) mx = d.h;
        if (d.v < 0) { stickUp = true; ang = d.ang; }
        if (d.v > 0) down = true;
      }
      s.dir = d;
    }
    const P = this.pad;
    if (P) { if (P.h) mx = P.h; if (P.v < 0) { stickUp = true; ang = P.ang; } if (P.v > 0) down = true; }
    // a walking thumb that rolls into a shallow diagonal must stay there T.upHold frames before it jumps
    // (wobble passes through quickly); steep / straight up and flicks from neutral jump at once
    if (stickUp) {
      if (!this.rawUpPrev) this.upGate = this.walkPrev && ang < T.upSure ? T.upHold + 1 : 0;
      if (ang >= T.upSure) this.upGate = 0;
      else if (this.upGate > 0 && ang < T.upDeg + T.upHyst) {      // sank back while on hold → it was wobble
        this.upGate = 0; stickUp = false;
        if (P) P.v = 0; if (s?.dir) s.dir.v = 0;                    // and drop the "up" hysteresis with it
      }
      if (this.upGate > 0) this.upGate--;
    }
    this.rawUpPrev = stickUp;
    if (this.upGate > 0) stickUp = false;
    this.walkPrev = mx !== 0 && !stickUp;
    if (stickUp && !this.stickUpPrev) c.pressAt('jump', this.frame);
    this.stickUpPrev = stickUp;
    for (const b of this.buttons) if (b.action === 'guard' && b.id !== null) guard = true;
    c.moveX = Math.max(-1, Math.min(1, mx));
    c.down = down;
    c.up = stickUp || k.has('up');
    c.setGuard(guard, this.frame);
  }

  isHeld(action) { return this.buttons.some((b) => b.action === action && b.id !== null); }
  takeTaps() { const t = this.taps; this.taps = []; return t; }
  takeEvents() { const e = this.events; this.events = []; return e; }
}
