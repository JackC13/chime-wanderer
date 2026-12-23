// Game: scenes, the fixed-step simulation, and hit resolution.
import { CONFIG as C } from './config.js';
import { Controls } from './input.js';
import { Fighter } from './fighter.js';
import { makeAI } from './ai.js';
import { STAGES, ENDING_RING0, ENDING_RING } from './stages.js';
import { FX } from './fx.js';
import { loadOutfit, saveOutfit, playerDef, normalizeOutfit } from './equip.js';
import { Progress } from './progress.js';
import { Run } from './run.js';
import { CAMS, PREFS, setPref } from './prefs.js';

// outfit multipliers (src/equip.js); bosses have none → 1
const mul = (f, k) => f.def[k] ?? 1;
// 連續闖關 card moves (src/cards.js): 震岳's ground wave and 殘影's after-image strike
const QUAKE_WAVE = { name: '震岳', kind: 'heavy', damage: 5, hitstun: 20, push: 14, knockdown: true, proj: { ground: true, speed: 9, range: 300, w: 40, h: 30, y: -15, x: 30 } };
const GHOST_HIT = { name: '殘影', kind: 'light', damage: 6, hitstun: 16, push: 10, ghost: true };
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export class Game {
  constructor(input, sfx, view) {
    this.input = input; this.sfx = sfx; this.view = view;
    this.fx = new FX();
    const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
    this.progress = new Progress({ unlockAll: q?.get('unlockall') === '1' });   // owned gear, 鐘羽, challenges
    this.owns = (s, id) => this.progress.owns(s, id);
    this.outfit = loadOutfit(this.owns);           // 紙娃娃 outfit (localStorage)
    this.player = new Fighter(playerDef(this.outfit), input.controls, 'player');
    this.equipNext = 'run';
    this.bossCtrl = new Controls();
    this.stages = STAGES;
    this.reward = null;                            // last fight's 鐘羽 / drops / challenges (src/rewardui.js)
    this.firstStage = Math.max(0, Math.min(STAGES.length - 1, (Number(q?.get('stage')) || 1) - 1));   // ?stage=2 → start at boss 2
    this.stageParam = !!q?.has('stage');          // ?stage= pins the start bell (tests); otherwise the title's pick
    this.stageIndex = this.firstStage;
    this.boss = new Fighter(this.stage.boss, this.bossCtrl, 'boss');
    this.ai = makeAI(this.stage.boss);
    this.player.airAttack = !!this.stage.airAttack;
    this.scene = 'title'; this.titleSel = null; this.helpOpen = false;
    this.runStats = [];
    this.paused = false; this.freezeT = 0;       // freezeT: brief hold after the phone is turned mid-fight
    this.time = 0; this.timeScale = 1;
    this.resetFight();
  }

  // 連續闖關: the current fight's stage (island + 小兵 / 鐘守) comes from the run
  get stage() { return (this.run && this.runStage) || this.stages[this.stageIndex]; }
  get lastStage() { return this.stageIndex === this.stages.length - 1; }
  // one line naming the fight (equip screen, pause menu, deck strip)
  stageLabel() {
    const st = this.stage;
    if (!this.run) return `${st.bell}・${st.island}　鐘守 ${st.boss.name}`;
    return `連續闖關 ${this.run.at + 1}/${this.run.total}・${st.island}　${st.minion ? '小兵' : '鐘守'} ${st.boss.name}`;
  }

  setStage(i) {
    this.stageIndex = i;
    this.boss.def = this.stage.boss;
    this.ai = makeAI(this.stage.boss);
    this.player.airAttack = !!this.stage.airAttack;   // 落岩 is taught at bell 4; bells 1–3 stay as they were
  }

  resetFight() {
    const mid = (C.arena.left + C.arena.right) / 2;
    this.player.reset(mid - 170, 1);
    this.boss.reset(mid + 170, -1);
    this.input.controls.reset(); this.bossCtrl.reset(); this.input.releaseAll();
    this.ai.reset(); this.fx.reset();
    this.frame = 0; this.hitstop = 0; this.slow = null; this.pendingSlow = null;
    this.timer = C.round.seconds * 60;
    this.winner = null; this.koText = ''; this.koTime = 0; this.introT = 0; this.timeUpInfo = null;
    this.stats = { maxCombo: 0, perfectBlocks: 0, perfectDodges: 0, frames: 0, backHits: 0, slowed: 0, hitsTaken: 0, landed: 0, bossRests: 0, switchHits: 0, pillarsCleared: 0 };
    this.comboShow = null; this.hint = null;
    this.seen = { block: false };
    this.hinted = new Set(); this.bigName = null;
    this.bellSwing = 0;
    this.shots = []; this.bells = [];             // 鳴's bolts and 繫鈴 bells
  }

  // 紙娃娃: swap gear (the equip screen calls this on every tap); takes effect from the next fight start
  setOutfit(o, save = true) {
    this.outfit = normalizeOutfit(o, this.owns);
    this.player.def = playerDef(this.outfit);
    if (save) saveOutfit(this.outfit);
  }

  // Equip screen before each fight (title → run, between bells, retry after a loss). next: 'run' | 'fight'
  openEquip(next) { this.equipNext = next; this.scene = 'equip'; this.paused = false; this.input.releaseAll(); }
  confirmEquip() {
    if (this.scene !== 'equip') return;
    this.sfx.play('ui');
    if (this.equipNext === 'rogue') this.startRogue();
    else if (this.equipNext === 'run') this.startRun(); else this.startFight();
  }

  // pay out the fight that just ended (鐘羽, first-clear drops, challenges) → this.reward, saved
  settle() {
    const won = this.winner === this.player, s = this.stats, b = this.boss;
    this.reward = this.progress.record({
      stageId: this.stage.id, won, perfectBlocks: s.perfectBlocks, perfectDodges: s.perfectDodges, hitsTaken: s.hitsTaken, bossRests: s.bossRests, switchHits: s.switchHits, pillarsCleared: s.pillarsCleared,
      sec: s.frames / 60, bossFrac: 1 - Math.max(0, b.hp) / b.def.hp, outfit: this.outfit,
    });
    return this.reward;
  }
  // 勝 / 敗 screen → on to the causeway, the ending, or the loss menu
  confirmReward() {
    if (this.scene !== 'reward') return;
    if (this.rewardPager?.()) return;              // landscape reward card: page two (挑戰達成) first
    this.sfx.play('ui');
    const won = this.winner === this.player;
    if (won && !this.lastStage) { this.scene = 'travel'; this.travelT = 0; }
    else if (won) { this.scene = 'result'; this.endT = 0; this.endStats = false; }   // the ending
    else { this.resetFight(); this.openEquip('fight'); }       // 再戰此鐘 (the loss card has the tip + 回標題)
  }
  // settings → 重置進度: fresh save, starting gear
  resetProgress() {
    this.progress.reset();
    this.setOutfit(this.outfit);
  }

  // title → equip → run from bell i (the title's bell tags; tap anywhere else = the remembered pick)
  get titlePick() { return this.stageParam ? this.firstStage : this.progress.pickIndex; }
  get titleAt() { return this.titleSel ?? this.titlePick; }        // the bell chosen in the title's row of seven
  titleOpen(i) { return this.stageParam ? i === this.firstStage : this.progress.bellOpen(i); }
  chooseBell(i) { if (!this.titleOpen(i)) { this.sfx.play('knock'); return; } if (i !== this.titleAt) this.sfx.play('ui'); this.titleSel = i; }
  // 鳴鐘: the bell sounds and swings while the equip screen fades in over it (src/render.js)
  ringTitle() { this.titleRing = this.time; this.sfx.play('endBell', this.titleAt); this.beginRun(this.titleAt); }
  beginRun(i) { this.runFrom = i; this.setStage(i); this.openEquip('run'); }
  startRun() { this.runStats = []; this.setStage(this.runFrom ?? this.firstStage); this.startFight(); }

  startFight() {
    this.resetFight();
    this.scene = 'intro'; this.paused = false;
    if (this.run) {                                // carried HP; 小兵 get a shorter clock
      this.player.hp = this.player.hpTrail = this.run.hp ?? this.player.def.hp;
      if (this.stage.minion) this.timer = C.run.minorSec * 60;
    } else if (!this.stageParam) this.progress.setPick(this.stage.id);   // reload / 回標題 → the title offers this bell
    this.sfx.play('start');
  }

  // ---------------- 連續闖關 (src/run.js) ----------------
  beginRogue() { this.run = null; this.runStage = null; this.openEquip('rogue'); }
  startRogue() {
    this.run = new Run(); this.runResult = null; this.runStats = [];
    this.progress.startRun();
    this.runFight();
  }
  runFight() {
    const r = this.run, st = r.stageFor();
    this.runStage = st;
    this.boss.def = st.boss; this.ai = makeAI(st.boss);
    this.player.def = r.def(playerDef(this.outfit));
    r.clampHp(playerDef(this.outfit));
    this.player.airAttack = !!st.airAttack || !!this.player.def.perks.dive;
    this.runV = (this.runV || 0) + 1;
    this.startFight();
  }
  // card screen (src/runui.js): pick card i / take the rest stop; when nothing is left on the table → next fight
  runPick(i) {
    if (this.scene !== 'runpick' || !this.run?.offer) return;
    this.run.pick(i); this.sfx.play('perfect'); this.runV++;
    this.runNext();
  }
  runRest(choice) {
    if (this.scene !== 'runpick' || !this.run?.rest || this.run.offer) return;
    if (choice === 'heal' && this.run.hp >= this.run.maxHp(playerDef(this.outfit))) return;   // full HP: only 再抽一張
    this.run.takeRest(choice, playerDef(this.outfit)); this.sfx.play(choice === 'heal' ? 'win' : 'ui'); this.runV++;
    this.runNext();
  }
  runNext() { if (!this.run.offer && !this.run.rest) this.runFight(); }
  // the run is over (lost, cleared or abandoned): pay 鐘羽 by progress, keep the best run
  endRun() {
    const r = this.run, pay = r.pay();
    this.runResult = { ...r.summary(), pay, ...this.progress.recordRun(r.summary(), pay) };
    this.scene = 'runend'; this.paused = false; this.runV++;
  }
  abandonRun() {
    if (!this.run) return;
    this.run.finish(false, playerDef(this.outfit), { hp: this.player.hp, sec: this.stats.frames / 60 });
    this.sfx.play('lose'); this.endRun();
  }
  // run-end card: 再闖一次 / 回標題
  runAgain() { if (this.scene === 'runend') { this.sfx.play('ui'); this.toTitle(); this.beginRogue(); } }

  get fighting() { return this.scene === 'fight' || this.scene === 'intro'; }

  setHint(text, sec = 4) { this.hint = { text, until: this.time + sec }; }
  guardKey() { return this.input.touchMode ? '「防」' : 'I／Shift'; }
  dodgeKey() { return this.input.touchMode ? '「閃」' : 'L／Space'; }
  lightKey() { return this.input.touchMode ? '「輕」' : 'J'; }
  jumpKey() { return !this.input.touchMode ? 'W' : this.view.mode === 'deck' ? '十字鍵「上」' : '搖桿上推'; }
  // Stage-specific tutorial text (src/stages.js); {guard}/{dodge} become the current control labels.
  stageText(key) {
    const t = this.stage.text[key];
    return t && t.replace('{guard}', this.guardKey()).replace('{dodge}', this.dodgeKey()).replace('{light}', this.lightKey()).replace('{jump}', this.jumpKey());
  }
  hintText(key, sec) {
    const t = this.stageText(key);
    if (t) this.setHint(t, sec);
  }
  hintOnce(key, sec) { if (!this.hinted.has(key)) { this.hinted.add(key); this.hintText(key, sec); } }

  // ---------------- real-time (per animation frame) ----------------
  realUpdate(dt) {
    this.time += dt;
    if (this.slow) { this.slow.t -= dt; if (this.slow.t <= 0) this.slow = null; }
    if (this.freezeT > 0) this.freezeT -= dt;
    this.timeScale = this.paused || this.freezeT > 0 ? 0 : (this.slow ? this.slow.scale : 1);
    this.input.fightControls = this.fighting && !this.paused;

    const events = this.input.takeEvents(), taps = this.input.takeTaps();
    // taps carry canvas CSS px (cx, cy); menu buttons live in the UI box (safe-area inset, own scale)
    const U = this.view.ui, toUI = (p) => (U ? { x: (p.cx - U.ox) / U.s, y: (p.cy - U.oy) / U.s } : p);
    const hitBtn = (btns) => taps.map(toUI).map((p) => btns.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h)).find(Boolean);

    switch (this.scene) {
      case 'title': {
        if (this.helpOpen) break;                    // 操作說明 is a DOM page (src/helpui.js)
        const b = hitBtn(this.titleBtns || []), step = events.includes('right') ? 1 : events.includes('left') ? -1 : 0, num = events.find((e) => e >= '1' && e <= '7');
        if (b?.id === 'bell') this.chooseBell(b.i); else if (num) this.chooseBell(num - 1);
        else if (step) { let i = this.titleAt + step; while (this.stages[i] && !this.titleOpen(i)) i += step; if (this.stages[i]) this.chooseBell(i); }
        else if (b?.id === 'go' || events.includes('enter')) this.ringTitle();
        else if (b?.id === 'rogue') { this.sfx.play('ui'); this.beginRogue(); }
        else if (b?.id === 'help') { this.sfx.play('ui'); this.helpOpen = true; }
        else if (b?.id === 'set') { this.sfx.play('ui'); this.equipTab = 'set'; this.beginRun(this.titleAt); }
        break;
      }
      case 'equip':                                  // the DOM overlay (src/equipui.js) drives taps
        if (this.helpOpen) break;
        if (events.includes('enter')) this.confirmEquip();
        else if (events.includes('escape')) this.toTitle();
        break;
      case 'travel':                                 // short walk between bells; tap / Enter skips
        this.travelT += dt;
        if (this.travelT > C.round.travelSec || (this.travelT > 0.6 && (taps.length || events.includes('enter')))) {
          this.setStage(this.stageIndex + 1); this.resetFight(); this.openEquip('fight');
        }
        break;
      case 'intro': case 'fight':
        if (this.paused) {
          const b = hitBtn(this.menuButtons());
          if (events.includes('escape') || events.includes('pause') || b?.id === 'resume' || (this.run && events.includes('enter'))) this.togglePause();
          else if (b?.seg) { setPref('cam', b.seg); this.sfx.play('ui'); }
          else if (b?.tap) b.tap();                // (配樂, with ?show=1)
          else if (b?.id === 'abandon') this.abandonRun();
          else if (b?.id === 'retry' || events.includes('enter')) this.startFight();
          else if (b?.id === 'title') this.toTitle();
        } else if (events.includes('escape') || events.includes('pause')) this.togglePause();
        break;
      case 'ko':
        this.koTime += dt;
        if (this.koTime > C.round.resultDelaySec && this.run) {      // 連續闖關: card pick, or the run is over
          const won = this.winner === this.player;
          if (won) this.runStats.push({ ...this.stats, stage: this.stage.id });
          this.run.finish(won, playerDef(this.outfit), { hp: this.player.hp, sec: this.stats.frames / 60 });
          this.sfx.play(won && !this.run.cleared ? 'win' : won ? 'win' : 'lose');
          if (this.run.over) this.endRun(); else { this.scene = 'runpick'; this.runV++; }
        } else if (this.koTime > C.round.resultDelaySec) {
          const won = this.winner === this.player;
          if (won) this.runStats.push({ ...this.stats, stage: this.stage.id });
          this.settle();
          this.scene = 'reward';                     // 勝 / 敗 screen (DOM overlay, src/rewardui.js)
          this.sfx.play(won ? 'win' : 'lose');
        }
        break;
      case 'runpick':                                // DOM overlay (src/runui.js); keys: 1–3 pick
        for (const [k, i] of [['1', 0], ['2', 1], ['3', 2]]) if (events.includes(k)) { if (this.run.offer) this.runPick(i); else if (this.run.rest) this.runRest(i === 0 ? 'heal' : 'card'); }
        break;
      case 'runend':
        if (events.includes('enter')) this.runAgain(); else if (events.includes('escape')) { this.sfx.play('ui'); this.toTitle(); }
        break;
      case 'reward':
        if (events.includes('escape') && this.winner !== this.player) this.toTitle();
        else if (events.includes('enter') || events.includes('escape')) this.confirmReward();
        break;
      case 'result': {                               // the ending
        const b = hitBtn(this.menuButtons());
        if (b?.id === 'stats') { this.endStats = !this.endStats; this.sfx.play('ui'); }
        else if (b?.id === 'retry' || events.includes('enter')) { this.sfx.play('ui'); this.runFrom = this.firstStage; this.setStage(this.firstStage); this.resetFight(); this.openEquip('run'); }
        else if (b?.id === 'title' || events.includes('escape')) this.toTitle();
        break;
      }
    }
  }

  freeze(sec) { this.freezeT = sec; }
  togglePause() { this.paused = !this.paused; this.input.releaseAll(); this.sfx.play('ui'); }
  toTitle() {
    if (this.run) { this.run = null; this.runStage = null; this.player.def = playerDef(this.outfit); }
    this.setStage(this.firstStage); this.resetFight(); this.scene = 'title'; this.paused = false; this.titleSel = null;
  }

  // Button rects in UI-box coords (view.ui, see src/main.js; shared by renderer + tap handling).
  menuButtons() {
    const U = this.view.ui || { w: this.view.w, h: this.view.h }, W = U.w, H = U.h, bh = 52, gap = 16;
    if (this.scene === 'result') {                   // the ending: 戰績 turns to the page of numbers and back
      const pw = W < 600 ? W : Math.max(348, W * 0.42), x = W - pw + 12, w = (pw - 24 - 2 * 8) / 3, y = H - bh - 12;
      return [['retry', '從頭再巡', 1], ['stats', this.endStats ? '看結局' : '戰績', 0], ['title', '回標題', 2]].map(([id, label, i]) => ({ id, label, x: x + i * (w + 8), y, w, h: bh }));
    }
    const cams = (y) => {                            // 鏡頭 (portrait only: landscape shows the whole stage)
      const cw = Math.min(110, (W - 100 - 16) / 3), x = (W - 3 * cw - 16 - 60) / 2 + 60;
      return this.view.cam ? CAMS.map(([k, label], i) => ({ id: 'cam-' + k, seg: k, on: PREFS.cam === k, label, x: x + i * (cw + 8), y, w: cw, h: 44 })) : [];
    };
    if (this.run) {                                  // run pause: 繼續 / 放棄闖關 (no free retry)
      const bw = Math.min(210, (W - 60 - gap) / 2), y = H - bh - 22;
      return [
        { id: 'resume', label: '繼續', x: W / 2 - bw - gap / 2, y, w: bw, h: bh },
        { id: 'abandon', label: '放棄闖關', x: W / 2 + gap / 2, y, w: bw, h: bh },
        ...cams(y - 60),
      ];
    }
    const bw = Math.min(190, (W - 40 - 2 * gap) / 3), y = H / 2 + 24;
    return [
      { id: 'resume', label: '繼續', x: W / 2 - bw * 1.5 - gap, y, w: bw, h: bh },
      { id: 'retry', label: '重新開始', x: W / 2 - bw / 2, y, w: bw, h: bh },
      { id: 'title', label: '回標題', x: W / 2 + bw / 2 + gap, y, w: bw, h: bh },
      ...cams(y + bh + 28),
    ];
  }

  // ---------------- fixed 60 Hz step ----------------
  step() {
    if (this.scene === 'title' || this.scene === 'travel' || this.scene === 'equip' || this.scene === 'reward' || this.scene === 'runpick' || this.scene === 'runend') { this.fx.update(); return; }
    if (this.scene === 'intro') {
      if (++this.introT >= C.round.introFrames) {
        this.scene = 'fight';
        this.input.controls.press = {};
        this.hintText('open', 6);
      }
    }
    if ((this.scene === 'result' || this.scene === 'ko') && this.winner === this.player) this.bellSwing += 1;
    if (this.scene === 'result' && this.winner === this.player) {    // ending: every bell of the run rings in turn
      this.endT = (this.endT || 0) + 1;
      const k = (this.endT - ENDING_RING0) / ENDING_RING, sk = this.stages[k];
      if (Number.isInteger(k) && sk && (this.runStats.some((r) => r.stage === sk.id) || this.progress?.cleared(sk.id))) this.sfx.play('endBell', k);
    }

    this.input.frame = this.frame;
    this.input.sample();
    this.fx.update();

    const p = this.player, b = this.boss;
    if (this.hitstop > 0) {
      this.hitstop--;
      p.savePrev(); b.savePrev();
      if (this.hitstop === 0 && this.pendingSlow) { this.slow = this.pendingSlow; this.pendingSlow = null; }
      return;
    }
    this.frame++;
    this.input.frame = this.frame;
    this.ai.update(this);
    p.savePrev(); b.savePrev();
    p.update(this, b);
    b.update(this, p);
    this.recordGhosts(p); this.recordGhosts(b);
    if (p.def.perks?.ghost && this.scene === 'fight') this.afterimage(p, b);
    this.separate();
    this.updateShots();

    if (this.scene === 'fight') {
      this.stats.frames++;
      this.resolveHits();
      p.shotPass = p.state === 'dodge' ? C.dodge.shotGrace : Math.max(0, (p.shotPass || 0) - 1);   // a roll carries you through stones
      this.resolveShots();
      if (this.scene === 'fight' && --this.timer <= 0) this.timeUp();
      if (this.timer === 15 * 60) this.setHint('剩 15 秒 —— 時間到時比雙方剩餘血量（%），高的一方勝', 5);
      this.ai.tutorial(this);
    }
  }

  separate() {
    const p = this.player, b = this.boss, A = C.arena;
    const vaulting = (f) => f.state === 'attack' && f.move.vault && f.airborne;   // 撐地躍 sails over the boss
    if (p.state !== 'dodge' && b.state !== 'dodge' && !vaulting(p) && !vaulting(b)) {
      const min = (p.def.hurt.w + b.def.hurt.w) / 2 - 8;
      const dx = b.x - p.x;
      if (Math.abs(dx) < min) {
        const dir = dx === 0 ? p.facing : Math.sign(dx), push = (min - Math.abs(dx)) / 2;
        p.x -= dir * push; b.x += dir * push;
      }
    }
    for (const f of [p, b]) {
      const hw = f.def.hurt.w / 2;
      f.x = Math.max(A.left + hw, Math.min(A.right - hw, f.x));
    }
    // if one got pinned to a wall the other takes the rest of the push
    const min = (p.def.hurt.w + b.def.hurt.w) / 2 - 8;
    if (p.state !== 'dodge' && b.state !== 'dodge' && Math.abs(b.x - p.x) < min - 0.5) {
      const dir = Math.sign(b.x - p.x) || p.facing;
      const pinnedP = p.x <= A.left + p.def.hurt.w / 2 + 0.5 || p.x >= A.right - p.def.hurt.w / 2 - 0.5;
      if (pinnedP) b.x = p.x + dir * min; else p.x = b.x - dir * min;
    }
  }

  recordGhosts(f) {
    if (f.ghostT > 0) {
      f.ghostT--;
      if (f.ghostT % 3 === 0) { f.ghosts.unshift({ x: f.x, y: f.y, facing: f.facing, pose: f.pose.slice() }); f.ghosts.length = Math.min(3, f.ghosts.length); }
    } else if (f.ghosts.length && this.frame % 3 === 0) f.ghosts.pop();
  }

  // ---------------- move callbacks ----------------
  onMoveStart(f, m) {
    if (f === this.boss) {
      this.sfx.play(m.warnSfx || 'warn');          // telegraph bell
      if (m.glow === 'belt') f.jingleT = (m.tell || 0) + m.startup;   // 甘寧's belt bells shake through the tell
      if (this.scene === 'fight') this.ai.onMoveStart(this, f, m);
    }
  }

  onActive(f, m) {
    if (m.shots || m.bell) {                         // ranged: bolts make their own sound; 繫鈴 is thrown here
      if (m.bell) this.throwBell(f, m);
      if (m.proj?.ground) { this.fx.dust(f.x + f.facing * 40, C.arena.groundY, 10); this.fx.addShake(C.shake.heavy, f.facing); }
    } else if (m.shockwave) {
      this.fx.wave(f.x + f.facing * 30, C.arena.groundY, f.facing);
      this.fx.dust(f.x + f.facing * 40, C.arena.groundY, 8);
      this.fx.addShake(C.shake.light, f.facing);
      this.sfx.play('shock');
    } else this.sfx.play(m.kind === 'heavy' ? 'whiffHeavy' : 'whiff');
  }

  // ---------------- hits ----------------
  resolveHits() {
    const p = this.player, b = this.boss;
    const hp = p.activeHitbox(), hb = b.activeHitbox();
    const pHits = hp && overlap(hp, b.hurtbox()), bHits = hb && overlap(hb, p.hurtbox());
    const pm = p.move, bm = b.move;                                  // a trade applies both hits
    if (pHits) this.applyHit(p, b, hp, pm);
    if (bHits && this.scene === 'fight') this.applyHit(b, p, hb, bm);
  }

  applyHit(a, t, box, m = a.move) {
    const dir = a.facing, H = C.hitstop;
    if (m.groundOnly && t.airborne) return;                         // 震地 can't touch airborne targets
    const hurt = t.hurtbox();
    const cx = (Math.max(box.x, hurt.x) + Math.min(box.x + box.w, hurt.x + hurt.w)) / 2;
    const cy = (Math.max(box.y, hurt.y) + Math.min(box.y + box.h, hurt.y + hurt.h)) / 2;

    if (t.isInvuln()) {
      // Perfect dodge: the hit arrived within the first frames of the i-frame window.
      if (t === this.player && t.state === 'dodge' && !t.dodgePerfect && t.t - C.dodge.invulnFrom <= C.dodge.perfectLookback) {
        t.dodgePerfect = true; t.empowered = true; t.ghostT = 18;
        a.hitDone = true;
        this.stats.perfectDodges++;
        this.slow = { scale: C.dodge.bulletScale, t: C.dodge.bulletSec, kind: 'dodge' };
        this.fx.text(t.x, t.y - 170, '完美閃避', 24, '#c9a7ff', { life: 50 });
        this.sfx.play('perfectDodge');
      }
      return;
    }
    a.hitDone = true;

    // ---- guard ----
    // 撐地躍 cross-up: the vault carried the attacker over to the target's other side → the guard faces the wrong way
    const crossed = m.crossUp && a.vaultFrom && Math.sign(t.x - a.x) === -a.vaultFrom;
    if (crossed) this.fx.text(t.x, t.y - t.def.hurt.h - 40, '越身', 22, '#ffd36b');
    if ((t.state === 'guard' || t.state === 'blockstun') && m.unblockable && t === this.player) this.ai.onUnblockable?.(this, t);
    if ((t.state === 'guard' || t.state === 'blockstun') && !crossed && !m.unblockable) {
      const c = t.ctrl, B = C.block;
      const perfect = t.state === 'guard' && t.def.canPerfectBlock !== false && this.frame - c.guardDownAt <= B.perfectWindow + (t.def.perks?.pgWindow || 0) && c.guardDownAt - c.guardUpAt >= B.perfectRelock;
      this.seen.block = true;
      if (perfect) return this.perfectBlock(a, t, cx, cy);
      const chip = Math.max(1, Math.round(m.damage * B.damageMult * mul(a, 'atkMult') * mul(t, 'defMult') * (1 + (a.def.perks?.chip || 0))));
      t.spend(m.damage * (m.kind === 'heavy' ? B.heavyStaminaMult : B.staminaMult) + (m.guardBreak || 0));
      this.blockedDrain(a, t);
      t.hp -= chip;                                                  // chip can KO (no 1-HP turtle stalls)
      if (t.hp <= 0) return this.ko(a, t, cx, cy);
      this.lowHpWarn(t);
      t.setState('blockstun', true); t.timer = Math.round(m.hitstun * B.blockstunMult);
      t.kb = dir * m.push * B.pushMult;
      this.wallPush(a, t, m.push);
      this.hitstop = H.block;
      this.fx.sparks(cx, cy, dir, 3, 6, '#9fe8ff');
      this.fx.burst(cx, cy, dir, 'block');
      this.fx.addShake(C.shake.block, dir);
      this.sfx.play('block');
      if (m.guardBreak) this.fx.text(cx, cy - 30, '破防', 22, '#ff9c3a');
      if (t.stamina <= 0) this.exhaust(t);
      if (t === this.player) this.hintOnce('blocked', 5);
      return;
    }

    // ---- hit ----
    let dmg = m.damage * mul(a, 'atkMult') * mul(t, 'defMult');      // 攻 / 防
    dmg *= Math.max(C.combo.minMult, 1 - C.combo.decay * t.combo);
    if (t.state === 'exhausted') dmg *= C.stamina.exhaustDamageMult;
    if (a.empowered) { dmg *= 1 + C.dodge.perfectDamageBonus + (a.def.perks?.dodgeBonus || 0); a.empowered = false; }
    const K = a.def.perks;                                           // 連續闖關 cards (src/cards.js)
    if (K) {
      if (K.desperate && a.hp < a.def.hp * 0.3) dmg *= 1 + K.desperate;
      if (K.counter && m.counter) dmg *= 1 + K.counter;
      if (K.first && !this.stats.landed) { dmg *= 1 + 2 * K.first; this.fx.text(t.x, t.y - t.def.hurt.h - 40, '先聲', 22, '#ffd36b'); }
    }
    // 鳴: planted mid-shot she can't turn — a hit on her back lands harder
    const backHit = t.def.backHitMult && t.state === 'attack' && Math.sign(a.x - t.x) === -t.facing;
    if (backHit) { dmg *= t.def.backHitMult; this.stats.backHits++; this.fx.text(t.x, t.y - t.def.hurt.h - 40, '背後！', 22, '#ffd36b'); }
    dmg = Math.max(1, Math.round(dmg));

    // 崩岩 hyper armor: absorb one light hit (damage still applies).
    if (t.state === 'attack' && t.move.armor && t.armorLeft > 0 && m.kind === 'light' &&
        t.mf >= t.move.armor.from && t.mf <= t.move.armor.to) {
      t.armorLeft--; t.hp -= dmg; t.armorFlash = 8;
      if (t === this.player) this.stats.hitsTaken++;
      this.hitstop = H.armor;
      this.fx.sparks(cx, cy, dir, 3, 6, '#ffd27a');
      this.fx.text(t.x, t.y - 175, '護體', 22, '#ffcf5a');
      this.fx.text(cx, cy - 10, String(dmg), C.fx.numberSize.light, t === this.player ? '#ff6b6b' : '#ffffff');
      this.sfx.play('armor');
      if (t.hp <= 0) this.ko(a, t, cx, cy);
      return;
    }

    t.combo++;
    t.hp -= dmg;
    if (t === this.player) this.stats.hitsTaken++;
    if (a === this.player) this.stats.landed++;
    if (K?.drain && a.hp > 0) a.hp = Math.min(a.def.hp, a.hp + K.drain);
    if (K?.quake && m.kind === 'heavy' && !m.ghost && t.hp > 0) this.quakeWave(a);
    t.move = null; t.moveName = null;
    const heavy = m.kind === 'heavy';
    // 磐山 broken after a perfect-guarded 崩岩: the stun keeps running through your hits, and he barely slides
    const hold = t.broken && (t.state === 'stagger' || t.state === 'hitstun') ? t.timer : 0;
    if (m.knockdown || t.airborne) {
      t.setState('knockdown', true); t.timer = C.hitstun.knockdown;
      t.vy = Math.min(t.vy, -5); t.vx = dir * 2;
    } else {
      t.setState('hitstun', true); t.timer = Math.max(Math.round(m.hitstun * mul(t, 'poiseMult')), hold);   // 韌
      if (m.launch && !hold) t.vy = -m.launch;                       // 挑棍 pops the target up (a follow-up hit knocks it down)
    }
    t.kb = dir * m.push * (hold ? 0.3 : 1) * (m.knockdown ? 1 : mul(t, 'poiseMult'));
    if (!hold) this.wallPush(a, t, m.push);
    t.wobbleV -= heavy ? 0.35 : 0.2;
    t.flash = heavy ? C.flash.heavy : C.flash.light;

    const [count, life] = heavy ? C.fx.sparkHeavy : C.fx.sparkLight;
    const col = t === this.player ? '#ff8a5c' : '#fff3c4';
    this.fx.sparks(cx, cy, dir, count, life, col);
    this.fx.burst(cx, cy, dir, heavy ? 'heavy' : 'hit');
    if (heavy) this.fx.ring(cx, cy, col, 34, 8);
    const size = m.counter ? C.fx.numberSize.counter : heavy ? C.fx.numberSize.heavy : C.fx.numberSize.light;
    const numCol = t === this.player ? '#ff6b6b' : m.counter ? '#5ee7ff' : heavy ? '#ffa94d' : '#ffffff';
    this.fx.text(cx, cy - 16, String(dmg), size, numCol);
    this.hitstop = heavy ? H.heavy : H.light;
    this.fx.addShake(m.knockdown ? C.shake.launch : heavy ? C.shake.heavy : C.shake.light, dir);
    this.sfx.play(heavy ? 'hitHeavy' : 'hit');

    if (a === this.player) {
      this.stats.maxCombo = Math.max(this.stats.maxCombo, t.combo);
      this.comboShow = { n: t.combo, at: this.time };
    }
    if (t.hp <= 0) this.ko(a, t, cx, cy);
  }

  // ---------------- 連續闖關 card effects ----------------
  // 震岳: a heavy hit stamps out a ground wave from the attacker (it can catch the target as it slides away)
  quakeWave(a) {
    const m = QUAKE_WAVE;
    this.spawnShot(a, m, 0);
    this.fx.dust(a.x + a.facing * 40, C.arena.groundY, 8); this.fx.addShake(C.shake.light, a.facing);
  }
  // 殘影: mid-roll, an after-image left where the roll began strikes anything standing there
  afterimage(p, b) {
    if (p.state === 'dodge' && p.t === 1) p.ghostFrom = p.x;
    if (p.state !== 'dodge' || p.t !== 10 || p.ghostFrom == null) return;
    const x = p.ghostFrom; p.ghostFrom = null;
    p.ghostT = Math.max(p.ghostT, 12);
    if (Math.abs(b.x - x) > 96 || b.isInvuln() || b.state === 'ko') return;
    const box = { x: Math.min(x, b.x) - 10, y: p.y - 120, w: Math.abs(b.x - x) + 20, h: 90 };
    const f = p.facing; p.facing = Math.sign(b.x - x) || p.facing;
    const done = p.hitDone; this.applyHit(p, b, box, GHOST_HIT); p.hitDone = done; p.facing = f;
    this.fx.text(x, p.y - 150, '殘影', 22, '#c9a7ff');
  }

  // ---------------- 鳴's bolts (輕弦 / 連弦) and bells (繫鈴) ----------------
  spawnShot(f, m, i) {
    const P = m.proj;
    this.shots.push({ owner: f, move: m, x: f.x + f.facing * (P.x ?? 40), y: f.y + P.y, vx: f.facing * P.speed, w: P.w, h: P.h, age: 0, dodged: false, dead: false,
      ground: !!P.ground, life: P.range ? Math.round(P.range / P.speed) : Infinity });
    this.sfx.play(P.ground ? 'shock' : i ? 'twang2' : 'twang');
  }

  shotBox(s) { return { x: s.x - s.w / 2, y: s.y - s.h / 2, w: s.w, h: s.h }; }

  updateShots() {
    const A = C.arena;
    for (const s of this.shots) {
      s.x += s.vx; s.age++;
      if (s.x < A.left - 80 || s.x > A.right + 80 || s.age > s.life) s.dead = true;
      if (s.ground && s.age % 4 === 0 && !s.dead) this.fx.dust(s.x, A.groundY, 1);   // 震地 wave kicks up grit
      if (s.ground && (s.x < A.left || s.x > A.right)) s.dead = true;                  // breaks on the wall
    }
    for (const b of this.bells) {
      b.t++;
      if (b.t <= b.flight) { const k = b.t / b.flight; b.x = b.x0 + (b.tx - b.x0) * k; b.y = b.y0 + (C.arena.groundY - b.y0) * k - Math.sin(k * Math.PI) * 120; }
      if (b.t === b.flight) { this.sfx.play('bellLand'); if (this.scene === 'fight') this.ai.onBellLand?.(this, b); }
      if (b.t === b.flight + b.arm) this.ringBell(b);
      if (b.t > b.flight + b.arm + 24) b.dead = true;
    }
    this.shots = this.shots.filter((s) => !s.dead);
    this.bells = this.bells.filter((b) => !b.dead);
  }

  throwBell(f, m) {
    const B = m.bell, A = C.arena, p = f === this.boss ? this.player : this.boss;
    const tx = Math.max(A.left + 30, Math.min(A.right - 30, p.x));
    this.bells.push({ owner: f, x0: f.x + f.facing * 20, y0: f.y - 110, x: f.x, y: f.y - 110, tx, t: 0, ...B });
    this.sfx.play('whiff');
  }

  ringBell(b) {
    const t = b.owner === this.boss ? this.player : this.boss;
    this.fx.ring(b.x, C.arena.groundY - 8, '#ffe39a', b.radius, 18);
    this.fx.ring(b.x, C.arena.groundY - 8, '#ffffff', b.radius * 0.6, 12);
    this.sfx.play('bellRing');
    if (this.scene !== 'fight' || t.state === 'ko') return;
    if (Math.abs(t.x - b.x) <= b.radius && C.arena.groundY - t.y < 60) {
      t.slowT = b.slowFrames; t.slowMult = 1 - b.slow;
      this.stats.slowed++;
      this.fx.text(t.x, t.y - t.def.hurt.h - 30, '減速', 24, '#9fd8ff');
      if (t === this.player) this.hintOnce('slowed', 3.5);
    }
  }

  resolveShots() {
    for (const s of this.shots) {
      if (s.dead) continue;
      const t = s.owner === this.boss ? this.player : this.boss;
      if (overlap(this.shotBox(s), t.hurtbox())) this.shotHit(s, t);
    }
  }

  // A bolt reaching its target: dodge (pass-through, maybe perfect), guard (chip / perfect deflect), armor, or hit.
  shotHit(s, t) {
    const m = s.move, dir = Math.sign(s.vx), H = C.hitstop, cx = s.x, cy = s.y;
    if (t.isInvuln() || (t === this.player && t.shotPass > 0)) {
      if (t === this.player && t.isInvuln() && t.state === 'dodge' && !s.dodged && !t.dodgePerfect && t.t - C.dodge.invulnFrom <= C.dodge.perfectLookback) {
        t.dodgePerfect = true; t.empowered = true; t.ghostT = 18;
        this.stats.perfectDodges++;
        this.slow = { scale: C.dodge.bulletScale, t: C.dodge.bulletSec, kind: 'dodge' };
        this.fx.text(t.x, t.y - 170, '完美閃避', 24, '#c9a7ff', { life: 50 });
        this.sfx.play('perfectDodge');
      }
      s.dodged = true;                                   // flies on past
      return;
    }
    s.dead = true;
    if ((t.state === 'guard' || t.state === 'blockstun') && m.unblockable) this.ai.onUnblockable?.(this, t);
    if ((t.state === 'guard' || t.state === 'blockstun') && !m.unblockable) {
      const c = t.ctrl, B = C.block;
      const perfect = t.state === 'guard' && t.def.canPerfectBlock !== false && this.frame - c.guardDownAt <= B.perfectWindow + (t.def.perks?.pgWindow || 0) && c.guardDownAt - c.guardUpAt >= B.perfectRelock;
      this.seen.block = true;
      if (t === this.player) this.ai.onShotBlocked?.(this, perfect);
      if (perfect) {                                     // 彈開: no damage, stamina back, no 回砸 (she's out of reach)
        t.stamina = Math.min(t.staminaMax, t.stamina + t.def.perfectBlockStamina);
        this.blockedDrain(s.owner, t);
        if (t === this.player) this.stats.perfectBlocks++;
        this.hitstop = H.block;
        this.fx.ring(cx, cy, '#7ff3ff', C.fx.ringRadius * 0.8, C.fx.ringFrames);
        this.fx.sparks(cx, cy, -dir, 5, 8, '#bff8ff');
        this.fx.addShake(C.shake.block, -dir);
        this.fx.text(t.x, t.y - 175, '彈開', 24, '#5ee7ff');
        this.sfx.play('perfect');
        if (t === this.player) this.hintOnce('deflect', 4);
        return;
      }
      t.spend(m.damage * B.staminaMult);
      this.blockedDrain(s.owner, t);
      t.hp -= Math.max(1, Math.round(m.damage * B.damageMult * mul(t, 'defMult')));
      if (t.hp <= 0) return this.ko(s.owner, t, cx, cy);
      this.lowHpWarn(t);
      t.setState('blockstun', true); t.timer = Math.round(m.hitstun * B.blockstunMult);
      t.kb = dir * m.push * B.pushMult;
      this.hitstop = H.block;
      this.fx.sparks(cx, cy, -dir, 3, 6, '#9fe8ff');
      this.fx.burst(cx, cy, -dir, 'block');
      this.fx.addShake(C.shake.block, dir);
      this.sfx.play('block');
      if (t.stamina <= 0) this.exhaust(t);
      if (t === this.player) this.hintOnce('blocked', 5);
      return;
    }
    let dmg = m.damage * mul(t, 'defMult') * Math.max(C.combo.minMult, 1 - C.combo.decay * t.combo);
    if (t.state === 'exhausted') dmg *= C.stamina.exhaustDamageMult;
    dmg = Math.max(1, Math.round(dmg));
    // 崩岩 armor shrugs a bolt off (礪岩 > 鳴弦)
    if (!m.unblockable && t.state === 'attack' && t.move.armor && t.armorLeft > 0 && t.mf >= t.move.armor.from && t.mf <= t.move.armor.to) {
      t.armorLeft--; t.hp -= dmg; t.armorFlash = 8;
      if (t === this.player) this.stats.hitsTaken++;
      this.hitstop = H.armor;
      this.fx.sparks(cx, cy, dir, 3, 6, '#ffd27a');
      this.fx.text(t.x, t.y - 175, '護體', 22, '#ffcf5a');
      this.fx.text(cx, cy - 10, String(dmg), C.fx.numberSize.light, '#ff6b6b');
      this.sfx.play('armor');
      if (t.hp <= 0) this.ko(s.owner, t, cx, cy);
      return;
    }
    t.combo++;
    t.hp -= dmg;
    if (t === this.player) this.stats.hitsTaken++;
    t.move = null; t.moveName = null;
    if ((t.airborne && !m.pebble) || m.knockdown) { t.setState('knockdown', true); t.timer = C.hitstun.knockdown; t.vy = Math.min(t.vy, -5); t.vx = dir * 2; }
    else { t.setState('hitstun', true); t.timer = Math.round(m.hitstun * mul(t, 'poiseMult')); }   // 瓊英's pebbles (m.pebble) don't floor you mid-jump
    t.kb = dir * m.push * (t.state === 'knockdown' ? 1 : mul(t, 'poiseMult'));
    const heavy = m.kind === 'heavy';
    t.wobbleV -= heavy ? 0.35 : 0.2; t.flash = heavy ? C.flash.heavy : C.flash.light;
    this.fx.sparks(cx, cy, dir, ...(heavy ? C.fx.sparkHeavy : C.fx.sparkLight), '#ff8a5c');
    this.fx.text(cx, cy - 16, String(dmg), heavy ? C.fx.numberSize.heavy : C.fx.numberSize.light, '#ff6b6b');
    this.hitstop = heavy ? H.heavy : H.light;
    this.fx.addShake(m.knockdown ? C.shake.launch : C.shake.light, dir);
    this.sfx.play(heavy ? 'hitHeavy' : 'hit');
    if (t.hp <= 0) this.ko(s.owner, t, cx, cy);
  }

  // Knockback into a wall pushes the attacker back instead.
  wallPush(a, t, push) {
    const A = C.arena, hw = t.def.hurt.w / 2;
    if (t.x - hw <= A.left + push || t.x + hw >= A.right - push) a.kb = -a.facing * push * 0.6;
  }

  perfectBlock(a, t, cx, cy) {
    const B = C.block;
    t.stamina = Math.min(t.staminaMax, t.stamina + t.def.perfectBlockStamina);
    let stun = a.remainingMoveFrames() + B.attackerExtraStun;
    // 磐山's 崩岩: broken for breakStun frames after 回砸 connects (CONCEPT §7.1④ "硬直 30 幀")
    const brk = a.move?.breakStun;
    if (brk) {
      stun = (t.def.counterMove ? t.def.moves[t.def.counterMove].startup + 1 : 0) + brk;
      a.broken = true;
      this.fx.text(a.x, a.y - a.def.hurt.h - 36, '破綻', 26, '#ffe08a', { life: 50 });
      if (this.scene === 'fight') this.ai.onBroken?.(this);
    }
    a.move = null; a.moveName = null; a.setState('stagger', true); a.timer = stun;
    a.kb = a.facing * -4;
    this.hitstop = C.hitstop.perfect;
    this.pendingSlow = { scale: C.slowmo.perfectBlock[0], t: C.slowmo.perfectBlock[1], kind: 'perfect' };
    this.fx.ring(cx, cy, '#7ff3ff', C.fx.ringRadius, C.fx.ringFrames);
    this.fx.ring(cx, cy, '#ffffff', C.fx.ringRadius * 0.6, C.fx.ringFrames);
    this.fx.sparks(cx, cy, -a.facing, 5, 8, '#bff8ff');
    this.fx.flash = C.fx.perfectScreenFlash;
    this.fx.addShake(C.shake.perfect, -a.facing);
    this.fx.text(t.x, t.y - 175, '完美格擋', 26, '#5ee7ff', { life: 50 });
    this.sfx.play('perfect');
    if (t === this.player) this.stats.perfectBlocks++;
    const K = t.def.perks;
    if (K?.pgHeal) { t.hp = Math.min(t.def.hp, t.hp + K.pgHeal); this.fx.text(t.x, t.y - 200, `+${K.pgHeal}`, 20, '#8af0a0'); }
    if (K?.pgSlow) { a.slowT = 120; a.slowMult = 0.6; this.sfx.play('bellRing'); this.fx.ring(a.x, C.arena.groundY - 8, '#ffe39a', 80, 16); }
    if (t.def.counterMove) { t.faceToward(a); t.startMove(t.def.counterMove, this); }   // 磐立 → 回砸
  }

  // 甘寧 (def.blockedCost): every hit of his you guard costs HIM 氣 too — guarding is how you wear him down
  blockedDrain(a, t) {
    const n = a.def.blockedCost;
    if (!n || t !== this.player) return;
    a.spend(n);
    if (this.scene === 'fight') this.ai.onDrained?.(this, a);
  }
  // 甘寧 chooses to stop and breathe (喘氣): the 喘息 state, but 氣 refills fast (Fighter.resting); hits break it
  rest(f, frames) {
    f.move = null; f.moveName = null;
    f.setState('exhausted', true); f.timer = frames; f.resting = true;
    this.stats.bossRests++;
    this.fx.text(f.x, f.y - f.def.hurt.h - 30, '喘氣', 24, '#d8d8d8');
    this.sfx.play('exhaust');
  }

  // 喘息: stamina emptied (guard drained, or a boss's chained back-steps).
  exhaust(t) {
    t.move = null; t.moveName = null;
    t.setState('exhausted', true); t.timer = Math.round(C.stamina.exhaustFrames * (1 - Math.min(0.75, t.def.perks?.exhaustCut || 0)));
    this.fx.text(t.x, t.y - t.def.hurt.h - 30, '喘息', 24, '#d8d8d8');
    this.sfx.play('exhaust');
  }

  // 殘血: once per fight, when blocking can finish you
  lowHpWarn(t) {
    if (t !== this.player || t.hp > t.def.hp * 0.15 || this.hinted.has('lowHp')) return;
    this.hinted.add('lowHp');
    this.setHint('殘血 —— 擋格的磨損也會打倒你，找空檔翻滾脫身', 4);
    this.fx.text(t.x, t.y - t.def.hurt.h - 50, '殘血', 26, '#ff5a4a', { life: 60 });
  }

  ko(a, t, cx, cy) {
    t.hp = 0; t.move = null; t.moveName = null;
    t.setState('ko', true); t.vy = -7; t.vx = a.facing * 3; t.kb = a.facing * 6;
    this.winner = a; this.koText = 'KO';
    this.scene = 'ko'; this.koTime = 0;
    this.hitstop = C.hitstop.ko;
    this.pendingSlow = { scale: C.slowmo.ko[0], t: C.slowmo.ko[1], kind: 'ko' };
    this.fx.addShake(C.shake.ko, a.facing);
    this.fx.ring(cx, cy, '#ffffff', 70, 16);
    this.fx.flash = 0.12;
    this.sfx.play('ko');
    this.input.releaseAll();
  }

  // time-up: higher remaining HP % wins (a tie goes to the player); the rule is shown on the banner + card
  timeUp() {
    const p = this.player, b = this.boss, pp = Math.ceil(100 * Math.max(0, p.hp) / p.def.hp), bp = Math.ceil(100 * Math.max(0, b.hp) / b.def.hp);
    this.winner = pp >= bp ? p : b;
    this.timeUpInfo = { p: pp, b: bp, boss: b.def.name.split('·').pop().trim() };
    this.koText = '時間到';
    this.scene = 'ko'; this.koTime = 0;
    this.sfx.play('ko');
  }
}
