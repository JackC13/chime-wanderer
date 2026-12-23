// All tunable numbers live here. Frame counts are logic frames at 60 Hz.
// Values come from CONCEPT.md as starting guesses — tune by playtesting.
//
// Units: the concept uses "units"; 1 unit = 60 px. Because logic runs at
// 60 Hz, a speed of N units/second is also N px/frame.

const U = 60;

export const CONFIG = {
  unit: U,
  view: { w: 960, h: 540 },               // logical design size (world is drawn in this box)
  // non-fight canvas screens (title, pause, loss, travel, ending) are laid out in this box inside the safe area;
  // it is scaled to fit, so on a 667×375 phone 1 unit ≈ 0.9 CSS px and 15-unit text stays ≥ 13 px
  ui: { w: 720, h: 405, portrait: { w: 400, h: 640 } },   // portrait phones: the same screens in a 400-wide box
  // portrait phones: the fight plays in a 16:9 screen at the top, the bottom is the control deck (src/deck.js)
  deck: {
    bezel: 8,                              // CSS px of frame around the screen
    zoom: 1.25,                            // letters over the fight (開始！ / KO) are laid out in a 960 / zoom wide box
    // portrait camera (src/camera.js): drawing only, it never touches the fight itself
    cam: {
      near: 416, headroom: 330,            // closest view: this many units wide, and at least this many above the floor (a full jump)
      margin: 72,                          // the view may run this far past the 960 stage on each side (widest view = 960 + 2 × margin)
      room: 12,                            // spare units outside whatever each puppet covers (see REACH in src/camera.js)
      out: 9, in: 1.5, pan: 7,             // ease rates per second: zoom out fast, zoom in slowly
      band: 1.12, hold: 0.45,              // zoom in only when there is 12 % to gain for 0.45 s (a dash or a jump never pumps it)
      // The values above are 設定 → 鏡頭 → 動態. 平穩 (the default) and 固定 (src/camera.js) use these:
      calm: {
        near: 570, spare: 1.2,             // closest view (units wide); a move that has to widen goes 20 % further, so one move is enough
        body: [56, 66], room: 10,          // what each fighter always claims behind / in front, swing or no swing, plus spare units at the edge
        look: 0.1, walk: 300,             // a rush faster than walk (units/s) claims this many seconds of its extra speed ahead of it, so the view starts early
        band: 1.3, hold: 4,                // lean in only when 30 % would have been spare for 4 s without a break
        out: 0.42, in: 1.1, pan: 0.55,     // ease times, seconds (critically damped: no overshoot)
      },
      fixed: 1056,                         // 固定: this many units wide, always (both corners, a fallen fighter included)
      shake: 0.4,                          // 平穩 / 固定: this much of the hit shake, and no punch-in
    },
    maxAspect: 1.15,                       // screen height ≤ width × this (was 0.8 → ~90 px of empty deck on tall phones)
    statusH: 104, ctrlH: 240,              // deck needs (× size unit): status band, controls tray; the rest → screen height
    unit: 390,                             // control sizes scale with min(1.15, screen width / unit)
    cell: 50,                              // D-pad arm width (CSS px at unit width); the whole pad is 3 cells
    dead: 0.16,                            // D-pad dead zone (fraction of the pad radius)
    btnR: 31,                              // action button radius (≥ 28 → ≥ 56 px across)
    spread: 58,                            // diamond: centre → button centre
    hitScale: 1.25,
    rotateFreeze: 0.6,                     // seconds the fight holds still after the phone is turned
  },
  arena: { left: 40, right: 920, groundY: 456 },
  round: { seconds: 99, introFrames: 110, resultDelaySec: 2.2, travelSec: 4.2 },

  inputBuffer: 6,                          // frames a press stays buffered

  physics: {
    gravity: 0.85,
    jumpVel: 15.5,                         // initial upward speed (px/frame)
    jumpCarry: 3.0,                        // horizontal speed when jumping with a direction
    kbFriction: 0.8,                       // knockback slide decay per frame
    landFrames: 4,                         // landing lag
  },

  stamina: {
    max: 100,
    regenDelay: 36,                        // frames after spending before regen starts
    regenPerSec: 22,
    exhaustFrames: 48,                     // "喘息" when guard-drained to 0
    exhaustDamageMult: 1.25,
  },

  block: {
    damageMult: 0.3,                       // chip damage (−70%)
    staminaMult: 0.8,                      // stamina cost = damage × this
    heavyStaminaMult: 1.2,                 // … or × this for heavy moves
    perfectWindow: 8,                      // frames after pressing guard that count as perfect
    perfectRelock: 12,                     // guard must be released this long before a new perfect window
    attackerExtraStun: 14,                 // extra recovery for an attacker who got perfect-blocked
    blockstunMult: 0.7,                    // blockstun = move hitstun × this
    pushMult: 0.8,
  },

  dodge: {
    frames: 24,
    invulnFrom: 3, invulnTo: 14, shotGrace: 8,   // shots pass through the whole roll + shotGrace frames after it
    stamina: 18,
    distance: 1.8 * U,
    perfectLookback: 10,                   // hit arrived ≤ this many frames into the i-frames → perfect dodge
    bulletScale: 0.35, bulletSec: 0.5,
    perfectDamageBonus: 0.3,
  },

  hitstun: { knockdown: 40, getup: 20, getupInvuln: 8 },
  combo: { decay: 0.12, minMult: 0.5, showFrom: 3 },

  // ---- hit feel ----
  hitstop: { light: 3, heavy: 7, block: 4, perfect: 10, ko: 18, armor: 3 },
  slowmo: { perfectBlock: [0.6, 0.3], ko: [0.25, 0.8] },              // [timeScale, real seconds]
  shake: {                                                             // [amplitude px, frames, zoom]
    light: [2, 4, 0], heavy: [6, 8, 0], launch: [10, 14, 0],
    block: [2, 4, 0], perfect: [3, 6, 0.03], ko: [12, 24, 0.08],
  },
  flash: { light: 2, heavy: 3 },
  fx: {
    maxParticles: 30,
    sparkLight: [4, 6], sparkHeavy: [6, 10],                           // [count, life frames]
    numberFrames: 42, numberRise: 40,
    numberSize: { light: 18, heavy: 28, counter: 34 },
    perfectScreenFlash: 0.04,
    ringRadius: 40, ringFrames: 8,
  },

  touch: {
    stickRadius: 60,
    deadZone: 0.12,
    axisThreshold: 0.35,                   // |x| beyond this = walk
    vertThreshold: 0.55,                   // |y| beyond this = jump / crouch
    hitScale: 1.2,                         // button hit area vs drawn radius
    stickZone: 0.42,                       // left fraction of screen that spawns the floating stick
    // thumb direction → D-pad / stick (src/input.js thumbDir), by angle from horizontal. A walking thumb drifts
    // up and down, so "up" (= jump) needs a clearly upward thumb: ≥ upDeg from a fresh touch, upDeg + upHyst
    // while already walking, and once up it holds until the thumb drops below upDeg − upHyst.
    upDeg: 42, upHyst: 10,                 // 42° from neutral (45° corner = forward jump), 52° while walking
    downDeg: 40,                           // crouch: ≥ 40° below horizontal (walking never crouches by accident)
    sideDeg: 66,                           // walk while within 66° of horizontal (steep diagonals still move)
    upSure: 64, upHold: 6,                 // walking → a diagonal below 64° must stay up 6 frames (0.1 s) to jump; wobble doesn't
  },

  // ---- player: 平民巡者, 礪岩流 (drawn as the 紙娃娃 皮影 puppet, src/doll.js; stats from the outfit, src/equip.js) ----
  player: {
    name: '巡者', style: '礪岩流',
    hp: 100, speed: 3.2, backSpeed: 2.6, scale: 1,
    hurt: { w: 44, h: 134, crouchH: 86 },
    perfectBlockStamina: 18,               // 12 base + 6 礪岩 passive
    counterMove: 'counter',                // 磐立: perfect block auto-triggers 回砸
    actions: { light: 'jab1', heavy: 'heavy', special: 'special' },
    look: { doll: true, body: '#2b9aa0', dark: '#1d6f78', outline: '#10313a', head: '#f1d3b0', fist: '#cbbfa6', accent: '#f2c14e', limb: 7, torso: 10 },
    moves: {
      jab1: {
        name: '礪拳', kind: 'light', startup: 7, active: 3, recovery: 12,
        damage: 6, stamina: 8, hitstun: 12, push: 9, chain: 'jab2',
        hitbox: { x: 16, y: -116, w: 66, h: 30 }, pose: 'jab',
      },
      jab2: {
        name: '礪拳·二連', kind: 'light', startup: 8, active: 3, recovery: 14,
        damage: 7, stamina: 8, hitstun: 12, push: 0.4 * U, advance: 8,
        hitbox: { x: 16, y: -116, w: 70, h: 30 }, pose: 'jab2',
      },
      heavy: {
        name: '崩岩', kind: 'heavy', startup: 20, active: 5, recovery: 26,
        damage: 20, stamina: 24, hitstun: 22, push: 26, advance: 14,
        guardBreak: 20, armor: { from: 6, to: 16, hits: 1 }, smear: true,
        hitbox: { x: 14, y: -128, w: 84, h: 118 }, pose: 'heavy',
      },
      special: {
        name: '震地', kind: 'heavy', startup: 16, active: 4, recovery: 30,
        damage: 12, stamina: 20, hitstun: 22, push: 20, knockdown: true,
        groundOnly: true, shockwave: true,
        hitbox: { x: 10, y: -30, w: 175, h: 30 }, pose: 'special',
      },
      counter: {
        name: '回砸', kind: 'heavy', startup: 5, active: 4, recovery: 16,
        damage: 10, stamina: 0, hitstun: 22, push: 24, counter: true, smear: true,
        hitbox: { x: 10, y: -130, w: 92, h: 110 }, pose: 'counter',
      },
      // 落岩: air attack — press light while airborne (stage flag `airAttack`, bell 4 only, so bells 1–3 play
      // exactly as before). Stays active until landing, then `landLag` frames of landing recovery.
      dive: {
        name: '落岩', kind: 'light', air: true, startup: 5, active: 60, recovery: 0,
        damage: 9, stamina: 8, hitstun: 18, push: 12, landLag: 10, minHeight: 36,
        hitbox: { x: 0, y: -78, w: 74, h: 82 }, pose: 'dive',
      },
    },
  },

  // ---- 紙娃娃 equipment (平民巡者). Item looks live in src/doll.js; every number lives here. ----
  // Stats are points. Base: 攻 100 / 防 100 / 速 100 / 架 100 / 韌 0. Each item adds small deltas, and
  // src/equip.js turns the totals into the player's def:
  //   攻 atk   damage dealt      × 攻/100
  //   防 def   damage taken      × 100/防           (hits and guard chip)
  //   速 spd   walk / back speed × 速/100
  //   架 sta   stamina max       = 架               (regen speed unchanged)
  //   韌 poise hitstun + knockback taken × (1 − 韌/100)   (not knockdowns)
  // The default outfit is all zeros, so it plays exactly like the old 巡者 (tools/sim.js unchanged).
  equipment: {
    storageKey: 'chime-wanderer.outfit.v1',
    base: { atk: 100, def: 100, spd: 100, sta: 100, poise: 0 },
    clamp: { atk: [80, 130], def: [80, 140], spd: [80, 125], sta: [70, 140], poise: [-15, 25] },
    default: { main: 'fist', off: 'none', body: 'hemp', lower: 'cloth', shoes: 'straw', gloves: 'none' },
    items: {
      main: {
        fist:  { moveset: 'fist' },                                   // 礪岩流: the existing moves
        chop:  { moveset: 'blade' },                                  // 柴刀: CONFIG.movesets.blade
        stick: { moveset: 'staff' },                                  // 木棍: CONFIG.movesets.staff (鐘羽商店)
        podao: { moveset: 'polearm', twoHanded: true },               // 朴刀: CONFIG.movesets.polearm (張飛首勝); two hands → 副手 off
        jingu: { moveset: 'staff', atk: 6, spd: 2 },                  // 金箍棒 (大聖首勝): the 木棍 move set, iron-heavy
      },
      off: {
        none:    {},
        shield:  { def: 5, spd: -4 },                                 // 竹盾
        dagger:  { atk: 5, def: -3 },                                 // 短匕
        lantern: { sta: 8, atk: -2 },                                 // 燈籠
      },
      body: {
        hemp:    {},                                                  // 粗布短衫
        leather: { def: 7, spd: -6, sta: -4 },                       // 皮甲
        escort:  { atk: 4, sta: 6, def: -2 },                         // 鏢師背心
        monk:    { sta: 12, poise: 4, atk: -4 },                      // 僧衣
        brocade: { sta: 10, spd: 3, def: -3 },                        // 錦帆衫 (甘寧首勝): more 氣
        ehuang:  { def: 4, sta: 4, poise: 3, spd: -2 },                // 鵝黃袍 (二郎首勝): a bit of everything
      },
      lower: {
        cloth:   {},                                                  // 布褲
        wrapped: { spd: 4, sta: 4, def: -3 },                         // 綁腿褲
        skirt:   { def: 3, poise: 4, spd: -4 },                       // 戰裙
        greave:  { def: 4, poise: 2, spd: 1 },                        // 鱗甲裙 (二郎首勝): scale-plate tassets
      },
      shoes: {
        straw:   {},                                                  // 草鞋
        cloth:   { spd: 4, def: -1 },                                 // 布鞋
        boots:   { spd: 6, poise: -4 },                               // 快靴
        yunlu:   { spd: 7, sta: 4, def: -2 },                         // 步雲履 (大聖首勝)
      },
      gloves: {
        none:    {},
        wrap:    { atk: 3, sta: -2 },                                 // 布纏
        leather: { atk: 2, def: 2, spd: -2 },                         // 皮護手
        iron:    { atk: 9, spd: -3, sta: -6 },                        // 鐵指虎
        sail:    { atk: 3, sta: 4, spd: 1 },                          // 錦纏 (甘寧首勝): brocade hand wraps
      },
    },
    // tools/sim.js compares these against the default outfit
    presets: {
      heavy: { main: 'fist', off: 'shield', body: 'leather', lower: 'skirt', shoes: 'straw', gloves: 'leather' },
      fast:  { main: 'fist', off: 'dagger', body: 'hemp', lower: 'wrapped', shoes: 'boots', gloves: 'wrap' },
      chop:  { main: 'chop', off: 'none', body: 'hemp', lower: 'cloth', shoes: 'straw', gloves: 'none' },   // 柴刀 move set, default clothes
      stick: { main: 'stick', off: 'none', body: 'hemp', lower: 'cloth', shoes: 'straw', gloves: 'none' },  // 木棍 move set
      podao: { main: 'podao', off: 'none', body: 'hemp', lower: 'cloth', shoes: 'straw', gloves: 'none' },  // 朴刀 move set
    },
  },

  // ---- progression: how gear is earned (src/progress.js). Three sources, all at once:
  //   drops      first win over a bell's boss → its themed pieces (shown on the 勝 screen)
  //   shop       鐘羽 (bell feathers) from every fight buy the basic pieces (出戰裝備 → 商店)
  //   challenges per-bell feats → 鐘羽 or a rarer piece (出戰裝備 → 挑戰)
  // Stage ids: chaojiao ① 魯智深, wugang ② 燕青, gaota ③ 瓊英, caishi ④ 張飛, fenglang ⑤ 甘寧, xuanqiao ⑥ 二郎, zhonglou ⑦ 大聖 (src/stages.js).
  // Target: a normal first run (a loss or so per bell, a few perfect guards) earns ≈ 190–240 鐘羽 before
  // bell ④ → 2–3 shop pieces (50 + 60 + 80 = 190). `node tools/sim.js` prints the reader bot's campaign as a check.
  progress: {
    storageKey: 'chime-wanderer.progress',
    version: 1,
    // a new save owns only these (everything else is earned)
    start: { main: ['fist'], off: ['none'], body: ['hemp'], lower: ['cloth'], shoes: ['straw'], gloves: ['none'] },
    pay: {
      win: { chaojiao: 30, wugang: 40, gaota: 50, caishi: 60, fenglang: 70, xuanqiao: 80, zhonglou: 100 },   // per win, every time
      firstClear: 15,                      // extra on the first win over that bell
      loss: 6,                             // per loss…
      lossPerTenth: 1,                     // …+1 per 10% of the boss's HP you took off
      perfect: 2,                          // per perfect guard / 彈開 / perfect dodge…
      perfectCap: 10,                      // …up to this much per fight
      noHit: 15,                           // won without taking a single hit (chip on guard is fine)
    },
    drops: {
      chaojiao: [['body', 'monk'], ['gloves', 'iron']],          // 魯智深 → 僧衣 + 鐵指虎
      wugang:   [['shoes', 'boots'], ['off', 'dagger']],          // 燕青 → 快靴 + 短匕
      gaota:    [['gloves', 'leather'], ['off', 'lantern']],      // 瓊英 → 皮護手 + 燈籠
      caishi:   [['main', 'podao'], ['body', 'leather'], ['lower', 'skirt']],   // 張飛 → 朴刀 + 皮甲 + 戰裙
      fenglang: [['body', 'brocade'], ['gloves', 'sail']],        // 甘寧 → 錦帆衫 + 錦纏
      xuanqiao: [['body', 'ehuang'], ['lower', 'greave']],        // 二郎 → 鵝黃袍 + 鱗甲裙
      zhonglou: [['main', 'jingu'], ['shoes', 'yunlu']],          // 大聖 → 金箍棒 + 步雲履
    },
    shop: [
      { slot: 'shoes', id: 'cloth', price: 50 },                  // 布鞋
      { slot: 'gloves', id: 'wrap', price: 60 },                  // 布纏
      { slot: 'lower', id: 'wrapped', price: 80 },                // 綁腿褲
      { slot: 'off', id: 'shield', price: 100 },                   // 竹盾
      { slot: 'main', id: 'stick', price: 120 },                  // 木棍 (new move set)
      { slot: 'main', id: 'chop', price: 160 },                   // 柴刀 (new move set)
    ],
    // Each challenge's `need` lists conditions for ONE fight; all must hold:
    //   win, noHit (no hit taken), maxSec (fight time ≤), bare (赤手空拳: 赤手, no off-hand, no gloves),
    //   perfectBlocks ≥ n (perfect guards incl. 彈開), perfectDodges ≥ n.
    // reward: { feathers } or { item: [slot, id] }.
    challenges: {
      chaojiao: [
        { id: 'lu-wall',  name: '鐵壁',   need: { perfectBlocks: 5 },                    reward: { feathers: 25 } },
        { id: 'lu-clean', name: '不動如山', need: { win: true, noHit: true },              reward: { feathers: 35 } },
        { id: 'lu-fast',  name: '赤手速攻', need: { win: true, bare: true, maxSec: 30 },   reward: { feathers: 30 } },
      ],
      wugang: [
        { id: 'yan-read',  name: '看破',   need: { perfectDodges: 3 },                   reward: { feathers: 30 } },
        { id: 'yan-clean', name: '霧中無痕', need: { win: true, noHit: true },             reward: { feathers: 40 } },
        { id: 'yan-fast',  name: '快步過港', need: { win: true, maxSec: 35 },              reward: { feathers: 30 } },
      ],
      gaota: [
        { id: 'qy-deflect', name: '彈石',   need: { perfectBlocks: 5 },                   reward: { item: ['body', 'escort'] } },   // 鏢師背心 (rare)
        { id: 'qy-clean',   name: '步步進逼', need: { win: true, noHit: true },             reward: { feathers: 45 } },
        { id: 'qy-bare',    name: '赤手登塔', need: { win: true, bare: true },              reward: { feathers: 35 } },
      ],
      caishi: [
        { id: 'zf-break', name: '破綻',   need: { perfectBlocks: 4 },                    reward: { feathers: 40 } },
        { id: 'zf-clean', name: '喝不退', need: { win: true, noHit: true },              reward: { feathers: 60 } },
        { id: 'zf-fast',  name: '赤手速攻', need: { win: true, bare: true, maxSec: 45 },  reward: { feathers: 50 } },
      ],
      fenglang: [
        { id: 'gn-breath', name: '耗盡',   need: { bossRests: 3 },                       reward: { feathers: 45 } },   // make him stop to breathe 3×
        { id: 'gn-deflect', name: '彈箭',  need: { perfectBlocks: 5 },                   reward: { feathers: 50 } },
        { id: 'gn-clean', name: '鈴響無傷', need: { win: true, noHit: true },             reward: { feathers: 70 } },
      ],
      xuanqiao: [
        { id: 'el-switch', name: '趁變',   need: { switchHits: 4 },                      reward: { feathers: 50 } },   // hit him 4× while he changes stance
        { id: 'el-eye',    name: '閉天眼', need: { perfectBlocks: 4 },                   reward: { feathers: 55 } },
        { id: 'el-clean',  name: '三式無傷', need: { win: true, noHit: true },             reward: { feathers: 80 } },
      ],
      zhonglou: [
        { id: 'wk-sky',   name: '擎天不倒', need: { win: true, pillarsCleared: 3 },        reward: { feathers: 80 } },   // jump / roll 3 一棒擎天 and win
        { id: 'wk-wall',  name: '火眼金睛', need: { perfectBlocks: 6 },                    reward: { feathers: 70 } },
        { id: 'wk-clean', name: '七鐘無傷', need: { win: true, noHit: true },              reward: { feathers: 150 } },
      ],
    },
  },

  // ---- 主手 weapon move sets. 'fist' = CONFIG.player.moves as above. Any other set replaces the ground
  // actions (light / heavy / special) and the perfect-guard counter; 落岩 (dive) stays. src/equip.js picks one.
  movesets: {
    // 柴刀 (chop): one-handed hatchet. Longer reach and a weapon-tip smear, but no hyper armor on the heavy
    // (崩岩's 護體 is the fist's trade-off) and slightly slower lights.
    blade: {
      style: '柴刀',
      actions: { light: 'slash', heavy: 'cleave', special: 'chopGround' },
      counterMove: 'recut',
      smearTip: 30,                        // smear follows the blade tip: this far past the hand along the forearm
      moves: {
        slash: {
          name: '斜劈', kind: 'light', startup: 8, active: 3, recovery: 14,
          damage: 6, stamina: 10, hitstun: 12, push: 10, chain: 'spin', smear: true,
          hitbox: { x: 14, y: -128, w: 74, h: 76 }, pose: 'slash',
        },
        spin: {
          name: '迴旋砍', kind: 'light', startup: 10, active: 4, recovery: 18,
          damage: 7, stamina: 10, hitstun: 14, push: 0.45 * U, advance: 12, smear: true,
          hitbox: { x: 8, y: -118, w: 90, h: 44 }, pose: 'spin',
        },
        cleave: {
          name: '掄劈', kind: 'heavy', startup: 20, active: 5, recovery: 28,
          damage: 18, stamina: 24, hitstun: 22, push: 26, advance: 16, guardBreak: 20, smear: true,
          hitbox: { x: 14, y: -140, w: 102, h: 130 }, pose: 'cleave',
        },
        chopGround: {
          name: '劈地', kind: 'heavy', startup: 18, active: 4, recovery: 30,
          damage: 11, stamina: 20, hitstun: 22, push: 20, knockdown: true,
          groundOnly: true, shockwave: true, smear: true,
          hitbox: { x: 16, y: -34, w: 140, h: 34 }, pose: 'chopGround',
        },
        recut: {
          name: '反劈', kind: 'heavy', startup: 5, active: 4, recovery: 16,
          damage: 11, stamina: 0, hitstun: 22, push: 24, counter: true, smear: true,
          hitbox: { x: 10, y: -136, w: 100, h: 116 }, pose: 'recut',
        },
      },
    },
    // 木棍 (stick): reach and control. Lowest damage, longest boxes, quick pokes; the special vaults over the boss
    // (cross-up / corner escape) and the counter pops the boss up so a follow-up lands. Held in both hands
    // (src/doll.js grips the back hand onto the shaft), but light enough to keep a 副手 strapped on.
    staff: {
      style: '木棍',
      actions: { light: 'poke', heavy: 'overhead', special: 'vault' },
      counterMove: 'flick',
      smearTip: 60,
      moves: {
        poke: {
          name: '戳', kind: 'light', startup: 7, active: 3, recovery: 14,
          damage: 4, stamina: 9, hitstun: 12, push: 12, chain: 'sweep', smear: true,
          hitbox: { x: 18, y: -112, w: 118, h: 30 }, pose: 'poke',
        },
        sweep: {           // low sweep: knocks the boss well back (keeps it at staff range)
          name: '橫掃', kind: 'light', startup: 11, active: 4, recovery: 20,
          damage: 5, stamina: 11, hitstun: 14, push: 0.6 * U, smear: true,
          hitbox: { x: 6, y: -56, w: 128, h: 52 }, pose: 'staffSweep',
        },
        overhead: {
          name: '劈棍', kind: 'heavy', startup: 18, active: 5, recovery: 26,
          damage: 15, stamina: 22, hitstun: 22, push: 26, advance: 10, guardBreak: 16, smear: true,
          hitbox: { x: 20, y: -156, w: 122, h: 146 }, pose: 'overhead',
        },
        // 撐地躍: plant the staff (`vault.at`), spring up and forward over the boss, strike on the way down.
        // Passes through the boss (no push-apart while vaulting) → lands behind it; a hit after crossing over
        // ignores guard (cross-up). Hitbox is live from the apex until landing, then `landLag` frames of recovery.
        vault: {
          name: '撐地躍', kind: 'light', startup: 24, active: 60, recovery: 0,
          damage: 9, stamina: 18, hitstun: 18, push: 14, landLag: 14, crossUp: true, smear: true,
          vault: { at: 9, vx: 6.8, vy: 13.5 },
          hitbox: { x: -34, y: -70, w: 96, h: 78 }, pose: 'vault',
        },
        flick: {           // 挑棍: perfect-guard counter, lifts the boss off its feet (`launch` px/f upward)
          name: '挑棍', kind: 'heavy', startup: 5, active: 4, recovery: 16,
          damage: 9, stamina: 0, hitstun: 26, push: 16, launch: 7, counter: true, smear: true,
          hitbox: { x: 10, y: -150, w: 126, h: 130 }, pose: 'flick',
        },
      },
    },
    // 朴刀 (podao): long-handled broadsword, two hands (副手 slot is disabled). Highest damage, slowest startup,
    // widest arcs. 掄劈 has hyper armor through its startup (eats 2 light hits) but costs a lot of stamina;
    // 旋風斬 spins forward for 3 hits and then stands wide open (34 f recovery).
    polearm: {
      style: '朴刀',
      actions: { light: 'drag', heavy: 'bigCleave', special: 'whirl' },
      counterMove: 'intercept',
      smearTip: 78,
      twoHanded: true,
      moves: {
        drag: {
          name: '拖刀', kind: 'light', startup: 13, active: 4, recovery: 20,
          damage: 7, stamina: 15, hitstun: 12, push: 12, chain: 'turnCut', smear: true,
          hitbox: { x: 8, y: -96, w: 96, h: 92 }, pose: 'drag',
        },
        turnCut: {
          name: '迴身斬', kind: 'light', startup: 16, active: 5, recovery: 28,
          damage: 9, stamina: 15, hitstun: 14, push: 0.5 * U, advance: 16, smear: true,
          hitbox: { x: -24, y: -146, w: 130, h: 112 }, pose: 'turnCut',
        },
        bigCleave: {
          name: '掄劈', kind: 'heavy', startup: 24, active: 5, recovery: 32,
          damage: 24, stamina: 34, hitstun: 24, push: 28, advance: 18, guardBreak: 26,
          armor: { from: 2, to: 24, hits: 2 }, smear: true,
          hitbox: { x: 14, y: -168, w: 134, h: 158 }, pose: 'bigCleave',
        },
        whirl: {           // 旋風斬: 3 hits (`multi` = frames between hits) while travelling `advance` px forward
          name: '旋風斬', kind: 'heavy', startup: 16, active: 26, recovery: 34,
          damage: 6, stamina: 26, hitstun: 14, push: 6, advance: 96, multi: 10, smear: true,
          hitbox: { x: -44, y: -138, w: 160, h: 118 }, pose: 'whirl',
        },
        intercept: {
          name: '截刀', kind: 'heavy', startup: 6, active: 4, recovery: 18,
          damage: 14, stamina: 0, hitstun: 24, push: 26, counter: true, smear: true,
          hitbox: { x: 10, y: -144, w: 128, h: 124 }, pose: 'intercept',
        },
      },
    },
  },

  // ---- bosses (one entry per bell; src/stages.js decides the order) ----
  bosses: {},
};

