// 勝 / 敗 screen after every fight (game.scene === 'reward'): a lit-paper card over the fight with
// the 鐘羽 tally (counting up), the first-clear drop reveal (shadow → lamp-lit puppet piece + red 新得 seal)
// and any challenges just completed. 繼續 / Enter / tap → causeway or ending; after a loss the card also carries
// the boss's tip and 再戰此鐘 (→ equip screen) / 回標題.
import { STAGES } from './stages.js';
import { byId, SLOTS } from './doll.js';
import { itemStats, STAT_KEYS, STAT_NAMES } from './equip.js';
import { challengeText } from './progress.js';
import { paintThumb, fe } from './uikit.js';
import { boardHTML } from './skin.js';
import { shortName } from './screens.js';

const fmt = (d) => (d > 0 ? '+' + d : '−' + -d);
const statLine = (st) => STAT_KEYS.filter((k) => st[k]).map((k) => `<i class="${st[k] > 0 ? 'up' : 'down'}">${STAT_NAMES[k]}${fmt(st[k])}</i>`).join('');

export class RewardUI {
  constructor(game) {
    this.game = game; this.visible = false;
    const el = (this.el = document.getElementById('reward'));
    this.go = el.querySelector('#rwGo');
    this.go.onclick = (e) => { e.currentTarget.blur(); this.game.confirmReward(); };
    this.alt = el.querySelector('#rwAlt');
    this.alt.onclick = (e) => { e.currentTarget.blur(); if (this.game.scene === 'reward') { this.game.sfx.play('ui'); this.game.toTitle(); } };
    this.tip = el.querySelector('#rwTip');
    // short screens: challenges get their own page; game.confirmReward() asks us first (Enter / 繼續)
    this.compactMQ = matchMedia('(orientation: landscape) and (max-height: 500px)');
    this.shortMQ = matchMedia('(orientation: portrait) and (max-height: 720px)');
    game.rewardPager = () => this.nextPage();
  }
  frame(dt) {
    const want = this.game.scene === 'reward' && !!this.game.reward;
    if (want !== this.visible) { this.visible = want; this.el.hidden = !want; if (want) this.open(); }
    if (!this.visible) return;
    this.t += dt;
    // 鐘羽 count-up, starting after the card lands
    const r = this.game.reward, k = Math.max(0, Math.min(1, (this.t - 0.35) / 0.9));
    const n = Math.round(r.total * k);
    if (n !== this.shownN) { this.shownN = n; this.totEl.innerHTML = `${fe('+' + n)}<small>現有 ${r.feathers - r.total + n}</small>`; }
  }
  open() {
    const g = this.game, r = g.reward, st = STAGES.find((s) => s.id === r.stageId), el = this.el;
    this.t = 0; this.shownN = -1;
    el.querySelector('#rwTitle').innerHTML = r.won ? boardHTML('鐘鳴', this.compactMQ.matches ? 26 : 44) : boardHTML('鐘未鳴', this.compactMQ.matches ? 26 : 40, 'black');
    const tu = g.timeUpInfo, rule = tu ? `時間到　剩餘血量：巡者 ${tu.p}%　${shortName(tu.boss)} ${tu.b}%` : '', nm = shortName(st.boss.name);
    el.querySelector('#rwSub').textContent = rule || (r.won ? `${st.bell}響起　${r.firstClear ? '首次' : ''}擊敗${nm}` : `${st.bell}仍沉默　敗給${nm}`);
    // a loss: the boss's line + tip on the card, 回標題 beside 再戰此鐘
    const [line, tip] = r.won ? [] : (g.stageText('lose') || '').split(/　(?=提示)/);
    this.tip.hidden = r.won; this.tip.innerHTML = r.won ? '' : `<b>${line}</b>${tip ? `<span>${tip}</span>` : ''}`;
    this.alt.hidden = r.won;
    el.querySelector('#rwPay').innerHTML = r.lines.map(([l, n]) => `<li><span>${l}</span>${fe('+' + n)}</li>`).join('');
    this.totEl = el.querySelector('#rwTot');
    const dropsEl = el.querySelector('#rwDrops');
    dropsEl.hidden = !r.drops.length;
    dropsEl.innerHTML = r.drops.length ? `<h5>${r.firstClear ? '鐘守留下的' : '新裝備'}</h5><div class="row">` + r.drops.map(([s, id]) => `<div class="drop pl"><canvas></canvas><b>${byId(s, id).name}</b><small>新得　${SLOTS.find((x) => x.key === s).name}</small><span class="dl">${statLine(itemStats(s, id))}</span></div>`).join('') + '</div>' : '';
    dropsEl.querySelectorAll('canvas').forEach((c, i) => paintThumb(c, ...r.drops[i], { size: 92 }));
    const chEl = el.querySelector('#rwCh');
    chEl.hidden = !r.challenges.length;
    chEl.innerHTML = r.challenges.length ? '<h5>挑戰達成</h5>' + r.challenges.map((c) => `<div class="chr done"><span class="seal">成</span><div class="ci"><b>${c.name}</b><span>${challengeText(c)}</span></div><span class="rw">${c.reward.item ? `<b class="rare">${byId(...c.reward.item).name}</b>` : fe(c.reward.feathers)}</span></div>`).join('') : '';
    this.finalLabel = r.won ? (g.lastStage ? '七鐘齊鳴' : '前往下一鐘') : '再戰此鐘';
    this.paged = (this.compactMQ.matches || this.shortMQ.matches && r.drops.length > 0) && r.challenges.length > 0;
    el.classList.toggle('paged', this.paged); el.classList.remove('step2');
    this.go.textContent = this.paged ? `挑戰達成 ${r.challenges.length} 項` : this.finalLabel;
    g.show?.onReward(el, r);
  }
  // page one → page two (挑戰達成); returns true when it consumed the press
  nextPage() {
    if (!this.visible || !this.paged || this.el.classList.contains('step2')) return false;
    this.el.classList.add('step2');
    this.el.querySelector('#rwSub').textContent = '挑戰達成';
    this.go.textContent = this.finalLabel;
    this.game.sfx.play('ui');
    return true;
  }
}
