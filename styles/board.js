// Style board driver: one shared clock, three renderers, a per-style draw-time meter.
import { sample, W, H } from './rig.js';
import { PixelStyle } from './pixel.js';
import { InkStyle } from './ink.js';
import { CelStyle } from './cel.js';

const q = new URLSearchParams(location.search);
const dpr = Math.min(devicePixelRatio || 1, 2);
const styles = [];
for (const [id, Cls] of [['pixel', PixelStyle], ['ink', InkStyle], ['cel', CelStyle]]) {
  const cv = document.getElementById(id);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  styles.push({ id, r: new Cls(cv), ms: 0, out: document.querySelector(`[data-ms="${id}"]`) });
}

let speed = 1, paused = q.has('pause'), t = q.has('t') ? +q.get('t') : 0, last = performance.now(), frame = 0;
const zoomBtn = document.getElementById('zoom'), pxBtn = document.getElementById('px'), speedBtn = document.getElementById('speed'), pauseBtn = document.getElementById('pause');
let zoom = q.has('zoom') ? +q.get('zoom') : 1, px = q.has('px1') ? 1 : 2;
const apply = () => {
  for (const s of styles) s.r.set(s.id === 'pixel' ? { zoom, px } : { zoom });
  zoomBtn.textContent = zoom === 1 ? '鏡頭：遊戲實際比例' : `鏡頭：拉近 ${zoom}×（街機比例）`;
  pxBtn.textContent = `A 像素格：${px} css px`;
};
zoomBtn.onclick = () => { zoom = zoom === 1 ? 1.6 : 1; apply(); };
pxBtn.onclick = () => { px = px === 2 ? 1 : 2; apply(); };
speedBtn.onclick = () => { speed = speed === 1 ? 0.25 : 1; speedBtn.textContent = speed === 1 ? '速度：1×' : '速度：0.25×'; };
pauseBtn.onclick = () => { paused = !paused; pauseBtn.textContent = paused ? '▶ 播放' : '❚❚ 暫停'; };
document.getElementById('hitframe').onclick = () => { paused = true; t = 1.41; pauseBtn.textContent = '▶ 播放'; };
apply();

function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!paused) t += dt * speed;
  const scene = sample(t);
  scene.order = scene.t < 2.45 ? [scene.fighters[1], scene.fighters[0]] : [scene.fighters[0], scene.fighters[1]];   // attacker on top
  for (const s of styles) {
    const t0 = performance.now(); s.r.draw(scene); const d = performance.now() - t0;
    s.ms = s.ms ? s.ms * 0.95 + d * 0.05 : d;
  }
  if (++frame % 20 === 0) for (const s of styles) if (s.out) s.out.textContent = s.ms.toFixed(2);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.__styles = styles;
