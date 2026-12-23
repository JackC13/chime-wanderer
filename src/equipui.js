// 出戰裝備 screen: a DOM overlay over the game canvas, shown while game.scene === 'equip'.
// Phone-first: portrait stacks puppet (numbers beside it) / tabs / list; landscape puts the puppet on the left.
// Tabs: 裝備 (6 slots; pieces not owned yet are shadow silhouettes with how to get them), 商店 (spend 鐘羽),
// 挑戰 (per-bell challenge list + drops), 設定 (progress summary, 重置進度).
// Every tap equips at once (game.setOutfit → stats + localStorage); 出戰 / Enter starts the fight, Esc goes back.
import { CAMS, PREFS, setPref, buzz, canBuzz } from './prefs.js';
import { CONFIG as C } from './config.js';
import { POSES, MOVE_POSES, lerpPose } from './poses.js';
import { newJoints, solveInto } from './joints.js';
import { SLOTS, MOVESETS, byId, outfitPlates, makeLayer, drawDoll } from './doll.js';
import { STAT_KEYS, STAT_NAMES, outfitStats, swapDelta, isLocked, itemStats, twoHanded } from './equip.js';
import { STAGES } from './stages.js';
import { allChallenges, challengeGoal, challengeText } from './progress.js';
import { paintThumb, fe } from './uikit.js';
import { paintLitStage } from './screens.js';
import { TAU } from './pkit.js';

const E = C.equipment, PR = C.progress;
const STAT_HELP = { atk: '打人更痛', def: '挨打較輕', spd: '走得更快', sta: '氣的上限', poise: '不易打斷' };
const TABS = [['gear', '裝備'], ['shop', '商店'], ['ch', '挑戰'], ['set', '設定']];
const ease = { lin: (t) => t, out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t, io: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)) };
const LOOP = 4.2;
const fmt = (d) => (d > 0 ? '+' + d : '−' + -d);
const statLine = (st) => STAT_KEYS.filter((k) => st[k]).map((k) => `<i class="${st[k] > 0 ? 'up' : 'down'}">${STAT_NAMES[k]}${fmt(st[k])}</i>`).join('') || '<i class="no">無加成</i>';
const bossShort = (st) => st.boss.name.split('·').pop().trim();

export class EquipUI {
  constructor(game) {
    this.game = game; this.slot = 'main'; this.tab = 'gear'; this.shopSel = 0; this.visible = false; this.t = 0;
    this.preview = null; this.resetArm = 0;
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.J = newJoints(); this.pose = POSES.idle.slice();
    const el = (this.el = document.getElementById('equip'));
    this.view = el.querySelector('#eqView'); this.vctx = this.view.getContext('2d');
    this.statsEl = el.querySelector('#eqStats'); this.slotsEl = el.querySelector('#eqSlots'); this.optsEl = el.querySelector('#eqOpts');
    this.tabsEl = el.querySelector('#eqTabs'); this.shopEl = el.querySelector('#eqShop'); this.chEl = el.querySelector('#eqCh'); this.setEl = el.querySelector('#eqSet');
    this.tryEl = el.querySelector('#eqTry'); this.feEl = el.querySelector('#eqFe'); this.toastEl = el.querySelector('#eqToast');
    el.querySelector('#eqGo').onclick = (e) => { e.currentTarget.blur(); this.game.confirmEquip(); };
    el.querySelector('#eqBack').onclick = (e) => { e.currentTarget.blur(); this.game.sfx.play('ui'); this.game.toTitle(); };
    el.querySelector('#eqRand').onclick = (e) => { e.currentTarget.blur(); this.random(); };
    this.tabsEl.innerHTML = TABS.map(([k, n]) => `<button class="bt" data-t="${k}">${n}</button>`).join('');
    this.tabsEl.querySelectorAll('button').forEach((b) => (b.onclick = () => { b.blur(); this.setTab(b.dataset.t); }));
    addEventListener('keydown', (e) => this.key(e));
    new ResizeObserver(() => { if (this.visible) this.layout(); }).observe(this.view.parentElement);
  }
  get progress() { return this.game.progress; }

