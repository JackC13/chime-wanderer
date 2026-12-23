// ?show=1 — the instruments of the three pieces, worked out as sound by arithmetic (no recordings). Pure functions of numbers:
// they run in a worker (src/show/bake.js), on the page, or in a test. None is a bare oscillator: skins and plates are sums of
// many inharmonic modes that die at their own rates, strings are plucked or bowed through a wooden body, the flute has breath.
//   each returns { sr, ch: [left, right?] }, peak 1
const TAU = Math.PI * 2, dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const st = (n) => Math.pow(2, n / 12);

function out(sr, ch, fade = 0.02) { let m = 1e-9; for (const x of ch) for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); const f = Math.floor(sr * fade); for (const x of ch) { const n = x.length; for (let i = 0; i < n; i++) x[i] *= (i > n - f ? (n - i) / f : 1) / m; } return { sr, ch }; }
// one ringing mode added to x: a rotating pair of numbers, so a plate of eighty modes is still quick. bend: how far the pitch slides (ratio) over bt seconds
function mode(x, sr, f, a, d, ph = 0, bend = 1, bt = 0.1, rise = 0, from = 0) {
  if (f * Math.max(1, bend) > sr * 0.46) return; const n = Math.min(x.length, from + Math.floor(sr * d * 6.9)); let c = Math.cos(ph), s = Math.sin(ph), g = a, k = Math.exp(-1 / (sr * d)), up = 0; const ru = rise ? 1 / (sr * rise) : 1;
  let w = 0, cw = 1, sw = 0;
  for (let i = from; i < n; i++) { if ((i - from) % 64 === 0) { const u = 1 - Math.exp(-(i - from) / (sr * bt)); w = TAU * f * (bend === 1 ? 1 : bend + (1 - bend) * u) / sr; cw = Math.cos(w); sw = Math.sin(w); } up = Math.min(1, up + ru); x[i] += s * g * up; const t = c * cw - s * sw; s = s * cw + c * sw; c = t; g *= k; }
}
function noise(x, sr, r, { a = 1, d = 0.05, lo = 200, hi = 6000, rise = 0, from = 0 }) {      // a breath of noise between two frequencies
  const n = Math.min(x.length, from + Math.floor(sr * (d * 6.9 + rise))), kl = 1 - Math.exp(-TAU * hi / sr), kh = 1 - Math.exp(-TAU * lo / sr); let p = 0, p2 = 0, q = 0, g = 1; const k = Math.exp(-1 / (sr * d)), R = Math.max(1, rise * sr);
  for (let i = from; i < n; i++) { const t = i - from; p += (r() * 2 - 1 - p) * kl; p2 += (p - p2) * kl; q += (p2 - q) * kh; if (t > R) g *= k; x[i] += (p2 - q) * a * g * Math.min(1, t / R) * 1.8; }
}
const soft = (x, k) => { for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k); };
const buf = (sr, s, n = 1) => Array.from({ length: n }, () => new Float32Array(Math.floor(sr * s)));
function body(x, sr, modes, mix) { const y = new Float32Array(x.length); for (const [f, q, a] of modes) { const w = TAU * f / sr, al = Math.sin(w) / (2 * q), b0 = al / (1 + al), a1 = -2 * Math.cos(w) / (1 + al), a2 = (1 - al) / (1 + al); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * (x[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] += v * a; } } for (let i = 0; i < x.length; i++) x[i] = x[i] * (1 - mix) + y[i] * mix; }

