// Hit-feel effects: directional screen shake, sparks, rings, shockwaves, floating text.
import { CONFIG as C } from './config.js';
import { SERIF } from './lampkit.js';


export class FX {
  constructor() { this.reset(); }
  reset() { this.bursts = []; this.parts = []; this.rings = []; this.texts = []; this.waves = []; this.shake = null; this.flash = 0; }

  addShake([amp, dur, zoom], dir = 0) {
    const s = this.shake;
    if (s && s.amp * Math.exp(-4 * s.t / s.dur) > amp) return;   // keep the stronger shake
    this.shake = { amp, dur, zoom, dir, t: 0 };
  }

  // Camera offset for this render frame (exponential decay, biased along the attack direction).
  offset() {
    const s = this.shake;
    const o = this._off || (this._off = { x: 0, y: 0, zoom: 1 });   // reused: no allocation per frame
    if (!s || s.t >= s.dur) { o.x = 0; o.y = 0; o.zoom = 1; return o; }
    const k = Math.exp(-4 * s.t / s.dur), a = s.amp * k, osc = Math.cos(s.t * 2.3);
    const rx = (Math.random() * 2 - 1) * a, ry = (Math.random() * 2 - 1) * a;
    o.x = s.dir ? s.dir * a * osc + rx * 0.3 : rx;
    o.y = ry * 0.5;
    o.zoom = 1 + s.zoom * k;
    return o;
  }

  sparks(x, y, dir, count, life, color) {
    for (let i = 0; i < count; i++) {
      const ang = (dir >= 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 2.2 + (i % 2 ? 0.3 : -0.3);
      const sp = 5 + Math.random() * 5;
      this.parts.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1, life, max: life, color, w: 3 });
    }
    while (this.parts.length > C.fx.maxParticles) this.parts.shift();
  }

  dust(x, y, count) {
    for (let i = 0; i < count; i++) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      this.parts.push({ x, y, vx: dir * (1 + Math.random() * 3), vy: -Math.random() * 2, life: 18, max: 18, color: '#e8d2b0', w: 5, dust: true });
    }
    while (this.parts.length > C.fx.maxParticles) this.parts.shift();
  }

  ring(x, y, color, r = C.fx.ringRadius, life = C.fx.ringFrames) { this.rings.push({ x, y, r, life, max: life, color }); }

  // impact: a gold paper flower and speed slivers (hit) or a jade snow-flake (block)
  burst(x, y, dir, kind) { this.bursts.push({ x, y, dir, kind, t: 0, max: kind === 'block' ? 14 : kind === 'heavy' ? 18 : 14 }); }

  wave(x, y, dir) { this.waves.push({ x, y, dir, t: 0, max: 22 }); }

  text(x, y, str, size, color, opts = {}) {
    const life = opts.life ?? C.fx.numberFrames;
    this.texts.push({ x, y, str, size, color, life, max: life, rise: opts.rise ?? C.fx.numberRise, bold: opts.bold ?? true });
  }

  update() {
    if (this.shake) { this.shake.t++; if (this.shake.t >= this.shake.dur) this.shake = null; }
    if (this.flash > 0) this.flash = Math.max(0, this.flash - 0.01);
    for (const p of this.parts) { p.x += p.vx; p.y += p.vy; p.vx *= 0.85; p.vy = p.vy * 0.85 + (p.dust ? 0.05 : 0.3); p.life--; }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const r of this.rings) r.life--;
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const b of this.bursts) b.t++;
    this.bursts = this.bursts.filter((b) => b.t < b.max);
    for (const w of this.waves) w.t++;
    this.waves = this.waves.filter((w) => w.t < w.max);
    for (const t of this.texts) t.life--;
    this.texts = this.texts.filter((t) => t.life > 0);
  }

  // prop: src/props.js (handed in by the renderer: this file is also loaded by the headless simulator)
  draw(ctx, textK = 1, prop = null) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < this.bursts.length; i++) drawBurst(ctx, this.bursts[i], prop);
    for (const w of this.waves) {
      const k = w.t / w.max, len = 30 + k * 170;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = '#f6e3bf'; ctx.lineWidth = 6 * (1 - k) + 1;
      for (let i = 0; i < 3; i++) {
        const x = w.x + w.dir * (len - i * 26);
        ctx.beginPath(); ctx.ellipse(x, w.y - 2, 10 + i * 4, 18 - i * 4, 0, Math.PI, 0); ctx.stroke();
      }
    }
    for (const p of this.parts) {
      const a = p.life / p.max;
      ctx.globalAlpha = a; ctx.strokeStyle = p.color; ctx.lineWidth = p.w * (p.dust ? a : 1);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2); ctx.stroke();
    }
    for (const r of this.rings) {
      const k = 1 - r.life / r.max;
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.color; ctx.lineWidth = 5 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * k + 4, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      const k = 1 - t.life / t.max;
      ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      const pop = k < 0.1 ? 1 + (0.1 - k) * 4 : 1;
      ctx.font = fontFor(t.bold, Math.round(t.size * pop * textK));
      const y = t.y - t.rise * Math.min(1, k * 1.6);
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,10,30,0.85)'; ctx.strokeText(t.str, t.x, y);
      ctx.fillStyle = t.color; ctx.fillText(t.str, t.x, y);
    }
    ctx.globalAlpha = 1;
  }
}

const FONTS = new Map();               // cached font strings: the draw path builds no strings per frame
function fontFor(bold, px) {
  const k = bold ? px : -px; let f = FONTS.get(k);
  if (!f) { f = `${bold ? '900' : '600'} ${px}px ${SERIF}`; FONTS.set(k, f); }
  return f;
}
function drawBurst(ctx, b, prop) {
  const k = b.t / b.max;
  if (b.kind === 'block') { const q = 0.5 + k * 0.85; ctx.globalAlpha = Math.min(1, (1 - k) * 1.6); prop(ctx, 'guard', b.x, b.y, q * 0.8, q, 0); ctx.globalAlpha = 1; return; }
  const q = (b.kind === 'heavy' ? 1.35 : 1) * Math.min(1, (b.t + 1) / 3), fade = Math.max(0, 1 - Math.max(0, (k - 0.35) / 0.65));
  ctx.globalAlpha = fade;
  for (let i = 0; i < 3; i++) { const an = (i - 1) * 0.42 + (b.dir > 0 ? 0 : Math.PI), d = (24 + k * 26) * q; prop(ctx, 'streak', b.x + Math.cos(an) * d, b.y + Math.sin(an) * d, q * 0.8, q * 0.9, an + Math.PI); }   // slivers along the blow
  prop(ctx, 'hit', b.x, b.y, q * (0.8 + 0.2 * fade), undefined, b.t * 0.16);
  ctx.globalAlpha = 1;
}

