// 關主 ⑤–⑦ candidate board: per bell, three 皮影 candidates (src/classics567.js), each drawn twice on a small
// lamp-lit paper screen — idle, and its attack pose with the tell lamp (signature moves get the red 驚嘆).
// Portrait layout (≈460 css px) so each bell section screenshots as one phone-readable image.
import { POSES, MOVE_POSES, lerpPose } from '../src/poses.js';
import { solveFigure } from '../src/render.js';
import { makePlate, ellipse, deco, spline, bellShape, pathPoly, M, rng, rgba, TAU } from './old/pkit.js';
import { ROSTER567, PICK } from './old/classics567.js';

const dpr = Math.min(devicePixelRatio || 1, 2);
const CW = 440, CH = 272, K = 1.24;            // card canvas (css px) and px per world unit
const SCALE = { 5: 1.08, 6: 1.12, 7: 1.2 };

// ---------- puppet bones (same mapping as styles/cboard.js) ----------
function bones(J, S) {
  const k = 1 / S, P = (p) => ({ x: p.x * k, y: p.y * k });
  const chest = P(J.chest), hip = P(J.hip), head = P(J.head), sh = P(J.sh);
  const eF = P(J.eF), hF = P(J.hF), eB = P(J.eB), hB = P(J.hB), kF = P(J.kF), kB = P(J.kB);
  const aF = { x: J.fF.x * k - 1, y: J.fF.y * k - 4 }, aB = { x: J.fB.x * k - 1, y: J.fB.y * k - 4 };
  const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
  return {
    torso: { x: chest.x, y: chest.y, a: ang(chest, hip) }, head: { x: head.x, y: head.y, a: J.ha },
    uaF: { x: sh.x, y: sh.y, a: ang(sh, eF) }, faF: { x: eF.x, y: eF.y, a: ang(eF, hF) },
    uaB: { x: sh.x, y: sh.y, a: ang(sh, eB) }, faB: { x: eB.x, y: eB.y, a: ang(eB, hB) },
    thF: { x: hip.x, y: hip.y, a: ang(hip, kF) }, shF: { x: kF.x, y: kF.y, a: ang(kF, aF) }, ftF: { x: aF.x, y: aF.y, a: 0 },
    thB: { x: hip.x, y: hip.y, a: ang(hip, kB) }, shB: { x: kB.x, y: kB.y, a: ang(kB, aB) }, ftB: { x: aB.x, y: aB.y, a: 0 },
    hF, hB, head0: head, neck: { x: (chest.x + head.x) / 2, y: (chest.y + head.y) / 2 },
  };
}
const toW = (b, lx, ly) => ({ x: b.x + Math.cos(b.a) * lx - Math.sin(b.a) * ly, y: b.y + Math.sin(b.a) * lx + Math.cos(b.a) * ly });

function bake(design, R) {
  const defs = new Map();
  return design.plates.map((p) => {
    const id = p.back ? 'b' : 'f'; let m = defs.get(p.def); if (!m) defs.set(p.def, (m = {}));
    if (!m[id]) m[id] = makePlate(p.def, R * design.S, !!p.back);
    return { ...p, img: m[id] };
  });
}
let glowSprite = null;
function glow(col = [255, 224, 150]) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,252,230,1)'); gr.addColorStop(0.35, `rgba(${col},0.65)`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
}
const GLOW = glow(), RED = glow([255, 90, 60]);