// ---- boss #1: 花和尚 · 魯智深 (水滸傳; teaching fight: move, jab, guard). Was 石階匠・岩伯 — same numbers. ----
CONFIG.bosses.yanbo = {
    name: '花和尚 · 魯智深', island: '潮腳',
    hp: 110, speed: 2.4, backSpeed: 2.0, scale: 1.15,
    hurt: { w: 52, h: 156, crouchH: 100 },
    perfectBlockStamina: 12,
    canPerfectBlock: false,               // tutorial boss never perfect-guards (no counters)
    actions: { light: 'punch', heavy: 'sweep' },
    look: { puppet: 'lu', body: '#c0612e', dark: '#8c4320', outline: '#3a1a0e', head: '#e6b98f', fist: '#8a6a4a', accent: '#efe6d6', beard: true, limb: 8, torso: 11 },
    moves: {
      // tell = extra wind-up frames before the concept's startup; the boss glows for tell+startup.
      punch: {
        name: '拳打', kind: 'light', tell: 8, startup: 18, active: 4, recovery: 30,
        damage: 6, stamina: 8, hitstun: 12, push: 12, glow: 'hand',
        hitbox: { x: 22, y: -130, w: 82, h: 24 }, pose: 'punch',
      },
      sweep: {
        name: '掃腿', kind: 'light', tell: 8, startup: 24, active: 5, recovery: 30,
        damage: 8, stamina: 10, hitstun: 16, push: 16, glow: 'foot',
        hitbox: { x: 6, y: -26, w: 108, h: 26 }, pose: 'sweep',
      },
    },
    ai: {
      type: 'brute',                       // src/ai.js → BruteAI
      reaction: 36,                        // frames before it reacts to a player attack
      defenseChance: 0.15,
      decideMin: 15, decideMax: 30,        // frames between decisions
      attackRange: 112,                    // centre distance to start an attack
      minAttackInterval: 66,               // ≥ 1.1 s between attack starts (72 let mashers walk in unpunished)
      attackChance: 0.7,
      punishMult: 2,                       // attack chance × this when the player is stuck in recovery/hitstun
      lowStamina: 25,
      guardFrames: 40,
      weights: { light: 1, heavy: 0.75 },  // light = 直拳, heavy = 掃腿
      repeatLimit: 2, repeatPenalty: 0.3,
    },
};