  // ---------- show / hide (polled once per animation frame from main.js) ----------
  frame(dt) {
    const want = this.game.scene === 'equip';
    if (want !== this.visible) {
      this.visible = want; this.el.hidden = !want;
      if (want) { this.open(); }
    }
    if (this.visible && this.V) { this.t += dt; this.draw(); }
  }
  open() {
    const g = this.game;
    this.el.querySelector('#eqStage').textContent = g.equipNext === 'rogue' ? `連續闖關・四島 ${C.run.islands.length * (C.run.minorsPerIsland + 1)} 戰　穿這身出發` : `${g.stage.bell}　${g.stage.island}　${bossShort(g.stage)}`;
    this.preview = null; this.resetArm = 0; this.tab = g.equipTab || (this.tab === 'set' ? 'gear' : this.tab); g.equipTab = null; this.el.scrollTop = 0;
    this.layout(); this.renderAll();
  }
  get outfit() { return this.game.outfit; }
  setTab(t) {
    if (this.tab === t) return;
    this.tab = t; this.preview = null; this.resetArm = 0; this.game.sfx.play('ui');
    this.refreshPlates(); this.renderAll();
  }
  toast(msg) {
    this.toastEl.textContent = msg; this.toastEl.classList.remove('show'); void this.toastEl.offsetWidth; this.toastEl.classList.add('show');
  }
  equip(slot, id) {
    if (isLocked(slot, id) || !this.progress.owns(slot, id)) return;
    if (slot === 'off' && id !== 'none' && twoHanded(this.outfit)) { this.game.sfx.play('block'); return this.toast(`${byId('main', this.outfit.main).name}要雙手持握，副手停用`); }
    const o = { ...this.outfit, tints: { ...this.outfit.tints }, [slot]: id }; delete o.tints[slot];
    this.game.setOutfit(o); this.game.sfx.play('ui');
    this.refreshPlates(); this.renderAll();
  }
  ownedIds(slot) { return Object.keys(E.items[slot]).filter((id) => !isLocked(slot, id) && this.progress.owns(slot, id)); }
  random() {
    const o = { tints: {} };
    for (const s of SLOTS) { const ids = this.ownedIds(s.key); o[s.key] = ids[Math.floor(Math.random() * ids.length)]; }
    this.game.setOutfit(o); this.game.sfx.play('ui'); this.refreshPlates(); this.renderAll();
  }
  buy(i) {
    const it = PR.shop[i]; if (!it) return;
    const name = byId(it.slot, it.id).name;
    if (this.progress.owns(it.slot, it.id)) return this.toast(`${name} 已擁有`);
    if (!this.progress.buy(it.slot, it.id)) { this.game.sfx.play('block'); return this.toast(`鐘羽不足：還差 ${it.price - this.progress.feathers}`); }
    // buy only — what you're wearing stays; the ware now offers 裝上 as its own tap
    this.game.sfx.play('perfect');
    this.preview = null; this.refreshPlates(); this.renderShop(); this.renderStats();
    this.toast(`買到${name}了，按「裝上」換上`);
  }
  wear(i) {
    const it = PR.shop[i]; if (!it) return;
    this.preview = null; this.equip(it.slot, it.id);
    if (this.outfit[it.slot] === it.id) this.toast(`已裝上 ${byId(it.slot, it.id).name}`);
  }
  key(e) {
    if (!this.visible || this.game.helpOpen) return;
    const k = e.code;
    if (k === 'Tab' || k === 'KeyQ' || k === 'KeyE') {
      const i = TABS.findIndex(([t]) => t === this.tab), d = k === 'KeyQ' || (k === 'Tab' && e.shiftKey) ? -1 : 1;
      this.setTab(TABS[(i + d + TABS.length) % TABS.length][0]);
    } else if (this.tab === 'gear') {
      const ids = this.ownedIds(this.slot), si = SLOTS.findIndex((s) => s.key === this.slot);
      if (k === 'ArrowUp' || k === 'KeyW') { this.slot = SLOTS[(si + SLOTS.length - 1) % SLOTS.length].key; this.renderAll(); }
      else if (k === 'ArrowDown' || k === 'KeyS') { this.slot = SLOTS[(si + 1) % SLOTS.length].key; this.renderAll(); }
      else if (k === 'ArrowLeft' || k === 'KeyA' || k === 'ArrowRight' || k === 'KeyD') {
        const d = k === 'ArrowLeft' || k === 'KeyA' ? -1 : 1, i = ids.indexOf(this.outfit[this.slot]);
        this.equip(this.slot, ids[(i + d + ids.length) % ids.length]);
      } else if (k === 'KeyR') this.random();
      else return;
    } else if (this.tab === 'shop') {
      const n = PR.shop.length;
      if (k === 'ArrowUp' || k === 'KeyW' || k === 'ArrowLeft' || k === 'KeyA') this.selectShop((this.shopSel + n - 1) % n);
      else if (k === 'ArrowDown' || k === 'KeyS' || k === 'ArrowRight' || k === 'KeyD') this.selectShop((this.shopSel + 1) % n);
      else if (k === 'KeyB' || k === 'Space') { const it = PR.shop[this.shopSel]; if (this.progress.owns(it.slot, it.id)) this.wear(this.shopSel); else this.buy(this.shopSel); }
      else return;
    } else return;
    e.preventDefault();
  }
  selectShop(i) {
    this.shopSel = i; const it = PR.shop[i];
    this.preview = this.progress.owns(it.slot, it.id) ? null : { slot: it.slot, id: it.id };
    this.game.sfx.play('ui'); this.refreshPlates(); this.renderShop(); this.renderStats();
    this.shopEl.querySelector('.ware.on')?.scrollIntoView({ block: 'nearest' });
  }