function drawPuppet(ctx, layer, plates, design, pose, x, groundY, mode, t) {
  const S = design.S, J = solveFigure(pose, S), B = bones(J, S);
  const place = (c, p) => {
    const b = B[p.bone]; c.translate(b.x, b.y); c.rotate(b.a);
    if (p.bone === 'head') c.scale(0.92, 0.92);
    if (p.at) c.translate(p.at[0], p.at[1]);
    if (p.hang) c.rotate(-b.a);
    if (p.rot) c.rotate(p.rot);
    if (p.sc) c.scale(p.sc, p.sc);
    if (p.swing) c.rotate(p.swing * Math.sin(t * 2.3 + (p.at ? p.at[0] : 0)) * 1.2);
  };
  const vis = plates.filter((p) => !p.only || p.only === mode);
  ctx.save(); ctx.translate(x + 4, groundY + 2); ctx.scale(S, S);
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.28;
  for (const p of vis) { ctx.save(); place(ctx, p); const im = p.img; ctx.drawImage(im.sh, im.x, im.y, im.w, im.h); ctx.restore(); }
  ctx.restore();
  const g = layer.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, layer.width, layer.height);
  g.setTransform(K * dpr, 0, 0, K * dpr, 0, 0); g.translate(x, groundY); g.scale(S, S);
  for (const p of vis) { g.save(); place(g, p); const im = p.img; g.drawImage(im.cv, im.x, im.y, im.w, im.h); g.restore(); }
  if (design.bow) {
    const b = B.faF, t1 = toW(b, -19, 16), t2 = toW(b, 19, 16), mid = { x: (t1.x + t2.x) / 2, y: (t1.y + t2.y) / 2 };
    const pull = mode === 'atk' ? B.hB : mid;
    g.strokeStyle = 'rgba(60,30,10,0.9)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(t1.x, t1.y); g.lineTo(pull.x, pull.y); g.lineTo(t2.x, t2.y); g.stroke();
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(layer, 0, 0); ctx.restore();
  // tell lamp + signature 驚嘆 + control rods
  ctx.save(); ctx.translate(x, groundY); ctx.scale(S, S);
  if (mode === 'atk') {
    const at = design.sig ? { x: B.head0.x, y: B.head0.y - 40 } : B.hF, r = design.sig ? 26 : 26;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = design.sig ? 0.7 : 0.85; ctx.drawImage(design.sig ? RED : GLOW, at.x - r, at.y - r, r * 2, r * 2);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (design.sig) {
      const hx = B.head0.x, hy = B.head0.y - 42;
      ctx.fillStyle = '#c81e14'; ctx.strokeStyle = '#3a0a04'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(hx - 3.6, hy - 14); ctx.lineTo(hx + 3.6, hy - 14); ctx.lineTo(hx + 1.6, hy + 2); ctx.lineTo(hx - 1.6, hy + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(hx, hy + 7, 2.6, 0, TAU); ctx.fill(); ctx.stroke();
    }
  }
  ctx.lineCap = 'round';
  for (const [p, dx] of [[B.neck, -14], [B.hF, 22], [B.hB, -30]]) {
    ctx.strokeStyle = 'rgba(48,24,10,0.35)'; ctx.lineWidth = 0.75; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dx, 60); ctx.stroke();
  }
  ctx.restore();
  if (mode === 'atk' && design.shot) {             // the projectile in flight, a little ahead of the hand
    const h = B.hF, sx = x + h.x * S + 34, sy = groundY + h.y * S - 2;
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.strokeStyle = '#3a2010'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 30, sy); ctx.stroke();
    ctx.fillStyle = '#4a4a52'; ctx.beginPath(); ctx.moveTo(sx + 36, sy); ctx.lineTo(sx + 29, sy - 3); ctx.lineTo(sx + 29, sy + 3); ctx.fill(); ctx.restore();
  }
}

