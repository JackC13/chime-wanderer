// 紙娃娃 equipment logic (no DOM): outfit validation, stat totals, the player's def, persistence.
// Numbers live in CONFIG.equipment; item looks live in src/doll.js.
import { CONFIG as C } from './config.js';

const E = C.equipment;
export const STAT_KEYS = ['atk', 'def', 'spd', 'sta', 'poise'];
export const STAT_NAMES = { atk: '攻', def: '防', spd: '速', sta: '架', poise: '韌' };
export const SLOT_KEYS = Object.keys(E.items);

export const itemStats = (slot, id) => E.items[slot]?.[id] || null;
export const isLocked = (slot, id) => !!itemStats(slot, id)?.locked;
// 朴刀 and other two-handed main-hand pieces: the 副手 slot is empty (and greyed out in the equip screen)
export const twoHanded = (o) => !!itemStats('main', o?.main)?.twoHanded;

// Unknown / locked / not-owned ids fall back to the slot's default, so an old save never breaks a fight.
// owns(slot, id): the progression check (src/progress.js); omitted → everything counts as owned.
export function normalizeOutfit(o, owns = null) {
  const out = { tints: {} };
  for (const s of SLOT_KEYS) {
    const id = o?.[s];
    out[s] = id && itemStats(s, id) && !isLocked(s, id) && (!owns || owns(s, id)) ? id : E.default[s];
  }
  if (twoHanded(out)) out.off = 'none';
  if (o?.tints && typeof o.tints === 'object') for (const s of SLOT_KEYS) if (typeof o.tints[s] === 'string' && /^#[0-9a-f]{6}$/i.test(o.tints[s])) out.tints[s] = o.tints[s];
  return out;
}

const clamp = (v, [lo, hi]) => Math.max(lo, Math.min(hi, v));
export function outfitStats(outfit) {
  const t = { ...E.base };
  for (const s of SLOT_KEYS) { const it = itemStats(s, outfit[s]); if (it) for (const k of STAT_KEYS) t[k] += it[k] || 0; }
  for (const k of STAT_KEYS) t[k] = clamp(t[k], E.clamp[k]);
  return t;
}
// stat change from swapping `slot` to `id` in this outfit
export function swapDelta(outfit, slot, id) {
  const a = outfitStats(outfit), b = outfitStats({ ...outfit, [slot]: id }), d = {};
  for (const k of STAT_KEYS) d[k] = b[k] - a[k];
  return d;
}

// The player's fighter def for an outfit: CONFIG.player + the stat multipliers Fighter / Game read.
export function playerDef(outfit) {
  const o = normalizeOutfit(outfit), st = outfitStats(o), P = C.player;
  const moveset = itemStats('main', o.main).moveset, MS = C.movesets[moveset];   // fist → undefined → CONFIG.player as-is
  const weapon = MS ? { style: MS.style, actions: MS.actions, counterMove: MS.counterMove, smearTip: MS.smearTip, moves: { dive: P.moves.dive, ...MS.moves } } : {};
  return {
    ...P, ...weapon,
    outfit: o, stats: st, moveset,
    speed: P.speed * st.spd / 100, backSpeed: P.backSpeed * st.spd / 100,
    staminaMax: st.sta,
    atkMult: st.atk / 100,
    defMult: 100 / st.def,
    poiseMult: 1 - st.poise / 100,
  };
}

export function loadOutfit(owns = null) {
  try {
    const raw = typeof localStorage !== 'undefined' && localStorage.getItem(E.storageKey);
    return normalizeOutfit(raw ? JSON.parse(raw) : E.default, owns);
  } catch { return normalizeOutfit(E.default, owns); }
}
export function saveOutfit(o) {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(E.storageKey, JSON.stringify(normalizeOutfit(o))); } catch { /* private mode: ignore */ }
}