  // ---------- preview ----------
  layout() {
    const box = this.view.parentElement.getBoundingClientRect(), dpr = this.dpr;
    const w = Math.max(120, box.width), h = Math.max(120, box.height);
    this.view.width = Math.round(w * dpr); this.view.height = Math.round(h * dpr);
    this.view.style.width = w + 'px'; this.view.style.height = h + 'px';
    // the puppet stands left of the numbers: world box x ∈ [-84, 96], y ∈ [-196, 22]
    const free = w - 104, z = Math.min(free / 158, h / 186), K = z * dpr, gy = h - 21 * Math.max(1, z * 0.8), cx = free / 2 + 4;
    const bg = document.createElement('canvas'); bg.width = this.view.width; bg.height = this.view.height;
    const u = Math.max(0.8, h / 260); paintLitStage(bg.getContext('2d'), { s: u, dpr, w: w / u, h: h / u, ox: 0, oy: 0 }, { cx: cx / u, G: gy / u, under: true });
    this.V = { K, bg, layer: makeLayer(K), ox: (cx - 4 * z) * dpr, gy: gy * dpr };
    this.refreshPlates();
  }
  shown() { return this.preview ? { ...this.outfit, [this.preview.slot]: this.preview.id } : this.outfit; }
  refreshPlates() { if (!this.V) return; this.V.plates = outfitPlates(this.shown(), this.V.K * C.player.scale); }
  // idle → light → its chain (礪拳 · 二連 / 斜劈 · 迴旋砍) → idle → 格擋 → idle
  poseAt(tAbs) {
    const P = POSES, ms = this.preview?.slot === 'main' ? itemStats('main', this.preview.id).moveset : null;
    const d = this.game.player.def, MS = ms && C.movesets[ms];
    const M = MS ? MS.moves : d.moves, A = MS ? MS.actions : d.actions;
    const L = M[A.light], L2 = M[L.chain];
    const a = MOVE_POSES[L.pose], b = MOVE_POSES[L2.pose];
    const keys = [[0, P.idle], [0.8, P.idle], [1.0, a.wind, 'out'], [1.1, a.strike, 'in'], [1.35, a.strike], [1.5, b.wind, 'io'], [1.6, b.strike, 'in'], [1.9, b.strike], [2.3, P.idle, 'io'], [2.6, P.idle], [2.8, P.guard, 'out'], [3.5, P.guard], [3.8, P.idle, 'io'], [LOOP, P.idle]];
    const t = tAbs % LOOP;
    for (let i = 1; i < keys.length; i++) {
      const [t1, p1, e] = keys[i], [t0, p0] = keys[i - 1];
      if (t <= t1) {
        lerpPose(p0, p1, ease[e || 'lin'](Math.min(1, (t - t0) / (t1 - t0 || 1))), this.pose);
        const br = Math.sin((tAbs / 2.4) * TAU); this.pose[10] += br * 1.3; this.pose[0] += br * 0.015;
        return t < 0.8 ? '待機' : t < 2.3 ? `${L.name} · ${L2.name}` : t < 3.8 ? '格擋' : '待機';
      }
    }
    return '待機';
  }
  draw() {
    const c = this.vctx, V = this.V, K = V.K, S = C.player.scale;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(V.bg, 0, 0);
    this.poseAt(this.t); const J = solveInto(this.pose, S, this.J);
    c.setTransform(K, 0, 0, K, V.ox, V.gy); c.fillStyle = 'rgba(30,8,2,0.4)'; c.beginPath(); c.ellipse(0, 1.5, 34, 4, 0, 0, TAU); c.fill();
    drawDoll(c, V.layer, V.plates, J, S, 0, 0, { sway: Math.sin(this.t * 2.4), t: this.t, rods: false, shadow: true });
  }

