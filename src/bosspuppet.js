// 皮影 bosses, baked to plates for the game renderer (drawDoll in src/doll.js). Keyed by CONFIG.bosses.*.look.puppet.
//   gan 甘寧 · erlang / erlangYing / erlangDan 二郎真君's three stances                         (src/lampcast.js)
//   lu 魯智深 · yan 燕青 · qiong 瓊英 · zhang 張飛 · wukong 孫大聖, and his monkey tail       (src/lampcast2.js)
//   m_* the 連續闖關 小兵                                                                    (src/minions.js)
import { makePlate } from './pkit.js';
import { MINION_PUPPETS } from './minions.js';
import { erlang, ganning } from './lampcast.js';
import { luZhishen, yanQing, qiongYing, zhangFei, wukong, monkeyTail } from './lampcast2.js';

const BUILD = { lu: luZhishen, yan: yanQing, qiong: qiongYing, zhang: zhangFei, gan: ganning,
  erlang: erlang('dao'), erlangYing: erlang('ying'), erlangDan: erlang('dan'),
  wukong, ...MINION_PUPPETS };
export const PUPPET_KEYS = Object.keys(BUILD);

const TAIL = { bone: 'torso', def: monkeyTail(), at: [-7, 40], swing: 0.07, lie: 1.3 };

const cache = new Map();             // puppet @ resolution → plates
const sheets = new Map();            // def object @ resolution → its bakes (二郎's stances share most of theirs)
// tail: 孫大聖 in this puppet's shape (七十二變) — the same plates with his monkey tail hung behind them
// R = device px per world unit; S = the fighter's scale (CONFIG.bosses.*.scale — hitboxes are unchanged)
export function bossPlates(key, R, S, tail = false) {
  const k = key + (tail ? '+tail@' : '@') + R.toFixed(3) + 'x' + S;
  let out = cache.get(k);
  if (out) return out;
  const design = BUILD[key](S), rk = (R * S).toFixed(3);
  let defs = sheets.get(rk); if (!defs) sheets.set(rk, (defs = new Map()));
  out = (tail ? [TAIL, ...design.plates] : design.plates).map((p) => {
    const side = p.back ? 'b' : 'f'; let m = defs.get(p.def); if (!m) defs.set(p.def, (m = {}));
    if (!m[side]) m[side] = makePlate(p.def, R * S, !!p.back);
    return { ...p, img: m[side] };
  });
  out.design = design; out.key = key;
  cache.set(k, out);
  return out;
}
// keep only these puppets (called while a fight is being set up, so the plates of the last boss don't pile up)
export function trimBosses(keys, R) {
  const live = new Set(), tail = '@' + R.toFixed(3) + 'x';
  for (const [k, v] of cache) if (keys.includes(v.key) && k.includes(tail)) for (const p of v) live.add(p.img); else cache.delete(k);
  for (const [rk, defs] of sheets) { for (const [d, m] of defs) if (!live.has(m.f) && !live.has(m.b)) defs.delete(d); if (!defs.size) sheets.delete(rk); }
}
export const bossBytes = () => { let n = 0; const s = new Set(); for (const v of cache.values()) for (const p of v) s.add(p.img); for (const im of s) n += im.bytes; return n; };
export const bossDesign = (key, S) => BUILD[key](S);
