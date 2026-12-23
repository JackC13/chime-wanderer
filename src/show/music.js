// ?show=1 — three original pieces for the fight, and the player that performs them live.
//   1 鑼鼓點  gongs, cymbals and drums talking to each other; almost no tune
//   2 低沉緊張  slow great drums, bowed basses, the game's own bell; mostly air
//   3 熱血現代  a hard modern beat and bass, a plucked hook, a flute on top
// Each has an intro, the full fight, a tighter version for when somebody is nearly down, and an ending for the KO. The parts
// follow each other on the bar line, tails ring over it, so there is no seam to hear. The instruments are src/show/instruments.js.
import { KIT, hz, room } from './instruments.js';

const rep = (n, ...a) => Array.from({ length: n }, (_, i) => a[i % a.length]), R = '................';
// a tune, one string per bar: note, length in sixteenths; r rests
const tune = (inst, bars, v = 7, from = 0) => bars.flatMap((b, i) => { const q = b.trim().split(/\s+/), o = []; let t = 0; for (let k = 0; k + 1 < q.length; k += 2) { const l = +q[k + 1]; if (q[k] !== 'r') o.push([inst, from + i, t, q[k], l, v + (t % 8 === 0 ? 0.6 : 0)]); t += l; } return o; });
// strips: [level, pan, room, high-pass Hz]. Patterns: one character per sixteenth, 1–9 how hard
const HOOK = ['E5 3 E5 3 D5 2 E5 3 G5 3 E5 2', 'D5 3 B4 3 A4 2 B4 4 r 4', 'E5 3 E5 3 D5 2 E5 3 G5 3 A5 2', 'B5 6 A5 2 G5 4 E5 4'], ROOTS = ['E1', 'E1', 'C2', 'D2'], oct = (n) => n.slice(0, -1) + (+n.slice(-1) + 1);
const bassline = (n, p, from = 0) => Array.from({ length: n }, (_, b) => { const r = ROOTS[b % 4], o = []; [...p].forEach((c, s) => c !== '.' && o.push(['bass', from + b, s, c === '5' ? oct(r) : r, 2, +c])); return o; }).flat();
const arp = (n, from, v = 4) => Array.from({ length: n }, (_, b) => { const C = [['E4', 'B4', 'E5', 'G4'], ['E4', 'B4', 'D5', 'G4'], ['C4', 'G4', 'E5', 'G4'], ['D4', 'A4', 'D5', 'A4']][b % 4]; return Array.from({ length: 8 }, (_, i) => ['arp', from + b, i * 2, C[i % 4], 2, v + (i % 4 ? 0 : 1)]); }).flat();
const stabs = (n, from, p, v) => Array.from({ length: n }, (_, b) => { const r = ROOTS[b % 4], f = { E1: ['E2', 'B2'], C2: ['C2', 'G2'], D2: ['D2', 'A2'] }[r], o = []; [...p].forEach((c, s) => c === 'x' && f.forEach((q) => o.push(['stac', from + b, s, q, 2, v]))); return o; }).flat();
const pulse = (n, from, p, note, v) => Array.from({ length: n }, (_, b) => [...p].map((c, s) => (c === '.' ? null : ['stac', from + b, s, c === 'e' ? 'D#2' : c === 'f' ? 'F2' : note, 2, v + b * 0.25])).filter(Boolean)).flat();

