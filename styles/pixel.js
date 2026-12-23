// (A) 精細像素格鬥風 — the whole frame is rendered into a low-res buffer (1 art pixel = 2 css px by
// default) and blown up with nearest-neighbour. Fighters are rasterised by our own per-pixel shader
// from the shared rig: 4-step hue-shifted ramps, 1-px checker dither on band edges, inner contour lines
// where a front part overlaps another, and a dark selective outline. Stage = the game's own 潮腳 painter,
// ordered-dithered into a 40-colour palette. No image files: every pixel comes from code + palettes.
import { BACKDROPS } from './old/backdrops.js';
import { VIEW, W, H, GROUND, CHARS, viewMatrix } from './rig.js';

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const STAGE_PAL = [
  '#21162e', '#2e2150', '#3d2c63', '#55346e', '#713f78', '#8e4a78', '#b05a74', '#d06a6c', '#f08a63', '#f9a86c', '#ffc27a',
  '#ffe7b0', '#fff6dc', '#e79aa6', '#c47a9a', '#7a5f9a', '#5a6aa0', '#3f6f9c', '#2b5878', '#1f4060', '#6d5487', '#8a6a9a',
  '#ffd98a', '#d39a68', '#a8714a', '#8a5a3a', '#6b4430', '#5a3a28', '#3e2618', '#e2b07a', '#4a2e14', '#7a4a1c', '#b07a34',
  '#e0a650', '#f6d27a', '#3a2a1e', '#9aa0c0', '#c8b0c8', '#ffffff', '#261a20',
].map(hex);

// 32k-entry nearest-colour lookup (5 bits per channel), built once per palette
function makeLUT(pal) {
  const lut = new Uint8Array(32768);
  for (let i = 0; i < 32768; i++) {
    const r = ((i >> 10) & 31) * 8 + 4, g = ((i >> 5) & 31) * 8 + 4, b = (i & 31) * 8 + 4;
    let best = 0, bd = 1e9;
    for (let j = 0; j < pal.length; j++) {
      const [pr, pg, pb] = pal[j], d = (r - pr) * (r - pr) * 0.3 + (g - pg) * (g - pg) * 0.59 + (b - pb) * (b - pb) * 0.11;
      if (d < bd) { bd = d; best = j; }
    }
    lut[i] = best;
  }
  return lut;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v / 16 - 0.47) * 30);

const L3 = (() => { const v = [0.42, -0.62, 0.66], d = Math.hypot(...v); return v.map((x) => x / d); })();
const FLASH = ['#ffffff', '#ffffff', '#e6eeff', '#aab8dc'].map(hex);

export class PixelStyle {
  constructor(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.px = 2; this.zoom = 1;
    this.lut = makeLUT(STAGE_PAL);
    for (const c of Object.values(CHARS)) {
      c.px = { ramps: Object.fromEntries(Object.entries(c.ramps).map(([k, r]) => [k, r.map(hex)])), outline: hex(c.outline) };
    }
    this.setup();
  }
  set(opts) { Object.assign(this, opts); this.setup(); }
  setup() {
    this.lw = Math.round(W / this.px); this.lh = Math.round(H / this.px);
    this.low = Object.assign(document.createElement('canvas'), { width: this.lw, height: this.lh });
    this.lc = this.low.getContext('2d', { willReadFrequently: true });
    this.bg = null;
  }
  // world → low-res pixel transform
  m() { const [k, tx, ty] = viewMatrix(this.zoom); return [k / this.px, tx / this.px, ty / this.px]; }

