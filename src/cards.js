// 連續闖關 cards: one of three after every win. No DOM; the look lives in src/runui.js + index.html (.rcard).
// Each card: { id, name, r: rarity, kind: 'buff' | 'mod' | 'trade', glyph (the big cut-paper character), text, mod }.
// `mod` keys are summed over the cards you hold (see perksOf) and read by runDef (stats) and src/game.js (moves):
//   atk / def / spd     × (1 + x) on 攻 damage dealt / (1 − x) damage taken / walk speed   (per card, multiplied)
//   sta, poise, hp      + flat 架 (stamina max), 韌, max HP (positive hp also heals that much on pick-up)
//   regen               stamina regen × (1 + x)          dodgeCost   roll stamina × (1 − x)
//   winHeal             extra heal after each win (fraction of max HP)     noHeal   no heal after 小兵 wins
//   pgHeal              HP back on a perfect guard        pgWindow    + frames of perfect-guard window
//   pgSlow              a perfect guard rings a bell: the attacker is slowed
//   quake               heavy hits send a 震地 wave       ghost       a roll leaves an after-image that strikes
//   combo               3 / 4: extra light-chain hits    counter     perfect-guard counter damage × (1 + x)
//   dodgeBonus          extra damage after a perfect dodge (on top of +30%)
//   dive                落岩 on every island, its damage × (1 + x)
//   first               the first hit each fight × (1 + 2·first)     exhaustCut  喘息 frames × (1 − x)     chip        guard chip × (1 + x)
//   desperate           攻 × (1 + x) under 30% HP         drain       HP back per hit landed
export const RARITY = {
  common: { name: '白紙', label: '常' },
  rare:   { name: '朱砂', label: '珍' },
  legend: { name: '金箔', label: '絕' },
};
export const KIND = { buff: '強身', mod: '招式', trade: '代價' };