export const PIECES = {
  1: { name: '鑼鼓點', bpm: 138, gain: 0.33, sway: 0.004,
    strip: { tang: [0.62, -0.06, 0.14, 70], mid: [0.6, 0.2, 0.14, 110], rim: [0.5, 0.26, 0.12], ban: [0.72, -0.34, 0.14, 400], clap: [0.42, 0.46, 0.14], luo: [0.85, 0.1, 0.18, 170], luoX: [0.8, 0.1, 0.12, 180], xluo: [0.46, -0.44, 0.2, 300], bo: [0.8, 0.36, 0.16, 500], boX: [0.95, 0.32, 0.1, 500], taiko: [0.34, 0, 0.08, 48] },
    intro: { bars: 2, lines: { ban: ['6...6...6.6.6.6.', '7777777777777777'], tang: [R, '....5.5.66667789'], clap: ['....4.......4...', '4...4...4...4...'], xluo: ['............7...', '............8...'], luo: [R, R] } },
    full: { bars: 16, lines: {
      luo: ['9...............', '9.....8.....9...', '9...............', '9.....8.....9...', '9...............', R, R, '............9...', R, '............9...', R, '9.....9.....9...', '9.......9.......', '9...9...9...9...', '9.....9.....9...', R],
      luoX: [R, R, '........7.......', '..7.............', R, R, R, R, R, '9.99..9.9.......', R, R, '....6.......6...', '..6...6...6...6.', R, R],
      xluo: ['....7.....7...7.', '..6.......6...6.', '....7.....7...7.', '..6.......6...6.', R, R, R, R, '............8...', R, '....7...7...8...', R, '..6.6.6...6.6.6.', '..6...6...6...6.', '...6.....6.....6', R],
      boX: ['......7.....7...', '...6....7.7.....', '......7.....7...', '...6....7.7.....', R, R, R, R, R, '9.99..9.9.......', R, '..7.7...7.7...7.', '..7...7...7...7.', '..7...7...7...7.', '...7.....7.....7', R],
      bo: [R, '............7...', R, '............8...', R, R, R, '............8...', R, '............8...', R, '............8...', '7...............', R, '7.....7.....8...', R],
      tang: ['9..65..68..65.66', '9.55..9.6655..9.', '9..65..68..65.66', '9.5566.9.66.9.77', '9...7...8...7...', '9.6.7.6.8.6.7.6.', '9656765686567656', '7788999.....9...', R, '9.99..9.9...9...', R, '9.66..9.66..9.66', '9..65.6.9..65.6.', '9.669.669.669.66', '9.....9.....9...', '........45567899'],
      mid: ['..4...4...4..4..', '....5.....4...44', '..4...4...4..4..', '....5.....4...55', '..5...5...5...5.', '..5.5.5...5.5.5.', '.5.5.5.5.5.5.5.5', '6.6.8.8.........', R, '..7...7.........', R, '...5....5.....5.', '..5...5...5...5.', '.4.4.4.4.4.4.4.4', '..55....55....55', '...........45678'],
      rim: [R, R, R, R, '....6.......6...', '....6.......6...', '....6.......6...', R, R, R, R, R, R, R, R, R],
      ban: ['..3.4.3.4.3.4.3.', '4.3.4.3.4.3.4.55', '..3.4.3.4.3.4.3.', '4.3.4.3.4.3.4.55', R, '..............5.', '....4.4.....4.4.', R, '8.88..8.8.88....', R, '8.8.888.8.888...', R, '4.4.4.4.4.4.4.4.', '4444444444444444', '4.....4.....6...', '....2.3.44556677'],
      clap: rep(16, '....4.......4...', '....4.......4.4.'), taiko: ['8...............', R, '7...............', R, '8...............', R, R, R, R, '........8...8...', R, '............8...', '8...............', '8...............', '9.....9.....9...', R] } },
    low: { bars: 8, lines: {
      luo: rep(8, '9.......8.......', '9.......8...8...'), luoX: rep(8, '....7.......7...', '....7..........7'), boX: rep(8, '..7...7...7...7.', '..7...7...7.7.7.'), xluo: rep(8, '..5.5.5...5.5.5.', '..5.5.5.5.5.6.7.'), bo: [...rep(7, R), '............9...'],
      tang: ['9565856595658566', '9565856595668778', '9565856595658566', '9.99.99.9.99.999', '9565856595658566', '9565856595668778', '9.6.9.6.9.6.9.6.', '9999999988889999'], mid: rep(8, '.4.4.5.4.4.4.5.5', '.4.4.5.4.5.5.6.6'), ban: rep(8, '5454545454545454', '5555555566667777'), clap: rep(8, '..4...4...4...4.'), taiko: rep(8, '9.......7.......') } },
    ko: { len: 4, at: [[0, 'luo', 9], [0, 'bo', 9], [0, 'taiko', 9], [0, 'tang', 9], [0.55, 'tang', 5], [0.64, 'tang', 6], [0.72, 'tang', 7], [0.79, 'tang', 8], [0.87, 'ban', 8], [0.87, 'luo', 8], [0.87, 'tang', 9], [0.87, 'boX', 8], [1.18, 'xluo', 7], [1.5, 'luo', 9], [1.5, 'bo', 9], [1.5, 'taiko', 9], [1.5, 'tang', 9]] } },

  2: { name: '低沉緊張', bpm: 69, gain: 0.6, sway: 0.012,
    strip: { taiko: [0.66, 0, 0.3, 60], thud: [0.42, -0.14, 0.16, 80], tang: [0.5, 0.24, 0.3, 70], gong: [0.75, 0, 0.35, 90], bell: [0.8, 0.12, 0.5], bow: [0.4, 0, 0.3, 95], bowT: [0.62, 0.2, 0.5, 200], stac: [0.8, -0.26, 0.22, 130], ban: [0.34, 0.6, 0.8, 400], rim: [0.4, -0.55, 0.7], bo: [0.3, 0.3, 0.6, 500] },
    intro: { bars: 2, lines: { taiko: ['9...............', '9.......7...5.78'], thud: ['......3...3.....', '..3...3.........'], gong: [R, R] }, notes: [['bow', 0, 0, 'D1', 32, 5], ['bow', 0, 0, 'D2', 32, 6], ['bow', 0, 0, 'D2', 32, 5], ['bell', 0, 0, 'D4', 32, 7]] },
    full: { bars: 12, lines: {
      taiko: ['9...........4...', '........7.4.....', '9.....5.........', '........7...4.66', '9...........4...', '......5.7.......', '9.....5.........', '........7...6677', '9...4...........', '9.....5.7.......', '9...4.......5...', '9...7...5.6.7788'],
      thud: [R, R, R, R, ...rep(4, '..3...3...3...3.'), ...rep(4, '..4.4.3...4.4.3.')], gong: [R, R, R, R, R, R, R, '........4.......', R, R, R, '5...............'], ban: [R, '......5.........', R, '..........4.....', R, '......5...4.....', R, R, R, R, R, R], rim: ['..............4.', R, '....3...........', R, '..............4.', R, '....3.....3.....', R, R, R, R, R], bo: [R, R, R, R, R, R, R, R, '3...............', R, R, R], tang: [...rep(8, R), '........5.....4.', '............5.55', '........5.....4.', '....5...6.6.7788'] },
      notes: [['bow', 0, 0, 'D1', 32, 5], ['bow', 0, 0, 'D2', 32, 6], ['bow', 2, 0, 'D1', 32, 5], ['bow', 2, 0, 'D2', 32, 6], ['bow', 4, 0, 'D1', 32, 5], ['bow', 4, 0, 'D2', 32, 6], ['bow', 6, 0, 'D1', 32, 5], ['bow', 6, 0, 'D2', 32, 6], ['bow', 8, 0, 'D1', 32, 6], ['bow', 8, 0, 'D2', 32, 7], ['bow', 10, 0, 'D1', 32, 6], ['bow', 10, 0, 'D2', 32, 7], ['bow', 1, 0, 'A2', 28, 3.5], ['bow', 3, 0, 'A#2', 20, 4], ['bow', 5, 0, 'A2', 28, 4], ['bow', 7, 0, 'G#2', 22, 4.5],
        ['bell', 0, 0, 'D4', 32, 6], ['bell', 3, 8, 'A3', 24, 3.5], ['bell', 6, 0, 'D4', 32, 5], ['bell', 7, 8, 'D5', 16, 2.6], ['bell', 9, 8, 'A3', 24, 4], ['bell', 11, 8, 'D5', 16, 3],
        ...pulse(4, 4, 'd...d...d...e...', 'D2', 4), ...pulse(4, 8, 'd.d.d.e.d.d.f.e.', 'D2', 5), ...tune('bow', ['D3 16', 'F3 16', 'D#3 16', 'C3 12 C#3 4'], 6, 8), ...tune('bowT', ['D4 16', 'D#4 16', 'D4 16', 'D#4 16'], 4, 8)] },
    low: { bars: 8, lines: { taiko: rep(8, '9.......9...4...', '9.......9...7.77'), thud: rep(8, '..7...7...7...7.', '..7...7...7.7.7.'), tang: rep(8, '....5.55....5.55', '....5.55..667788'), gong: [R, R, R, '........5.......', R, R, R, '....7...........'], bo: ['4...............', R, R, R, '4...............', R, R, R] },
      notes: [...[0, 2, 4, 6].flatMap((b) => [['bow', b, 0, 'D1', 32, 6], ['bow', b, 0, 'A2', 32, 5], ['bell', b, 0, b % 4 ? 'A3' : 'D4', 32, 5]]), ...pulse(8, 0, 'dddddddededdfdee', 'D2', 5), ...tune('bow', ['D3 16', 'D#3 16', 'F3 16', 'D#3 16', 'D3 16', 'D#3 16', 'F3 16', 'G#3 16'], 7), ...tune('bowT', ['A3 16', 'A#3 16', 'A3 16', 'C4 16', 'D4 16', 'D#4 16', 'D4 16', 'F4 16'], 6)] },
    ko: { len: 5, at: [[0, 'taiko', 9], [0, 'thud', 9], [0, 'gong', 9], [0, 'bow', 8, 'D1', 1.9], [1.15, 'taiko', 7], [1.15, 'bell', 8, 'D4', 5]] } },

  3: { name: '熱血現代', bpm: 108, gain: 0.42, sway: 0.003, swing: 0.06,
    strip: { kick: [0.62, 0, 0.03, 42], snare: [0.62, 0.04, 0.16, 130], hat: [0.34, 0.36, 0.05], hatO: [0.36, 0.4, 0.06], bass: [0.4, 0, 0, 45], tang: [0.4, -0.3, 0.16, 70], mid: [0.36, 0.42, 0.16], bo: [0.5, 0.3, 0.2, 500], luo: [0.34, -0.3, 0.25, 160], pipa: [1.25, -0.16, 0.24, 200], arp: [0.6, 0.62, 0.3, 260], low: [0.55, 0.4, 0.14, 110], flute: [0.5, 0.14, 0.36, 350], stac: [0.5, -0.5, 0.18, 130], bow: [0.26, 0, 0.2, 90] },
    intro: { bars: 2, lines: { tang: ['9.....8.....8...', '9.....8...667788'], hat: [R, '4.4.4.4.4.4.4444'], snare: [R, '............7.89'], kick: ['9...............', '9.....9.........'], bo: [R, R] }, notes: [...tune('low', ['E3 3 E3 3 D3 2 E3 3 G3 3 E3 2', 'D3 3 B2 3 A2 2 B2 4 r 4'], 8), ...tune('pipa', ['r 8 E4 3 G4 3 E4 2', 'D4 3 B4 3 A4 2 B4 1 B4 1 B4 1 B4 1 D5 1 D5 1 D5 1 D5 1'], 6)] },
    full: { bars: 16, lines: {
      kick: rep(16, '9.....8...9.....', '9..7..8...9....7', '9.....8...9.....', '9..7..8..79.7...').map((p, i) => (i === 7 ? '9.....8.9.......' : i === 15 ? '9.....8...9.9...' : p)), snare: rep(16, '....9.......9...', '....9..2.2..9...', '....9.......9..2', '....9..2.2..9.55').map((p, i) => (i === 7 ? '....9.......6789' : i === 15 ? '....9.......9.99' : p)),
      hat: rep(16, '6.4.6.4.6.4.6.44', '6.4.6.446.4.6...').map((p, i) => (i === 7 ? '6.4.6.4.........' : p)), hatO: rep(16, R, '..............6.'), bo: Array.from({ length: 16 }, (_, i) => (i % 8 ? R : '9...............')), luo: Array.from({ length: 16 }, (_, i) => (i === 8 || i === 12 ? '7...............' : R)), tang: rep(16, '8...............', R, '7.....6.........', '..........5.6.77'), mid: rep(16, R, '..........4.4.5.', R, '........4.4.5.55') },
      notes: [...bassline(8, '9..8..7...9.5.7.'), ...bassline(8, '9..8..7.9..85.7.', 8), ...tune('pipa', HOOK, 7), ...tune('pipa', [HOOK[0], HOOK[1], HOOK[2], 'B5 3 A5 3 G5 2 E5 4 r 4'], 7.4, 4), ...tune('low', ['E3 3 E3 3 D3 2 E3 3 G3 3 E3 2', 'D3 3 B2 3 A2 2 B2 8', 'E3 3 E3 3 D3 2 E3 3 G3 3 A3 2', 'B3 6 A3 2 G3 8'], 6, 4), ...tune('flute', ['r 12 G5 2 A5 2'], 5, 7),
        ...tune('flute', ['B5 10 A5 3 G5 3', 'A5 6 B5 2 E5 8', 'G5 6 A5 2 G5 4 E5 4', 'D5 4 E5 10 r 2', 'B5 6 D6 4 B5 6', 'A5 3 G5 3 A5 2 B5 8', 'G5 6 E5 2 G5 4 A5 4', 'B5 3 A5 3 G5 2 E5 8'], 6.4, 8), ...arp(4, 8), ...tune('pipa', HOOK, 7, 12), ...stabs(8, 8, 'x..x..x.........', 6), ...['E2', 'E2', 'C2', 'D2', 'E2', 'E2', 'C2', 'D2'].map((n, i) => ['bow', 8 + i, 0, n, 16, 5])] },
    low: { bars: 8, lines: { kick: rep(8, '9...9...9...9...', '9...9...9...9.7.'), snare: rep(8, '....9.......9...', '....9..3.3..9.77'), hat: rep(8, '6464646464646464'), hatO: rep(8, '..7...7...7...7.'), tang: ['8.....7.....7...', R, '8.....7.....7...', '........66667788', '8.....7.....7...', R, '8.....7.....7...', '6666777788889999'], bo: ['9...............', R, R, R, '9...............', R, R, R], luo: ['8...............', R, R, R, '8...............', R, R, R] },
      notes: [...bassline(8, '8.6.8.6.8.6.8.5.'), ...stabs(8, 0, 'x..x..x...x...x.', 7), ...tune('pipa', [...HOOK, ...HOOK], 7.6), ...tune('low', ['E3 3 E3 3 D3 2 E3 3 G3 3 E3 2', 'D3 3 B2 3 A2 2 B2 8', 'E3 3 E3 3 D3 2 E3 3 G3 3 A3 2', 'B3 6 A3 2 G3 8'].flatMap((x, i, a) => [x]), 6), ...tune('flute', ['E5 16', 'D5 8 B5 8', 'G5 8 C6 8', 'D6 6 B5 2 A5 8', ...HOOK], 6.4)] },
    ko: { len: 4, at: [[0, 'kick', 9], [0, 'snare', 9], [0, 'bo', 9], [0, 'luo', 9], [0, 'bass', 9, 'E1', 1.6], [0, 'pipa', 9, 'E5', 1], [0.55, 'pipa', 6, 'E4', 1], [0.63, 'pipa', 6, 'G4', 1], [0.71, 'pipa', 6, 'A4', 1], [0.79, 'pipa', 7, 'B4', 1], [0.87, 'pipa', 7, 'D5', 1], [0.95, 'pipa', 8, 'E5', 1.2], [0.95, 'flute', 7, 'E5', 0.3], [1.28, 'flute', 7, 'G5', 0.2], [1.5, 'flute', 8, 'B5', 0.9], [1.5, 'low', 9, 'E3', 2], [1.5, 'bow', 8, 'E2', 1], [1.5, 'tang', 9], [1.5, 'kick', 9], [1.5, 'luo', 9], [1.5, 'bo', 8]] } },
};
const sparse = (p) => { for (const k of ['intro', 'full', 'low']) { const s = p[k]; s.on = Array.from({ length: s.bars * 16 }, () => []); for (const i in s.lines || {}) s.lines[i].forEach((b, n) => [...b].forEach((c, t) => c !== '.' && s.on[n * 16 + t].push([i, +c, '', 0]))); for (const [i, b, t, n, l, v] of s.notes || []) s.on[b * 16 + t].push([i, v, n, l]); } };
for (const k in PIECES) sparse(PIECES[k]);
const uses = (p) => { const s = new Set(p.ko.at.map((x) => x[1])); for (const k of ['intro', 'full', 'low']) for (const a of p[k].on) for (const e of a) s.add(e[0] === 'arp' ? 'pipa' : e[0]); return [...s]; };