// ---------- small island screens ----------
const EDGE = '#3a1e10';
function cutPaper(g, col, alpha, pathFn, holes) {
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha; g.fillStyle = col; g.beginPath(); pathFn(); g.fill('evenodd'); g.restore();
  if (holes) { g.save(); g.beginPath(); pathFn(); g.clip(); g.fillStyle = 'rgba(255,242,212,0.85)'; g.beginPath(); holes(); g.fill('evenodd'); g.restore(); }
  g.save(); g.strokeStyle = rgba(EDGE, 0.6); g.lineWidth = 0.8; g.beginPath(); pathFn(); g.stroke(); g.restore();
}
const W = CW / K, H = CH / K, GY = H - 22;  // world units of the card
function screen(g, bell) {
  const tint = { 5: ['#e6eee6', '#9ab8c4', '#3e5a6a'], 6: ['#f4e6cc', '#c8a07a', '#6a4a3a'], 7: ['#f8e4c0', '#d89a5a', '#6a2e22'] }[bell];
  const lamp = g.createRadialGradient(W * 0.5, H * 0.45, 10, W * 0.5, H * 0.45, W * 0.75);
  lamp.addColorStop(0, '#fffaea'); lamp.addColorStop(0.45, tint[0]); lamp.addColorStop(0.85, tint[1]); lamp.addColorStop(1, tint[2]);
  g.fillStyle = lamp; g.fillRect(0, 0, W, H);
  const r = rng(bell * 7); g.lineWidth = 0.5;
  for (let i = 0; i < 380; i++) { const x = r() * W, y = r() * H, a = r() * TAU, l = 2 + r() * 6; g.strokeStyle = r() < 0.7 ? 'rgba(120,70,30,0.07)' : 'rgba(255,255,240,0.12)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  if (bell === 5) {        // 風浪島: big curling waves, wind streaks
    for (const [y, a, c] of [[GY - 46, 0.32, '#8ab4cc'], [GY - 24, 0.38, '#6a9ab8']]) {
      const top = []; for (let x = -4; x <= W + 4; x += 3) top.push({ x, y: y - 6 * Math.sin(x / 22 + y) - 3 * Math.sin(x / 7) });
      cutPaper(g, c, a, () => pathPoly(g, [...top, { x: W + 4, y: GY + 4 }, { x: -4, y: GY + 4 }]), () => { for (let x = 20 + y % 40; x < W; x += 110) M.wave(g, x, y + 10, 7, 0, 1); });
    }
    for (const [x, y, w] of [[70, 40, 110], [270, 28, 130]]) cutPaper(g, '#8aa4b4', 0.4, () => pathPoly(g, deco(spline([[x - w / 2, y + 6], [x - w * 0.2, y - 12], [x + w * 0.25, y - 8], [x + w / 2, y + 4], [x, y + 10]]), 'scallop', 12, 3)), () => M.cloud(g, x, y, 5, 0, 1));
  } else if (bell === 6) { // 懸橋島: a rope bridge with hanging bells across the back
    g.save(); g.globalCompositeOperation = 'multiply'; g.strokeStyle = 'rgba(80,46,24,0.6)'; g.lineWidth = 1.6;
    for (const dy of [0, 16]) { g.beginPath(); g.moveTo(-4, 54 + dy); g.quadraticCurveTo(W / 2, 96 + dy, W + 4, 54 + dy); g.stroke(); }
    for (let x = 10; x < W; x += 22) { const t = x / W, y = 54 + 4 * t * (1 - t) * 42; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); }
    g.restore();
    for (const x of [W * 0.2, W * 0.5, W * 0.8]) { const t = x / W, y = 70 + 4 * t * (1 - t) * 42; cutPaper(g, '#d89a3a', 0.6, () => pathPoly(g, bellShape(x, y, 14, 12)), () => M.dot(g, x, y + 9, 1.4)); }
    for (const x of [8, W - 22]) cutPaper(g, '#6a3a20', 0.7, () => g.rect(x, 40, 14, GY - 40));
    cutPaper(g, '#7a5a40', 0.25, () => pathPoly(g, deco(spline([[-4, GY], [-4, GY - 30], [W + 4, GY - 34], [W + 4, GY]]), 'scallop', 30, 8)));
  } else {                 // 主鐘塔: the great bell hanging in the tower's frame, sunburst rays
    g.save(); g.globalCompositeOperation = 'multiply'; g.strokeStyle = 'rgba(200,90,40,0.18)'; g.lineWidth = 6;
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * 40, 60 + Math.sin(a) * 40); g.lineTo(W / 2 + Math.cos(a) * 300, 60 + Math.sin(a) * 300); g.stroke(); }
    g.restore();
    cutPaper(g, '#5a2a18', 0.75, () => { g.rect(W / 2 - 74, 14, 10, GY - 14); g.rect(W / 2 + 64, 14, 10, GY - 14); g.rect(W / 2 - 90, 8, 180, 10); });
    cutPaper(g, '#c88a2a', 0.55, () => pathPoly(g, bellShape(W / 2, 22, 74, 66)), () => { M.ruyi(g, W / 2, 56, 10); M.dot(g, W / 2 - 18, 76, 2.4); M.dot(g, W / 2 + 18, 76, 2.4); });
  }
  cutPaper(g, { 5: '#3e5a6a', 6: '#6a4a30', 7: '#5a2e1e' }[bell], 0.8, () => g.rect(-4, GY, W + 8, H - GY + 4), () => { for (let x = 6; x < W; x += 40) g.rect(x, GY + 8, 26, 1.8); });
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.7); vg.addColorStop(0, 'rgba(60,20,0,0)'); vg.addColorStop(1, 'rgba(60,20,0,0.4)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
}

const atkPose = (d) => { const mv = MOVE_POSES[d.atk]; return (d.atkPhase === 'wind' ? mv.wind : mv.strike).slice(); };
function renderCard(canvas, d, t) {
  canvas.width = Math.round(CW * dpr); canvas.height = Math.round(CH * dpr); canvas.style.width = CW + 'px'; canvas.style.height = CH + 'px';
  const ctx = canvas.getContext('2d'); ctx.setTransform(K * dpr, 0, 0, K * dpr, 0, 0); screen(ctx, d.bell);
  const plates = bake(d, K * dpr), layer = document.createElement('canvas'); layer.width = canvas.width; layer.height = canvas.height;
  drawPuppet(ctx, layer, plates, d, POSES.idle.slice(), 74, GY, 'idle', t);
  drawPuppet(ctx, layer, plates, d, atkPose(d), d.atkX ?? 214, GY, 'atk', t);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.font = '600 12px system-ui, "PingFang TC", sans-serif'; ctx.fillStyle = 'rgba(50,20,6,0.75)';
  ctx.fillText('待機', 10, 18); ctx.fillText(d.sig ? '簽名招預警' : '出招', CW / 2 + 6, 18);
}

