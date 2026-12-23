// Progression (no DOM): owned gear, 鐘羽 (bell feathers), challenge progress, bells cleared — saved in
// localStorage with a version field. Numbers live in CONFIG.progress; the UI is src/equipui.js / src/rewardui.js.
// ?unlockall=1 owns everything at runtime (for testing) without touching the save.
import { CONFIG as C } from './config.js';
import { STAGES } from './stages.js';

const P = C.progress;
const SLOT_KEYS = Object.keys(C.equipment.items);
const hasLS = () => { try { return typeof localStorage !== 'undefined' && !!localStorage; } catch { return false; } };

export function freshSave() {
  const owned = {};
  for (const s of SLOT_KEYS) owned[s] = [...(P.start[s] || [])];
  return { v: P.version, owned, feathers: 0, earned: 0, cleared: [], ch: {}, fights: 0, wins: 0, pick: null,   // pick: title's start bell
    run: { runs: 0, clears: 0, best: null } };             // 連續闖關: runs started, full clears, best { wins, islands, cleared, cards }
}

// old / foreign / broken saves → a clean save with whatever still makes sense carried over
function migrate(d) {
  const s = freshSave();
  if (!d || typeof d !== 'object' || d.v !== P.version) return s;
  for (const k of SLOT_KEYS) {
    const ids = Array.isArray(d.owned?.[k]) ? d.owned[k].filter((id) => C.equipment.items[k][id]) : [];
    s.owned[k] = [...new Set([...s.owned[k], ...ids])];
  }
  const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  s.feathers = num(d.feathers); s.earned = num(d.earned); s.fights = num(d.fights); s.wins = num(d.wins);
  s.cleared = Array.isArray(d.cleared) ? d.cleared.filter((id) => STAGES.some((st) => st.id === id)) : [];
  s.pick = STAGES.some((st) => st.id === d.pick) ? d.pick : null;
  // 連續闖關 fields were added later inside v1: a save without them just gets the empty record
  const r = d.run && typeof d.run === 'object' ? d.run : null, b = r?.best;
  if (r) s.run = { runs: num(r.runs), clears: num(r.clears), best: b && typeof b === 'object' ? { wins: num(b.wins), islands: Math.min(4, num(b.islands)), cleared: !!b.cleared, cards: num(b.cards) } : null };
  if (d.ch && typeof d.ch === 'object') for (const [id, c] of Object.entries(d.ch)) if (c && typeof c === 'object') s.ch[id] = { done: !!c.done, best: num(c.best) };
  return s;
}

export const stageById = (id) => STAGES.find((s) => s.id === id);
const bossShort = (st) => st.boss.name.split('·').pop().trim();
export const allChallenges = () => STAGES.flatMap((st) => (P.challenges[st.id] || []).map((ch) => ({ ...ch, stage: st })));

// the single count a challenge is measured by (for its progress bar), if any
export function challengeGoal(ch) {
  const n = ch.need;
  if (n.perfectBlocks) return { key: 'perfectBlocks', n: n.perfectBlocks };
  if (n.perfectDodges) return { key: 'perfectDodges', n: n.perfectDodges };
  if (n.bossRests) return { key: 'bossRests', n: n.bossRests };
  if (n.switchHits) return { key: 'switchHits', n: n.switchHits };
  if (n.pillarsCleared) return { key: 'pillarsCleared', n: n.pillarsCleared };
  return null;
}
export function challengeText(ch) {
  const n = ch.need, parts = [];
  if (n.perfectBlocks) parts.push(`一場內完美格擋 ${n.perfectBlocks} 次`);
  if (n.perfectDodges) parts.push(`一場內完美閃避 ${n.perfectDodges} 次`);
  if (n.bossRests) parts.push(`一場內逼得對手喘氣 ${n.bossRests} 次`);
  if (n.switchHits) parts.push(`趁他換式時打中 ${n.switchHits} 下`);
  if (n.pillarsCleared) parts.push(`躲過一棒擎天 ${n.pillarsCleared} 次`);
  if (n.bare) parts.push('赤手空拳（無副手、手套）');
  if (n.noHit) parts.push('不被擊中');
  if (n.maxSec) parts.push(`${n.maxSec} 秒內`);
  if (n.win) parts.push('獲勝');
  return parts.join('・');
}

export class Progress {
  constructor({ unlockAll = false, storage = true } = {}) {
    this.unlockAll = unlockAll; this.storage = storage && hasLS();
    this.load();
  }
  load() {
    let d = null;
    if (this.storage) try { d = JSON.parse(localStorage.getItem(P.storageKey) || 'null'); } catch { d = null; }
    this.d = migrate(d);
  }
  save() { if (this.storage) try { localStorage.setItem(P.storageKey, JSON.stringify(this.d)); } catch { /* private mode */ } }
  reset() { this.d = freshSave(); this.save(); }

  get feathers() { return this.d.feathers; }
  owns(slot, id) { return this.unlockAll || this.d.owned[slot]?.includes(id); }
  give(slot, id) { if (!this.d.owned[slot].includes(id)) { this.d.owned[slot].push(id); return true; } return false; }
  cleared(stageId) { return this.d.cleared.includes(stageId); }
  // title bell pick: bell 1, any bell already rung, and the one right after a rung bell
  bellOpen(i) { return this.unlockAll || i === 0 || this.cleared(STAGES[i].id) || (i > 0 && this.cleared(STAGES[i - 1].id)); }
  // the bell the title starts from: the last one fought (if still open), else the first open un-rung bell
  get pickIndex() {
    const i = STAGES.findIndex((s) => s.id === this.d.pick);
    if (i >= 0 && this.bellOpen(i)) return i;
    return Math.max(0, STAGES.findIndex((s, j) => this.bellOpen(j) && !this.cleared(s.id)));
  }
  setPick(id) { if (this.d.pick !== id) { this.d.pick = id; this.save(); } }
  ch(id) { return this.d.ch[id] || { done: false, best: 0 }; }