// ---- boss #2: 浪子 · 燕青 (水滸傳; dodge & counter: "don't swing blindly", then dodge his riposte). Was 霧中燈夫・羽. ----
// Concept §7.1②: back-steps away from attacks (40%), always ripostes with a 突刺 within 8 frames,
// two dodges in a row empty her stamina → 喘息; pinned in a corner she cannot back-step.
// The 40% is made readable: she dodges only while in 霧構 (mist gathers at her feet); the AI keeps
// that stance up roughly 40% of the time she is in range. Reaction table §8.3: 30 f / 25% / 22 f warning.
CONFIG.bosses.yu = {
  name: '浪子 · 燕青', island: '霧港',
  hp: 120, speed: 3.4, backSpeed: 3.0, scale: 1.05,
  hurt: { w: 44, h: 142, crouchH: 92 },
  perfectBlockStamina: 12,
  canPerfectBlock: false,
  dodge: {                                // overrides CONFIG.dodge for this fighter
    stamina: 30,
    chain: 2,                             // the 2nd back-step within chainWindow empties her stamina → 喘息
    chainWindow: 120,                     // frames between step starts that still count as "in a row" (150 let a jab-masher
                                          // empty her too easily; 120 = a deliberate bait-then-swing still does)
    style: 'step',                        // slide back, no roll
    ghosts: 14,                           // mist after-images (frames)
  },
  actions: { heavy: 'thrust', special: 'riposte' },
  look: {
    puppet: 'yan', poleTip: 70,         // lantern pole tip = 70 units from the elbow along the forearm (tell glow sits there)
    body: '#5d7f99', dark: '#3c566b', outline: '#142331', head: '#ecd8c2', fist: '#d9c9b4',
    accent: '#d7e3ea', hood: true, pole: '#c9a46a', lantern: '#ffbf5a', ghost: '#cfe6f2', limb: 6, torso: 9,
  },
  moves: {
    // neutral 突刺: lunge with the wick-pole. tell+startup = 22 f warning (§8.3 boss 2).
    thrust: {
      name: '燈桿突刺', kind: 'light', tell: 12, startup: 10, active: 4, recovery: 26,
      damage: 8, stamina: 10, hitstun: 16, push: 14, advance: 70, guardBreak: 14, glow: 'tip', smear: true, warnSfx: 'chime',
      hitbox: { x: 24, y: -116, w: 100, h: 52 }, pose: 'thrust',
    },
    // riposte after a back-step: concept "閃避後 8 幀內必出突刺（起手 10）". Fires on the first actionable
    // frame after the step; tell 8 + startup 10 = 18 f glow (the step itself is the earlier warning).
    riposte: {
      name: '回身刺', kind: 'light', tell: 8, startup: 10, active: 4, recovery: 30,
      // damage 9 (concept 8): mashing into her mist must sting
      damage: 9, stamina: 0, hitstun: 16, push: 16, advance: 110, guardBreak: 14, glow: 'tip', smear: true, warnSfx: 'chime',
      hitbox: { x: 24, y: -116, w: 104, h: 52 }, pose: 'thrust',
    },
  },
  ai: {
    type: 'mist',                          // src/ai.js → MistAI
    reaction: 30,
    defenseChance: 0.25,                   // slow-reaction guard when out of stance / cornered
    decideMin: 15, decideMax: 30,
    attackRange: 175,                      // thrust lunges, so she starts it from further out
    keepAway: 120,                         // prefers to sit just outside the player's jab
    minAttackInterval: 72,
    attackChance: 0.55,
    punishMult: 2,
    lowStamina: 25,
    guardFrames: 36,
    stanceChance: 0.5,                     // per decision in range → ~40% uptime
    recoverStanceChance: 0.5,              // slips into 霧構 right after being hit / blocking
    stanceFrames: [70, 110],
    stanceCooldown: 40,
    stanceRange: 230,                      // player attacks starting within this distance get dodged
    cornerMargin: 80,                      // closer than this to the wall behind her → can't back-step
    escapeChance: 0.35, escapeRange: 120,  // cornered and NOT under attack: sometimes slips past the player
    weights: { heavy: 1 },
    repeatLimit: 99, repeatPenalty: 1,
  },
};

