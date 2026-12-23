# 鳴鐘巡者 — 礪岩 MVP

Original 2D mobile-first fighting game. Concept: `../fighting-concept/CONCEPT.md`.

This slice: the player (平民巡者, a 紙娃娃 皮影 puppet fighting bare-handed in 礪岩流) runs all seven bells:
**① 花和尚・魯智深** (潮腳 — block the glow, punish whiffs) → short causeway transition →
**② 浪子・燕青** (霧港 — don't swing into his mist, dodge his riposte) → transition →
**③ 飛石・瓊英** (高塔 — guard/jump her thrown stones, dodge the bell ring, close the gap) → transition →
**④ 燕人・張翼德** (採石島 — read the tells, perfect-guard 崩岩, jump the 震地 after his roar) → transition →
**⑤ 錦帆・甘興霸** (風浪島 — the belt bells jingle before every 劫掠 chain: guard it and it costs *him* 氣; mash and he
rolls behind you or hops back for a bow volley; run his 氣 dry and he stops to 喘氣 — that's your opening) → transition →
**⑥ 清源・二郎真君** (懸橋島 — three stances, each an earlier bell's style with its own answer: 劈山式 gold = 礪岩, the third
eye lights before 劈山 → perfect-guard it, jump the 開山 wave; 化鷹式 blue, hawk wings = 霧步 → don't swing into the mist;
金彈式 red, slingshot + 哮天犬 = 鳴弦 → guard the pellets, jump the hound, close in. A switch shuts the eye, rings his new
colour, calls its name and leaves him open ~0.75 s; he picks the stance that answers your recent habit) → transition →
**⑦ 齊天・孫大聖** (主鐘塔, the great bell overhead — the final exam, three phases by HP: his own 金箍棒 (礪岩) and
筋斗雲 (霧步) styles; at 66 % 第二變 · 七十二變 — between his own styles he turns into an earlier bell-keeper (魯智深 /
燕青 / 瓊英 / 張飛 / 甘寧) and fights with their moves and tells, tail still showing; at 33 % 第三變 · 法天象地 adds the
signature **一棒擎天**: the staff grows up past the top of the screen for a second (red band on the floor), then
topples across the whole tower at shin height — jump it or roll through it, he stands 50 f after. Phase changes wrap him
in gold cloud and ring the great bell) → ending screen (七鐘齊鳴, 從頭再巡).
Whole game is one 皮影 style: leather puppets on backlit paper island screens, leather/paper HUD and screens.
The first four bosses are the classics-board picks (`styles/classics.html`), re-cut for the 燈影 look in `src/lampcast2.js` and baked for the
game by `src/bosspuppet.js`, keyed by `look.puppet`); their movesets, tells, hitboxes and numbers are the old
岩伯 / 羽 / 鳴 / 磐山 ones unchanged (code identifiers like `yanbo`, `BruteAI` keep the old names).
Shots: `docs/art/puppet-title.png`, `docs/art/puppet-boss1..4.png`, `docs/art/boss5-tell/volley/rest.png`, `docs/art/boss6-dao/ying/dan.png`, `docs/art/boss7-pillar/bian/ending.png`.
甘寧 is the bell-5 pick from the 5–7 board (`styles/bosses567.html`, puppet in `src/lampcast.js`), with his own `RaiderAI`
and the `gale` backdrop; 二郎 (bell 6) is that board's next pick, run by `StanceAI` (it hands each stance to the
Quarry / Mist / String AI on the stance's own moves) on the `bridge` backdrop; 齊天大聖 (bell 7) runs `MonkeyAI` (StanceAI + HP phases + borrowed bell-keeper stances)
on the `belltower` backdrop.
連續闖關 still runs the first four islands.
Losing a bell offers 再戰此鐘 (retry that boss only). Each fight: HP, stamina, 99 s timer.
Before every fight (from the title, between bells, on a retry) the **出戰裝備** screen lets you swap 6 slots
(主手 / 副手 / 上身 / 下身 / 鞋子 / 手套); gear changes 攻 / 防 / 速 / 架 / 韌 and is saved in localStorage.
Main hand 赤手 = 礪岩流 (above); **柴刀** swaps in the blade set (`CONFIG.movesets.blade`): 斜劈 → 迴旋砍 (light chain),
掄劈 (heavy, guard-break, no armor), 劈地 (special, ground crack, knockdown), 反劈 (auto counter on perfect guard).
**木棍** (`CONFIG.movesets.staff`, reach & control, lowest damage, longest boxes): 戳 → 橫掃 (light chain; the sweep
knocks the boss back to staff range), 劈棍 (heavy, guard-break), 撐地躍 (special: plant the staff and vault over the boss —
no push-apart while airborne, so it crosses up or escapes a corner; a hit after crossing over ignores guard, 越身),
挑棍 (perfect-guard counter that pops the boss up — a follow-up knocks it down). **朴刀** (`CONFIG.movesets.polearm`,
two-handed — 副手 is greyed out and forced to 空手 while it's equipped): 拖刀 → 迴身斬 (slow, wide light chain), 掄劈
(heavy: hyper armor from frame 2 to 24 eats two light hits, 34 stamina), 旋風斬 (special: 3 hits 10 f apart while
spinning 96 px forward, then 34 f wide open), 截刀 (counter). Both are held in both hands: the shaft is cocked at the
wrist (`weaponRot`) and `drawDoll` solves the back arm onto it every frame (`gripInto`), with the gripping forearm drawn
in front of the torso. Smear follows the real tip (`smearTip` 60 / 78). Pose board: `styles/weapons.html`
(`?w=staff|polearm|blade`, shots `docs/art/staff-board.png`, `docs/art/podao-board.png`); in game
`docs/art/staff-moves.png`, `docs/art/podao-moves.png` (portrait 390×844, mid-swing).

**Progression** (`src/progress.js`, numbers in `CONFIG.progress`): a new save owns only 赤手 + 粗布短衫 + 布褲 + 草鞋.
Gear is earned three ways at once —
**關主掉落** (first win over each boss: 魯智深 → 僧衣 + 鐵指虎, 燕青 → 快靴 + 短匕, 瓊英 → 皮護手 + 燈籠, 張飛 → 朴刀 + 皮甲 + 戰裙, 甘寧 → 錦帆衫 + 錦纏, 二郎 → 鵝黃袍 + 鱗甲裙, 大聖 → 金箍棒 (木棍 move set) + 步雲履;
revealed on the 勝 card after the fight), **鐘羽商店** (every fight pays 鐘羽 — win 30/40/50/60/70/80/100 by bell, +15 first clear,
loss 6 + 1 per 10% boss HP taken, +2 per perfect guard/dodge up to 10, +15 no-hit; the 出戰裝備 → 商店 tab sells
布鞋 50, 布纏 60, 綁腿褲 80, 竹盾 100, 木棍 120, 柴刀 160) and **挑戰** (3 per bell, e.g. 5 perfect guards vs 魯智深, no-hit wins,
time limits, 赤手空拳; rewards 鐘羽 or 鏢師背心; list with progress in 出戰裝備 → 挑戰). Pieces you don't own show as
shadow silhouettes with how to get them. Saved in localStorage (`chime-wanderer.progress`, `v` version field);
出戰裝備 → 設定 → 重置進度 (tap twice) starts over.
**Phone landscape layout**: the canvas screens (title, pause, loss, travel, ending) are laid out in a 720 × 405 UI box
(`CONFIG.ui`) fitted inside the safe area (notch / home bar via `env(safe-area-inset-*)`), so text stays ≥ 13 CSS px and
buttons ≥ 44 px even at 667 × 375. The 出戰裝備 overlay is two columns in landscape (puppet + stats left; tabs, a
scrolling list and 出戰 right); the 勝 card fits 2 drops + 5 鐘羽 lines without scrolling and puts 挑戰達成 on a second
page. `?inset=t,r,b,l` fakes safe-area insets for desktop testing. Shots: `docs/art/landscape-*.png`
(844×390 + insets, 932×430 + insets, 667×375, 390×844). Shots: `docs/art/shop.png`, `docs/art/drop.png`, `docs/art/challenges.png`.

**Phone portrait = handheld layout** (`src/deck.js`, `CONFIG.deck`): no rotate prompt. Held upright, the fight plays in a
width-fit screen at the top (up to 1.15× as tall as wide; 374×430 on a 390×844 phone), seen through a **fight camera**
(`src/camera.js`, `CONFIG.deck.cam`; drawing only; 設定 → 鏡頭 or the pause screen, `PREFS.cam`): **平穩** (default: a window
570 units wide that stays put until somebody reaches its edge, then one eased move), **固定** (one zoom with both corners, never
moves) or **動態** (follows the distance, 416 units wide up close). Both fighters always in frame, held still during 一棒擎天; numbers in `docs/cam-report.md`. The rest of the phone is a crafted control deck: a status band (震動 / 暫停 pills, a big 氣 stamina bar +
連擊 count, the stage hint strip) over a controls tray — fixed 8-way cross pad on the left (whole left half drives it,
dead zone, diagonals), 輕 / 重 / 防 / 閃 diamond + 震 on the right, all ≥ 56 px, multi-touch (hold 防 while walking).
The deck's look is **燈影** (`src/lantern.js`, art treatment A: dark lantern paper, unlit until pressed; also draws the fight HUD,
the landscape buttons and the vermilion warning sunbursts). It is the only one: 戲台, 銅鐘 and 紙燈 were removed, and a save that
names one just gets 燈影. Presses light up from behind with a 320 ms lamp bloom + optional
`navigator.vibrate`. Body, pad and every button's up / pressed sprite are baked per layout (≈ 9 ms once); the live deck
draws in ≈ 0.05–0.1 ms a frame (`window.__renderer.deckPerf`). Title, causeway and ending go full-screen in portrait
(400-wide UI box); pause / loss menus dim the whole phone; turning the phone mid-fight holds 0.6 s then carries on.
設定 also has 震動回饋 and 左手模式 (`src/prefs.js`, `chime-wanderer.prefs.v1`). `?fight` skips straight into the first
fight; Landscape keeps the floating stick overlay. Shots: `docs/art/portrait-fight-*.png`.

**連續闖關** (roguelike run, title → 連續闖關): the four islands back to back — on each island two 小兵 (drawn
from its pool of three, so runs differ) then its 鐘守 → 12 fights on one HP bar (25 % back after a 小兵, full after a
鐘守). Every win offers **1 of 3 cut-paper cards** (31 in `src/cards.js`: 白紙 / 朱砂 / 金箔 tiers — plain 攻防速架韌 buffs,
move modifiers like 借力 perfect guard heals, 震岳 heavy hits send a 震地 wave, 殘影 roll after-image strike, 連環 / 四門
3rd / 4th light hit, and ⚖ trade-offs like 醉打 攻 +35 % | 受傷 +20 %); before each 鐘守 a rest stop (歇腳 +40 % HP or
再抽一張). Your equipped 紙娃娃 gear comes along; later islands scale enemy HP / damage (`CONFIG.run.scale`). Losing
(or 放棄闖關 in the pause menu, which also lists your cards) ends the run: the result card shows how far you got and pays
鐘羽 by progress (6 / 小兵, 25 / 鐘守, +50 full clear); the best run is kept in the save (`run` field, still save v1).
小兵 (`CONFIG.minions`, puppets in `src/minions.js`, one parametric recipe on the boss kit): 潮腳 潑皮 / 嘍囉 / 莊客 ·
霧港 衙役 / 更夫 / 艄公 · 高塔 彈弓手 / 槍兵 / 女兵 · 採石島 石工 / 黃巾力士 / 曹兵. `?rogue` jumps straight into a run.
Shots: `docs/art/run-title.png`, `run-fight.png`, `run-pick.png`, `run-end.png`.

Pure Canvas 2D, ES modules, no build step, no external assets (figures, stage and
SFX are all code; audio is WebAudio synth; fonts are system fonts).

## Run

```sh
python3 -m http.server 8765 --bind 0.0.0.0     # then open http://localhost:8765/
node tools/sim.js                              # headless: every boss × reader/masher/turtle bots + flow check
node tools/sim.js 2 masher 20                  # one matchup, 20 seeded fights
OUTFIT=chop node tools/sim.js 4 masher 50      # same, wearing a CONFIG.equipment.presets outfit
node tools/sim.js weapons 100                  # per-weapon table: 赤手 / 柴刀 / 木棍 / 朴刀 × boss × reader / masher
node tools/sim.js progression                  # fresh-save campaign (reader, starting gear), 鐘羽 economy, masher rates
node tools/sim.js run 100                      # 連續闖關: whole runs, random card picks (reader / human / masher): clear % per island
tools/deploy-pages.sh                          # publish a snapshot to https://jackc13.github.io/chime-wanderer/ (gh-pages, one noreply commit)
```

URL flags: `?stage=2` … `?stage=4` start the run at that boss, `?touch=1` force touch controls (mouse works as a finger), `?keys` force
keyboard layout, `?unlockall=1` own every piece for testing (save untouched), `?show=1` the livelier look and sound, bell 1 only (`src/show/`, a sample: docs/juice-report.md), `?debug` draw hit/hurt boxes, `?perf` draw-time meter (avg / max ms per frame, also `window.__perf`). `window.__game` is exposed for console tuning.

## Controls

| Action | Keyboard | Touch (landscape) — portrait deck uses the same labels |
|---|---|---|
| Move / jump / crouch | A D / W / S (or arrows) | floating stick, left side (push up = jump, down = crouch); portrait: D-pad |
| 礪拳 light (press again → 二連) · 柴刀 斜劈→迴旋砍 · 木棍 戳→橫掃 · 朴刀 拖刀→迴身斬 | J | 輕 |
| 崩岩 heavy (hyper armor, guard-break) · 掄劈 · 劈棍 · 掄劈 (朴刀, armor) | K | 重 |
| 震地 special (ground shockwave, knockdown, misses airborne) · 劈地 · 撐地躍 · 旋風斬 | U | 震 |
| 落岩 air attack (bell 4 only — taught there) | J while airborne | 輕 while airborne |
| Dodge roll (i-frames; neutral = backwards) | L / Space | 閃 |
| Guard (hold) — press just before a hit = perfect guard → auto 回砸 | I / Shift | 防 |
| Pause | Esc | ❚❚ top-right (portrait: ❚❚ 暫停 pill under the screen) |
| Equip screen | Q/E tab, ↑↓ slot, ←→ item, R random, Enter 出戰, Esc title | tap tab / slot / item, 出戰 |
| Shop tab | ←→ pick, B buy | tap to try on, 購買 |
| 勝 / 敗 card | Enter | 繼續 |

Deviation from CONCEPT §4.1: heavy has its own **重** button instead of "swipe up on A",
so a tap on A can fire on touch-down with no delay.

## Code map

- `src/config.js` — **every tunable number** (frame data, hitstop, shake, stamina, touch layout, `CONFIG.bosses.*`)
- `src/stages.js` — the bell run in order: boss, backdrop, tutorial/win/lose text, ending text. **Add bosses 5–7 here**
  (+ numbers in `CONFIG.bosses`, an AI class in `ai.js`, a painter in `backdrops.js`)
- `src/backdrops.js`, `src/scenery.js` — the seven island stages and the dyed-paper scenery kit they are cut with (`docs/s5-report.md`)
- `src/main.js` — canvas sizing, fixed 60 Hz accumulator loop, render interpolation
- `src/game.js` — scenes, step, hit/guard/perfect-guard/armor/KO resolution, projectiles (`shots`) and 繫鈴 bells
- `src/fighter.js` — shared fighter state machine (player and boss obey the same rules)
- `src/ai.js` — per-boss AI (`BruteAI` 岩伯, `MistAI` 羽, `StringAI` 鳴, `QuarryAI` 磐山) on a shared decision clock + that fight's hints
- `src/poses.js` / `src/render.js` — key poses + 2-bone IK legs, stage, HUD, touch UI
- `src/joints.js` — allocation-free joint solve (pose → joint positions) shared by every puppet
- `src/cel.js` — art style C 平塗卡通: allocation-free joint solve + flat cel figure renderer (bold ink outline per
  body group, one base + one hard shadow tone per material) and the costume part sets. A fighter uses it when
  its `look.cel` names a set (`ganpa` 岩伯; `hero` is the old 巡者, now replaced by the puppet via `look.doll`);
  bosses now draw as 皮影 puppets (`look.puppet`); the cel / `drawFigure` paths remain as fallbacks only.
- `styles/old/backdrops.js` — the previous stages, kept only for the pixel style board (`styles/pixel.js`).
- `src/pkit.js`, `src/cuts.js` — the 燈影 plate baker (dyed translucent hide, openings the lamp shines through, dark edge) and
  the shared cut patterns and limbs. `src/lampcast.js` — 二郎真君 ×3 and 甘寧; `src/lampcast2.js` — 魯智深, 燕青, 瓊英, 張飛, 孫大聖.
  Look, sizes and numbers: `docs/p1-report.md`, `docs/p2-report.md`. Sheets: every pose `tools/puppet-check.mjs`, the whole cast
  `tools/cast-sheet.mjs`, every warning `tools/warn-sheet.mjs`. The old cut lives on only in `styles/old/`, for the style boards
- `src/props.js` — baked bells, stones, pellets, arrows, hound, clouds, mist, hit and guard papers
- `src/doll.js` — the player's 紙娃娃 皮影 puppet: item table (slot, id, name, tint, plate draw fns riding skeleton
  bones) + `drawDoll`. Plates are baked once per outfit × resolution by `src/pkit.js` (procedural leather kit)