// ---------- struck ----------
// a skin on a barrel: the head's own modes (a drumhead's, not a string's), pulled sharp by the blow and settling; stick; barrel
const HEAD = [1, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.501, 3.6, 4.06];
function skin(f, { d = 0.5, hard = 0.5, bend = 1.25, barrel = [170, 320], s = 1.4, seed = 5, drive = 1.3 } = {}) {
  const sr = 44100, r = dice(seed), [x] = buf(sr, s); HEAD.forEach((m, i) => mode(x, sr, f * m * (1 + (r() - 0.5) * 0.012), (i ? 0.62 * hard + 0.18 : 1) / (1 + i * 0.55) * (0.75 + r() * 0.5), d / (1 + i * 0.62), r() * 0.6, bend, 0.028));
  noise(x, sr, r, { a: 0.9 * hard, d: 0.006, lo: 700, hi: 5200 }); noise(x, sr, r, { a: 0.5, d: 0.03, lo: 90, hi: 900 }); body(x, sr, barrel.map((b, i) => [b, 7, 1.4 - i * 0.4]), 0.28); soft(x, drive);
  const R = new Float32Array(x.length), off = Math.floor(sr * 0.0007); for (let i = 0; i < x.length; i++) R[i] = 0.86 * x[i] + 0.14 * (i > off * 9 ? x[i - off * 9] : 0); return out(sr, [x, R]);
}
// a bronze plate. The first instant is a crowd of modes; the low ones bloom a moment later and the pitch slides (大鑼 falls, 小鑼 climbs)
function plate(f, { n = 60, top = 14, d = 1.6, bend = 1, bt = 0.35, bloom = 0.03, crash = 0.6, s = 3, seed = 9, tilt = 0.85, main = [[1, 1], [1.51, 0.6], [2.02, 0.5]], choke = 0 } = {}) {
  const sr = 44100, r = dice(seed), ch = buf(sr, s, 2);
  for (const [m, a] of main) ch.forEach((x, c) => mode(x, sr, f * m * (1 + (c ? 0.0016 : -0.0016)), a * 1.5, d * (1 - 0.18 * (m - 1)), r() * TAU, bend, bt, bloom));
  for (let i = 0; i < n; i++) { const m = 1.2 + (top - 1.2) * Math.pow((i + r()) / n, 1.35), a = Math.pow(m, -tilt) * (0.35 + r() * 0.75), dd = d * (0.28 + 0.9 * r()) / Math.pow(m, 0.42), p = r(), ph = r() * TAU; ch.forEach((x, c) => mode(x, sr, f * m * (1 + (r() - 0.5) * 0.002), a * (c ? p : 1 - p) * 0.9, dd, ph + c, 1 + (bend - 1) * 0.7, bt, m > 4 ? 0.002 : bloom)); }
  ch.forEach((x) => { noise(x, sr, r, { a: crash, d: 0.07, lo: 1800, hi: 12000 }); if (choke) for (let i = 0; i < x.length; i++) x[i] *= Math.exp(-Math.max(0, i / sr - choke * 0.4) / (choke * 0.3)); soft(x, 0.9); }); return out(sr, ch, 0.2);
}
// two brass cups clashed: no pitch to speak of, a long bright wash
function cups({ d = 0.8, s = 2, seed = 3, choke = 0 } = {}) { const sr = 44100, r = dice(seed), ch = buf(sr, s, 2); for (let i = 0; i < 90; i++) { const f = 640 * Math.pow(18, Math.pow(r(), 0.8)), p = r(); ch.forEach((x, c) => mode(x, sr, f * (1 + (r() - 0.5) * 0.004), (0.3 + r()) * (c ? p : 1 - p) * (f < 1500 ? 0.4 : 1), d * (0.2 + r()) * (f > 6000 ? 0.6 : 1), r() * TAU, 1, 1, 0.001)); } ch.forEach((x) => { noise(x, sr, r, { a: 9, d: d * 0.28, lo: 3000, hi: 15000 }); noise(x, sr, r, { a: 7, d: 0.012, lo: 900, hi: 9000 }); if (choke) for (let i = 0; i < x.length; i++) x[i] *= Math.exp(-Math.max(0, i / sr - 0.03) / choke); soft(x, 0.12); }); return out(sr, ch, 0.1); }
function wood(f, { d = 0.03, seed = 2, hollow = 0 } = {}) { const sr = 44100, r = dice(seed), [x] = buf(sr, 0.3); for (const [m, a] of [[1, 1], [1.62, 0.55], [2.41, 0.5], [3.3, 0.28], [4.72, 0.2]]) mode(x, sr, f * m * (1 + (r() - 0.5) * 0.01), a, d / Math.sqrt(m), 0, 1.04, 0.01); noise(x, sr, r, { a: 0.8, d: 0.004, lo: 1500, hi: 9000 }); if (hollow) body(x, sr, [[hollow, 9, 2]], 0.4); return out(sr, [x]); }
// the game's own bell (partials 1, 2, 2.76, 5.4, as in src/audio.js) cast in metal: a hum below, every partial a beating pair, a clapper
function bell(f, { d = 3.2, s = 6, seed = 12 } = {}) { const sr = 44100, r = dice(seed), ch = buf(sr, s, 2); for (const [m, a, k] of [[0.5, 0.42, 1.25], [1, 1, 1], [1.19, 0.3, 0.8], [2, 0.6, 0.62], [2.76, 0.42, 0.44], [4.07, 0.18, 0.26], [5.4, 0.2, 0.2], [6.8, 0.1, 0.12], [8.9, 0.07, 0.08]]) for (const sg of [-1, 1]) ch.forEach((x, c) => mode(x, sr, f * m * (1 + sg * (0.0009 + 0.0004 * r())), a * (c === (sg > 0 ? 1 : 0) ? 0.72 : 0.4), d * k, r() * 0.5, 1, 1, 0.0015)); ch.forEach((x) => noise(x, sr, r, { a: 0.5, d: 0.009, lo: 1200, hi: 8000 })); return out(sr, ch, 0.5); }