  // ---------- panel ----------
  renderAll() {
    this.feEl.innerHTML = fe(this.progress.feathers) + (this.progress.unlockAll ? '<em class="dbg">全解鎖</em>' : '');
    this.tabsEl.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.t === this.tab));
    for (const [k, el] of [['gear', this.slotsEl], ['gear', this.optsEl], ['shop', this.shopEl], ['ch', this.chEl], ['set', this.setEl]]) el.hidden = k !== this.tab;
    this.el.querySelector('#eqRand').hidden = this.tab !== 'gear';
    this.el.querySelector('.acts').classList.toggle('solo', this.tab !== 'gear');
    this.el.querySelector('.keys').textContent = this.tab === 'shop' ? 'Q/E 換分頁　←→ 選商品　B 購買　Enter 出戰　Esc 回標題'
      : this.tab === 'gear' ? 'Q/E 換分頁　↑↓ 換欄位　←→ 換裝備　R 隨機　Enter 出戰　Esc 回標題' : 'Q/E 換分頁　Enter 出戰　Esc 回標題';
    this.renderStats();
    if (this.tab === 'gear') { this.renderSlots(); this.renderOpts(); }
    else if (this.tab === 'shop') this.renderShop();
    else if (this.tab === 'ch') this.renderCh();
    else this.renderSet();
  }
  renderStats() {
    const st = outfitStats(this.shown()), base = this.preview ? outfitStats(this.outfit) : E.base;      // trying on: against what you wear
    this.tryEl.textContent = this.preview ? `試穿　${byId(this.preview.slot, this.preview.id).name}` : '';
    this.statsEl.innerHTML = STAT_KEYS.map((k) => {
      const d = st[k] - base[k];
      return `<div class="stat"><b>${STAT_NAMES[k]}</b><span class="v">${st[k]}</span><span class="d ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d ? fmt(d) : ''}</span><small>${STAT_HELP[k]}</small></div>`;
    }).join('');
  }
  renderSlots() {
    this.slotsEl.innerHTML = SLOTS.map((s) => {
      const na = s.key === 'off' && twoHanded(this.outfit);           // 朴刀: both hands on the shaft → no 副手
      return `<button class="slot pl${s.key === this.slot ? ' on' : ''}${na ? ' na' : ''}" data-s="${s.key}" aria-pressed="${s.key === this.slot}"><canvas></canvas><span>${s.name}</span></button>`;
    }).join('');
    this.slotsEl.querySelectorAll('button').forEach((b) => { paintThumb(b.querySelector('canvas'), b.dataset.s, this.outfit[b.dataset.s], { size: 40, dpr: this.dpr }); b.onclick = () => { b.blur(); this.slot = b.dataset.s; this.game.sfx.play('ui'); this.renderAll(); }; });
  }
  renderOpts() {
    const slot = this.slot, ids = Object.keys(E.items[slot]);
    this.optsEl.innerHTML = ids.map((id) => {
      const it = byId(slot, id), owned = this.progress.owns(slot, id) && !isLocked(slot, id), on = this.outfit[slot] === id;
      const ms = itemStats(slot, id).moveset, na = slot === 'off' && id !== 'none' && twoHanded(this.outfit);
      let tag;
      if (!owned) { const src = this.progress.source(slot, id); tag = `<span class="how">${src.text}</span>`; }
      else if (na) tag = '<span class="how">雙手持握時不能用</span>';
      else if (ms && MOVESETS[ms] && C.equipment.items.main[id]?.twoHanded && !on) tag = '<span class="how">雙手持握，副手停用</span>';
      else if (on) tag = '<span class="now">裝備中</span>';
      else {
        const d = swapDelta(this.outfit, slot, id), parts = STAT_KEYS.filter((k) => d[k]).map((k) => `<i class="${d[k] > 0 ? 'up' : 'down'}">${STAT_NAMES[k]}${fmt(d[k])}</i>`);
        tag = parts.length ? parts.join('') : '<i class="no">無變化</i>';
      }
      return `<button class="opt pl${on ? ' on' : ''}${owned ? '' : ' locked'}${na ? ' na' : ''}" data-id="${id}"${owned && !na ? '' : ' aria-disabled="true"'}><canvas></canvas><span><span class="nm">${it.name}${ms && !it.name.includes(MOVESETS[ms].name) && id !== 'fist' ? `<small>${MOVESETS[ms].name}</small>` : ''}</span><span class="dl">${tag}</span></span></button>`;
    }).join('');
    this.optsEl.querySelectorAll('button').forEach((b) => {
      const id = b.dataset.id, owned = !b.classList.contains('locked');
      paintThumb(b.querySelector('canvas'), slot, id, { dpr: this.dpr, silhouette: !owned });
      b.onclick = () => {
        b.blur();
        if (owned) return this.equip(slot, id);
        const src = this.progress.source(slot, id);
        if (src.kind === 'shop') { this.tab = 'shop'; this.selectShop(PR.shop.findIndex((x) => x.slot === slot && x.id === id)); this.renderAll(); }
        else { this.game.sfx.play('ui'); this.toast(`${byId(slot, id).name}：${src.text}`); }
      };
    });
  }
  renderShop() {
    const P = this.progress;
    this.shopEl.innerHTML = '<p class="hint"><span>點一下先試穿，再決定買不買。</span><span>每場戰鬥都得鐘羽，打贏和完美格擋得更多。</span></p>' + PR.shop.map((it, i) => {
      const item = byId(it.slot, it.id), owned = P.owns(it.slot, it.id), afford = P.feathers >= it.price;
      const ms = itemStats(it.slot, it.id).moveset, slotName = SLOTS.find((s) => s.key === it.slot).name;
      const worn = this.outfit[it.slot] === it.id;
      const btn = worn ? '<span class="own">裝備中</span>' : owned ? `<button class="bt buy wear" data-i="${i}">裝上</button>` : `<button class="bt buy${afford ? '' : ' poor'}" data-i="${i}">買 ${fe(it.price)}</button>`;
      return `<div class="ware pl${i === this.shopSel ? ' on' : ''}" data-i="${i}"><canvas></canvas><div><span class="nm">${item.name}<small>${slotName}${ms && ms !== 'fist' ? '　' + MOVESETS[ms].name + '招式' : ''}</small></span><span class="dl">${statLine(itemStats(it.slot, it.id))}</span></div>${btn}</div>`;
    }).join('');
    this.shopEl.querySelectorAll('.ware').forEach((w) => {
      const i = +w.dataset.i, it = PR.shop[i];
      paintThumb(w.querySelector('canvas'), it.slot, it.id, { dpr: this.dpr });
      w.onclick = () => this.selectShop(i);
    });
    this.shopEl.querySelectorAll('.buy').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); b.blur(); if (b.classList.contains('wear')) this.wear(+b.dataset.i); else this.buy(+b.dataset.i); }));
    this.feEl.innerHTML = fe(P.feathers) + (P.unlockAll ? '<em class="dbg">全解鎖</em>' : '');
  }
  renderCh() {
    const P = this.progress, cur = this.game.stage.id;
    const order = [...STAGES].sort((a, b) => (a.id === cur ? -1 : b.id === cur ? 1 : 0));
    const all = allChallenges(), nDone = all.filter((c) => P.ch(c.id).done).length;
    this.chEl.innerHTML = `<p class="hint">每口鐘三項，一場之內做到就領賞。已成 ${nDone}／${all.length}</p>` + order.map((st) => {
      const cleared = P.cleared(st.id), drops = (PR.drops[st.id] || []).map(([s, id]) => `<i class="${P.owns(s, id) ? 'got' : ''}">${byId(s, id).name}</i>`).join('');
      const rows = (PR.challenges[st.id] || []).map((ch) => {
        const s = P.ch(ch.id), g = challengeGoal(ch), rw = ch.reward.item ? `<b class="rare">${byId(...ch.reward.item).name}</b>` : fe(ch.reward.feathers);
        const bar = g ? `<span class="bar"><span style="width:${Math.min(100, ((s.done ? g.n : Math.min(s.best, g.n)) / g.n) * 100)}%"></span><em>${s.done ? g.n : Math.min(s.best, g.n)}/${g.n}</em></span>` : '';
        return `<div class="chr${s.done ? ' done' : ''}"><span class="seal">${s.done ? '成' : '未'}</span><div class="ci"><b>${ch.name}</b><span>${challengeText(ch)}</span>${bar}</div><span class="rw">${rw}</span></div>`;
      }).join('');
      return `<section class="bellc pl${st.id === cur ? ' cur' : ''}"><h4><span>${st.bell}　${bossShort(st)}</span><span class="st ${cleared ? 'ok' : ''}">${cleared ? '已鳴' : '未鳴'}</span></h4><div class="drops">首勝得到　${drops}</div>${rows}</section>`;
    }).join('');
  }
  renderSet() {
    const P = this.progress, d = P.d;
    const items = SLOTS.flatMap((s) => Object.keys(E.items[s.key]).filter((id) => !isLocked(s.key, id)).map((id) => P.owns(s.key, id)));
    const nCh = allChallenges().filter((c) => P.ch(c.id).done).length;
    const tog = (id, on, t, small = '') => `<button id="${id}" class="bt tog${on ? ' act' : ''}" aria-pressed="${on}"><span>${t}${small ? `<small>${small}</small>` : ''}</span><i>${on ? '開' : '關'}</i></button>`;
    const seg = (name, list, cur, at) => `<div class="seg" role="radiogroup" aria-label="${name}"><span>${name}</span>${list.map(([k, n]) => `<button class="bt${cur === k ? ' on' : ''}" data-${at}="${k}" aria-pressed="${cur === k}">${n}</button>`).join('')}</div>`;
    this.setEl.innerHTML = `<div class="setbox"><button id="pfHelp" class="bt">操作說明</button>
      ${seg('鏡頭', CAMS, PREFS.cam, 'cam')}
      ${tog('pfLeft', PREFS.lefty, '左手模式', '　十字鍵在右')}${tog('pfHap', PREFS.haptics, '震動回饋', canBuzz ? '' : '　此裝置不支援')}${tog('pfFps', PREFS.fps, '顯示幀率', '　回報卡頓用')}
      <div class="sum pl"><span>已鳴鐘<b>${d.cleared.length}／${STAGES.length}</b></span><span>裝備<b>${items.filter(Boolean).length}／${items.length}</b></span><span>挑戰<b>${nCh}／${allChallenges().length}</b></span>
      <span>戰鬥<b>${d.fights}</b></span><span>勝場<b>${d.wins}</b></span><span>累計鐘羽${fe(d.earned)}</span></div>
      ${P.unlockAll ? '<p class="hint">測試模式：全部裝備可用，存檔不變。</p>' : ''}
      <button id="eqReset" class="bt danger${this.resetArm ? ' armed' : ''}">${this.resetArm ? '確定重置？再按一次' : '重置進度'}</button>
      <p class="hint">重置會清除鐘羽、已得裝備、挑戰與鳴鐘紀錄，回到初始裝備。</p></div>`;
    this.setEl.querySelector('#pfHelp').onclick = (e) => { e.currentTarget.blur(); this.game.sfx.play('ui'); this.game.helpOpen = true; };
    this.setEl.querySelector('#pfHap').onclick = (e) => { e.currentTarget.blur(); setPref('haptics', !PREFS.haptics); buzz(20); this.game.sfx.play('ui'); this.renderSet(); };
    this.setEl.querySelectorAll('[data-cam]').forEach((b) => (b.onclick = (e) => { e.currentTarget.blur(); setPref('cam', b.dataset.cam); this.game.sfx.play('ui'); this.renderSet(); }));
    this.setEl.querySelector('#pfFps').onclick = (e) => { e.currentTarget.blur(); setPref('fps', !PREFS.fps); this.game.sfx.play('ui'); this.renderSet(); };
    this.setEl.querySelector('#pfLeft').onclick = (e) => { e.currentTarget.blur(); setPref('lefty', !PREFS.lefty); this.game.sfx.play('ui'); this.renderSet(); };
    this.setEl.querySelector('#eqReset').onclick = (e) => {
      e.currentTarget.blur();
      if (!this.resetArm) { this.resetArm = 1; this.game.sfx.play('ui'); return this.renderSet(); }
      this.resetArm = 0; this.game.resetProgress(); this.game.sfx.play('lose');
      this.refreshPlates(); this.renderAll(); this.toast('進度已重置');
    };
  }
}