// ---- boss #3: 飛石 · 瓊英 (水滸傳; ranged pressure: thrown stones — same projectile data as 鳴's bolts). Was 鈴弦少女・鳴. ----
// Concept §7.1③: 輕弦 single bolt (every ~1.5 s), 3-shot 連弦 (4 dmg each), 繫鈴 (bell lands, rings 1.2 s
// later → 30% slow for 2 s). Weakness: get close and she back-hops away, but the hop has 20 f landing
// recovery; while she plants to shoot she can't turn, so her back is open. §8.3 row 3: 28 f / 25% / 22 f.
CONFIG.bosses.ming = {
  name: '飛石 · 瓊英', island: '高塔',
  hp: 120, speed: 3.0, backSpeed: 2.8, scale: 1.0,
  hurt: { w: 42, h: 138, crouchH: 90 },
  perfectBlockStamina: 12,
  canPerfectBlock: false,
  backHitMult: 1.5,                       // hits landing on her back while she is planted mid-shot
  backJump: { vel: 10, carry: 5.5, recovery: 20, stamina: 10 },   // 後跳: ~130 px back, 20 f landing lag
  dodge: { stamina: 20, ghosts: 10 },     // only used to roll past the player when pinned to a wall
  actions: { light: 'bolt', heavy: 'burst', special: 'bell' },
  look: {
    puppet: 'qiong', shot: 'stone',     // bolts are drawn as thrown stones
    body: '#5f8f5a', dark: '#3f6440', outline: '#13281a', head: '#f0d6bd', fist: '#e9d2b4',
    accent: '#f3d27a', hair: '#2d2234', bow: '#a8743a', string: '#fff4cf', ghost: '#e8f5d8', limb: 6, torso: 9,
  },
  moves: {
    // tell + startup = 22 f bow glow (§8.3). Shots spawn bolts at `shots` frames after the startup.
    bolt: {
      name: '飛石', kind: 'light', tell: 12, startup: 10, active: 2, recovery: 22,
      damage: 6, stamina: 6, hitstun: 12, push: 8, pebble: true,   // pebble: a mid-jump hit staggers, no knockdown
      glow: 'hand', warnSfx: 'pluck', pose: 'throw',
      shots: [0], proj: { speed: 12, w: 36, h: 12, y: -84 },
    },
    burst: {
      name: '連珠石', kind: 'light', tell: 12, startup: 10, active: 30, recovery: 34,
      damage: 5, stamina: 14, hitstun: 10, push: 6, pebble: true, glow: 'hand', warnSfx: 'pluck3', pose: 'throw',
      shots: [0, 14, 28], proj: { speed: 12, w: 36, h: 12, y: -84 },
    },
    // 繫鈴: lobs a small bell at the player's spot; it rings `arm` frames after landing.
    bell: {
      name: '繫鈴', kind: 'light', tell: 10, startup: 12, active: 2, recovery: 26,
      damage: 0, stamina: 16, hitstun: 0, push: 0, glow: 'back', warnSfx: 'pluck', pose: 'toss',
      bell: { flight: 32, arm: 72, radius: 95, slow: 0.3, slowFrames: 120 },
    },
  },
  ai: {
    type: 'string',                        // src/ai.js → StringAI
    reaction: 28,
    defenseChance: 0.25,
    decideMin: 15, decideMax: 30,
    preferMin: 280, preferMax: 520,        // sits at this distance and shoots
    minAttackInterval: 96,                 // ≥ 1.6 s between shots (90 kept a first-timer pinned under stones)
    burstRest: 45,                         // extra quiet frames after 連珠石 before her next throw (time to close in)
    attackChance: 0.75,
    punishMult: 3,                         // you're mid-swing near her → she almost always throws
    lowStamina: 25,
    guardFrames: 34,
    hopRange: 150,                         // player this close → she back-hops …
    hopReaction: 20,                       // … this many frames after noticing (not instant)
    hopChance: 0.8, hopCooldown: 70,
    earlyFrames: 1200, earlyMult: 1.6,     // first 20 s: stones 1.6× further apart, no 連珠石
    hopRoom: 150,                          // needs this much space behind her; pinned to a wall she can't hop
    closeShotChance: 1,                    // inside hopRange she shoots point-blank (a masher eats these; a guard doesn't)
    escapeChance: 0.3, escapeRange: 120,   // pinned and NOT under attack: sometimes rolls past the player
    bellCooldown: 300,
    weights: { light: 1, heavy: 0.45, special: 0.4 },   // 輕弦 / 連弦 / 繫鈴
    blockAdapt: 3,                         // player blocked this many bolts in a row → favour 繫鈴 (封位)
    repeatLimit: 2, repeatPenalty: 0.3,
  },
};

// ---- boss #4: 燕人 · 張翼德 (三國演義 張飛; first real gate: read the tells, perfect-guard the 崩岩). Was 礦脈師・磐山. ----
// Concept §7.1④: full 礪岩 — 崩岩 (startup 20, 20 dmg, hyper armor, the ore on his brow flashes white first),
// 震地 (16 f startup, jump it), a 2-hit jab string. Weakness: a perfect-guarded 崩岩 leaves him broken for
// 30 f (a whole light string fits after 回砸); jump over 震地 and you can strike from the air (落岩).
// §8.3 row 4: reaction 24 f / 35% guard / 20 f warning. No phases in the concept for this boss.
// It also re-tests bells 1–3: block the glow + punish whiffs (jab string, long 崩岩 recovery), don't mash into
// armor (her mist taught that), and handle a mid-range "projectile" (the 震地 wave travels along the ground).
CONFIG.bosses.banshan = {
  name: '燕人 · 張翼德', island: '採石島',
  hp: 180, speed: 2.8, backSpeed: 2.3, scale: 1.25,
  hurt: { w: 60, h: 172, crouchH: 112 },
  perfectBlockStamina: 12,
  canPerfectBlock: false,
  actions: { light: 'jab', heavy: 'heavy', special: 'quake' },
  look: {
    puppet: 'zhang',
    body: '#7d6a58', dark: '#564738', outline: '#22180f', head: '#d9a77f', fist: '#9a9a92',
    accent: '#c7b48a', wrap: '#b4553a', ore: '#e8f6ff', gauntlet: true, mantle: '#8c8a80', limb: 9, torso: 13,
  },
  moves: {
    // 2-hit string. tell + startup = 20 f (§8.3 row 4) on the first hit; the AI always chains the second,
    // which re-glows for the same 20 f (never a shorter telegraph than the rest of the fight).
    jab: {
      name: '豹拳', kind: 'light', tell: 12, startup: 8, active: 3, recovery: 10,
      damage: 6, stamina: 8, hitstun: 12, push: 10, chain: 'jab2', glow: 'hand', warnSfx: 'knock',
      hitbox: { x: 24, y: -150, w: 84, h: 30 }, pose: 'jab',
    },
    jab2: {
      name: '豹拳 · 二連', kind: 'light', tell: 12, startup: 8, active: 3, recovery: 28,
      damage: 7, stamina: 8, hitstun: 14, push: 22, advance: 14, glow: 'hand', warnSfx: 'knock',
      hitbox: { x: 24, y: -150, w: 90, h: 30 }, pose: 'jab2',
    },
    // 崩岩: concept frame data. The ore on his brow flashes white for the full 20 f startup.
    // Armor eats one light hit (your jab / 落岩). Guard it normally and it breaks guard (+20 stamina);
    // perfect-guard it → 回砸, then he stays broken `breakStun` frames after 回砸 lands.
    heavy: {
      name: '崩岩', kind: 'heavy', tell: 0, startup: 20, active: 5, recovery: 30,
      damage: 16, stamina: 24, hitstun: 22, push: 26, advance: 22,   // concept 20; 16 so one read mistake isn't 1/5 of your life
      guardBreak: 20, armor: { from: 4, to: 20, hits: 1 }, smear: true, breakStun: 30,
      glow: 'head', warnSfx: 'gong',
      hitbox: { x: 16, y: -150, w: 100, h: 140 }, pose: 'heavy',
    },
    // 震地: pounds the ground and sends a rock wave along it. Unblockable (red ! — §6.5 wants ≥24 f for that:
    // tell 8 + startup 16). Jump over it (or roll through); he's stuck in 36 f recovery.
    quake: {
      name: '震地', kind: 'heavy', tell: 8, startup: 16, active: 2, recovery: 36,
      damage: 10, stamina: 20, hitstun: 22, push: 18, knockdown: true, unblockable: true,
      glow: 'roar', warnSfx: 'alarm', pose: 'special',   // 長坂橋 roar: the shout is the tell
      shots: [0], proj: { ground: true, speed: 8, range: 380, w: 46, h: 34, y: -17, x: 34 },
    },
  },
  ai: {
    type: 'quarry',                        // src/ai.js → QuarryAI
    reaction: 24,
    defenseChance: 0.35,
    decideMin: 15, decideMax: 30,
    attackRange: 130,                      // jab / 崩岩 from here
    quakeMin: 150, quakeMax: 360,          // 震地 from mid range (the wave reaches ~380 px)
    quakeChance: 0.25,                     // per decision at mid range (vs. walking in)
    minAttackInterval: 130,                // ≥ 2.2 s between attack starts (66 buried a non-expert in pressure)
    attackChance: 0.35,
    punishMult: 1.3,
    lowStamina: 25,
    guardFrames: 36,
    weights: { light: 1, heavy: 0.5, special: 0.35 },   // close range: 礦拳 / 崩岩 / 震地
    blockAdapt: 3,                         // you blocked 3 in a row → 崩岩 (guard-break) ×2.5 (§8.2)
    mashAdapt: 4,                          // you started 4+ attacks in the last 3 s → 崩岩 (armor eats them) ×2
    repeatLimit: 2, repeatPenalty: 0.3,
  },
};

