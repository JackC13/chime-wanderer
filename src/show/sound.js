// ?show=1 — the sound of the show, all of it synthesised here (no recordings, no borrowed tune).
//   Kit:   the raw makings of the sound effects (skins, claps, gongs, hiss, a plucked string).
//   hits:  every blow is built from a skin, a crack and a body, never twice quite the same, panned to where it lands.
//   music: one of three pieces (src/show/music.js). It steps back for every warning bell and heavy blow (dip).
// The warning sounds themselves are the game's own, untouched.
import { rnd } from './motion.js';
import { Music } from './music.js';

const A4 = 440, deg = { A: 0, C: 3, D: 5, E: 7, G: 10 }, hz = (n) => { const o = +n[1]; return A4 * Math.pow(2, (deg[n[0]] + (o - 4) * 12 - (n[0] === 'A' ? 0 : 12)) / 12); };

class Kit {
  constructor(ctx, out) {
    this.c = ctx; this.duck = ctx.createGain(); this.duck.connect(out); this.strings = new Map();
    const n = Math.floor(ctx.sampleRate * 0.6); this.nz = ctx.createBuffer(1, n, ctx.sampleRate); const d = this.nz.getChannelData(0); for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1;
      }
  env(vol, t, a, d) { const g = this.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); return g; }
  osc(f, t, d, vol, { type = 'sine', to = 0, a = 0.003, out = this.duck } = {}) { const o = this.c.createOscillator(), g = this.env(vol, t, a, d); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + a + d + 0.03); }
  hiss(t, d, vol, f, type = 'bandpass', q = 0.8, out = this.duck) { const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(), g = this.env(vol, t, 0.002, d); s.buffer = this.nz; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(g).connect(out); s.start(t, rnd() * 0.05); s.stop(t + d + 0.03); }
  // a plucked string (Karplus-Strong), worked out once per note
  string(n) { let b = this.strings.get(n); if (b) return b; const sr = this.c.sampleRate, f = hz(n), N = Math.floor(sr * 1.1), P = sr / f, L = Math.floor(P), x = new Float32Array(N), ring = new Float32Array(L); let lp = 0; for (let i = 0; i < L; i++) { lp += (rnd() * 2 - 1 - lp) * 0.62; ring[i] = lp; } const fr = P - L, keep = f < 200 ? 0.9965 : 0.993; let k = 0, last = 0; for (let i = 0; i < N; i++) { const a = ring[k], c = ring[(k + 1) % L], v = (a * (1 - fr) + c * fr + last) * 0.5 * keep; last = a; x[i] = a; ring[k] = v; k = (k + 1) % L; } let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < N; i++) x[i] *= Math.min(1, (N - i) / (sr * 0.1)) / m; b = this.c.createBuffer(1, N, sr); b.copyToChannel(x, 0); this.strings.set(n, b); return b; }
  pluck(n, t, vol) { const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = this.string(n); g.gain.value = vol; s.connect(g).connect(this.duck); s.start(t); }
  flute(n, t, d, vol) { const c = this.c, f = hz(n), g = c.createGain(), v = c.createOscillator(), vg = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.045); g.gain.setValueAtTime(vol * 0.86, t + Math.max(0.05, d - 0.07)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.03); v.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.008, t + Math.min(d, 0.3)); v.connect(vg); for (const [m, a, ty] of [[1, 1, 'sine'], [2, 0.22, 'sine'], [3, 0.09, 'sine']]) { const o = c.createOscillator(), q = c.createGain(); o.type = ty; o.frequency.setValueAtTime(f * m * 0.975, t); o.frequency.exponentialRampToValueAtTime(f * m, t + 0.05); vg.connect(o.frequency); q.gain.value = a; o.connect(q).connect(g); o.start(t); o.stop(t + d + 0.05); } g.connect(this.duck); v.start(t); v.stop(t + d + 0.05); this.hiss(t, Math.min(d, 0.12), vol * 0.22, f * 2.2, 'bandpass', 2); }
  drum(t, v, low = 0, out) { this.osc(low ? 118 : 165, t, low ? 0.3 : 0.17, v, { to: low ? 52 : 92, out }); this.hiss(t, 0.03, v * 0.4, 900, 'bandpass', 0.8, out); }
  clap(t, v, out) { this.osc(1450, t, 0.035, v, { type: 'triangle', to: 1200, out }); this.hiss(t, 0.02, v * 0.5, 3200, 'highpass', 0.8, out); }
  small(t, v, out) { for (const [m, a] of [[1, 1], [1.52, 0.5], [2.43, 0.3]]) this.osc(560 * m, t, 0.34 / m + 0.08, v * a, { to: 690 * m, out }); }          // 小鑼: the pitch climbs
  big(t, v, out, long = 1) { for (const [m, a] of [[1, 1], [1.47, 0.6], [2.09, 0.42], [2.76, 0.26], [3.9, 0.13]]) this.osc(212 * m, t, (1.9 / Math.sqrt(m)) * long, v * a, { to: 164 * m, a: 0.006, out }); this.hiss(t, 0.5 * long, v * 0.35, 1900, 'bandpass', 0.5, out); }     // 大鑼: it falls
  cym(t, v, d = 0.16, out) { this.hiss(t, d, v, 6800, 'highpass', 0.5, out); this.hiss(t, d * 0.7, v * 0.5, 4100, 'bandpass', 1.4, out); }

  dip(to, hold = 0.12, back = 0.16) { const g = this.duck.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.012); g.setTargetAtTime(1, t + hold, back); }
}

