// Shared bits for the DOM screens (出戰裝備 / 商店 / 勝敗): item thumbnails and the 鐘羽 icon.
import { CONFIG as C } from './config.js';
import { POSES } from './poses.js';
import { newJoints, solveInto } from './joints.js';
import { outfitPlates, makeLayer, drawDoll, DEFAULT } from './doll.js';
import { TAU } from './pkit.js';

// Thumbnail: the piece alone in full dye, framed as large as it goes, over a faint shadow of the puppet wearing it.
// silhouette: not owned yet → its shadow only, with a padlock. Bare hands show the hands; an empty slot shows the puppet's shadow.
const Kb = 1.6, S = C.player.scale, probe = typeof document !== 'undefined' ? document.createElement('canvas') : null;
let layer = null;
const HANDS = (p) => /^fa/.test(p.bone), OFF = { off: [-28, -140, 62, -50], gloves: [-14, -135, 60, -62] };
export function paintThumb(cv, slot, id, { size, dpr = Math.min(devicePixelRatio || 1, 2), silhouette = false } = {}) {
  size = size || 70; layer = layer || makeLayer(Kb * 2);
  const all = outfitPlates({ ...DEFAULT, tints: {}, [slot]: id }, Kb * 2 * S), own = all.filter((p) => p.key.startsWith(slot + ':')), item = own.length ? (slot === 'shoes' ? own.filter((p) => p.bone.endsWith('F')) : own) : id === 'fist' ? all.filter(HANDS) : [];
  const J = () => solveInto(slot === 'main' && id !== 'fist' ? POSES.idle : POSES.guard, S, newJoints()), o = { rods: false, shadow: false };
  // find the piece: draw it small, read its box
  let [x0, y0, x1, y1] = OFF[slot] || [-40, -170, 60, 6];
  if (item.length) {
    const W = 220, H = 183, k = 0.5; probe.width = W; probe.height = H; const q = probe.getContext('2d', { willReadFrequently: true }); q.setTransform(k, 0, 0, k, 105, 157); drawDoll(q, layer, item, J(), S, 0, 0, o);
    const d = q.getImageData(0, 0, W, H).data; let a = W, b = H, c = 0, e = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 90) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); e = Math.max(e, y); }
    if (c > a) [x0, y0, x1, y1] = [(a - 105) / k - 4, (b - 157) / k - 4, (c - 105) / k + 5, (e - 157) / k + 5];
  }
  const side = Math.max(x1 - x0, y1 - y0, 34), k = size / side; cv.width = cv.height = Math.round(size * dpr); const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0); const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.72); for (const [q, c] of silhouette ? [[0, '#c79c62'], [1, '#6a3a1c']] : [[0, '#fff9e4'], [0.6, '#f8dea4'], [1, '#d99a50']]) r.addColorStop(q, c); g.fillStyle = r; g.fillRect(0, 0, size, size);
  g.save(); g.scale(k, k); g.translate((side - x0 - x1) / 2, (side - y0 - y1) / 2);
  if (!silhouette) drawDoll(g, layer, all, J(), S, 0, 0, { ...o, tint: '#7a4a24', tintA: 1, alpha: item.length ? 0.2 : 0.34 });
  if (item.length) drawDoll(g, layer, item, J(), S, 0, 0, silhouette ? { ...o, tint: '#22100a', tintA: 1, alpha: 0.88 } : o); g.restore();
  if (silhouette) { const x = size - 12, y = size - 12; g.fillStyle = '#1c0a05'; g.beginPath(); g.arc(x, y - 1, 11, 0, TAU); g.fill(); g.strokeStyle = '#ffcf7a'; g.lineWidth = 1.8; g.beginPath(); g.arc(x, y - 2, 3.6, Math.PI, 0); g.stroke(); g.fillStyle = '#ffcf7a'; g.fillRect(x - 5, y - 2, 10, 7); }
  g.strokeStyle = '#1c0a05'; g.lineWidth = 2; g.strokeRect(1, 1, size - 2, size - 2);
  return cv;
}

// 鐘羽: a small bell hanging from a feather, cut from leather — returned as a data URL for <img>/CSS.
let feURL = null;
export function featherURL() {
  if (feURL) return feURL;
  const c = document.createElement('canvas'), R = 48; c.width = c.height = R;
  const g = c.getContext('2d'); g.translate(R / 2, R / 2); g.lineJoin = 'round';
  // feather vane
  g.save(); g.rotate(-0.55);
  g.beginPath(); g.moveTo(0, -21); g.bezierCurveTo(10, -14, 10, 4, 1, 14); g.lineTo(-1, 14); g.bezierCurveTo(-10, 4, -10, -14, 0, -21); g.closePath();
  g.fillStyle = '#2a1308'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2a1308'; g.stroke();
  g.fillStyle = '#e7a640'; g.fill();
  g.strokeStyle = '#8a4a18'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -18); g.lineTo(0, 20); g.stroke();
  for (let i = -12; i <= 8; i += 5) { g.beginPath(); g.moveTo(0, i); g.lineTo(6, i - 4); g.moveTo(0, i); g.lineTo(-6, i - 4); g.stroke(); }
  g.restore();
  // little bell at the quill
  g.translate(8, 9);
  g.beginPath(); g.moveTo(-7, 8); g.quadraticCurveTo(-7, -7, 0, -8); g.quadraticCurveTo(7, -7, 7, 8); g.closePath();
  g.fillStyle = '#2a1308'; g.lineWidth = 3; g.strokeStyle = '#2a1308'; g.stroke(); g.fillStyle = '#c8402a'; g.fill();
  g.fillStyle = '#2a1308'; g.beginPath(); g.arc(0, 9, 2.4, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,230,170,0.7)'; g.fillRect(-4, -3, 2, 7);
  return (feURL = c.toDataURL());
}
export const fe = (n, cls = '') => `<span class="fe ${cls}"><img src="${featherURL()}" alt="鐘羽">${n}</span>`;