// ---- boss #5: 錦帆 · 甘興霸 (三國演義 甘寧; 氣 management, don't mash). Was 潮聲・汐 in the concept. ----
// Concept §7.1⑤: 霧步 + 鳴弦 mix — 閃身繞背 → 後跳 → 連射兩發 as one combo; up close a 3-hit 霧刺 string; when his
// 氣 runs low he backs off and rests, panting. Weakness: his 氣 works like yours — every raid, roll, hop and every
// hit you GUARD costs him 氣 (blockedCost); empty it and he has to stop and breathe (×1.25 damage, wide open).
// The belt bells he wore on the 長江 are the tell: every move he starts rings them (jingle) and lights his belt.
// Mashing is what he punishes: start 3+ attacks inside 2 s near him and he rolls round behind you (bells first).
CONFIG.bosses.ganning = {
  name: '錦帆 · 甘興霸', island: '風浪島',
  hp: 205, speed: 3.1, backSpeed: 2.9, scale: 1.1,
  hurt: { w: 46, h: 150, crouchH: 96 },
  perfectBlockStamina: 12,
  canPerfectBlock: false,
  regenMult: 0.85,                        // his 氣 comes back a little slower than yours …
  restRegen: 2.6,                         // … except while he rests (喘氣): × this, no regen delay
  blockedCost: 8,                         // 氣 he loses each time you guard one of his hits / arrows (格擋耗氣)
  backJump: { vel: 10, carry: 6, recovery: 18, stamina: 10 },    // 後跳 after the roll-behind, 18 f landing lag
  dodge: { stamina: 16, ghosts: 12, distance: 210, style: 'step' },   // 錦帆繞背: a long roll that passes through you
  actions: { light: 'raid', heavy: 'volley', special: 'arrow' },
  look: {
    puppet: 'gan', shot: 'arrow', bow: true,
    body: '#2e6a8a', dark: '#1f4e68', outline: '#10202c', head: '#eab48a', fist: '#eab48a',
    accent: '#d8542e', ghost: '#cfe2ee', limb: 6, torso: 9,
  },
  moves: {
    // 劫營三刺: a 3-hit string (bow-tip jabs). Every hit re-rings the bells: tell + startup = 20 f each (never shorter
    // than the first). The last hit has the long recovery — the punish window.
    raid: {
      name: '劫營刺', kind: 'light', tell: 12, startup: 8, active: 3, recovery: 10,
      damage: 4, stamina: 9, hitstun: 12, push: 8, chain: 'raid2', glow: 'belt', warnSfx: 'jingle', advance: 16,
      hitbox: { x: 24, y: -128, w: 88, h: 30 }, pose: 'punch',
    },
    raid2: {
      name: '劫營刺 · 二', kind: 'light', tell: 12, startup: 8, active: 3, recovery: 10,
      damage: 4, stamina: 9, hitstun: 12, push: 8, chain: 'raid3', glow: 'belt', warnSfx: 'jingle', advance: 16,
      hitbox: { x: 24, y: -128, w: 88, h: 30 }, pose: 'jab',
    },
    raid3: {
      name: '劫營刺 · 三', kind: 'light', tell: 12, startup: 8, active: 4, recovery: 32,
      damage: 6, stamina: 10, hitstun: 16, push: 20, glow: 'belt', warnSfx: 'jingle', advance: 22, smear: true,
      hitbox: { x: 24, y: -130, w: 96, h: 34 }, pose: 'thrust',
    },
    // 鈴響連珠: two arrows (after the roll-behind + back-hop, or from range). 22 f bell + bow glow.
    volley: {
      name: '鈴響連珠', kind: 'light', tell: 12, startup: 10, active: 16, recovery: 30,
      damage: 8, stamina: 14, hitstun: 12, push: 8, glow: 'belt', warnSfx: 'jingle2', pose: 'draw',
      shots: [0, 14], proj: { speed: 13, w: 40, h: 10, y: -96 },
    },
    // single arrow from long range
    arrow: {
      name: '響箭', kind: 'light', tell: 12, startup: 10, active: 2, recovery: 24,
      damage: 9, stamina: 8, hitstun: 12, push: 8, glow: 'belt', warnSfx: 'jingle', pose: 'draw',
      shots: [0], proj: { speed: 13, w: 40, h: 10, y: -96 },
    },
  },
  ai: {
    type: 'raider',                        // src/ai.js → RaiderAI
    reaction: 26,
    defenseChance: 0.3,
    decideMin: 15, decideMax: 30,
    attackRange: 120,                      // 劫營三刺 from here
    preferMin: 200, preferMax: 380,        // otherwise he likes to sit at bow range
    minAttackInterval: 110,                // ≥ 1.8 s between attack starts
    volleyMin: 150,                        // closer than this after the hop → 劫營刺 instead of point-blank arrows
    attackChance: 0.6,
    punishMult: 1.5,
    lowStamina: 0,                         // (unused: he rests instead, see restAt)
    restAt: 26,                            // 氣 below this → he backs off and rests (喘氣) …
    restUntil: 92,                         // … until his 氣 is back to this (or restMax frames pass)
    restMax: 130, restDist: 250,
    guardFrames: 34,
    circleChance: 0.5,                     // per decision at close-mid range: 錦帆繞背 → back-hop → 鈴響連珠
    circleRange: 150,                      // the roll covers 210 px: from inside this he ends up behind you
    jingleLead: 14,                        // bells ring this many frames before the roll (the roll's own tell)
    mashWindow: 120, mashCount: 3,         // 3+ attack starts within 2 s near him → he rolls round behind you
    mashRange: 170,
    weights: { light: 1, heavy: 0.6, special: 0.4 },
    repeatLimit: 2, repeatPenalty: 0.3,
  },
};

// ---- boss #6: 清源 · 二郎真君 (西遊記 ch.6 楊戩; switching / judgement). Concept §7.1⑥: rotates three styles. ----
// In the chase with 悟空 every transformation was answered by its counter (sparrow → hawk, fish → osprey), and the
// pellet from his slingshot brought the monkey down. Here: three stances, each one an earlier bell's style with its
// own answer. A switch is loud and open: the third eye shuts, a ring of the new stance's colour, its sound, its name
// over his head and a new silhouette — then ~0.75 s where he does nothing (hit him!). He picks the stance that
// answers what you were just doing (mashing → 化鷹, turtling → 劈山, hanging back → 金彈) — no input reading.
//   劈山式 (礪岩, gold): 三尖刀 2-hit string, 劈山 overhead (armor, guard-break; the third eye lights first), and a
//     開山 ground wave (unblockable, jump it). Answer: perfect-guard 劈山 → he's broken; jump the wave.
//   化鷹式 (霧步, pale blue, hawk-wing cape): in mist he steps back from any swing and stabs back. Answer: don't swing
//     into the mist; punish his lunge, or pin him to the rail.
//   金彈式 (鳴弦, red, slingshot out, 哮天犬 at his heel): pellets from range and the hound runs at you along the
//     bridge. Answer: guard the pellets, jump the hound, close in — he hops away but lands slow.
// Big attacks (劈山, 開山) light the third eye: CONFIG move glow 'eye'.
const ERLANG_AI = { type: 'stance', reaction: 26, defenseChance: 0.3, decideMin: 15, decideMax: 30, punishMult: 1.4, lowStamina: 25, guardFrames: 34, repeatLimit: 2, repeatPenalty: 0.3 };
CONFIG.bosses.erlang = {
  name: '清源 · 二郎真君', island: '懸橋島',
  hp: 252, speed: 2.8, backSpeed: 2.4, scale: 1.15,
  hurt: { w: 50, h: 160, crouchH: 102 },
  perfectBlockStamina: 12,
  canPerfectBlock: false,
  backHitMult: 1.5,                       // (金彈式) planted mid-shot he can't turn: hits on his back × this
  backJump: { vel: 10, carry: 5.5, recovery: 20, stamina: 10 },
  actions: {}, moves: {}, ai: ERLANG_AI,  // filled from stances.dao by StanceAI (src/ai.js) at fight start
  look: {
    puppet: 'erlang', shot: 'pellet', poleTip: 92,
    body: '#e8c860', dark: '#c8a040', outline: '#2a2030', head: '#f2d2a8', fist: '#f2d2a8',
    accent: '#3a4a7a', ghost: '#d8ecff', limb: 7, torso: 10,
  },
  switchFrames: 46,                       // the switch: eye shut, ring, name, new silhouette — and he does nothing
  stanceTime: [480, 660],                 // frames per stance (8–11 s) …
  stanceDamage: 46,                       // … or until you take this much HP off him in it (he changes to answer you)
  stanceOrder: ['dao', 'ying', 'dan'],
  stances: {
    dao: {
      label: '劈山式', color: '#f0a838', sfx: 'stanceDao', puppet: 'erlang', speed: 2.7, backSpeed: 2.2,
      actions: { light: 'jab', heavy: 'heavy', special: 'quake' },
      moves: {
        jab: {
          name: '刀杆連搗', kind: 'light', tell: 12, startup: 8, active: 3, recovery: 10,
          damage: 6, stamina: 8, hitstun: 12, push: 10, chain: 'jab2', glow: 'hand', warnSfx: 'knock',
          hitbox: { x: 24, y: -140, w: 92, h: 30 }, pose: 'jab',
        },
        jab2: {
          name: '刀杆連搗 · 二', kind: 'light', tell: 12, startup: 8, active: 3, recovery: 28,
          damage: 7, stamina: 8, hitstun: 14, push: 22, advance: 14, glow: 'hand', warnSfx: 'knock',
          hitbox: { x: 24, y: -140, w: 98, h: 30 }, pose: 'jab2',
        },
        // 劈山: the third eye opens white-red for the whole 22 f; armor eats one hit; perfect-guard it → broken
        heavy: {
          name: '劈山', kind: 'heavy', tell: 2, startup: 20, active: 5, recovery: 30,
          damage: 15, stamina: 24, hitstun: 22, push: 26, advance: 22,
          guardBreak: 20, armor: { from: 4, to: 22, hits: 1 }, smear: true, breakStun: 30,
          glow: 'eye', warnSfx: 'gong',
          hitbox: { x: 16, y: -160, w: 110, h: 150 }, pose: 'heavy',
        },
        // 開山: the blade splits the bridge planks — a ground wave you jump (unblockable, red !, 26 f)
        quake: {
          name: '開山', kind: 'heavy', tell: 10, startup: 16, active: 2, recovery: 36,
          damage: 9, stamina: 20, hitstun: 22, push: 18, knockdown: true, unblockable: true,
          glow: 'eye', warnSfx: 'alarm', pose: 'special',
          shots: [0], proj: { ground: true, speed: 8, range: 380, w: 46, h: 34, y: -17, x: 34 },
        },
      },
      dodge: null,
      ai: { ...ERLANG_AI, kind: 'quarry', attackRange: 135, quakeMin: 150, quakeMax: 360, quakeChance: 0.22,
        minAttackInterval: 120, attackChance: 0.4, weights: { light: 1, heavy: 0.55, special: 0.3 }, blockAdapt: 3, mashAdapt: 4 },
    },
    ying: {
      label: '化鷹式', maxTime: 300, color: '#8cc8ff', sfx: 'stanceYing', puppet: 'erlangYing', speed: 3.4, backSpeed: 3.0,
      actions: { heavy: 'thrust', special: 'riposte' },
      moves: {
        thrust: {
          name: '鷹撲', kind: 'light', tell: 12, startup: 10, active: 4, recovery: 26,
          damage: 8, stamina: 10, hitstun: 16, push: 14, advance: 74, guardBreak: 14, glow: 'tip', smear: true, warnSfx: 'chime',
          hitbox: { x: 24, y: -124, w: 106, h: 52 }, pose: 'thrust',
        },
        riposte: {
          name: '回身啄', kind: 'light', tell: 8, startup: 10, active: 4, recovery: 30,
          damage: 9, stamina: 0, hitstun: 16, push: 16, advance: 110, guardBreak: 14, glow: 'tip', smear: true, warnSfx: 'chime',
          hitbox: { x: 24, y: -124, w: 108, h: 52 }, pose: 'thrust',
        },
      },
      dodge: { stamina: 30, chain: 2, chainWindow: 120, style: 'step', ghosts: 14 },
      ai: { ...ERLANG_AI, kind: 'mist', attackRange: 175, keepAway: 120, minAttackInterval: 76, attackChance: 0.55, punishMult: 2,
        stanceChance: 0.35, recoverStanceChance: 0.35, stanceFrames: [50, 80], stanceCooldown: 70, stanceRange: 230,
        cornerMargin: 80, escapeChance: 0.35, escapeRange: 120, weights: { heavy: 1 }, repeatLimit: 99, repeatPenalty: 1 },
    },
    dan: {
      label: '金彈式', color: '#ff6a4a', sfx: 'stanceDan', puppet: 'erlangDan', speed: 3.0, backSpeed: 2.8,
      actions: { light: 'bolt', heavy: 'burst', special: 'hound' },
      moves: {
        bolt: {
          name: '銀彈', kind: 'light', tell: 12, startup: 10, active: 2, recovery: 22,
          damage: 5, stamina: 6, hitstun: 12, push: 8, glow: 'hand', warnSfx: 'twang', pose: 'throw',
          shots: [0], proj: { speed: 12, w: 30, h: 12, y: -96 },
        },
        burst: {
          name: '金弓連珠', kind: 'light', tell: 12, startup: 10, active: 30, recovery: 34,
          damage: 4, stamina: 14, hitstun: 10, push: 6, glow: 'hand', warnSfx: 'twang2', pose: 'throw',
          shots: [0, 14, 28], proj: { speed: 12, w: 30, h: 12, y: -96 },
        },
        // 哮天犬: the hound bolts along the planks (blockable, but it knocks you down if it gets you — jump it)
        hound: {
          name: '哮天犬', kind: 'light', tell: 12, startup: 12, active: 2, recovery: 30,
          damage: 7, stamina: 16, hitstun: 18, push: 16, knockdown: true, glow: 'back', warnSfx: 'bark', pose: 'toss',
          shots: [0], proj: { ground: true, hound: true, speed: 9, range: 520, w: 44, h: 30, y: -15, x: 30 },
        },
      },
      dodge: { stamina: 20, ghosts: 10 },
      ai: { ...ERLANG_AI, kind: 'string', preferMin: 260, preferMax: 480, minAttackInterval: 96, burstRest: 45, attackChance: 0.75, punishMult: 1.3,
        hopRange: 150, hopReaction: 20, hopChance: 0.8, hopCooldown: 70, hopRoom: 150, closeShotChance: 0.3,
        escapeChance: 0.3, escapeRange: 120, bellCooldown: 300, weights: { light: 1, heavy: 0.45, special: 0.45 }, blockAdapt: 3 },
    },
  },
};