export const CARDS = [
  // ---- plain buffs ----
  { id: 'atk1',   name: '鐵拳',   r: 'common', kind: 'buff',  glyph: '拳', text: '攻 +10%', mod: { atk: 0.10 } },
  { id: 'def1',   name: '厚皮',   r: 'common', kind: 'buff',  glyph: '皮', text: '受到傷害 −10%', mod: { def: 0.10 } },
  { id: 'spd1',   name: '輕身',   r: 'common', kind: 'buff',  glyph: '風', text: '移動速度 +12%', mod: { spd: 0.12 } },
  { id: 'sta1',   name: '長息',   r: 'common', kind: 'buff',  glyph: '息', text: '架（體力上限）+35', mod: { sta: 35 } },
  { id: 'poise1', name: '樁功',   r: 'common', kind: 'buff',  glyph: '樁', text: '韌 +12：被打時硬直與擊退更短', mod: { poise: 12 } },
  { id: 'regen',  name: '調息',   r: 'common', kind: 'buff',  glyph: '調', text: '喘息（體力見底）的時間減半，體力回復 +15%', mod: { exhaustCut: 0.5, regen: 0.15 } },
  { id: 'hp1',    name: '壯骨',   r: 'common', kind: 'buff',  glyph: '骨', text: '血量上限 +15，並立刻回復 15', mod: { hp: 15 } },
  { id: 'mend',   name: '金創藥', r: 'common', kind: 'buff',  glyph: '藥', text: '每場勝利後多回復 15% 血量', mod: { winHeal: 0.15 } },
  { id: 'atk2',   name: '金剛拳', r: 'rare',   kind: 'buff',  glyph: '剛', text: '攻 +20%', mod: { atk: 0.20 } },
  { id: 'def2',   name: '鐵布衫', r: 'rare',   kind: 'trade', glyph: '鐵', text: '受到傷害 −15%｜移動 −8%', mod: { def: 0.15, spd: -0.08 } },
  // ---- move modifiers ----
  { id: 'pgWin',  name: '聽勁',   r: 'common', kind: 'mod',   glyph: '聽', text: '完美格擋的判定時間 +2 幀（稍微好按）', mod: { pgWindow: 2 } },
  { id: 'pgHeal', name: '借力',   r: 'rare',   kind: 'mod',   glyph: '借', text: '每次完美格擋回復 4 血', mod: { pgHeal: 4 } },
  { id: 'bell',   name: '鐘聲',   r: 'legend', kind: 'mod',   glyph: '鐘', text: '完美格擋震出鐘聲：出手的對手減速 2 秒', mod: { pgSlow: 1 } },
  { id: 'counter', name: '回馬',  r: 'rare',   kind: 'mod',   glyph: '馬', text: '完美格擋後的自動反擊傷害 +60%', mod: { counter: 0.6 } },
  { id: 'quake',  name: '震岳',   r: 'rare',   kind: 'mod',   glyph: '岳', text: '重擊打中時跺地：沿地面再送出一道震波', mod: { quake: 1 } },
  { id: 'ghost',  name: '殘影',   r: 'rare',   kind: 'mod',   glyph: '影', text: '翻滾時原地留下殘影，打中身旁的敵人', mod: { ghost: 1 } },
  { id: 'combo3', name: '連環',   r: 'rare',   kind: 'mod',   glyph: '環', text: '輕擊二連後可再接第三擊「連環腿」（擊倒）', mod: { combo: 3 } },
  { id: 'combo4', name: '四門',   r: 'legend', kind: 'mod',   glyph: '門', text: '輕擊可連到第四擊：連環腿 → 崩拳（擊倒）', mod: { combo: 4 } },
  { id: 'read',   name: '看破',   r: 'common', kind: 'mod',   glyph: '破', text: '完美閃避後下一擊再 +50% 傷害（共 +80%）', mod: { dodgeBonus: 0.5 } },
  { id: 'roll',   name: '燕子翻', r: 'common', kind: 'mod',   glyph: '燕', text: '翻滾消耗的體力 −35%', mod: { dodgeCost: 0.35 } },
  { id: 'dive',   name: '落岩',   r: 'common', kind: 'mod',   glyph: '落', text: '每座島都能用空中輕擊「落岩」，傷害 +40%', mod: { dive: 0.4 } },
  { id: 'first',  name: '先聲',   r: 'common', kind: 'mod',   glyph: '先', text: '每場的第一擊傷害 ×3', mod: { first: 1 } },
  { id: 'pierce', name: '穿勁',   r: 'common', kind: 'mod',   glyph: '穿', text: '對付愛防禦的敵人：打在對手格擋上的削血 ×3', mod: { chip: 2 } },
  { id: 'back',   name: '背水',   r: 'rare',   kind: 'mod',   glyph: '背', text: '血量低於 30% 時，攻 +40%', mod: { desperate: 0.4 } },
  { id: 'drain',  name: '飲血',   r: 'legend', kind: 'mod',   glyph: '飲', text: '每次打中回復 1 血', mod: { drain: 1 } },
  // ---- trade-offs: a big upside with a real cost ----
  { id: 'drunk',  name: '醉打',   r: 'rare',   kind: 'trade', glyph: '醉', text: '攻 +35%｜受到傷害 +20%', mod: { atk: 0.35, def: -0.20 } },
  { id: 'armor',  name: '重甲',   r: 'rare',   kind: 'trade', glyph: '甲', text: '受到傷害 −30%｜移動 −18%，翻滾多耗 40% 體力', mod: { def: 0.30, spd: -0.18, dodgeCost: -0.40 } },
  { id: 'light',  name: '輕裝',   r: 'rare',   kind: 'trade', glyph: '輕', text: '移動 +25%，翻滾省 35% 體力｜血量上限 −20', mod: { spd: 0.25, dodgeCost: 0.35, hp: -20 } },
  { id: 'blood',  name: '血戰',   r: 'rare',   kind: 'trade', glyph: '血', text: '每次打中回復 2 血｜受到傷害 +25%', mod: { drain: 2, def: -0.25 } },
  { id: 'lamp',   name: '燃燈',   r: 'common', kind: 'trade', glyph: '燈', text: '體力回復 ×2｜血量上限 −30', mod: { regen: 1, hp: -30 } },
  { id: 'allin',  name: '孤注',   r: 'legend', kind: 'trade', glyph: '孤', text: '攻 +45%｜打倒小兵後不再回血（鐘守仍全滿），受到傷害 +15%', mod: { atk: 0.45, noHeal: 1, def: -0.15 } },
];
export const cardById = (id) => CARDS.find((c) => c.id === id);