// ---------- strings ----------
// plucked with a nail (琵琶): a string that loses its top first, picked near the bridge, on a small pear of wood
function pluck(f, { s = 1.7, bright = 0.72, keep = 0.9965, seed = 21 } = {}) {
  const sr = 44100, r = dice(seed), N = Math.floor(sr * s), x = new Float32Array(N), P = sr / f - 0.5, L = Math.floor(P), fr = P - L, ap = (1 - fr) / (1 + fr), ring = new Float32Array(L); let lp = 0; for (let i = 0; i < L; i++) { lp += (r() * 2 - 1 - lp) * bright; ring[i] = lp; } const pk = Math.max(1, Math.floor(L * 0.14)), e = ring.slice(); for (let i = 0; i < L; i++) ring[i] = e[i] - 0.85 * e[(i + L - pk) % L];
  let k = 0, last = 0, ax = 0, ay = 0; const g = Math.pow(keep, 220 / Math.max(110, f) * 0.6 + 0.4), damp = 0.5 + 0.34 * bright; for (let i = 0; i < N; i++) { const a = ring[k], v = (a * damp + last * (1 - damp)) * g; last = a; const y = ap * (v - ay) + ax; ax = v; ay = y; x[i] = a; ring[k] = y; k = (k + 1) % L; }
  noise(x, sr, r, { a: 0.55, d: 0.004, lo: 1800, hi: 9000 }); body(x, sr, [[238, 6, 1.2], [455, 7, 1.3], [890, 6, 1], [1650, 5, 0.9], [3100, 4, 0.7]], 0.42); soft(x, 1.1); return out(sr, [x], 0.25);
}
// a table with one turn of a bowed or blown note: harmonics shaped by the wood (or the bore) at this pitch
function table(f, sr, amp) { const n = 2048, t = new Float32Array(n + 1), top = Math.min(60, Math.floor(sr * 0.45 / f)); for (let h = 1; h <= top; h++) { const a = amp(h, h * f); if (Math.abs(a) < 1e-4) continue; for (let i = 0; i < n; i++) t[i] += a * Math.sin(TAU * h * i / n); } t[n] = t[0]; return t; }
const read = (t, p) => { const q = p * 2048, i = q | 0; return t[i] + (t[i + 1] - t[i]) * (q - i); };
// low bowed section: five players, none quite together, rosin in the bow
function bow(f, { s = 8, voices = 5, seed = 31, edge = 0.5, trem = 0 } = {}) {
  const sr = 22050, r = dice(seed), ch = buf(sr, s, 2), N = ch[0].length, formant = (q) => 0.35 + 1.1 * Math.exp(-Math.pow((q - 260) / 150, 2)) + 0.8 * Math.exp(-Math.pow((q - 560) / 240, 2)) + 0.7 * edge * Math.exp(-Math.pow((q - 1500) / 700, 2));
  for (let v = 0; v < voices; v++) { const T = table(f, sr, (h, q) => formant(q) / Math.pow(h, 1.05) * (0.8 + 0.4 * r())), pan = 0.12 + 0.76 * v / Math.max(1, voices - 1), det = 1 + (r() - 0.5) * 0.007, vr = 4.6 + r() * 1.3, va = 0.0032 + r() * 0.002, vp = r() * TAU, tr = 10.5 + r() * 2.5, tp = r() * TAU, late = r() * 0.05 * sr; let p = r(), wob = 0, gw = 0; for (let i = 0; i < N; i++) { if (i % 32 === 0) { wob += (r() - 0.5) * 0.0011 - wob * 0.02; gw += (r() - 0.5) * 0.05 - gw * 0.02; } p += f * det * (1 + wob + va * Math.min(1, i / sr) * Math.sin(TAU * vr * i / sr + vp)) / sr; p -= p | 0; const a = (1 + gw) * (i < late ? 0 : 1) * (trem ? 0.45 + 0.55 * Math.abs(Math.sin(Math.PI * tr * i / sr + tp)) : 1), y = read(T, p) * a; ch[0][i] += y * Math.cos(pan * Math.PI / 2); ch[1][i] += y * Math.sin(pan * Math.PI / 2); } }
  ch.forEach((x) => { noise(x, sr, r, { a: 0.5 * edge, d: s, lo: 900, hi: 4200 }); noise(x, sr, r, { a: 0.9 * edge, d: 0.03, lo: 500, hi: 3000 }); soft(x, 0.35); }); return out(sr, ch, 0.05);
}
// bamboo flute: scooped into the note, breath round every partial, vibrato that arrives late, the paper membrane's buzz
function flute(f, { s = 3, seed = 41 } = {}) {
  const sr = 44100, r = dice(seed), N = Math.floor(sr * s), x = new Float32Array(N), H = [0, 1, 0.62, 0.42, 0.2, 0.17, 0.09, 0.07, 0.05, 0.03], T = table(f, sr, (h) => H[h] || 0), T2 = table(f, sr, (h) => (h === 1 ? 1 : h === 2 ? 0.3 : h === 3 ? 0.1 : 0)); let p = 0, wob = 0, b1 = 0, b2 = 0; const w = TAU * f * 2 / sr, q = 0.985;
  for (let i = 0; i < N; i++) { const t = i / sr; if (i % 32 === 0) wob += (r() - 0.5) * 0.0012 - wob * 0.03; const vib = Math.sin(TAU * 5.1 * t) * Math.min(1, Math.max(0, t - 0.22) * 3), fr = f * (1 - 0.045 * Math.exp(-t / 0.028) + 0.0065 * vib + wob); p += fr / sr; p -= p | 0; const br = 0.62 + 0.3 * vib * 0.6 + 0.5 * Math.exp(-t / 0.05); const n = r() * 2 - 1, y = n + 2 * q * Math.cos(w) * b1 - q * q * b2; b2 = b1; b1 = y; x[i] = (read(T, p) * br + read(T2, p) * (1 - br) + y * 0.012 + n * 0.02) * Math.min(1, t / 0.022) * (1 + 0.1 * vib); }
  noise(x, sr, r, { a: 0.5, d: 0.018, lo: 1500, hi: 7000 }); soft(x, 1.25); return out(sr, [x], 0.05);
}