{ const d = CONFIG.bosses.erlang, st = d.stances.dao;   // start in 劈山式 (StanceAI re-applies it every fight)
  Object.assign(d, { moves: st.moves, actions: st.actions, ai: st.ai, speed: st.speed, backSpeed: st.backSpeed }); }

// ---- boss #7: 齊天 · 孫大聖 (西遊記 孫悟空; the final exam). Concept §7.1⑦: everything from bells 1–6 at once. ----
// Runs on StanceAI like 二郎 (switches are loud and open), plus three phases by HP (MonkeyAI, src/ai.js):
//   第一階 (100–66%): his own two styles — 金箍棒 (礪岩: 2-hit 棒點, armored 泰山壓頂 → perfect-guard it, 撼地 wave → jump)
//     and 筋斗雲 (霧步: cloud back-step + 回身棒 → don't swing into the cloud).
//   第二變 (66%): 七十二變 — between his own styles he turns into earlier bell-keepers for a short spell and fights
//     with THEIR moves and tells (魯智深 / 燕青 / 瓊英 / 張飛 / 甘寧). Tell: a gold puff, 「變·<name>」 over his head, and
//     his monkey tail stays behind the disguise (西遊記 ch.6: he could never hide the tail).
//   第三變 (33%): 法天象地 — faster changes, and the signature 一棒擎天 every 9–12 s: the staff grows up to the top of the
//     screen (red !, sky-gold glow, 1 s), then topples across the whole floor at shin height. Can't be guarded; jump it
//     or roll through it. He stands 70 f after it — the biggest opening of the fight.
// Phase changes: ~1.3 s, he's wrapped in a gold cloud (can't be hit), the great bell answers, the phase name shows.
const WUKONG_AI = { type: 'monkey', reaction: 24, defenseChance: 0.32, decideMin: 14, decideMax: 28, punishMult: 1.4, lowStamina: 25, guardFrames: 34, repeatLimit: 2, repeatPenalty: 0.3 };
const PILLAR = {
  name: '一棒擎天', kind: 'heavy', tell: 36, startup: 24, active: 6, recovery: 70,
  damage: 20, stamina: 0, hitstun: 24, push: 26, knockdown: true, unblockable: true,
  glow: 'sky', warnSfx: 'alarm', pose: 'heavy',
  hitbox: { x: -1300, y: -46, w: 2600, h: 46 },   // the whole floor, shin height: jump it, or roll through it
};
// a borrowed bell-keeper (七十二變): their moves, AI and movement, his own body (hurtbox / HP / scale)
const borrow = (key, label, color) => {
  const b = CONFIG.bosses[key];
  return {
    label, color, sfx: 'bian', borrowed: key, puppet: b.look.puppet, tail: true,
    speed: b.speed, backSpeed: b.backSpeed, actions: b.actions, moves: { ...b.moves, pillar: PILLAR },
    ai: { ...b.ai, type: 'monkey', kind: b.ai.type },
    dodge: b.dodge ?? null, backJump: b.backJump ?? null,
    blockedCost: b.blockedCost ?? null, regenMult: b.regenMult ?? null, restRegen: b.restRegen ?? null, backHitMult: b.backHitMult ?? null,
    look: { shot: b.look.shot ?? null, poleTip: b.look.poleTip ?? null, bow: !!b.look.bow },
  };
};
CONFIG.bosses.wukong = {
  name: '齊天 · 孫大聖', island: '主鐘塔',
  hp: 230, speed: 3.0, backSpeed: 2.7, scale: 1.1,
  hurt: { w: 48, h: 150, crouchH: 96 },
  perfectBlockStamina: 12,
  canPerfectBlock: false,
  actions: {}, moves: {}, ai: WUKONG_AI,  // filled from stances.bang by StanceAI at fight start
  look: {
    puppet: 'wukong', poleTip: 96,
    body: '#e0a838', dark: '#b07e28', outline: '#2a160c', head: '#e8b43a', fist: '#b8782e',
    accent: '#d02a1a', ghost: '#ffe6a0', limb: 7, torso: 10,
  },
  switchFrames: 40,
  stanceTime: [420, 600],
  stanceDamage: 50,
  stanceOrder: ['bang', 'yun'],
  phases: [                               // by HP fraction left; each phase sets its stance pool, timing and 一棒擎天
    { at: 1, pool: ['bang', 'yun'], stanceTime: [420, 600] },
    { at: 0.66, label: '第二變 · 七十二變', pool: ['bang', 'yun', 'lu', 'yan', 'qiong', 'zhang', 'gan'], stanceTime: [360, 480], borrowTime: [300, 400] },
    { at: 0.33, label: '第三變 · 法天象地', pool: ['bang', 'yun', 'lu', 'yan', 'qiong', 'zhang', 'gan'], stanceTime: [300, 420], borrowTime: [260, 340], pillar: [660, 840] },
  ],
  phaseFrames: 80,
  stances: {
    bang: {
      label: '金箍棒', color: '#f0b030', sfx: 'stanceDao', puppet: 'wukong', speed: 2.9, backSpeed: 2.5,
      actions: { light: 'jab', heavy: 'heavy', special: 'quake' },
      moves: {
        jab: {
          name: '棒點', kind: 'light', tell: 12, startup: 8, active: 3, recovery: 10,
          damage: 8, stamina: 8, hitstun: 12, push: 10, chain: 'jab2', glow: 'hand', warnSfx: 'knock',
          hitbox: { x: 24, y: -136, w: 100, h: 30 }, pose: 'jab',
        },
        jab2: {
          name: '棒點 · 二', kind: 'light', tell: 12, startup: 8, active: 3, recovery: 28,
          damage: 9, stamina: 8, hitstun: 14, push: 22, advance: 14, glow: 'hand', warnSfx: 'knock',
          hitbox: { x: 24, y: -136, w: 104, h: 30 }, pose: 'jab2',
        },
        heavy: {
          name: '泰山壓頂', kind: 'heavy', tell: 2, startup: 20, active: 5, recovery: 30,
          damage: 14, stamina: 24, hitstun: 22, push: 26, advance: 22,
          guardBreak: 20, armor: { from: 4, to: 22, hits: 1 }, smear: true, breakStun: 30,
          glow: 'head', warnSfx: 'gong',
          hitbox: { x: 16, y: -160, w: 116, h: 150 }, pose: 'heavy',
        },
        quake: {
          name: '撼地', kind: 'heavy', tell: 10, startup: 16, active: 2, recovery: 36,
          damage: 9, stamina: 20, hitstun: 22, push: 18, knockdown: true, unblockable: true,
          glow: 'foot', warnSfx: 'alarm', pose: 'special',
          shots: [0], proj: { ground: true, speed: 8, range: 380, w: 46, h: 34, y: -17, x: 34 },
        },
        pillar: PILLAR,
      },
      dodge: null, backJump: null, blockedCost: null, regenMult: null, restRegen: null, backHitMult: null,
      look: { shot: null, poleTip: 96, bow: false },
      ai: { ...WUKONG_AI, kind: 'quarry', attackRange: 140, quakeMin: 150, quakeMax: 360, quakeChance: 0.22,
        minAttackInterval: 130, attackChance: 0.35, weights: { light: 1, heavy: 0.55, special: 0.3 }, blockAdapt: 3, mashAdapt: 4 },
    },
    yun: {
      label: '筋斗雲', maxTime: 300, color: '#ffe6a0', sfx: 'stanceYing', puppet: 'wukong', speed: 3.5, backSpeed: 3.1,
      actions: { heavy: 'thrust', special: 'riposte' },
      moves: {
        thrust: {
          name: '雲中探棒', kind: 'light', tell: 12, startup: 10, active: 4, recovery: 26,
          damage: 8, stamina: 10, hitstun: 16, push: 14, advance: 76, guardBreak: 14, glow: 'tip', smear: true, warnSfx: 'chime',
          hitbox: { x: 24, y: -124, w: 110, h: 52 }, pose: 'thrust',
        },
        riposte: {
          name: '回身棒', kind: 'light', tell: 8, startup: 10, active: 4, recovery: 30,
          damage: 9, stamina: 0, hitstun: 16, push: 16, advance: 110, guardBreak: 14, glow: 'tip', smear: true, warnSfx: 'chime',
          hitbox: { x: 24, y: -124, w: 110, h: 52 }, pose: 'thrust',
        },
        pillar: PILLAR,
      },
      dodge: { stamina: 30, chain: 2, chainWindow: 120, style: 'step', ghosts: 14 }, backJump: null,
      blockedCost: null, regenMult: null, restRegen: null, backHitMult: null,
      look: { shot: null, poleTip: 96, bow: false },
      ai: { ...WUKONG_AI, kind: 'mist', attackRange: 175, keepAway: 120, minAttackInterval: 76, attackChance: 0.55, punishMult: 2,
        stanceChance: 0.35, recoverStanceChance: 0.35, stanceFrames: [50, 80], stanceCooldown: 70, stanceRange: 230,
        cornerMargin: 80, escapeChance: 0.35, escapeRange: 120, weights: { heavy: 1 }, repeatLimit: 99, repeatPenalty: 1 },
    },
    lu: borrow('yanbo', '變 · 魯智深', '#e88a4a'),
    yan: borrow('yu', '變 · 燕青', '#9cc8e8'),
    qiong: borrow('ming', '變 · 瓊英', '#8ac878'),
    zhang: borrow('banshan', '變 · 張飛', '#d8d0c0'),
    gan: borrow('ganning', '變 · 甘寧', '#e86a3a'),
  },
};
{ const d = CONFIG.bosses.wukong, st = d.stances.bang;   // start with the staff (StanceAI re-applies it every fight)
  Object.assign(d, { moves: st.moves, actions: st.actions, ai: st.ai, speed: st.speed, backSpeed: st.backSpeed }); }