  // where a piece comes from, for locked silhouettes and the shop
  source(slot, id) {
    if (C.equipment.items[slot]?.[id]?.locked) return { kind: 'soon', text: '即將推出' };
    for (const st of STAGES) if ((P.drops[st.id] || []).some(([s, i]) => s === slot && i === id)) return { kind: 'drop', stage: st, text: `首勝${bossShort(st)}` };
    const sh = P.shop.find((x) => x.slot === slot && x.id === id);
    if (sh) return { kind: 'shop', price: sh.price, text: `商店　${sh.price} 羽` };
    for (const ch of allChallenges()) if (ch.reward.item && ch.reward.item[0] === slot && ch.reward.item[1] === id) return { kind: 'challenge', ch, text: `挑戰・${bossShort(ch.stage)}「${ch.name}」` };
    return { kind: 'start', text: '初始' };
  }

  buy(slot, id) {
    const sh = P.shop.find((x) => x.slot === slot && x.id === id);
    if (!sh || this.owns(slot, id) || this.d.feathers < sh.price) return false;
    this.d.feathers -= sh.price; this.give(slot, id); this.save();
    return true;
  }

  // 連續闖關 ended (lost or cleared): pay its 鐘羽, keep the best run. sum = Run.summary(), pay = Run.pay()
  startRun() { this.d.run.runs++; this.save(); }
  recordRun(sum, pay) {
    const R = this.d.run, b = R.best;
    const better = sum.wins > 0 && (!b || sum.wins > b.wins || (sum.wins === b.wins && sum.cleared && !b.cleared));
    if (better) R.best = { wins: sum.wins, islands: sum.islands, cleared: sum.cleared, cards: sum.cards };
    if (sum.cleared) R.clears++;
    this.d.feathers += pay.total; this.d.earned += pay.total;
    this.save();
    return { newBest: better, best: R.best, feathers: this.d.feathers };
  }

  // One finished fight → 鐘羽, first-clear drops, challenges. Saves and returns what changed (for the 勝/敗 screen).
  // f: { stageId, won, perfectBlocks, perfectDodges, hitsTaken, bossRests, switchHits, pillarsCleared, sec, bossFrac (HP removed, 0–1), outfit }
  record(f) {
    const pay = P.pay, lines = [], drops = [], done = [];
    const firstClear = f.won && !this.cleared(f.stageId);
    if (f.won) lines.push(['勝利', pay.win[f.stageId] || 30]);
    else lines.push(['敗北', pay.loss + Math.floor(Math.max(0, Math.min(1, f.bossFrac)) * 10) * pay.lossPerTenth]);
    if (firstClear) lines.push(['首次鳴鐘', pay.firstClear]);
    const perf = f.perfectBlocks + f.perfectDodges;
    if (perf) lines.push([`完美 ×${perf}`, Math.min(pay.perfectCap, perf * pay.perfect)]);
    if (f.won && f.hitsTaken === 0) lines.push(['無傷', pay.noHit]);
    if (firstClear) {
      this.d.cleared.push(f.stageId);
      for (const [s, id] of P.drops[f.stageId] || []) if (this.give(s, id)) drops.push([s, id]);
    }
    const bare = f.outfit && f.outfit.main === 'fist' && f.outfit.off === 'none' && f.outfit.gloves === 'none';
    for (const ch of P.challenges[f.stageId] || []) {
      const st = (this.d.ch[ch.id] ||= { done: false, best: 0 }), n = ch.need, g = challengeGoal(ch);
      if (g) st.best = Math.max(st.best, f[g.key] || 0);
      if (st.done) continue;
      const ok = (!n.win || f.won) && (!n.noHit || f.hitsTaken === 0) && (!n.maxSec || f.sec <= n.maxSec) && (!n.bare || bare) &&
        (!n.perfectBlocks || f.perfectBlocks >= n.perfectBlocks) && (!n.perfectDodges || f.perfectDodges >= n.perfectDodges) && (!n.bossRests || (f.bossRests || 0) >= n.bossRests) && (!n.switchHits || (f.switchHits || 0) >= n.switchHits) && (!n.pillarsCleared || (f.pillarsCleared || 0) >= n.pillarsCleared);
      if (!ok) continue;
      st.done = true;
      if (ch.reward.item && this.give(...ch.reward.item)) drops.push([...ch.reward.item]);
      done.push(ch);
    }
    const chFe = done.reduce((a, ch) => a + (ch.reward.feathers || 0), 0);
    if (chFe) lines.push([`挑戰 ×${done.length}`, chFe]);
    const total = lines.reduce((a, l) => a + l[1], 0);
    this.d.feathers += total; this.d.earned += total; this.d.fights++; if (f.won) this.d.wins++;
    this.save();
    return { won: f.won, stageId: f.stageId, lines, total, feathers: this.d.feathers, drops, challenges: done, firstClear };
  }
}