- `src/equip.js` — outfit → stats → player def (`CONFIG.equipment`: item stat deltas, clamps, presets), localStorage
- `src/equipui.js` — 出戰裝備 DOM overlay (portrait + landscape), shown while `game.scene === 'equip'`; tabs 裝備 / 商店 / 挑戰 / 設定
- `src/progress.js` — owned gear, 鐘羽, challenges, bells cleared (localStorage, versioned); `record()` pays out one fight
- `src/run.js` / `src/cards.js` / `src/runui.js` — 連續闖關: route + HP carry + rest stop + 鐘羽 / the card pool and its
  stat / move effects (`runDef`, hooks in `game.js`) / the card-pick and run-end DOM overlay (`#run`)
- `src/minions.js` — the twelve 小兵 皮影 puppets (`look.puppet = 'm_*'`, baked by `src/bosspuppet.js`)
- `src/rewardui.js` — 勝 / 敗 card after every fight (`game.scene === 'reward'`): 鐘羽 tally, drop reveal, challenges done
- `src/screens.js` — the canvas screens in the 燈影 look: title (bell row, 鳴鐘, 連續闖關 / 操作說明 / 設定), intro, KO / 時間到, pause, travel, ending + 戰績 page
- `src/skin.js` — what canvas and DOM screens share: colours, cut-edge plates and signboards, bell-row bells, text wrapping; `installSkin()` hands the same edges to `src/ui.css`
- `src/ui.css` — every DOM screen; `src/helpui.js` — the 操作說明 page (`game.helpOpen`), with the deck's own buttons as pictures
- `src/uikit.js` — item thumbnails / locked silhouettes, the lit paper behind the equip puppet, the 鐘羽 icon
- `src/deck.js` — portrait control deck: geometry, baked body (look: 燈影, `lantern.js`) + sprites, live layer
- `src/lantern.js`, `src/lampkit.js` — 燈影 look: deck D, HUD, warning sunbursts; textures, knife-cut characters, cut patterns
- `src/camera.js` — portrait fight cameras (`tools/camera-audit.mjs` checks nobody leaves the frame, `tools/camera-measure.mjs` how much each one moves)
- `src/prefs.js` — 震動回饋 / 左手模式 / 操作台樣式 preferences (localStorage) and the `buzz()` haptic pulse
- `src/fx.js`, `src/audio.js` — hit feel effects and synth SFX