// =====================================================================================================
// 連續闖關 (roguelike run): 4 islands × (2 小兵 + the island's 鐘守) ≈ 12 fights, one HP bar carried through,
// a card after every win (src/cards.js), equipped 紙娃娃 gear comes along. Logic: src/run.js; screens: src/runui.js.
// =====================================================================================================
CONFIG.run = {
  islands: [                               // stage ids (src/stages.js) in run order; minor pools = CONFIG.minions keys
    { stage: 'chaojiao', minions: ['popi', 'louluo', 'zhuangke'] },
    { stage: 'wugang',   minions: ['yayi', 'gengfu', 'shaogong'] },
    { stage: 'gaota',    minions: ['dangong', 'qiangbing', 'nvbing'] },
    { stage: 'caishi',   minions: ['shigong', 'huangjin', 'caobing'] },
  ],
  minorsPerIsland: 2,
  // later islands hit harder: every enemy of island i (小兵 and 鐘守) gets HP × hp and damage × dmg
  // (cards stack up through a run; without this a button-masher snowballs through islands 3–4)
  scale: [{ hp: 1, dmg: 1 }, { hp: 1.1, dmg: 1.1 }, { hp: 1.25, dmg: 1.2 }, { hp: 1.35, dmg: 1.3 }],
  heal: { minor: 0.35, boss: 1 },          // fraction of max HP restored after a win (boss: full)
  rest: { heal: 0.4 },                     // before each 鐘守: 歇腳 (heal this much) or 再抽一張 (one more card)
  minorSec: 80,                            // 小兵 fights get a shorter clock (鐘守 keep CONFIG.round.seconds)
  cardChoices: 3,
  rarity: { common: 62, rare: 30, legend: 8 },          // draw weights after a 小兵 …
  bossRarity: { common: 30, rare: 50, legend: 20 },     // … and after a 鐘守 (better odds)
  // 鐘羽 when the run ends (win or lose): per 小兵 beaten, per 鐘守 beaten, and for clearing all four islands
  pay: { minor: 6, boss: 25, clear: 50 },
};

// ---- 小兵 (minor enemies): simpler 皮影 opponents from the novels' world, built from the boss puppet kit
// (src/minions.js). Fewer moves, lower HP, every attack still glows before it lands. AI types reuse the
// bosses' (src/ai.js): brute = walk in + telegraphed swings (`chain` = chance to follow a light with its chain),
// mist / string / quarry = light versions of 燕青 / 瓊英 / 張飛. Aim: 20–40 s per fight for a careful player.
const MINION_AI = { reaction: 34, defenseChance: 0.15, decideMin: 14, decideMax: 28, minAttackInterval: 70, attackChance: 0.65,
  punishMult: 1.8, lowStamina: 20, guardFrames: 32, repeatLimit: 2, repeatPenalty: 0.3 };