  draw(scene) {
    const lc = this.lc, [k, tx, ty] = this.m();
    if (!this.bg) {
      this.bg = Object.assign(document.createElement('canvas'), { width: this.lw, height: this.lh });
      const g = this.bg.getContext('2d'); g.setTransform(k, 0, 0, k, tx, ty); BACKDROPS.dusk.paint(g, VIEW);
    }
    lc.setTransform(1, 0, 0, 1, 0, 0); lc.imageSmoothingEnabled = false;
    lc.drawImage(this.bg, 0, 0);
    lc.setTransform(k, 0, 0, k, tx, ty);
    BACKDROPS.dusk.living(lc, { time: scene.tAbs, bellSwing: 0 }, VIEW);
    for (const f of scene.fighters) {                       // soft shadows, dithered by the palette pass
      lc.fillStyle = 'rgba(30,14,30,0.42)';
      lc.beginPath(); lc.ellipse(VIEW.ox + f.x, GROUND + 2, 40 * f.S, 7 * f.S, 0, 0, Math.PI * 2); lc.fill();
    }
    this.quantize();
    const sh = Math.round(scene.shake * k);
    for (const f of scene.order) this.fighter(f, k, tx + sh, ty);
    for (const sp of scene.sparks) this.spark(sp, k, tx + sh, ty);
    const ctx = this.ctx; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.low, 0, 0, this.cv.width, this.cv.height);
  }

  quantize() {
    const img = this.lc.getImageData(0, 0, this.lw, this.lh), d = img.data, lut = this.lut, lw = this.lw;
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      const x = p % lw, y = (p / lw) | 0, o = BAYER[(y & 3) * 4 + (x & 3)];
      const r = Math.max(0, Math.min(255, d[i] + o)), g = Math.max(0, Math.min(255, d[i + 1] + o)), b = Math.max(0, Math.min(255, d[i + 2] + o));
      const c = STAGE_PAL[lut[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)]];
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    this.lc.putImageData(img, 0, 0);
  }

  // Per-pixel rasteriser for one fighter. Returns nothing; blits into the low-res frame.
  fighter(f, k, tx, ty) {
    const C = CHARS[f.who], pal = C.px, prims = f.prims, fc = f.facing;
    const ox = Math.round((VIEW.ox + f.x) * k + tx), oy = Math.round(GROUND * k + ty);
    // bbox in pixels relative to origin
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const grow = (p, r) => { const X = p.x * fc * k, Y = p.y * k, R = r * k + 1; x0 = Math.min(x0, X - R); x1 = Math.max(x1, X + R); y0 = Math.min(y0, Y - R); y1 = Math.max(y1, Y + R); };
    for (const q of prims) {
      if (q.k === 'cap') { grow(q.a, q.r0); grow(q.b, q.r1); } else if (q.k === 'circ') grow(q.c, q.r); else for (const p of q.pts) grow(p, 0);
    }
    x0 = Math.floor(x0) - 2; y0 = Math.floor(y0) - 2; x1 = Math.ceil(x1) + 2; y1 = Math.ceil(y1) + 2;
    const bw = x1 - x0, bh = y1 - y0, N = bw * bh;
    const part = new Int16Array(N).fill(-1), lev = new Uint8Array(N), mat = new Array(prims.length);
    prims.forEach((q, i) => {
      mat[i] = q.m;
      let qx0, qx1, qy0, qy1;
      { // prim bbox
        let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
        const g2 = (p, r) => { const X = p.x * fc * k, Y = p.y * k, R = r * k + 1; a = Math.min(a, X - R); b = Math.max(b, X + R); c = Math.min(c, Y - R); d = Math.max(d, Y + R); };
        if (q.k === 'cap') { g2(q.a, q.r0); g2(q.b, q.r1); } else if (q.k === 'circ') g2(q.c, q.r); else for (const p of q.pts) g2(p, 0);
        qx0 = Math.max(0, Math.floor(a) - x0); qx1 = Math.min(bw, Math.ceil(b) - x0); qy0 = Math.max(0, Math.floor(c) - y0); qy1 = Math.min(bh, Math.ceil(d) - y0);
      }
      for (let py = qy0; py < qy1; py++) for (let px = qx0; px < qx1; px++) {
        const lx = ((px + x0 + 0.5) / k) * fc, ly = (py + y0 + 0.5) / k;
        const n = shade(q, lx, ly);
        if (!n) continue;
        let I = n[0] * L3[0] + n[1] * L3[1] + n[2] * L3[2];
        const jit = ((px + py) & 1) ? 0.035 : -0.035;      // checker dither across band edges
        I += jit;
        let l = I > 0.8 ? 0 : I > 0.42 ? 1 : I > 0.08 ? 2 : 3;
        if (q.back) l = Math.min(3, l + 1);
        const idx = py * bw + px; part[idx] = i; lev[idx] = l;
      }
    });
    const img = this.lc.createImageData(bw, bh), d = img.data;
    const ramp = (i) => (f.flash ? FLASH : pal.ramps[mat[i]]);
    for (let p = 0; p < N; p++) {
      const i = part[p];
      if (i < 0) continue;
      let l = lev[p];
      const x = p % bw, y = (p / bw) | 0;
      // inner contour: this pixel sits on the edge of a part drawn over a different group
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy;
        if (X < 0 || Y < 0 || X >= bw || Y >= bh) continue;
        const j = part[Y * bw + X];
        if (j >= 0 && j < i && prims[j].g !== prims[i].g) { l = 3; break; }
      }
      const c = ramp(i)[l];
      d[p * 4] = c[0]; d[p * 4 + 1] = c[1]; d[p * 4 + 2] = c[2]; d[p * 4 + 3] = 255;
    }
    // outer outline
    const oc = f.flash ? FLASH[3] : pal.outline;
    for (let p = 0; p < N; p++) {
      if (part[p] >= 0) continue;
      const x = p % bw, y = (p / bw) | 0;
      if ((x > 0 && part[p - 1] >= 0) || (x < bw - 1 && part[p + 1] >= 0) || (y > 0 && part[p - bw] >= 0) || (y < bh - 1 && part[p + bw] >= 0)) {
        d[p * 4] = oc[0]; d[p * 4 + 1] = oc[1]; d[p * 4 + 2] = oc[2]; d[p * 4 + 3] = 255;
      }
    }
    // face: eye (+ brow / mouth when there is room)
    if (!f.flash) {
      const put = (p, c, w = 1, h = 1) => {
        const X = Math.round(p.x * fc * k) - x0 - (fc < 0 ? w - 1 : 0), Y = Math.round(p.y * k) - y0;
        for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
          const q = (Y + yy) * bw + X + xx * fc * 0 + xx;
          if (q >= 0 && q < N) { d[q * 4] = c[0]; d[q * 4 + 1] = c[1]; d[q * 4 + 2] = c[2]; d[q * 4 + 3] = 255; }
        }
      };
      const big = k > 0.55;
      put(f.face.eye, pal.outline, 1, big ? 2 : 1);
      if (big && f.face.brow) put(f.face.brow[0], pal.ramps.hair[3], 2, 1);
      if (f.who === 'boss') put({ x: f.face.eye.x - 1 / k, y: f.face.eye.y - 2.2 / k }, pal.ramps.beard[0], big ? 3 : 2, 1);
    }
    const tmp = this.tmp || (this.tmp = document.createElement('canvas'));
    tmp.width = bw; tmp.height = bh; tmp.getContext('2d').putImageData(img, 0, 0);
    this.lc.setTransform(1, 0, 0, 1, 0, 0);
    this.lc.drawImage(tmp, ox + x0, oy + y0);
    if (f.glow > 0) this.glowRing(ox + Math.round(f.J.hF.x * fc * k), oy + Math.round(f.J.hF.y * k), f.glow, k);
  }

  glowRing(cx, cy, g, k) {
    const lc = this.lc, r = Math.max(3, Math.round((5 + 4 * g) * k * 1.4));
    for (let a = 0; a < 24; a++) {
      const t = (a / 24) * Math.PI * 2, x = Math.round(cx + Math.cos(t) * r), y = Math.round(cy + Math.sin(t) * r);
      lc.fillStyle = a % 2 ? '#fff6dc' : '#ffd98a'; lc.fillRect(x, y, 1, 1);
    }
    lc.fillStyle = '#fff6dc'; lc.fillRect(cx - 1, cy - 1, 2, 2);
  }

  // hit spark: chunky 8-way burst → broken rays → embers; block: pale blue pixel ring
  spark(sp, k, tx, ty) {
    const lc = this.lc; lc.setTransform(1, 0, 0, 1, 0, 0);
    const cx = Math.round((VIEW.ox + sp.x) * k + tx), cy = Math.round(sp.y * k + ty), fr = Math.floor(sp.age * 60);
    const u = Math.max(1, Math.round(k * 2.2));          // spark "pixel" stays chunky at any zoom
    const P = (x, y, c, s = u) => { lc.fillStyle = c; lc.fillRect(cx + x * u, cy + y * u, s, s); };
    if (sp.kind === 'hit') {
      if (fr > 22) return;
      const col = fr < 3 ? '#ffffff' : fr < 7 ? '#fff6a0' : fr < 12 ? '#ffb347' : '#e0503a';
      if (fr < 5) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(y) <= 2) P(x, y, fr < 2 ? '#ffffff' : '#fff6a0');
      const len = 2 + Math.min(fr, 9) * 0.9;
      for (let a = 0; a < 8; a++) {
        const dx = Math.round(Math.cos((a * Math.PI) / 4) * 10) / 10, dy = Math.round(Math.sin((a * Math.PI) / 4) * 10) / 10;
        const L = a % 2 ? len * 0.6 : len, start = fr < 6 ? 2 : fr * 0.5;
        for (let s = start; s < L + 2; s += 1) {
          if (fr >= 6 && (Math.floor(s) + a) % 3 === 0) continue;          // break the rays up
          P(Math.round(dx * s * (a === 0 || a === 4 ? 1.4 : 1)), Math.round(dy * s), s > L ? '#e0503a' : col);
        }
      }
      if (fr >= 8) for (let i = 0; i < 7; i++) {
        const a = i * 2.39 + 0.4, r = 4 + fr * 0.55 + (i % 3);
        P(Math.round(Math.cos(a) * r * 1.3), Math.round(Math.sin(a) * r - fr * 0.08), i % 2 ? '#ffb347' : '#ffd98a');
      }
    } else {
      if (fr > 16) return;
      const r = 2 + fr * 0.6, col = fr < 4 ? '#ffffff' : fr < 9 ? '#c8e4ff' : '#7aa8e0';
      for (let a = 0; a < 20; a++) {
        if (fr > 8 && a % 2) continue;
        const t = (a / 20) * Math.PI * 2; P(Math.round(Math.cos(t) * r * 0.7), Math.round(Math.sin(t) * r), col);
      }
      if (fr < 4) P(0, 0, '#ffffff');
    }
  }
}

