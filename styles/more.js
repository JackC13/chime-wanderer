// Second style board driver (D / E / F): one shared clock, three renderers, per-style draw-time meter.
// D draws with enlarged heads, so it samples the rig with its own head scale.
import { sample, W, H } from './rig2.js';
import { AnimeStyle, HEAD_K } from './anime.js';
import { PuppetStyle } from './puppet.js';
import { ComicStyle } from './comic.js';

const q = new URLSearchParams(location.search);
const dpr = Math.min(devicePixelRatio || 1, 2);
const styles = [];
for (const [id, Cls, hk] of [['anime', AnimeStyle, HEAD_K], ['puppet', PuppetStyle, 1], ['comic', ComicStyle, 1]]) {
  const cv = document.getElementById(id);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  styles.push({ id, hk, r: new Cls(cv), ms: 0, out: document.querySelector(`[data-ms="${id}"]`) });
}

let speed = 1, paused = q.has('pause'), t = q.has('t') ? +q.get('t') : 0, last = performance.now(), frame = 0;
const zoomBtn = document.getElementById('zoom'), speedBtn = document.getElementById('speed'), pauseBtn = document.getElementById('pause');
let zoom = q.has('zoom') ? +q.get('zoom') : 1;
const apply = () => {
  for (const s of styles) s.r.set({ zoom });
  zoomBtn.textContent = zoom === 1 ? '鏡頭：遊戲實際比例' : `鏡頭：拉近 ${zoom}×（街機比例）`;
};
zoomBtn.onclick = () => { zoom = zoom === 1 ? 1.6 : 1; apply(); };
speedBtn.onclick = () => { speed = speed === 1 ? 0.25 : 1; speedBtn.textContent = speed === 1 ? '速度：1×' : '速度：0.25×'; };
pauseBtn.onclick = () => { paused = !paused; pauseBtn.textContent = paused ? '▶ 播放' : '❚❚ 暫停'; };
document.getElementById('hitframe').onclick = () => { paused = true; t = 1.41; pauseBtn.textContent = '▶ 播放'; };
apply();

function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!paused) t += dt * speed;
  for (const s of styles) {
    const scene = sample(t, s.hk);
    const t0 = performance.now(); s.r.draw(scene); const d = performance.now() - t0;
    s.ms = s.ms ? s.ms * 0.95 + d * 0.05 : d;
  }
  if (++frame % 20 === 0) for (const s of styles) if (s.out) s.out.textContent = s.ms.toFixed(2);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.__styles = styles;