const mHurt = (h, w = 44) => ({ w, h, crouchH: Math.round(h * 0.65) });
CONFIG.minions = {
  // ---------- 潮腳 ----------
  popi: {   // 潑皮 (水滸: the 大相國寺 vegetable-garden ruffians who tried to tip 魯智深 into the cesspit)
    name: '潑皮', island: '潮腳', minion: true, tip: '潑皮只會亂拳亂腿 —— 手腳一亮就擋，擋完打回去',
    hp: 70, speed: 3.0, backSpeed: 2.4, scale: 0.95, hurt: mHurt(132), perfectBlockStamina: 12, canPerfectBlock: false,
    actions: { light: 'punch', heavy: 'kick' },
    look: { puppet: 'm_popi' },
    moves: {
      punch: { name: '亂拳', kind: 'light', tell: 8, startup: 16, active: 4, recovery: 26, damage: 5, stamina: 8, hitstun: 12, push: 10, glow: 'hand', hitbox: { x: 20, y: -120, w: 76, h: 26 }, pose: 'punch' },
      kick:  { name: '撩腿', kind: 'light', tell: 8, startup: 18, active: 5, recovery: 30, damage: 6, stamina: 10, hitstun: 14, push: 14, glow: 'foot', hitbox: { x: 6, y: -30, w: 100, h: 30 }, pose: 'sweep' },
    },
    ai: { ...MINION_AI, type: 'brute', defenseChance: 0.08, attackRange: 104, wallGap: 0.45, weights: { light: 1, heavy: 0.6 } },
  },
  louluo: { // 嘍囉 (水滸: a 桃花山 bandit footman with a cudgel)
    name: '嘍囉', island: '潮腳', minion: true, tip: '嘍囉高舉木棒時棒頭發光 —— 那一下會破防，剛好按防禦',
    hp: 85, speed: 2.6, backSpeed: 2.2, scale: 1.0, hurt: mHurt(136), perfectBlockStamina: 12, canPerfectBlock: false,
    actions: { light: 'swing', heavy: 'smash' },
    look: { puppet: 'm_louluo' },
    moves: {
      swing: { name: '掄棒', kind: 'light', tell: 8, startup: 16, active: 4, recovery: 26, damage: 6, stamina: 10, hitstun: 12, push: 12, glow: 'hand', smear: true, hitbox: { x: 14, y: -128, w: 86, h: 70 }, pose: 'slash' },
      smash: { name: '劈頭棒', kind: 'heavy', tell: 10, startup: 20, active: 5, recovery: 32, damage: 9, stamina: 16, hitstun: 18, push: 18, guardBreak: 12, glow: 'hand', smear: true, hitbox: { x: 16, y: -150, w: 100, h: 140 }, pose: 'cleave' },
    },
    ai: { ...MINION_AI, type: 'brute', attackRange: 118, weights: { light: 1, heavy: 0.55 } },
  },
  zhuangke: { // 莊客 (水滸: a 祝家莊 / 史家莊 farmhand with a 釘鈀 rake)
    name: '莊客', island: '潮腳', minion: true, tip: '莊客的釘鈀很長 —— 擋下戳擊，貼身打他',
    hp: 70, speed: 2.5, backSpeed: 2.2, scale: 1.0, hurt: mHurt(134), perfectBlockStamina: 12, canPerfectBlock: false,
    actions: { light: 'jab', heavy: 'rake' },
    look: { puppet: 'm_zhuangke' },
    moves: {
      jab:  { name: '戳鈀', kind: 'light', tell: 8, startup: 16, active: 4, recovery: 30, damage: 4, stamina: 9, hitstun: 12, push: 14, glow: 'hand', smear: true, hitbox: { x: 20, y: -114, w: 118, h: 30 }, pose: 'poke' },
      rake: { name: '掃鈀', kind: 'light', tell: 10, startup: 18, active: 5, recovery: 34, damage: 6, stamina: 12, hitstun: 16, push: 26, glow: 'hand', smear: true, hitbox: { x: 6, y: -58, w: 130, h: 54 }, pose: 'staffSweep' },
    },
    ai: { ...MINION_AI, type: 'brute', attackRange: 150, weights: { light: 1, heavy: 0.6 } },
  },
  // ---------- 霧港 ----------
  yayi: {   // 衙役 (水滸: a 東京 yamen runner with the black-and-red 水火棍)
    name: '衙役', island: '霧港', minion: true, tip: '衙役常舉棍格擋 —— 等他出手揮空再打',
    hp: 80, speed: 2.7, backSpeed: 2.4, scale: 1.0, hurt: mHurt(138), perfectBlockStamina: 12, canPerfectBlock: false,
    actions: { light: 'poke', heavy: 'chop' },
    look: { puppet: 'm_yayi' },
    moves: {
      poke: { name: '點棍', kind: 'light', tell: 8, startup: 14, active: 4, recovery: 26, damage: 6, stamina: 9, hitstun: 12, push: 14, glow: 'hand', smear: true, hitbox: { x: 20, y: -114, w: 112, h: 30 }, pose: 'poke' },
      chop: { name: '劈棍', kind: 'heavy', tell: 10, startup: 18, active: 5, recovery: 32, damage: 9, stamina: 16, hitstun: 18, push: 20, guardBreak: 12, glow: 'hand', smear: true, hitbox: { x: 18, y: -156, w: 112, h: 146 }, pose: 'overhead' },
    },
    ai: { ...MINION_AI, type: 'brute', defenseChance: 0.22, guardFrames: 22, attackRange: 140, weights: { light: 1, heavy: 0.5 } },
  },
  gengfu: { // 更夫 (the night watchman: lantern pole + 梆子; 丑角 white nose patch)
    name: '更夫', island: '霧港', minion: true, tip: '更夫腳下起霧時會退步回刺 —— 霧散了再出手',
    hp: 80, speed: 3.0, backSpeed: 2.8, scale: 0.95, hurt: mHurt(132, 42), perfectBlockStamina: 12, canPerfectBlock: false,
    dodge: { stamina: 30, chain: 2, chainWindow: 120, style: 'step', ghosts: 10 },
    actions: { heavy: 'thrust', special: 'riposte' },
    look: { puppet: 'm_gengfu', poleTip: 58, ghost: '#d8e6f0' },
    moves: {
      thrust:  { name: '燈桿點', kind: 'light', tell: 12, startup: 10, active: 4, recovery: 28, damage: 6, stamina: 10, hitstun: 14, push: 14, advance: 50, glow: 'tip', smear: true, warnSfx: 'chime', hitbox: { x: 22, y: -114, w: 96, h: 48 }, pose: 'thrust' },
      riposte: { name: '回身點', kind: 'light', tell: 10, startup: 10, active: 4, recovery: 30, damage: 6, stamina: 0, hitstun: 14, push: 14, advance: 80, glow: 'tip', smear: true, warnSfx: 'chime', hitbox: { x: 22, y: -114, w: 100, h: 48 }, pose: 'thrust' },
    },
    ai: { ...MINION_AI, type: 'mist', reaction: 32, defenseChance: 0.2, attackRange: 165, keepAway: 120, minAttackInterval: 80, attackChance: 0.5, punishMult: 1.8,
      stanceChance: 0.35, recoverStanceChance: 0.35, stanceFrames: [60, 90], stanceCooldown: 60, stanceRange: 220, cornerMargin: 80,
      escapeChance: 0.3, escapeRange: 120, weights: { heavy: 1 }, repeatLimit: 99, repeatPenalty: 1 },
  },
  shaogong: { // 艄公 (水滸: the ferryman of the 潯陽江 — an oar for a weapon)
    name: '艄公', island: '霧港', minion: true, tip: '艄公的櫓掃得又寬又遠 —— 擋下或翻滾過去，趁他收櫓時打',
    hp: 92, speed: 2.4, backSpeed: 2.0, scale: 1.05, hurt: mHurt(140, 48), perfectBlockStamina: 12, canPerfectBlock: false,
    actions: { light: 'scull', heavy: 'slap' },
    look: { puppet: 'm_shaogong' },
    moves: {
      scull: { name: '搖櫓', kind: 'light', tell: 10, startup: 16, active: 5, recovery: 32, damage: 6, stamina: 10, hitstun: 14, push: 0.5 * U, glow: 'hand', smear: true, hitbox: { x: 8, y: -120, w: 124, h: 48 }, pose: 'spin' },
      slap:  { name: '拍櫓', kind: 'heavy', tell: 12, startup: 20, active: 5, recovery: 36, damage: 11, stamina: 18, hitstun: 20, push: 22, guardBreak: 14, glow: 'hand', smear: true, hitbox: { x: 16, y: -160, w: 118, h: 150 }, pose: 'overhead' },
    },
    ai: { ...MINION_AI, type: 'brute', attackRange: 150, minAttackInterval: 80, weights: { light: 1, heavy: 0.5 } },
  },
  // ---------- 高塔 ----------
  dangong: { // 彈弓手 (水滸 田虎 arc: a 鄉勇 with a slingshot — 瓊英's stones, smaller)
    name: '彈弓手', island: '高塔', minion: true, tip: '彈弓手在遠處射彈丸 —— 手一亮就擋，一步步逼近',
    hp: 70, speed: 3.0, backSpeed: 2.8, scale: 0.95, hurt: mHurt(132, 42), perfectBlockStamina: 12, canPerfectBlock: false,
    backJump: { vel: 9, carry: 5, recovery: 22, stamina: 10 },
    dodge: { stamina: 20, ghosts: 8 },
    actions: { light: 'pellet', heavy: 'pellet2' },
    look: { puppet: 'm_dangong', shot: 'stone' },
    moves: {
      pellet:  { name: '彈丸', kind: 'light', tell: 12, startup: 10, active: 2, recovery: 24, damage: 4, stamina: 6, hitstun: 12, push: 8, glow: 'hand', warnSfx: 'pluck', pose: 'draw', shots: [0], proj: { speed: 11, w: 30, h: 10, y: -86 } },
      pellet2: { name: '連珠彈', kind: 'light', tell: 12, startup: 10, active: 18, recovery: 34, damage: 3, stamina: 12, hitstun: 10, push: 6, glow: 'hand', warnSfx: 'pluck3', pose: 'draw', shots: [0, 16], proj: { speed: 11, w: 30, h: 10, y: -86 } },
    },
    ai: { ...MINION_AI, type: 'string', reaction: 30, defenseChance: 0.2, preferMin: 240, preferMax: 460, minAttackInterval: 100, burstRest: 40, attackChance: 0.7, punishMult: 1.3,
      hopRange: 140, hopReaction: 24, hopChance: 0.55, hopCooldown: 90, hopRoom: 150, closeShotChance: 0.25, escapeChance: 0.25, escapeRange: 120,
      bellCooldown: 99999, weights: { light: 1, heavy: 0.35 }, blockAdapt: 99 },
  },
  qiangbing: { // 槍兵 (田虎's tower guard with a red-tasselled spear)
    name: '槍兵', island: '高塔', minion: true, tip: '槍兵突刺會衝很遠 —— 槍頭一亮就擋或往前翻滾',
    hp: 100, speed: 2.8, backSpeed: 2.4, scale: 1.0, hurt: mHurt(138), perfectBlockStamina: 12, canPerfectBlock: false,
    actions: { light: 'stab', heavy: 'lunge' },
    look: { puppet: 'm_qiangbing', poleTip: 76 },
    moves: {
      stab:  { name: '扎槍', kind: 'light', tell: 10, startup: 12, active: 4, recovery: 26, damage: 6, stamina: 9, hitstun: 12, push: 14, glow: 'tip', smear: true, hitbox: { x: 22, y: -116, w: 116, h: 34 }, pose: 'poke' },
      lunge: { name: '突槍', kind: 'light', tell: 12, startup: 12, active: 4, recovery: 32, damage: 8, stamina: 14, hitstun: 16, push: 18, advance: 80, guardBreak: 10, glow: 'tip', smear: true, warnSfx: 'chime', hitbox: { x: 24, y: -116, w: 110, h: 48 }, pose: 'thrust' },
    },
    ai: { ...MINION_AI, type: 'brute', attackRange: 175, weights: { light: 1, heavy: 0.6 } },
  },
  nvbing: { // 女兵 (瓊英's company of women soldiers, a pair of short sabres)
    name: '女兵', island: '高塔', minion: true, tip: '女兵雙刀會連砍兩下 —— 兩下都擋住，收刀時反擊',
    hp: 70, speed: 3.4, backSpeed: 3.0, scale: 0.95, hurt: mHurt(132, 42), perfectBlockStamina: 12, canPerfectBlock: false,
    actions: { light: 'cut1', heavy: 'whirl' },
    look: { puppet: 'm_nvbing' },
    moves: {
      cut1:  { name: '雙刀・一', kind: 'light', tell: 8, startup: 14, active: 3, recovery: 12, damage: 5, stamina: 8, hitstun: 12, push: 8, chain: 'cut2', glow: 'hand', smear: true, hitbox: { x: 14, y: -128, w: 80, h: 70 }, pose: 'slash' },
      cut2:  { name: '雙刀・二', kind: 'light', tell: 8, startup: 12, active: 4, recovery: 28, damage: 5, stamina: 8, hitstun: 14, push: 20, advance: 12, glow: 'hand', smear: true, hitbox: { x: 8, y: -118, w: 92, h: 44 }, pose: 'spin' },
      whirl: { name: '鴛鴦刀', kind: 'heavy', tell: 12, startup: 16, active: 5, recovery: 34, damage: 9, stamina: 16, hitstun: 18, push: 22, advance: 30, guardBreak: 10, glow: 'hand', smear: true, hitbox: { x: 14, y: -150, w: 100, h: 140 }, pose: 'cleave' },
    },
    ai: { ...MINION_AI, type: 'brute', chain: 0.7, attackRange: 115, weights: { light: 1, heavy: 0.4 } },
  },
  // ---------- 採石島 ----------
  shigong: { // 石工 (a quarryman with a sledgehammer; the swing has 護體 like 張飛's 崩岩)
    name: '石工', island: '採石島', minion: true, tip: '石工掄大錘時會發光並帶護體 —— 剛好按防禦，或翻滾躲開',
    hp: 115, speed: 2.3, backSpeed: 2.0, scale: 1.1, hurt: mHurt(150, 52), perfectBlockStamina: 12, canPerfectBlock: false,
    actions: { light: 'tap', heavy: 'sledge' },
    look: { puppet: 'm_shigong' },
    moves: {
      tap:    { name: '錘柄撞', kind: 'light', tell: 10, startup: 14, active: 4, recovery: 26, damage: 6, stamina: 9, hitstun: 12, push: 14, glow: 'hand', hitbox: { x: 20, y: -130, w: 82, h: 34 }, pose: 'punch' },
      sledge: { name: '開山錘', kind: 'heavy', tell: 4, startup: 22, active: 5, recovery: 36, damage: 12, stamina: 20, hitstun: 20, push: 24, advance: 16, guardBreak: 16,
        armor: { from: 4, to: 24, hits: 1 }, glow: 'head', warnSfx: 'gong', smear: true, hitbox: { x: 16, y: -160, w: 104, h: 150 }, pose: 'cleave' },
    },
    ai: { ...MINION_AI, type: 'brute', attackRange: 125, minAttackInterval: 90, weights: { light: 1, heavy: 0.6 } },
  },
  huangjin: { // 黃巾力士 (三國: a Yellow Turban strongman — fists and a ground stamp)
    name: '黃巾力士', island: '採石島', minion: true, tip: '黃巾力士跺腳前會大喝、頭上出紅色「！」—— 跳過地上的震波',
    hp: 120, speed: 2.6, backSpeed: 2.2, scale: 1.15, hurt: mHurt(156, 54), perfectBlockStamina: 12, canPerfectBlock: false,
    actions: { light: 'jab', heavy: 'heavy', special: 'quake' },
    look: { puppet: 'm_huangjin' },
    moves: {
      jab:   { name: '力士拳', kind: 'light', tell: 12, startup: 8, active: 3, recovery: 12, damage: 5, stamina: 8, hitstun: 12, push: 10, chain: 'jab2', glow: 'hand', warnSfx: 'knock', hitbox: { x: 22, y: -140, w: 84, h: 30 }, pose: 'jab' },
      jab2:  { name: '力士拳・二', kind: 'light', tell: 12, startup: 8, active: 3, recovery: 30, damage: 6, stamina: 8, hitstun: 14, push: 22, advance: 14, glow: 'hand', warnSfx: 'knock', hitbox: { x: 22, y: -140, w: 90, h: 30 }, pose: 'jab2' },
      heavy: { name: '頂山', kind: 'heavy', tell: 0, startup: 22, active: 5, recovery: 32, damage: 11, stamina: 20, hitstun: 20, push: 24, advance: 18, guardBreak: 16,
        armor: { from: 4, to: 22, hits: 1 }, breakStun: 24, glow: 'head', warnSfx: 'gong', smear: true, hitbox: { x: 16, y: -150, w: 96, h: 140 }, pose: 'heavy' },
      quake: { name: '跺地', kind: 'heavy', tell: 8, startup: 16, active: 2, recovery: 38, damage: 8, stamina: 18, hitstun: 20, push: 16, knockdown: true, unblockable: true,
        glow: 'roar', warnSfx: 'alarm', pose: 'special', shots: [0], proj: { ground: true, speed: 7, range: 300, w: 44, h: 30, y: -15, x: 34 } },
    },
    ai: { ...MINION_AI, type: 'quarry', reaction: 28, defenseChance: 0.25, attackRange: 130, quakeMin: 150, quakeMax: 320, quakeChance: 0.22, minAttackInterval: 120,
      attackChance: 0.4, punishMult: 1.3, guardFrames: 34, weights: { light: 1, heavy: 0.45, special: 0.3 }, blockAdapt: 3, mashAdapt: 4 },
  },
  caobing: { // 曹兵 (三國: one of 曹操's 刀牌手 at 長坂坡 — round shield and sabre)
    name: '曹兵', island: '採石島', minion: true, tip: '曹兵舉盾很穩 —— 他揮刀或撞盾之後才有空檔',
    hp: 110, speed: 2.6, backSpeed: 2.3, scale: 1.05, hurt: mHurt(142, 48), perfectBlockStamina: 12, canPerfectBlock: false,
    actions: { light: 'cut', heavy: 'bash' },
    look: { puppet: 'm_caobing' },
    moves: {
      cut:  { name: '環首刀', kind: 'light', tell: 8, startup: 14, active: 4, recovery: 26, damage: 7, stamina: 10, hitstun: 12, push: 12, glow: 'hand', smear: true, hitbox: { x: 14, y: -132, w: 88, h: 74 }, pose: 'slash' },
      bash: { name: '盾撞', kind: 'heavy', tell: 10, startup: 18, active: 5, recovery: 32, damage: 8, stamina: 14, hitstun: 18, push: 34, advance: 30, guardBreak: 18, glow: 'back', hitbox: { x: 10, y: -140, w: 70, h: 110 }, pose: 'punch' },
    },
    ai: { ...MINION_AI, type: 'brute', defenseChance: 0.5, guardFrames: 46, attackRange: 120, minAttackInterval: 76, weights: { light: 1, heavy: 0.55 } },
  },
};