// Inside test + surface normal [nx, ny, nz] for one primitive, or null if outside.
function shade(q, x, y) {
  if (q.k === 'circ') {
    const dx = x - q.c.x, dy = y - q.c.y, d2 = dx * dx + dy * dy, r = q.r;
    if (d2 > r * r) return null;
    const nx = dx / r, ny = dy / r; return [nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))];
  }
  if (q.k === 'cap') {
    const ax = q.b.x - q.a.x, ay = q.b.y - q.a.y, L2 = ax * ax + ay * ay || 1;
    const t = Math.max(0, Math.min(1, ((x - q.a.x) * ax + (y - q.a.y) * ay) / L2));
    const cx = q.a.x + ax * t, cy = q.a.y + ay * t, r = q.r0 + (q.r1 - q.r0) * t, dx = x - cx, dy = y - cy;
    if (dx * dx + dy * dy > r * r) return null;
    const nx = dx / r, ny = dy / r; return [nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))];
  }
  // polygon (even-odd), cylinder-shaded around its axis
  const P = q.pts; let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    if ((P[i].y > y) !== (P[j].y > y) && x < ((P[j].x - P[i].x) * (y - P[i].y)) / (P[j].y - P[i].y) + P[i].x) inside = !inside;
  }
  if (!inside) return null;
  if (!q.axis) return [0, 0, 1];
  const [a, b] = q.axis, ax = b.x - a.x, ay = b.y - a.y, L = Math.hypot(ax, ay) || 1, ux = ax / L, uy = ay / L;
  const t = Math.max(0, Math.min(1, ((x - a.x) * ux + (y - a.y) * uy) / L));
  const hw = q.hw[0] + (q.hw[1] - q.hw[0]) * t, nxA = -uy, nyA = ux;            // across-axis direction
  const across = Math.max(-1, Math.min(1, ((x - a.x) * nxA + (y - a.y) * nyA) / (hw * 1.15)));
  return [nxA * across, nyA * across - 0.15, Math.sqrt(Math.max(0, 1 - across * across))];
}