// ---------- instruments, made once each, off the page's thread where the browser can ----------
export class Bench {
  constructor(ctx, sync = false) { this.c = ctx; this.b = new Map(); this.sync = sync; this.wait = []; this.asked = new Set(); this.w = null; }
  has(id) { return (this.b.get(id)?.length || 0) === KIT[id].length; }
  put({ id, i, f, sr, ch }) { const a = this.c.createBuffer(ch.length, ch[0].length, sr); ch.forEach((x, k) => a.copyToChannel(x, k)); const L = this.b.get(id) || []; L.push({ f, a }); this.b.set(id, L); }
  need(ids) {
    const jobs = []; for (const id of ids) if (!this.asked.has(id)) { this.asked.add(id); KIT[id].forEach((_, i) => jobs.push([id, i])); } if (!jobs.length) return;
    const here = (j) => { const k = KIT[j[0]][j[1]]; this.put({ id: j[0], i: j[1], f: k.f || 0, ...(k.make || k)() }); }; if (this.sync) { jobs.forEach(here); return; }
    const slow = (q) => { const go = () => { const j = q.shift(); if (!j) return; here(j); setTimeout(go, 30); }; go(); };       // no worker (old Safari): one at a time between pictures
    try { if (!this.w) { this.w = new Worker(new URL('./bake.js', import.meta.url), { type: 'module' }); this.left = new Map(); this.w.onmessage = (e) => { this.left.delete(e.data.id + e.data.i); this.put(e.data); }; this.w.onerror = () => { const q = [...this.left.values()]; this.w = null; this.dead = true; slow(q); }; } if (this.dead) return slow(jobs); for (const j of jobs) { this.left.set(j[0] + j[1], j); this.w.postMessage(j); } } catch { slow(jobs); }
  }
}