// ---------- the modern half of the third piece ----------
function kick() { const sr = 44100, [x] = buf(sr, 0.7), r = dice(8); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; p += (47 + 150 * Math.exp(-t / 0.022) + 60 * Math.exp(-t / 0.006)) / sr; x[i] = Math.sin(TAU * p) * Math.exp(-Math.max(0, t - 0.05) / 0.13); } noise(x, sr, r, { a: 0.6, d: 0.004, lo: 1500, hi: 7000 }); soft(x, 2.1); return out(sr, [x]); }
function snare(seed) { const sr = 44100, r = dice(seed), ch = buf(sr, 0.7, 2); ch.forEach((x) => { for (const [f, a] of [[186, 1], [331, 0.7], [472, 0.3]]) mode(x, sr, f, a, 0.075, 0, 1.2, 0.015); noise(x, sr, r, { a: 1.7, d: 0.085, lo: 1100, hi: 9500 }); for (const w of [0.009, 0.019, 0.03]) noise(x, sr, r, { a: 1.1, d: 0.006, lo: 900, hi: 5000, from: Math.floor(w * sr) }); soft(x, 1.6); }); return out(sr, ch); }
function hat(d, seed) { const sr = 44100, r = dice(seed), ch = buf(sr, Math.max(0.25, d * 6), 2); ch.forEach((x) => { for (let i = 0; i < 26; i++) mode(x, sr, 4200 + 9800 * r(), 0.2 + r() * 0.3, d * (0.4 + r()), r() * TAU); noise(x, sr, r, { a: 2.6, d, lo: 6500, hi: 16000 }); }); return out(sr, ch); }
function bass(f, seed = 6) { const sr = 22050, s = 1.8, [x] = buf(sr, s); let p = 0, p2 = 0.3, l1 = 0, l2 = 0, l3 = 0; for (let i = 0; i < x.length; i++) { const t = i / sr, c = 130 + 1500 * Math.exp(-t / 0.07) + 420 * Math.exp(-t / 0.5), k = 1 - Math.exp(-TAU * c / sr); p += f / sr; p -= p | 0; p2 += f * 1.004 / sr; p2 -= p2 | 0; const v = (p * 2 - 1) * 0.55 + (p2 < 0.42 ? 0.5 : -0.5) + (l3 * 0.35); l1 += (v - l1) * k; l2 += (l1 - l2) * k; l3 = l2; x[i] = (Math.tanh(l2 * 1.9) * 0.75 + Math.sin(TAU * f * t) * 0.65) * Math.min(1, t / 0.004) * Math.exp(-t / 1.1); } soft(x, 1.3); return out(sr, [x], 0.1); }
// the room: first the walls, then a thousand small echoes that lose their top as they die
export function room(sr, { s = 2, d = 0.42, dark = 4200, pre = 0.016 } = {}) { const r = dice(77), ch = buf(sr, s, 2), P = Math.floor(pre * sr); ch.forEach((x, c) => { let lp = 0; for (let i = P; i < x.length; i++) { const t = (i - P) / sr, k = 1 - Math.exp(-TAU * (500 + dark * Math.exp(-t / (d * 1.2))) / sr); lp += ((r() * 2 - 1) - lp) * k; x[i] = lp * Math.exp(-t / d) * Math.min(1, 0.25 + t / 0.03); } for (const [t, a] of c ? [[0.011, 0.5], [0.019, -0.4], [0.031, 0.3], [0.043, 0.22]] : [[0.008, 0.5], [0.023, 0.42], [0.029, -0.3], [0.051, 0.2]]) x[Math.floor(t * sr)] += a; let e = 0; for (const v of x) e += v * v; e = Math.sqrt(e); for (let i = 0; i < x.length; i++) x[i] /= e; }); return { sr, ch }; }