export class ShowSound {
  constructor(sfx) { this.sfx = sfx; this.base = sfx.play.bind(sfx); this.band = null; this.mode = 'all'; this.piece = 0; }
  ready() {
    const c = this.sfx.ctx; if (!c || c.state !== 'running') return false; if (this.band) return true;
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -9; this.out.ratio.value = 5; this.out.attack.value = 0.002; this.out.release.value = 0.12; const v = c.createGain(), lim = c.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 4, a = Math.abs(x); cv[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.3 * Math.tanh((a - 0.6) / 0.3)); } lim.curve = cv;      // rounds off anything that would clip
    v.gain.value = 0.8 / 4; this.out.connect(v).connect(lim).connect(c.destination); this.end = lim;
    this.fx = c.createGain(); this.fx.gain.value = 1.15; this.fx.connect(this.out); this.mus = c.createGain(); this.mus.gain.value = 0.5; this.mus.connect(this.out); this.band = new Kit(c, this.mus); this.music = new Music(c, this.band.duck); this.music.pick(this.piece);
    this.sea = c.createBufferSource(); const n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let lp = 0; for (let i = 0; i < n; i++) { lp += (rnd() * 2 - 1 - lp) * 0.09; d[i] = lp * (0.55 + 0.45 * Math.cos(i / n * Math.PI * 2 * 1)); } this.sea.buffer = b; this.sea.loop = true; this.seaG = c.createGain(); this.seaG.gain.value = 0; this.sea.connect(this.seaG).connect(this.out); this.sea.start(); return true;
  }
  choose(n) { this.piece = n; this.music?.pick(n); }
  // per picture: play = should there be music; lvl 2 = somebody is nearly down
  frame(play, lvl, sea) { if (!this.sfx.ctx) return; if (!this.ready()) return; const lift = sea ? 0.7 : 0.45; if (lift !== this.lift) { this.lift = lift; this.sfx.master.gain.setTargetAtTime(lift, this.sfx.ctx.currentTime, 0.02); }      // the game's own bells sit above the band; elsewhere their level is what it was
    this.music.run(play && this.mode !== 'off' && this.sfx.enabled, lvl); const w = sea && this.mode !== 'off' && this.sfx.enabled ? 0.3 : 0; if (w !== this.w) { this.w = w; this.seaG.gain.setTargetAtTime(w, this.sfx.ctx.currentTime, 0.4); } }
  at(x) { const c = this.sfx.ctx; if (!c.createStereoPanner) return this.fx; const p = c.createStereoPanner(); p.pan.value = Math.max(-0.5, Math.min(0.5, x)); p.connect(this.fx); setTimeout(() => p.disconnect(), 2600); return p; }
  live() { return this.mode !== 'off' && this.sfx.enabled && this.band && this.sfx.ctx.state === 'running'; }
  hit(kind, x = 0) {
    if (!this.live()) return; const B = this.band, t = this.sfx.ctx.currentTime, o = this.at(x), v = 0.92 + rnd() * 0.16;
    if (kind === 'light') { B.osc(215 * v, t, 0.1, 0.72, { to: 78, out: o }); B.hiss(t, 0.035, 0.72, 2100 * v, 'bandpass', 0.8, o); B.hiss(t + 0.004, 0.09, 0.28, 720 * v, 'bandpass', 1, o); B.osc(840 * v, t, 0.03, 0.12, { type: 'triangle', to: 500, out: o }); B.dip(0.6, 0.05); }
    else if (kind === 'heavy') { B.osc(150 * v, t, 0.3, 0.85, { to: 40, out: o }); B.osc(78, t, 0.36, 0.45, { to: 34, out: o }); B.hiss(t, 0.05, 0.75, 1700 * v, 'bandpass', 0.6, o); B.hiss(t + 0.012, 0.2, 0.5, 420, 'lowpass', 0.7, o); B.osc(620 * v, t, 0.05, 0.22, { type: 'square', to: 240, out: o }); B.cym(t + 0.005, 0.16, 0.22, o); B.big(t + 0.01, 0.13, o, 0.4); B.dip(0.3, 0.16, 0.2); }
    else if (kind === 'block') { for (const f of [930, 1390]) B.osc(f * v, t, 0.06, 0.24, { type: 'triangle', to: f * 0.8, out: o }); B.osc(260 * v, t, 0.08, 0.35, { to: 150, out: o }); B.hiss(t, 0.03, 0.35, 3000, 'highpass', 0.7, o); B.dip(0.65, 0.05); }
    else if (kind === 'land') { B.osc(96, t, 0.24, 0.7, { to: 42, out: o }); B.hiss(t, 0.14, 0.45, 380, 'lowpass', 0.7, o); B.osc(310, t + 0.01, 0.05, 0.16, { type: 'triangle', to: 190, out: o }); }
    else if (kind === 'step') { B.osc(150 * v, t, 0.05, 0.12, { to: 90, out: o }); B.hiss(t, 0.02, 0.07, 1300, 'bandpass', 1, o); }
    else if (kind === 'swing') B.hiss(t, 0.1, 0.2, 1300 * v, 'bandpass', 0.7, o); else if (kind === 'swingHeavy') { B.hiss(t, 0.2, 0.3, 620 * v, 'bandpass', 0.6, o); B.hiss(t + 0.03, 0.12, 0.16, 1500, 'bandpass', 0.8, o); }
    else if (kind === 'pose') { B.small(t, 0.2, o); B.cym(t, 0.1, 0.12, o); B.drum(t, 0.4, 1, o); } else if (kind === 'go') { B.drum(t, 0.6, 1, o); B.big(t, 0.26, o, 0.8); B.cym(t, 0.14, 0.3, o); }
    else if (kind === 'ko') { B.osc(120, t, 0.6, 0.42, { to: 32, out: o }); B.hiss(t, 0.07, 0.55, 1500, 'bandpass', 0.5, o); B.hiss(t, 0.5, 0.5, 300, 'lowpass', 0.7, o); B.big(t + 0.02, 0.13, o, 1.6); B.cym(t, 0.2, 0.5, o); }
    else if (kind === 'cheer') { for (let i = 0; i < 9; i++) B.hiss(t + rnd() * 0.35, 0.35 + rnd() * 0.5, 0.05, 700 + rnd() * 1300, 'bandpass', 3.2, o); }
    else if (kind === 'tick') B.clap(t, 0.3, o); else if (kind === 'reveal') { B.small(t, 0.2, o); ['A4', 'C5', 'E5', 'A5'].forEach((n, i) => this.pl(n, t + i * 0.055, 0.17)); } else if (kind === 'stamp') { B.drum(t, 0.6, 1, o); B.clap(t, 0.2, o); }
    else if (kind === 'win') { 'A4 C5 D5 E5 G5 A5'.split(' ').forEach((n, i) => { this.pl(n, t + i * 0.1, 0.13); B.drum(t + i * 0.1, 0.18 + i * 0.05, 0, o); }); B.big(t + 0.62, 0.13, o, 1); B.cym(t + 0.62, 0.14, 0.5, o); this.pl('A3', t + 0.62, 0.15); this.pl('E4', t + 0.62, 0.12); }
    else if (kind === 'lose') { 'E4 D4 C4 A3'.split(' ').forEach((n, i) => this.pl(n, t + i * 0.26, 0.17)); B.drum(t + 1.04, 0.4, 1, o); B.big(t + 1.04, 0.14, o, 1.2); }
  }
  pl(n, t, vol) { const c = this.sfx.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.band.string(n); g.gain.value = vol; s.connect(g).connect(this.fx); s.start(t); }
}