## Boss ② 霧中燈夫・羽 (CONCEPT §7.1②)

- **霧構** — mist pools at her feet and her lantern turns pale blue. Any attack you *start* while it's up
  is back-stepped (i-frames, same dodge rules as yours). This is the concept's "40% dodge" made readable:
  the AI keeps the stance up roughly that share of the time, and it's a pre-committed stance, not input reading.
- **回身刺** — first actionable frame after every back-step (≤ 8 f): pole lunge, 9 dmg, startup 10 (+8 tell,
  18 f glow). **Guard-breaks** (+14 stamina on block) → the lesson is to *dodge* it; a dodge timed into the hit
  is a 完美閃避 (bullet time, +30% next hit) and she's left in 30 f recovery.
- **燈桿突刺** — her neutral poke: same lunge, 12 + 10 = 22 f warning (§8.3), 26 f recovery.
- **Weaknesses** — two back-steps within 2 s empty her stamina → 喘息 (48 f, +25% damage taken, no riposte).
  Pinned within 80 px of a wall she can't back-step (mist disappears); unpressured she may slip past you.
- Telegraph chime is higher than 岩伯's bell. 120 HP, speed 3.4.

## Boss ③ 鈴弦少女・鳴 (CONCEPT §7.1③)

Tests a third skill: **handling ranged pressure and closing distance** (bosses 1–2 were guard and dodge).