// summed modifiers of a hand of card ids (atk / def / spd multiply per card; combo takes the max)
export function perksOf(ids) {
  const k = { atk: 1, def: 1, spd: 1, sta: 0, poise: 0, hp: 0, regen: 1, dodgeCost: 1 };
  for (const id of ids) {
    const c = cardById(id); if (!c) continue;
    for (const [m, v] of Object.entries(c.mod)) {
      if (m === 'atk' || m === 'spd') k[m] *= 1 + v;
      else if (m === 'def') k.def *= 1 - v;
      else if (m === 'regen') k.regen += v;
      else if (m === 'dodgeCost') k.dodgeCost *= 1 - v;
      else if (m === 'combo') k.combo = Math.max(k.combo || 0, v);
      else k[m] = (k[m] || 0) + v;
    }
  }
  return k;
}

// extra light-chain hits for 連環 / 四門 (they follow whatever the main hand's last light hit is)
const EXTRA = {
  run3: { name: '連環腿', kind: 'light', startup: 9, active: 4, recovery: 20, damage: 8, stamina: 10, hitstun: 18, push: 22, advance: 10, hitbox: { x: 8, y: -66, w: 104, h: 62 }, pose: 'sweep' },
  run4: { name: '崩拳', kind: 'light', startup: 10, active: 4, recovery: 26, damage: 9, stamina: 10, hitstun: 22, push: 30, advance: 14, knockdown: true, smear: true, hitbox: { x: 12, y: -136, w: 92, h: 60 }, pose: 'counter' },
};

// The run's fighter def: the outfit's def (src/equip.js playerDef) with the cards applied.
export function runDef(base, ids) {
  const k = perksOf(ids), d = { ...base, perks: k };
  d.hp = Math.max(40, base.hp + k.hp);
  d.atkMult = base.atkMult * k.atk;
  d.defMult = base.defMult * k.def;
  d.speed = base.speed * k.spd; d.backSpeed = base.backSpeed * k.spd;
  d.staminaMax = (base.staminaMax ?? 100) + k.sta;
  d.poiseMult = Math.max(0.5, base.poiseMult - k.poise / 100);
  d.regenMult = k.regen;
  d.dodge = { stamina: Math.round(18 * k.dodgeCost) };
  if (k.combo || k.dive) {
    const moves = { ...base.moves };
    if (k.combo) {
      let name = base.actions.light, guard = 0;
      while (moves[name].chain && guard++ < 6) name = moves[name].chain;
      moves[name] = { ...moves[name], chain: 'run3' };
      moves.run3 = k.combo >= 4 ? { ...EXTRA.run3, chain: 'run4' } : { ...EXTRA.run3, knockdown: true };
      if (k.combo >= 4) moves.run4 = EXTRA.run4;
    }
    if (k.dive) moves.dive = { ...moves.dive, damage: Math.round(moves.dive.damage * (1 + k.dive)) };
    d.moves = moves;
  }
  return d;
}

// draw `n` distinct cards not already held; weights by rarity (CONFIG.run.rarity / bossRarity)
export function drawCards(held, n, weights, rand = Math.random) {
  const pool = CARDS.filter((c) => !held.includes(c.id) && !(c.id === 'combo3' && held.includes('combo4')));
  const out = [];
  while (out.length < n && pool.length) {
    const tot = pool.reduce((a, c) => a + (weights[c.r] || 0), 0);
    let r = rand() * tot, i = 0;
    for (; i < pool.length - 1; i++) { r -= weights[pool[i].r] || 0; if (r <= 0) break; }
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}