const HOLDS = { bow: 0.16, bowT: 0.3, flute: 0.07, stac: 0.06, bass: 0.05 };       // these stop when the note ends (release, s); everything else rings
export class Music {
  // out: where it goes; bench: shared instruments
  constructor(ctx, out, { sync = false } = {}) {
    this.c = ctx; this.bench = new Bench(ctx, sync); this.id = 0; this.on = false; this.sec = 'intro'; this.k = 0; this.at = 0; this.lvl = 0; this.turn = 0; this.seed = 9; this.take = null;
    this.glue = ctx.createDynamicsCompressor(); this.glue.threshold.value = -15; this.glue.ratio.value = 2.6; this.glue.attack.value = 0.012; this.glue.release.value = 0.16; this.glue.knee.value = 8; const lo = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 190; lo.gain.value = -5; hi.type = 'highshelf'; hi.frequency.value = 1500; hi.gain.value = 4; this.trim = ctx.createGain(); this.glue.connect(lo).connect(hi).connect(this.trim).connect(out);      // a phone's speaker has no bottom: the weight has to live higher up
    const im = room(ctx.sampleRate > 30000 ? 22050 * 2 : ctx.sampleRate, {}), b = ctx.createBuffer(2, im.ch[0].length, im.sr); im.ch.forEach((x, i) => b.copyToChannel(x, i)); this.hall = ctx.createConvolver(); this.hall.normalize = false; if (b.sampleRate === ctx.sampleRate) this.hall.buffer = b; else { const m = room(ctx.sampleRate), d = ctx.createBuffer(2, m.ch[0].length, ctx.sampleRate); m.ch.forEach((x, i) => d.copyToChannel(x, i)); this.hall.buffer = d; } this.hall.connect(this.glue);
  }
  r() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  get piece() { return PIECES[this.id]; }
  pick(id) { id = PIECES[id] ? +id : 0; if (id === this.id) return; this.cut(0.09); this.id = id; this.sec = 'full'; this.k = 0; if (id) this.bench.need(uses(this.piece)); }
  ready() { return !!this.id && uses(this.piece).every((i) => this.bench.has(i)); }
  rewind() { this.sec = 'intro'; this.k = 0; }
  open(t) {                                       // a take: one run of the band. Cutting it silences everything already written ahead
    const c = this.c, p = this.piece, T = { g: c.createGain(), s: {} }; this.trim.gain.setValueAtTime(p.gain, t); T.g.connect(this.glue); T.w = c.createGain(); T.w.connect(this.hall);
    for (const i in p.strip) { const [v, pan, wet, hp] = p.strip[i], g = c.createGain(); g.gain.value = v; let e = g; if (hp) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; e.connect(f); e = f; } if (pan && c.createStereoPanner) { const q = c.createStereoPanner(); q.pan.value = pan; e.connect(q); e = q; } e.connect(T.g); if (wet) { const w = c.createGain(); w.gain.value = wet; e.connect(w); w.connect(T.w); } T.s[i] = g; }
    return (this.take = T);
  }
  cut(sec = 0.05) { const T = this.take, t = this.c.currentTime; this.take = null; this.on = false; if (!T) return; for (const g of [T.g, T.w]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, sec / 3); } setTimeout(() => { T.g.disconnect(); T.w.disconnect(); }, sec * 1000 + 2500); }
  hit(i, v, n, dur, t, T = this.take) {
    const L = this.bench.b.get(i === 'arp' ? 'pipa' : i); if (!L?.length || !T?.s[i]) return; let q; const f = n ? hz(n) : 0; if (f) { q = L[0]; for (const x of L) if (Math.abs(Math.log(x.f / f)) < Math.abs(Math.log(q.f / f))) q = x; } else q = L[this.turn++ % L.length];
    const c = this.c, s = c.createBufferSource(), g = c.createGain(), a = Math.pow(v / 9, 1.35) * (0.94 + this.r() * 0.12); s.buffer = q.a; s.playbackRate.value = (f ? f / q.f : 1) * (1 + (this.r() - 0.5) * (f ? 0.002 : 0.014)); const rel = HOLDS[i];
    if (rel) { const at = i === 'bow' ? Math.min(0.35, dur * 0.25) : i === 'bowT' ? dur * 0.45 : 0.006, end = t + Math.max(dur, at + 0.02); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + at); if (dur > 0.5) g.gain.linearRampToValueAtTime(a * 0.82, end); else g.gain.setValueAtTime(a, end); g.gain.setTargetAtTime(0, end, rel / 2.5); s.start(t); s.stop(end + rel * 2.2); }
    else { g.gain.value = a; if (v < 6 && !f) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400 + v * 1500; s.connect(lp).connect(g); s.start(t); g.connect(T.s[i]); return; } s.start(t); }       // a soft stroke is a duller one, not only a quieter one
    s.connect(g).connect(T.s[i]);
  }
  step(t) {
    const p = this.piece; let S = p[this.sec]; if (this.k >= S.bars * 16) { this.k = 0; if (this.sec === 'intro') this.sec = 'full'; S = p[this.sec]; }
    if (this.k % 16 === 0 && this.sec !== 'intro') { const w = this.lvl > 1 ? 'low' : 'full'; if (w !== this.sec) { this.sec = w; this.k = 0; S = p[w]; } }
    const d = 60 / p.bpm / 4, sw = this.k % 2 ? (p.swing || 0) * d : 0; for (const [i, v, n, l] of S.on[this.k]) this.hit(i, v, n, l * d * 0.94, Math.max(this.c.currentTime, t + sw + (i === 'kick' || i === 'bass' || this.k % 16 === 0 ? 0 : (this.r() - 0.4) * 2 * p.sway))); this.k++; return d;
  }
  // called once per picture. play: should it sound; lvl: 2 = somebody is nearly down. Writes `ahead` seconds in advance
  run(play, lvl = 1, ahead = 0.25) {
    const now = this.c.currentTime; this.lvl = lvl; if (!play || !this.id) { if (this.on) { this.cut(); this.k -= this.k % 16; } return; }
    if (!this.on) { if (!this.ready()) return; this.open(now); this.on = true; this.at = now + 0.05; } if (this.at < now - 0.2) this.at = now + 0.03; while (this.at < now + ahead) this.at += this.step(this.at);
  }
  // the last blow: the band stops on it, then ends the piece
  finish(t = this.c.currentTime + 0.01) { if (!this.id || !this.ready()) return; const was = this.take; if (was) for (const g of [was.g, was.w]) { g.gain.setValueAtTime(1, t); g.gain.setTargetAtTime(0, t, 0.03); } if (was) setTimeout(() => { was.g.disconnect(); was.w.disconnect(); }, 4000); this.on = false; const T = this.open(t); this.take = T; for (const [s, i, v, n, d] of this.piece.ko.at) this.hit(i, v, n || '', d || 0, t + s, T); this.sec = 'intro'; this.k = 0; }
}