- **輕弦** — single bolt from her short bow; bow hand glows 22 f (12 tell + 10 startup, §8.3 row 3) with a
  plucked-string cue (not a bell, so it sounds different from 岩伯 / 羽). 5 dmg, flies 12 px/f at chest height:
  crouching doesn't dodge it, **guard / jump / roll** do. A guard pressed just before impact = **彈開**
  (no chip, +stamina, no 回砸 since she's out of reach). 崩岩 armor eats a bolt.
- **連弦** — same 22 f glow, then 3 bolts 14 f apart, 4 dmg each. She's planted and can't turn: a hit on her
  **back** while she's mid-shot does ×1.5 (roll through her with a forward dodge).
- **繫鈴** — lobs a small bell at your spot; it lands with a dashed ring that fills for 72 f (1.2 s), then rings:
  standing inside (and not high in a jump) → **減速** −30% walk/jump speed for 120 f (2 s). No damage.
- **後跳** — get within 150 px and ~20 f later she hops ~130 px back, then has **20 f landing recovery** (chase
  and hit). She needs 150 px of room: pinned to a wall she can't hop, only sometimes rolls past you when you
  aren't attacking. Up close she'd rather hop than shoot (point-blank shot chance 35%).
- Shoots at most every 90 f (1.5 s). After you block 3 bolts in a row she favours 繫鈴 to stop you turtling.
  130 HP, speed 3.0, reaction 28 f, 25% guard.

## Boss ④ 礦脈師・磐山 (CONCEPT §7.1④ — the first real gate, last bell of this cut)

Full 礪岩. Tests **reading the tell + perfect guard**, and re-tests bells 1–3 (block the glow / punish whiffs,
don't swing into armor, jump a ground "projectile"). 180 HP, speed 2.8, scale 1.25, §8.3 row 4: reaction 24 f,
35% guard. No phases (the concept gives him none).

- **崩岩** — the ore crystal on his brow flashes white for the full 20 f startup (low gong cue). 16 dmg (concept 20, tuned down), armor
  frames 4–20 (eats one light hit — jab or 落岩), **guard-break** (+20 stamina on a normal block).
  **Perfect-guard it** → 回砸 fires and he's **破綻 (broken)**: stunned 30 f *after* 回砸 lands, your hits don't
  shorten it and barely push him, so 回砸 → 礪拳 → 二連 all land. 30 f recovery on a whiff.
- **震地** — red **!** + red ground ring for 24 f (8 tell + 16 startup, §6.5 unblockable rule), alarm cue, then a rock
  wave runs along the floor (8 px/f, ~380 px, 10 dmg, knockdown). **Can't be guarded**; jump it (clear from
  ~33 to ~4 f before it reaches you) or roll through it. 36 f recovery. Used from mid range (150–360 px), never
  on a knocked-down / getting-up player.
- **礦拳 二連** — 20 f hand glow (stone-knock cue) then a 2nd hit with its own 20 f re-glow; 28 f whiff recovery on hit 2.
- **落岩** (new player move, bell 4 only) — J / 輕 in the air (≥36 px up): falling strike, 9 dmg, 10 f landing lag.
  The concept's "jump over 震地 → air attack" reward; gated to this stage so bells 1–3 are byte-for-byte unchanged.
- AI pattern rules (§8.2, no input reading): you blocked 3 in a row → 崩岩 ×2.5; you started 4+ attacks in 3 s →
  崩岩 ×2 (armor); you sit guarding at mid range → 震地 more often. Stamina < 25 → guards / backs off.

Ending: after bell 7 the **七鐘齊鳴** screen rings each bell of the run in turn with per-bell time / combo /
perfect counts, then the epilogue and run totals (bells skipped via `?stage=N` stay dark).
