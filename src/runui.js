// 連續闖關 screens (DOM overlay #run): between fights (game.scene 'runpick') — the route so far, HP with the heal
// just received, three cut-paper cards to pick from (big tap targets), the rest stop before a 鐘守, the cards
// already held and the next opponent; at the end ('runend') — how far the run got, 鐘羽 paid, best run, all cards.
import { CONFIG as C } from './config.js';
import { RARITY, KIND } from './cards.js';
import { fe } from './uikit.js';
import { boardHTML } from './skin.js';
import { shortName } from './screens.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 代價 cards name what you gain and what it costs on their own lines (src/cards.js writes them "gain｜cost")
const cardText = (t) => { const [a, b] = t.split('｜'); return b ? `<p class="gain"><i>得</i><span>${esc(a)}</span></p><p class="cost"><i>失</i><span>${esc(b)}</span></p>` : esc(t); };
const cardHTML = (c, i) => `<button class="rcard r-${c.r}" data-i="${i}" style="--d:${i * 0.07}s"><span class="gl">${c.glyph}</span><span class="tt"><b>${esc(c.name)}</b><i class="kd">${RARITY[c.r].name}　${KIND[c.kind]}</i></span><span class="tx">${cardText(c.text)}</span></button>`;
const LAMP = '<path d="M9 11h6v2H9zM8 13c-5 3-5 9 0 12h8c5-3 5-9 0-12zM10 25h4v4h-4z"/>', BELL = '<path d="M13 9h4v3h-4zM8 27c2-4 2-6 3-11 1-5 7-5 8 0 1 5 1 7 3 11z"/>';
const mark = (boss, st) => { const w = boss ? 30 : 24, c = w / 2, on = st === 'done' ? ['#dc962e', '#ffe0a0'] : st === 'here' ? ['#ffe9ae', '#fff'] : st === 'lost' ? ['#3a2018', '#ff9d86'] : ['none', '#a87848'];
  return `<svg class="${boss ? 'bs' : ''}" viewBox="0 0 ${w} 33"><g fill="${on[0]}" stroke="${on[1]}" stroke-width="1.3"${st ? '' : ' stroke-dasharray="2.5 2"'}>${boss ? BELL : LAMP}</g>${st === 'here' ? `<path d="M${c - 5} 1h10l-5 6z" fill="#ffe9ae"/>` : st === 'lost' ? `<path d="M${c - 7} 13l14 14m0-14l-14 14" stroke="#ff6a4a" stroke-width="2.6"/>` : st === 'done' ? `<path d="M${c - 4} 20l3 3 5-6" fill="none" stroke="#1c0a05" stroke-width="2.4"/>` : ''}</svg>`; };
const chip = (c) => `<span class="rchip r-${c.r}">${esc(c.name)}</span>`;
const title = (t, size, dye) => boardHTML(t, matchMedia('(orientation: landscape) and (max-height: 500px)').matches ? 24 : size, dye);

export class RunUI {
  constructor(game) {
    this.game = game; this.visible = false; this.v = -1;
    const el = (this.el = document.getElementById('run'));
    this.q = (s) => el.querySelector(s);
    this.q('#rnPick').onclick = (e) => {
      const b = e.target.closest('[data-i]'), r = this.game.run; if (!b || !r || b.disabled) return;
      b.blur();
      if (b.dataset.rest) this.game.runRest(b.dataset.rest); else this.game.runPick(+b.dataset.i);
    };
    this.q('#rnGo').onclick = (e) => { e.currentTarget.blur(); this.game.runAgain(); };
    this.q('#rnAlt').onclick = (e) => { e.currentTarget.blur(); if (this.game.scene === 'runend') { this.game.sfx.play('ui'); this.game.toTitle(); } };
  }
  frame() {
    const g = this.game, want = (g.scene === 'runpick' || g.scene === 'runend') && !!g.run;
    if (want !== this.visible) { this.visible = want; this.el.hidden = !want; this.v = -1; }
    if (want && g.runV !== this.v) { this.v = g.runV; this.render(); }
  }

  route(r, upto) {
    return C.run.islands.map((isl, k) => {
      const fights = r.route.map((f, j) => ({ f, j })).filter((x) => x.f.island === k);
      const lostAt = r.over && !r.cleared ? r.log.length - 1 : -1, beads = fights.map(({ f, j }) => mark(!f.minion, j === lostAt ? 'lost' : j < upto ? 'done' : !r.over && j === r.at ? 'here' : '')).join('');
      return `<div class="isl${!r.over && r.fight.island === k ? ' here' : ''}"><div>${beads}</div><span>${fights[0].f.stage.island}</span></div>`;
    }).join('');
  }