// name → how to make it. Tuned things carry the pitch they were made at (Hz) as `f`; src/show/music.js bends them to the note
const hz = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n), i = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }[m[1]]; return 440 * st(i - 9 + (m[2] - 4) * 12); };
const tuned = (list, make) => list.map((n) => ({ f: hz(n), make: () => make(hz(n)) }));
export const KIT = {
  tang: [1, 2, 3].map((s) => () => skin(84 + s, { d: 0.34, hard: 0.7, seed: 40 + s, s: 1.5, drive: 2.4 })), mid: [1, 2, 3].map((s) => () => skin(128 + s * 1.5, { d: 0.24, hard: 0.6, seed: 50 + s, barrel: [240, 430], s: 0.9 })), rim: [1, 2].map((s) => () => wood(610 + s * 14, { d: 0.022, hollow: 310, seed: 60 + s })),
  taiko: [1, 2, 3].map((s) => () => skin(52 + s * 0.6, { d: 0.8, hard: 0.62, bend: 1.45, barrel: [120, 260], seed: 70 + s, s: 3, drive: 3.2 })), thud: [1, 2].map((s) => () => skin(70 + s, { d: 0.3, hard: 0.3, bend: 1.15, barrel: [110, 200], seed: 80 + s, s: 1 })),
  ban: [1, 2, 3].map((s) => () => wood(980 + s * 9, { d: 0.034, hollow: 1450, seed: 90 + s })), clap: [1, 2].map((s) => () => wood(1720 + s * 22, { d: 0.02, seed: 95 + s })),
  luo: [1, 2].map((s) => () => plate(206, { bend: 1.19, bt: 0.42, d: 1.5, bloom: 0.012, crash: 1.6, tilt: 0.4, n: 80, seed: 100 + s, s: 3.2 })), luoX: [() => plate(206, { bend: 1.12, bt: 0.3, d: 0.8, bloom: 0.006, crash: 1.8, tilt: 0.35, seed: 104, s: 1, choke: 0.3 })],
  xluo: [1, 2].map((s) => () => plate(565, { bend: 0.84, bt: 0.13, d: 0.42, top: 9, n: 34, bloom: 0.004, crash: 0.8, tilt: 0.7, seed: 110 + s, s: 1.3 })), gong: [() => plate(88, { n: 80, top: 24, d: 4.2, bend: 1.05, bt: 1.2, bloom: 0.22, crash: 0.12, seed: 120, s: 7, tilt: 0.4, main: [[1, 1], [1.48, 0.7], [2.05, 0.5], [2.7, 0.35]] })],
  bo: [1, 2].map((s) => () => cups({ seed: 130 + s })), boX: [1, 2].map((s) => () => cups({ seed: 134 + s, choke: 0.045, s: 0.4 })),
  kick: [kick], snare: [1, 2].map((s) => () => snare(140 + s)), hat: [1, 2, 3].map((s) => () => hat(0.024, 150 + s)), hatO: [() => hat(0.14, 155)],
  bell: tuned(['A3', 'D4', 'D5'], (f) => bell(f, f > 500 ? { d: 1.5, s: 3 } : {})), pipa: tuned(['E3', 'B3', 'E4', 'A4', 'D5', 'G5', 'C6'], (f) => pluck(f)), low: tuned(['E2', 'A2'], (f) => pluck(f, { s: 2.4, bright: 0.5, keep: 0.998 })),
  bow: tuned(['D1', 'D2', 'A2', 'F3'], (f) => bow(f)), bowT: tuned(['D3', 'A3'], (f) => bow(f, { trem: 1, edge: 0.9, s: 8, voices: 4 })), stac: tuned(['D2', 'A2'], (f) => bow(f, { s: 0.6, edge: 1, voices: 4, seed: 33 })), flute: tuned(['A4', 'D5', 'G5', 'C6'], (f) => flute(f)), bass: tuned(['E1', 'A1'], (f) => bass(f)),
};
export { hz };
