// 連續闖關: one run = CONFIG.run.islands in order, each island = `minorsPerIsland` 小兵 (drawn from its pool,
// no repeats) then the island's 鐘守. One HP bar carries through (partial heal after a 小兵, full after a
// 鐘守), a card after every win, an optional rest before each 鐘守. No DOM: src/game.js drives it,
// src/runui.js shows it, tools/sim.js plays it headless.
import { CONFIG as C } from './config.js';
import { STAGES } from './stages.js';
import { drawCards, runDef, cardById } from './cards.js';

const R = C.run;
const stageById = (id) => STAGES.find((s) => s.id === id);

export class Run {
  constructor(rand = Math.random) {
    this.rand = rand;
    // the whole route up front: [{ island, stage, minion | null }]
    this.route = [];
    R.islands.forEach((isl, i) => {
      const pool = [...isl.minions], st = stageById(isl.stage);
      for (let k = 0; k < R.minorsPerIsland && pool.length; k++) this.route.push({ island: i, stage: st, minion: pool.splice(Math.floor(rand() * pool.length), 1)[0] });
      this.route.push({ island: i, stage: st, minion: null });
    });
    this.at = 0;                     // index into route of the current / next fight
    this.cards = [];                 // card ids, in pick order
    this.hp = null;                  // carried HP (null = full at the first fight)
    this.wins = 0; this.minorWins = 0; this.bossWins = 0;
    this.over = false; this.cleared = false;
    this.offer = null;               // cards on the table after a win
    this.rest = null;                // { heal } choice before a 鐘守, or null
    this.log = [];                   // per fight: { key, name, island, won, sec, hpAfter }
    this.lastHeal = 0;
  }
  get fight() { return this.route[this.at]; }
  get total() { return this.route.length; }
  get island() { return this.fight ? this.fight.island : R.islands.length - 1; }
  get islandsCleared() { return this.bossWins; }

  // the fight's stage object: the island's stage (backdrop, bell, boss text) with a 小兵 swapped in if any
  stageFor(f = this.fight) {
    const k = R.scale[f.island] || R.scale[0], scaled = (d) => ({ ...d, hp: Math.round(d.hp * k.hp), atkMult: k.dmg });
    if (!f.minion) return { ...f.stage, boss: scaled(f.stage.boss), runBoss: true };
    const m = scaled(C.minions[f.minion]);
    return { ...f.stage, boss: m, minion: f.minion, airAttack: f.stage.airAttack,
      text: { open: m.tip, lose: `${m.name}：「就這點本事？」　提示：${m.tip}`, win: '' } };
  }
  // the player's def for this run (outfit def + cards)
  def(base) { return runDef(base, this.cards); }
  maxHp(base) { return this.def(base).hp; }

  // a finished fight. won → heal + offer cards (+ maybe a rest); lost → the run is over
  finish(won, base, info = {}) {
    const f = this.fight, max = this.maxHp(base), k = this.def(base).perks;
    this.log.push({ key: f.minion || f.stage.id, name: (f.minion ? C.minions[f.minion] : f.stage.boss).name, island: f.island, won, sec: info.sec || 0, hp: Math.max(0, Math.round(info.hp ?? 0)) });
    if (!won) { this.over = true; this.hp = 0; return; }
    this.wins++; if (f.minion) this.minorWins++; else this.bossWins++;
    let hp = Math.max(1, info.hp ?? max);
    const heal = f.minion ? (k.noHeal ? 0 : R.heal.minor) + (k.winHeal || 0) : R.heal.boss;
    const before = hp; hp = Math.min(max, hp + Math.round(max * heal));
    this.lastHeal = hp - before; this.hp = hp;
    this.at++;
    if (this.at >= this.route.length) { this.over = true; this.cleared = true; return; }
    this.offer = drawCards(this.cards, R.cardChoices, f.minion ? R.rarity : R.bossRarity, this.rand);
    // the last 小兵 before a 鐘守: a rest stop (heal, or one more card later)
    this.rest = this.fight && !this.fight.minion ? { heal: Math.round(max * R.rest.heal) } : null;
  }
  // pick a card from the offer (index); returns the card
  pick(i) {
    const c = this.offer?.[i]; if (!c) return null;
    const max0 = this.hp;
    this.cards.push(c.id);
    if (c.mod.hp > 0 && max0 != null) this.hp += c.mod.hp;                       // 壯骨 heals what it adds
    this.offer = null;
    return c;
  }
  // rest stop: 'heal' → HP now; 'card' → another offer right away
  takeRest(choice, base) {
    if (!this.rest) return;
    if (choice === 'heal') this.hp = Math.min(this.maxHp(base), this.hp + this.rest.heal);
    else this.offer = drawCards(this.cards, R.cardChoices, R.rarity, this.rand);
    this.rest = null;
  }
  clampHp(base) { if (this.hp != null) this.hp = Math.max(1, Math.min(this.maxHp(base), this.hp)); }

  // 鐘羽 for how far the run got (paid once, when it ends)
  pay() {
    const P = R.pay, lines = [];
    if (this.minorWins) lines.push([`小兵 ×${this.minorWins}`, this.minorWins * P.minor]);
    if (this.bossWins) lines.push([`鐘守 ×${this.bossWins}`, this.bossWins * P.boss]);
    if (this.cleared) lines.push(['四島闖關', P.clear]);
    return { lines, total: lines.reduce((a, l) => a + l[1], 0) };
  }
  summary() { return { wins: this.wins, islands: this.bossWins, cleared: this.cleared, cards: this.cards.length, total: this.total }; }
  cardsHeld() { return this.cards.map(cardById); }
}