  render() {
    const g = this.game, r = g.run, end = g.scene === 'runend', el = this.el;
    el.classList.toggle('end', end);
    const last = r.log[r.log.length - 1];
    this.q('#rnRoute').innerHTML = this.route(r, r.wins);
    const hand = r.cardsHeld();
    this.q('#rnHand').innerHTML = hand.length ? `<h5>手上的牌 ${hand.length} 張</h5><div class="chips">${hand.map(chip).join('')}</div>` : '';
    if (end) return this.renderEnd(r, last);
    const max = g.player.def.hp, hp = Math.round(r.hp);
    this.q('#rnTitle').className = 'txt'; this.q('#rnTitle').textContent = `勝　${shortName(last.name)}`;
    this.q('#rnSub').textContent = last.key in C.minions ? `${C.minions[last.key].island}　第 ${r.wins} 勝` : '鐘守服輸，鐘響了';
    const pct = Math.max(0, Math.min(1, hp / max));
    this.q('#rnHp').innerHTML = `<span>血</span><span class="hb"><i style="width:${pct * 100}%"></i></span><b>${hp}／${max}</b>${r.lastHeal ? `<em>+${r.lastHeal}</em>` : ''}`;
    this.q('#rnHp').hidden = false; this.q('#rnPay').hidden = true;
    const pick = this.q('#rnPick');
    if (r.offer) {
      this.q('#rnAsk').textContent = '選一張牌帶走';
      pick.className = 'rnpick'; pick.innerHTML = r.offer.map((c, i) => cardHTML(c, i)).join('');
    } else if (r.rest) {
      this.q('#rnAsk').textContent = `前面就是鐘守${shortName(r.fight.stage.boss.name)}，歇一歇？`;
      const full = hp >= max;                                     // full HP: tea would do nothing → greyed out
      pick.innerHTML = `<button class="rcard rest" data-i="0" data-rest="heal"${full ? ' disabled' : ''}><span class="gl">茶</span><span class="tt"><b>歇腳喝碗茶</b></span><span class="tx">${full ? '血已全滿，不必歇腳' : `回復 ${r.rest.heal} 血（上限 ${max}）`}</span></button>` +
        `<button class="rcard rest more" data-i="1" data-rest="card"><span class="gl">籤</span><span class="tt"><b>再抽一張</b></span><span class="tx">再選一張牌，血量不變</span></button>`;
    }
    const nf = r.fight, nm = nf.minion ? C.minions[nf.minion] : nf.stage.boss;
    this.q('#rnNext').innerHTML = `下一戰 ${r.at + 1}／${r.total}　<b>${nf.minion ? '小兵' : '鐘守'} ${esc(shortName(nm.name))}</b>`;
    this.q('#rnBtns').hidden = true;
  }

  renderEnd(r, last) {
    const g = this.game, res = g.runResult;
    this.q('#rnTitle').className = ''; this.q('#rnTitle').innerHTML = r.cleared ? title('四鐘齊鳴', 38) : title('鐘未鳴', 38, 'black');
    this.q('#rnSub').textContent = r.cleared ? '四口鐘一路響回潮腳' : `第 ${r.log.length} 戰，敗給${r.route[r.log.length - 1].stage.island}的${shortName(last.name)}`;
    this.q('#rnHp').hidden = true;
    this.q('#rnAsk').textContent = '';
    const pick = this.q('#rnPick'); pick.className = '';
    const best = res.best;
    pick.innerHTML = `<div class="rnstats"><div><b>${r.wins}</b><span>勝（共 ${r.total} 戰）</span></div><div><b>${r.bossWins}</b><span>過島</span></div><div><b>${r.cards.length}</b><span>張牌</span></div></div>` +
      (res.newBest ? '<p class="newbest">新紀錄</p>' : '');
    const pay = this.q('#rnPay'); pay.hidden = false;
    pay.innerHTML = (res.pay.lines.length ? res.pay.lines.map(([l, n]) => `<li><span>${l}</span>${fe('+' + n)}</li>`).join('') : '<li><span>一場都沒贏</span>' + fe('+0') + '</li>') +
      `<li class="sum"><span>鐘羽</span>${fe('+' + res.pay.total)}<small>現有 ${res.feathers}</small></li>` +
      (best ? `<li class="best"><span>最佳紀錄</span><b>${best.cleared ? '四島全破' : `勝 ${best.wins} 場　過 ${best.islands} 島`}</b></li>` : '');
    this.q('#rnNext').innerHTML = '';
    this.q('#rnBtns').hidden = false;
  }
}