// ---------- page ----------
const BELL = {
  5: { title: '⑤ 風浪島', who: '潮聲・汐 的位置', role: '霧步 + 鳴弦混合：閃身繞背 → 後跳連射兩發；近身霧刺三連；氣低會主動退開喘息', lesson: '教：氣管理、不要亂按 —— 磨光他的氣就是破局點' },
  6: { title: '⑥ 懸橋島', who: '鎖鐘人・緒 的位置', role: '三風格輪替（礪岩 → 霧步 → 鳴弦），換風格前鐘響、切換瞬間 40 幀空檔', lesson: '教：風格相剋與切換、看清楚再應對' },
  7: { title: '⑦ 主鐘塔', who: '終鐘守・無名者 的位置', role: '階段 1 用前面各關主的招（預警縮短）；階段 2 加簽名招「鳴鐘一擊」：紅驚嘆 24 幀後全屏、無法格擋', lesson: '教：綜合考試；簽名招收招 50 幀是唯一大破綻' },
};
const WHY = {
  5: '甘寧的腰鈴讓「聽鈴就知道他要來」成為這一關的聲音預警，劫營「打一下就撤」把霧步繞背和後跳連射接得很自然；張順的「耗氣」主題最直白，但遠程只能靠擲叉，原著依據較弱；沙悟淨「打累了就鑽回河裡」很貼，可是寶杖和沙僧形象跟 ① 魯智深（禪杖、光頭大漢）太接近。',
  6: '二郎真君在原著裡跟悟空鬥變化，每一變都用剋制的那一招回應，跟「三風格輪替、看清楚再應對」最對題，三種兵器（刀、化身、彈弓）都出自第六回；哪吒的三件法寶一樣好用，但近年太多現代影視造型，容易被拿來比；扈三娘很適合，但女將＋紅絨球會跟 ③ 瓊英撞剪影。',
  7: '「一棒擎天」讓金箍棒長到整個畫面，就是全屏、無法格擋的「鳴鐘一擊」；七十二變又讓他可以合理地借用前六關的招，綜合考試有了故事；關羽的拖刀計同樣漂亮、紅臉長髯最好認，是很強的備案；聞太師的身份最貼「終鐘守」，但第三眼跟 ⑥ 二郎重複。',
};
const root = document.getElementById('board'), cards = [];
for (const bell of [5, 6, 7]) {
  const info = BELL[bell], ds = ROSTER567[bell].map((f) => f(SCALE[bell]));
  const sec = document.createElement('section'); sec.id = 'bell' + bell; sec.className = 'bell';
  sec.innerHTML = `<header><h2>${info.title} <small>${info.who}</small></h2><p class="role">${info.role}</p><p class="lesson">${info.lesson}</p></header>` +
    ds.map((d, i) => `<article class="card${PICK[bell] === d.key ? ' pick' : ''}">
      <canvas data-c="${bell}-${i}"></canvas>
      <div class="txt"><h3><span class="ab">${'ABC'[i]}</span> ${d.name}・${d.who}${PICK[bell] === d.key ? ' <span class="badge">推薦</span>' : ''}</h3>
      <p class="src">取材：${d.src}</p><p class="wpn"><b>兵器</b> ${d.weapon}</p><p class="fit">${d.fit}</p>
      <ul>${d.moves.map((m) => `<li>${m}</li>`).join('')}</ul></div></article>`).join('') +
    `<p class="why"><b>為什麼推薦 ${ds.find((d) => d.key === PICK[bell]).name}：</b>${WHY[bell]}</p>` +
    (bell === 7 ? `<div class="trio"><b>推薦三連：⑤ 錦帆賊・甘寧 → ⑥ 二郎真君・楊戩 → ⑦ 齊天大聖・孫悟空</b><br>
      從「人」到「神」到「大聖」：⑤ 是凡人水賊，靠聽鈴、讀他的喘息取勝；⑥ 是天庭最會應變的神將，逼你一路切換風格；⑦ 是連二郎都要靠幫手才拿得下的齊天大聖，七十二變把前六關全部再考一次，最後一棒擎天。⑥→⑦ 本身就是《西遊記》第六回的宿敵關係，最後兩關的故事自然接上；三人也分屬三國 / 西遊、剪影各不相同（錦帆披風、三山帽＋天眼＋犬、雙翎金冠＋長棒）。<br>
      <span class="note">提醒：悟空與二郎都很有名，遊戲內仍建議用原創稱號（例如「鈴帆客」「三目將」「石猴」），造型只取原著與傳統臉譜。</span></div>` : '');
  root.appendChild(sec);
  ds.forEach((d, i) => cards.push({ cv: sec.querySelector(`[data-c="${bell}-${i}"]`), d }));
}
for (const c of cards) renderCard(c.cv, c.d, 0.6);
document.title += ' · ready';
window.__ready = true;
void lerpPose; void ellipse;
