// Boss AI: weighted-random decisions on a 15–30 frame clock (CONCEPT §8).
// An AI only writes to its boss's Controls object — same rules, stamina and frame data as the player.
// Each boss picks an AI by `def.ai.type`; tutorial hints for that fight live with its AI.
import { CONFIG } from './config.js';

const PUNISHABLE = new Set(['hitstun', 'stagger', 'exhausted', 'land', 'getup']);
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

class BaseAI {
  reset() {
    this.mode = 'observe'; this.timer = 30;
    this.lastAttackStart = -999; this.history = [];
    this.noticeAt = -1;
  }

  set(mode, frames) { this.mode = mode; this.timer = frames; }

  // Slow reaction to the player's attacks (no input reading): maybe guard `reaction` frames later.
  slowReaction(g) {
    const b = g.boss, p = g.player, A = b.def.ai, now = g.frame;
    if (p.state === 'attack' && p.mf === 1) this.noticeAt = now + A.reaction;
    if (now === this.noticeAt && b.actionable && Math.random() < A.defenseChance) this.set('guard', A.guardFrames);
  }

  // Shared movement modes; returns whether the boss guards this frame.
  steer(c, dir, dist, A) {
    switch (this.mode) {
      case 'guard': return true;
      case 'approach': c.moveX = dir; if (dist <= A.attackRange) this.timer = 0; break;
      case 'retreat': c.moveX = -dir; break;
    }
    return false;
  }

  tryAttack(g, punishable) {
    const b = g.boss, p = g.player, A = b.def.ai, now = g.frame;
    if (now - this.lastAttackStart < A.minAttackInterval) return false;
    const punish = punishable ?? (PUNISHABLE.has(p.state) || (p.state === 'attack' && p.mf > 12));
    if (Math.random() >= Math.min(1, A.attackChance * (punish ? A.punishMult : 1))) return false;
    const action = this.pickAttack(A, g);
    g.bossCtrl.pressAt(action, now);
    this.lastAttackStart = now;
    this.history.push(action); if (this.history.length > 5) this.history.shift();
    this.set('observe', A.decideMin);
    return true;
  }

  pickAttack(A, g, weights = A.weights) {
    const h = this.history, n = A.repeatLimit;
    const entries = Object.entries(weights).map(([action, w]) => {
      const repeated = h.length >= n && h.slice(-n).every((x) => x === action);
      return [action, repeated ? w * A.repeatPenalty : w];
    });
    let total = entries.reduce((s, [, w]) => s + w, 0), r = Math.random() * total;
    for (const [action, w] of entries) { if ((r -= w) <= 0) return action; }
    return entries[0][0];
  }

  // hooks
  onMoveStart() {}
  tutorial() {}
}

// ① 石階匠・岩伯 — plods in, telegraphed punch / sweep, long whiff recovery.
export class BruteAI extends BaseAI {
  update(g) {
    const b = g.boss, p = g.player, c = g.bossCtrl, A = b.def.ai, now = g.frame;
    c.moveX = 0; c.down = false;
    if (g.scene !== 'fight') { c.setGuard(false, now); return; }
    const dx = p.x - b.x, dist = Math.abs(dx), dir = Math.sign(dx) || 1;
    this.slowReaction(g);
    // 小兵 strings (CONFIG.minions.*.ai.chain): sometimes follow a light with its chained second hit
    if (A.chain && b.move?.chain && b.mf === (b.move.tell || 0) + b.move.startup + b.move.active && Math.random() < A.chain) c.pressAt('light', now);
    c.setGuard(this.steer(c, dir, dist, A), now);
    if (--this.timer > 0) return;
    if (!b.actionable) { this.timer = 1; return; }
    this.decide(g, dist);
  }

  decide(g, dist) {
    const b = g.boss, p = g.player, A = b.def.ai, R = Math.random;
    const wait = rand(A.decideMin, A.decideMax);
    if (b.stamina < A.lowStamina) {                 // conservative mode: guard or back off
      if (R() < 0.5) this.set('guard', A.guardFrames); else this.set('retreat', 24);
      return;
    }
    // 小兵 wall gap (ai.wallGap): with you pinned to a wall he sometimes eases off, so you can slip out
    const W = CONFIG.arena;
    if (A.wallGap && (p.x - W.left < 130 || W.right - p.x < 130) && R() < A.wallGap) { this.set('retreat', rand(30, 48)); return; }
    if (dist > A.attackRange) { this.set('approach', 30); return; }
    if (this.tryAttack(g)) return;
    const r = R();
    if (p.state === 'attack' && r < A.defenseChance) this.set('guard', A.guardFrames);
    else if (r < 0.3) this.set('retreat', rand(12, 25));
    else if (r < 0.5 && dist > 70) this.set('approach', 10);
    else this.set('observe', wait);
  }

  onMoveStart(g) {
    if (!g.seen.block && g.stats.frames > 300) g.hintText('warn', 1.5);
  }

  tutorial(g) {
    const b = g.boss;
    if (b.state === 'attack' && b.move && b.mf > (b.move.tell || 0) + b.move.startup + b.move.active + 2 && !b.hitDone) g.hintOnce('whiff', 4);
  }
}

// ② 霧中燈夫・羽 — keeps spacing; in 霧構 any attack thrown at her is back-stepped and answered with a
// guard-breaking 回身刺. Two steps in a row → 喘息. Pinned to a wall she has nowhere to step.
export class MistAI extends BaseAI {
  reset() {
    super.reset();
    this.stanceT = 0; this.stanceCd = 60; this.prevState = 'idle'; this.dodgedAttack = -1; this.escaping = false;
    this.steps = 0; this.ripostes = 0;
  }

  canStep(g) {
    const b = g.boss, p = g.player, A = b.def.ai, C = CONFIG.arena;
    const dir = Math.sign(p.x - b.x) || 1, hw = b.def.hurt.w / 2;
    const room = dir > 0 ? b.x - hw - C.left : C.right - (b.x + hw);
    return room >= A.cornerMargin && b.stamina >= b.dodgeCost;
  }

  update(g) {
    const b = g.boss, p = g.player, c = g.bossCtrl, A = b.def.ai, now = g.frame;
    c.moveX = 0; c.down = false;
    const was = this.prevState; this.prevState = b.state;
    if (b.state !== 'dodge') this.escaping = false;
    if (g.scene !== 'fight') { c.setGuard(false, now); b.stance = false; return; }
    const dx = p.x - b.x, dist = Math.abs(dx), dir = Math.sign(dx) || 1;

    // Riposte: first actionable frame after a back-step (concept: within 8 frames).
    if (was === 'dodge' && b.state === 'idle' && !this.escaping) {
      c.pressAt('special', now); this.ripostes++; this.lastAttackStart = now;   // riposte counts toward the attack interval
      this.stanceT = 0;
      this.stanceCd = Math.random() < 0.6 ? 0 : A.stanceCooldown;   // often straight back into 霧構
      this.set('observe', 52);
    }

    if ((was === 'hitstun' || was === 'blockstun') && b.actionable && this.canStep(g) && Math.random() < A.recoverStanceChance) {
      this.stanceT = rand(...A.stanceFrames); this.stanceCd = A.stanceCooldown; this.set('observe', 20);
    }
    if (this.stanceT > 0) this.stanceT--; else if (this.stanceCd > 0) this.stanceCd--;
    b.stance = this.stanceT > 0 && b.actionable && this.canStep(g);

    // 霧構: an attack starting within range is back-stepped (pre-committed stance, not input reading).
    if (b.stance && p.state === 'attack' && p.mf <= 2 && dist <= A.stanceRange && this.dodgedAttack !== p.age - p.mf) {
      this.dodgedAttack = p.age - p.mf;
      c.moveX = -dir; c.pressAt('dodge', now); this.steps++;
      this.stanceT = 0; b.stance = false;
      c.setGuard(false, now);
      return;
    }
    if (!b.stance && b.stamina >= A.lowStamina) this.slowReaction(g);   // too tired to guard: she backs off instead
    c.setGuard(this.steer(c, dir, dist, A), now);
    if (this.mode === 'observe' && this.stanceT > 0 && dist < A.keepAway - 20 && this.canStep(g)) c.moveX = -dir * 0.6;

    if (--this.timer > 0) return;
    if (!b.actionable) { this.timer = 1; return; }
    this.decide(g, dist);
  }

  decide(g, dist) {
    const b = g.boss, A = b.def.ai, R = Math.random;
    const wait = rand(A.decideMin, A.decideMax), step = this.canStep(g);
    if (this.stanceT > 0) { this.set('observe', Math.min(wait, this.stanceT)); return; }
    if (b.stamina < A.lowStamina) {
      if (!step && b.stamina > 10) this.set('guard', A.guardFrames); else this.set('retreat', 30);
      return;
    }
    if (dist > A.attackRange + 40) { this.set('approach', 24); return; }
    // Pinned with no pressure on her: slip past the player through the mist (still counts toward 連閃).
    if (!step && b.stamina >= b.dodgeCost && dist < A.escapeRange && g.player.state !== 'attack' && R() < A.escapeChance) {
      g.bossCtrl.moveX = Math.sign(g.player.x - b.x) || 1; g.bossCtrl.pressAt('dodge', g.frame);
      this.escaping = true; this.set('observe', 30);
      return;
    }
    if (dist <= A.attackRange && this.tryAttack(g)) return;
    if (step && this.stanceCd <= 0 && dist <= A.stanceRange && R() < A.stanceChance) {
      this.stanceT = rand(...A.stanceFrames); this.stanceCd = A.stanceCooldown;
      this.set('observe', wait);
      return;
    }
    const r = R();
    if (dist < A.keepAway && step && r < 0.55) this.set('retreat', rand(10, 22));
    else if (dist > A.attackRange) this.set('approach', 12);
    else this.set('observe', wait);
  }

  onMoveStart(g, f, m) {
    if (m === f.def.moves.riposte) g.hintOnce('riposte', 4.5);
  }

  tutorial(g) {
    const b = g.boss, p = g.player;
    if (b.stance && g.stats.frames > 420) g.hintOnce('stance', 2);
    if (b.state === 'exhausted') g.hintOnce('exhausted', 3);
    if (g.stats.perfectDodges > 0) g.hintOnce('perfectDodge', 3.5);
    if (Math.abs(p.x - b.x) < 110 && !this.canStep(g) && b.stamina >= b.dodgeCost) g.hintOnce('cornered', 3.5);
  }
}

// ③ 鈴弦少女・鳴 — holds range and shoots (輕弦 / 連弦 / 繫鈴, every shot a 22 f bow glow). Close in and she
// back-hops after a human-ish delay, landing in 20 f of recovery; pinned to a wall she can't hop at all.
// Planted while shooting, she can't turn — jump over her and her back is open (game.js backHitMult).
export class StringAI extends BaseAI {
  reset() {
    super.reset();
    this.hopAt = -1; this.hopReady = 0; this.hops = 0;
    this.bellReady = 120; this.blockRun = 0; this.prevState = 'idle';
  }

  canHop(g) {
    const b = g.boss, p = g.player, A = b.def.ai, C = CONFIG.arena;
    const dir = Math.sign(p.x - b.x) || 1, hw = b.def.hurt.w / 2;
    const room = dir > 0 ? b.x - hw - C.left : C.right - (b.x + hw);
    return room >= A.hopRoom && b.stamina >= b.def.backJump.stamina;
  }

  update(g) {
    const b = g.boss, p = g.player, c = g.bossCtrl, A = b.def.ai, now = g.frame;
    c.moveX = 0; c.down = false;
    const was = this.prevState; this.prevState = b.state;
    if (g.scene !== 'fight') { c.setGuard(false, now); return; }
    const dx = p.x - b.x, dist = Math.abs(dx), dir = Math.sign(dx) || 1;

    // 後跳: the player got close → after `hopReaction` frames (not instant), hop away if there's room.
    if (dist < A.hopRange && this.hopAt < 0 && now >= this.hopReady) this.hopAt = now + A.hopReaction;
    if (this.hopAt >= 0 && now >= this.hopAt) {
      if (b.actionable && dist < A.hopRange + 30 && this.canHop(g) && Math.random() < A.hopChance) {
        c.setGuard(false, now); c.moveX = -dir; c.pressAt('jump', now);
        this.hops++; this.hopAt = -1; this.hopReady = now + A.hopCooldown;
        this.set('observe', 30);
        return;
      }
      if (b.actionable || dist >= A.hopRange + 30) { this.hopAt = -1; this.hopReady = now + 24; }
    }
    if (was === 'land' && b.state !== 'land') this.timer = Math.min(this.timer, 4);   // straight back to shooting

    if (b.stamina >= A.lowStamina) this.slowReaction(g);
    c.setGuard(this.steer(c, dir, dist, A), now);
    if (this.bellReady > 0) this.bellReady--;
    if (--this.timer > 0) return;
    if (!b.actionable) { this.timer = 1; return; }
    this.decide(g, dist, dir);
  }

  steer(c, dir, dist, A) {
    if (this.mode === 'approach' && dist <= A.preferMax) this.timer = 0;
    if (this.mode === 'retreat' && dist >= A.preferMin + 60) this.timer = 0;
    return super.steer(c, dir, dist, { attackRange: A.preferMax });
  }

  decide(g, dist, dir) {
    const b = g.boss, p = g.player, A = b.def.ai, R = Math.random;
    const wait = rand(A.decideMin, A.decideMax);
    if (b.stamina < A.lowStamina) {                       // conservative: back off, guard if pinned
      if (this.canHop(g) || dist > A.preferMin) this.set('retreat', 30); else this.set('guard', A.guardFrames);
      return;
    }
    if (dist > A.preferMax) { this.set('approach', 20); return; }
    // Pinned with no pressure on her: roll past the player to get her range back.
    if (!this.canHop(g) && dist < A.escapeRange && p.state !== 'attack' && b.stamina >= b.dodgeCost + A.lowStamina && R() < A.escapeChance) {
      g.bossCtrl.moveX = dir; g.bossCtrl.pressAt('dodge', g.frame);
      this.set('observe', 30);
      return;
    }
    // up close she'd rather hop than shoot: point-blank shots only at closeShotChance
    if ((dist >= A.hopRange || R() < A.closeShotChance) && this.tryAttack(g, PUNISHABLE.has(p.state))) return;
    if (dist < A.preferMin && R() < 0.7) this.set('retreat', rand(16, 30));
    else this.set('observe', wait);
  }

  // Opening ~20 s: slower single stones and no 連珠石, so the player can learn to roll through them.
  tryAttack(g, punishable) {
    const A = g.boss.def.ai;
    if (g.stats.frames < (A.earlyFrames || 0) && g.frame - this.lastAttackStart < A.minAttackInterval * A.earlyMult) return false;
    return super.tryAttack(g, punishable);
  }

  pickAttack(A, g) {
    const w = { ...A.weights };
    if (g.stats.frames < (A.earlyFrames || 0)) w.heavy = 0;
    if (this.bellReady > 0 || g.bells.length) w.special = 0;
    else if (this.blockRun >= A.blockAdapt) w.special *= 2.5;   // you keep blocking → she seals your path with a bell
    const r = super.pickAttack(A, g, w);
    if (r === 'special') { this.bellReady = A.bellCooldown; this.blockRun = 0; }
    return r;
  }

  onShotBlocked(g, perfect) { this.blockRun++; }

  onMoveStart(g, f, m) {
    if (m === f.def.moves.burst) { g.hintOnce('burst', 4); this.lastAttackStart += f.def.ai.burstRest || 0; }   // a breather after 連珠石
  }

  onBellLand(g) { g.hintOnce('bell', 3.5); }

  tutorial(g) {
    const b = g.boss, p = g.player;
    if (b.state === 'land' && b.landLag > 10) g.hintOnce('hop', 3.5);
    if (Math.abs(p.x - b.x) < 140 && !this.canHop(g) && b.stamina >= b.def.backJump.stamina) g.hintOnce('cornered', 3.5);
  }
}

// ④ 礦脈師・磐山 — full 礪岩 and the first real gate. Walks you down; up close a 2-hit 礦拳 string or the
// armored 崩岩 (brow ore flashes white); from mid range an unblockable 震地 wave you have to jump (or roll).
// Pattern rules (§8.2, no input reading): you keep blocking → more 崩岩 (it breaks guard); you keep
// swinging → more 崩岩 (its armor eats a jab); you sit at range → more 震地.
export class QuarryAI extends BaseAI {
  reset() {
    super.reset();
    this.blockRun = 0; this.playerStarts = []; this.prevPState = 'idle'; this.prevBState = 'idle';
    this.waveJumped = false; this.chained = 0; this.quakes = 0; this.breaks = 0;
  }

  update(g) {
    const b = g.boss, p = g.player, c = g.bossCtrl, A = b.def.ai, now = g.frame;
    c.moveX = 0; c.down = false;
    if (g.scene !== 'fight') { c.setGuard(false, now); return; }
    const dx = p.x - b.x, dist = Math.abs(dx), dir = Math.sign(dx) || 1;

    // remember the player's recent habits (what they did, never what they're pressing right now)
    if (p.state === 'attack' && p.mf === 1) { this.playerStarts.push(now); this.blockRun = 0; }
    this.playerStarts = this.playerStarts.filter((t) => now - t < 180);
    if (p.state === 'blockstun' && this.prevPState !== 'blockstun') this.blockRun++;
    this.prevPState = p.state;

    // 礦拳 is always a 2-hit string: queue the second hit as the first one finishes
    if (b.moveName === 'jab' && b.mf === b.move.tell + b.move.startup + b.move.active) { c.pressAt('light', now); this.chained++; }

    if (b.stamina >= A.lowStamina) this.slowReaction(g);
    c.setGuard(this.steer(c, dir, dist, A), now);
    // just got up / came out of a broken stun: a short breather before the next choice (keeps the window readable)
    if (this.prevBState !== b.state && (this.prevBState === 'getup' || this.prevBState === 'stagger')) this.timer = Math.max(this.timer, 10);
    this.prevBState = b.state;
    if (--this.timer > 0) return;
    if (!b.actionable) { this.timer = 1; return; }
    this.decide(g, dist);
  }

  decide(g, dist) {
    const b = g.boss, p = g.player, A = b.def.ai, R = Math.random;
    const wait = rand(A.decideMin, A.decideMax);
    if (b.stamina < A.lowStamina) {                       // conservative mode: guard or back off (§8.4)
      if (R() < 0.6) this.set('guard', A.guardFrames); else this.set('retreat', 24);
      return;
    }
    if (dist > A.quakeMax) { this.set('approach', 30); return; }
    if (dist > A.attackRange) {
      // mid range: 震地 wave, or keep walking in
      const now = g.frame, sitting = PUNISHABLE.has(p.state) || p.state === 'guard' ? 1.5 : 1;
      if (dist >= A.quakeMin && p.state !== 'knockdown' && p.state !== 'getup' && now - this.lastAttackStart >= A.minAttackInterval && R() < A.quakeChance * sitting) {
        this.press(g, 'special');
        return;
      }
      this.set('approach', 20);
      return;
    }
    if (this.tryAttack(g)) return;
    const r = R();
    if (p.state === 'attack' && r < A.defenseChance) this.set('guard', A.guardFrames);
    else if (r < 0.2) this.set('retreat', rand(10, 20));
    else this.set('observe', wait);
  }

  press(g, action) {
    g.bossCtrl.pressAt(action, g.frame);
    this.lastAttackStart = g.frame;
    this.history.push(action); if (this.history.length > 5) this.history.shift();
    this.set('observe', g.boss.def.ai.decideMin);
  }

  pickAttack(A, g) {
    const w = { ...A.weights };
    if (this.blockRun >= A.blockAdapt) w.heavy *= 2.5;              // turtling → guard-break
    if (this.playerStarts.length >= A.mashAdapt) w.heavy *= 2;      // mashing → armor
    const r = super.pickAttack(A, g, w);
    if (r === 'heavy') this.blockRun = 0;
    return r;
  }

  onMoveStart(g, f, m) {
    const M = f.def.moves;
    if (m === M.heavy) g.hintOnce('heavy', 4);
    if (m === M.quake) { this.quakes++; g.hintOnce('quake', 4); }
  }

  onBroken(g) { this.breaks++; g.hintOnce('broken', 3.5); }
  onUnblockable(g) { g.hintText('quakeGuard', 3.5); }

  tutorial(g) {
    const b = g.boss, p = g.player;
    if (b.armorFlash === 7) g.hintOnce('armor', 4);
    if (p.state === 'blockstun' && b.moveName === 'heavy') g.hintOnce('guardBreak', 4.5);
    // cleared a 震地 wave in the air → teach 落岩
    if (p.airborne && g.shots.some((s) => s.ground && s.owner === b && Math.abs(s.x - p.x) < 40)) this.waveJumped = true;
    if (this.waveJumped && p.airborne && p.state === 'air') g.hintOnce('dive', 4);
    if (b.state === 'attack' && b.move && b.moveName === 'jab2' && b.mf > b.move.tell + b.move.startup + b.move.active + 2 && !b.hitDone) g.hintOnce('whiff', 3.5);
  }
}

// ⑤ 潮聲・汐 → 錦帆・甘寧 — 霧步 + 鳴弦 and a 氣 lesson. Up close a 3-hit 劫營刺 string (always all three); from
// close-mid range sometimes 錦帆繞背: the bells ring (jingleLead f), he rolls through to your back, back-hops and
// looses 鈴響連珠 (two arrows); at range single 響箭. Every move, roll and hop costs him 氣, and so does every hit
// of his you guard (game.blockedDrain). Below restAt he backs off and rests (喘氣) until it's back — the opening.
// Pattern rule (no input reading): you started mashCount+ attacks in the last mashWindow frames near him → his
// next choice is the roll-behind, so a masher keeps swinging at the spot he just left.
export class RaiderAI extends BaseAI {
  reset() {
    super.reset();
    this.plan = null; this.planAt = 0; this.playerStarts = []; this.prevBState = 'idle';
    this.rests = 0; this.circles = 0; this.restT = 0;
  }

  update(g) {
    const b = g.boss, p = g.player, c = g.bossCtrl, A = b.def.ai, now = g.frame;
    c.moveX = 0; c.down = false;
    if (g.scene !== 'fight') { c.setGuard(false, now); this.plan = null; return; }
    const dx = p.x - b.x, dist = Math.abs(dx), dir = Math.sign(dx) || 1;
    if (p.state === 'attack' && p.mf === 1 && dist < A.mashRange) this.playerStarts.push(now);
    this.playerStarts = this.playerStarts.filter((t) => now - t < A.mashWindow);

    // 劫營刺 is always a 3-hit string: queue the next hit as each one finishes
    if (b.move?.chain && b.mf === b.move.tell + b.move.startup + b.move.active) c.pressAt('light', now);
    // a rest that got broken by a hit
    if (this.prevBState === 'exhausted' && b.state !== 'exhausted' && b.state !== 'idle' && this.restT > 0) g.hintOnce('restBroken', 3.5);
    if (b.state !== 'exhausted') this.restT = 0;
    this.prevBState = b.state;

    // 錦帆繞背 combo, step by step: ring → roll through → back-hop away → 鈴響連珠
    if (this.plan) { this.runPlan(g, c, dir, dist); c.setGuard(false, now); return; }

    this.slowReaction(g);
    c.setGuard(this.steer(c, dir, dist, A), now);
    if (--this.timer > 0) return;
    if (!b.actionable) { this.timer = 1; return; }
    this.decide(g, dist, dir);
  }

  steer(c, dir, dist, A) {
    if (this.mode === 'rest') {                           // walk away until there's room, then sit down and breathe
      if (dist < A.restDist) { c.moveX = -dir; return false; }
      this.timer = 0; return false;
    }
    return super.steer(c, dir, dist, A);
  }


  roomBehind(g, need) {
    const b = g.boss, p = g.player, C = CONFIG.arena, dir = Math.sign(p.x - b.x) || 1, hw = b.def.hurt.w / 2;
    return (dir > 0 ? b.x - hw - C.left : C.right - (b.x + hw)) >= need;
  }

  // lead: frames the bells ring before the roll (a read of your mashing rolls at once — the bells ring as he goes)
  startCircle(g, lead = g.boss.def.ai.jingleLead) {
    const b = g.boss;
    this.plan = 'ring'; this.planAt = g.frame + lead; this.mashRoll = lead < b.def.ai.jingleLead;
    b.jingleT = Math.max(lead, 12); g.sfx.play('jingle');
    this.circles++;
    g.hintOnce('circle', 4);
  }

  runPlan(g, c, dir, dist) {
    const b = g.boss, now = g.frame;
    if (b.state === 'hitstun' || b.state === 'knockdown' || b.state === 'stagger' || b.state === 'exhausted' || b.state === 'blockstun') { this.plan = null; this.set('observe', 20); return; }
    switch (this.plan) {
      case 'ring':
        if (now < this.planAt) return;
        if (!b.actionable) return;
        if (b.stamina < b.dodgeCost) { this.plan = null; return; }
        c.moveX = dir; c.pressAt('dodge', now); this.plan = 'roll';
        return;
      case 'roll':
        if (b.state === 'dodge') return;
        if (!b.actionable) return;
        // he rolled round a masher who is still swinging at the spot he left: raid the open back
        if (this.mashRoll && g.player.state === 'attack' && dist < b.def.ai.attackRange + 20 && b.stamina >= b.def.moves.raid.stamina) {
          c.pressAt('light', now); this.lastAttackStart = now; this.plan = null; this.set('observe', 30); return;
        }
        if (b.stamina < b.def.backJump.stamina + b.def.moves.volley.stamina) { this.plan = null; this.set('observe', 10); return; }
        c.moveX = -dir; c.pressAt('jump', now); this.plan = 'hop';
        return;
      case 'hop':
        if (b.state === 'air' || b.state === 'land' || b.airborne) return;
        if (!b.actionable) return;
        // you chased the hop and are already on him: no point-blank arrows (unfair to guard) — the raid instead
        c.pressAt(dist < b.def.ai.volleyMin ? 'light' : 'heavy', now); this.lastAttackStart = now; this.plan = null; this.set('observe', 30);
        return;
    }
  }

  decide(g, dist, dir) {
    const b = g.boss, p = g.player, A = b.def.ai, R = Math.random, now = g.frame;
    const wait = rand(A.decideMin, A.decideMax);
    if (this.mode === 'rest') {                           // far enough (or cornered): 喘氣
      const frames = Math.min(A.restMax, Math.ceil((A.restUntil - b.stamina) / (CONFIG.stamina.regenPerSec * b.def.restRegen / 60)));
      g.rest(b, Math.max(40, frames)); this.rests++; this.restT = frames;
      g.hintOnce('rest', 4);
      this.set('observe', 10);
      return;
    }
    if (b.stamina < A.restAt) { this.set('rest', 90); return; }
    // you've been mashing near him → roll round behind you
    if (this.playerStarts.length >= A.mashCount && dist < A.mashRange) {
      if (dist < A.circleRange && b.stamina >= b.dodgeCost + 20) { this.playerStarts = []; g.hintOnce('mash', 4); this.startCircle(g, 2); return; }
      this.set('guard', A.guardFrames); return;     // out of roll range (a long weapon): guard and let you tire
    }
    const ready = now - this.lastAttackStart >= A.minAttackInterval;
    if (dist <= A.circleRange && ready && b.stamina >= 45 && R() < A.circleChance) { this.startCircle(g); return; }
    if (dist <= A.attackRange) {
      if (ready && this.tryAttack(g, undefined, 'light')) return;
      // not his turn yet and you're swinging: cover up or step out of reach rather than stand in it
      const busy = this.playerStarts.length >= 2;
      if (busy) { if (R() < 0.5 || !this.roomBehind(g, 80)) this.set('guard', A.guardFrames); else this.set('retreat', rand(16, 26)); return; }
      if (R() < 0.35 && this.roomBehind(g, 80)) this.set('retreat', rand(12, 24)); else this.set('observe', wait);
      return;
    }
    if (dist > A.preferMax) { this.set('approach', 24); return; }
    // bow range: arrows, or walk in for a raid
    if (dist >= A.preferMin && ready && this.tryAttack(g, undefined, R() < 0.6 ? 'special' : 'heavy')) return;
    if (dist < A.preferMin && R() < 0.5) this.set('approach', 16);
    else if (R() < 0.3) this.set('approach', 20);
    else this.set('observe', wait);
  }

  tryAttack(g, punishable, action) {
    const b = g.boss, p = g.player, A = b.def.ai, now = g.frame;
    const punish = punishable ?? (PUNISHABLE.has(p.state) || (p.state === 'attack' && p.mf > 12));
    if (Math.random() >= Math.min(1, A.attackChance * (punish ? A.punishMult : 1))) return false;
    if (b.stamina < b.def.moves[b.def.actions[action]].stamina) return false;
    g.bossCtrl.pressAt(action, now);
    this.lastAttackStart = now;
    this.history.push(action); if (this.history.length > 5) this.history.shift();
    this.set('observe', A.decideMin);
    return true;
  }

  onMoveStart(g, f, m) {
    const M = f.def.moves;
    if (m === M.raid) g.hintOnce('raid', 4);
    if (m === M.volley) g.hintOnce('volley', 3.5);
  }

  onDrained(g) { g.hintOnce('blockedDrain', 4); }

  tutorial() {}
}

// ⑥ 二郎真君 — three stances, each run by an earlier bell's AI on that stance's moves (def.stances.*, copied onto the
// def on a switch): 劈山式 → QuarryAI (礪岩), 化鷹式 → MistAI (霧步), 金彈式 → StringAI (鳴弦). A stance lasts
// stanceTime frames or until he has taken stanceDamage in it; then, once he's free, he switches: switchFrames of
// doing nothing (third eye shut, ring + sound + name, the new silhouette from the middle frame) — the opening.
// The next stance answers your recent habit (no input reading): mashing → 化鷹, turtling → 劈山, hanging back → 金彈;
// with no clear habit, the one he hasn't used longest.
const KIDS = { quarry: QuarryAI, mist: MistAI, string: StringAI, brute: BruteAI, raider: RaiderAI };
export class StanceAI extends BaseAI {
  constructor(def) {
    super();
    this.def = def;
    this.kids = Object.fromEntries(Object.entries(KIDS).map(([k, T]) => [k, new T()]));
  }

  reset() {
    super.reset();
    for (const k of Object.values(this.kids)) k.reset();
    this.switchT = 0; this.next = null; this.cur = null; this.used = {}; this.switches = 0; this.why = null;
    this.starts = []; this.guardT = 0; this.farT = 0; this.lastHp = null; this.dmgIn = 0;
    this.log = { t: {}, dealt: {}, taken: {} }; this.lastPHp = null;   // per-stance frames / damage (tools/sim.js STANCE=1)
    this.apply(this.def.stanceOrder[0]);
    this.stanceT = this.def.stanceTime[1];
  }

  get kid() { return this.kids[this.def.ai.kind]; }

  // copy a stance's moves / AI numbers / movement onto the (shared) def; the renderer swaps the puppet by look.puppet
  apply(key, g) {
    const d = this.def, st = d.stances[key];
    d.moves = st.moves; d.actions = st.actions; d.ai = st.ai; d.dodge = st.dodge || undefined;
    d.speed = st.speed; d.backSpeed = st.backSpeed; d.look.puppet = st.puppet;
    // 悟空's stances also carry the borrowed bell-keeper's extras (null = clear it)
    for (const k of ['backJump', 'blockedCost', 'regenMult', 'restRegen', 'backHitMult']) if (k in st) d[k] = st[k] ?? undefined;
    if (st.look) for (const [k, v] of Object.entries(st.look)) d.look[k] = v ?? undefined;
    this.cur = key; this.used[key] = g ? g.frame : 0;
    if (g) { g.boss.stanceKey = key; g.boss.stance = false; }
  }

  pickNext(g) {
    const others = this.def.stanceOrder.filter((k) => k !== this.cur);
    const habit = { ying: this.starts.length >= 5 ? 2 : 0, dao: this.guardT > 110 ? 2 : 0, dan: this.farT > 150 ? 2 : 0 };
    const score = (k) => habit[k] + (this.used[k] === undefined ? 1 : 0) + (g.frame - (this.used[k] ?? -9999)) / 4000 + Math.random() * 0.3;
    const best = others.sort((a, b) => score(b) - score(a))[0];
    this.why = habit[best] ? best : null;
    return best;
  }

  beginSwitch(g) {
    const b = g.boss, D = this.def;
    this.next = this.pickNext(g);
    this.switchT = D.switchFrames; b.switchT = this.switchT; b.switchTo = this.next; b.switchFrom = this.cur;
    b.stance = false;
    g.bossCtrl.setGuard(false, g.frame);
    g.sfx.play('eyeShut');
    g.hintOnce('switch', 4);
  }

  update(g) {
    const b = g.boss, p = g.player, c = g.bossCtrl, now = g.frame, D = this.def;
    if (!(this.switchT > 0)) b.stanceKey = this.cur;
    if (g.scene !== 'fight') { b.switchT = 0; this.kid.update(g); return; }
    const dist = Math.abs(p.x - b.x);
    // what you've been doing lately (decays): swings, time behind your guard, time spent far away
    if (p.state === 'attack' && p.mf === 1 && dist < 260) this.starts.push(now);
    this.starts = this.starts.filter((t) => now - t < 240);
    this.guardT = Math.max(0, this.guardT + (p.state === 'guard' || p.state === 'blockstun' ? 1 : -0.5));
    this.farT = Math.max(0, this.farT + (dist > 300 ? 1 : -0.5));
    if (this.lastHp === null) this.lastHp = b.hp;
    if (b.hp < this.lastHp) {
      this.dmgIn += this.lastHp - b.hp;
      if (this.switchT > 0) { g.stats.switchHits = (g.stats.switchHits || 0) + 1; g.hintOnce('switchHit', 3.5); }
    }
    const L = this.log, k = this.cur;
    L.t[k] = (L.t[k] || 0) + 1;
    if (this.lastPHp !== null && p.hp < this.lastPHp) L.dealt[k] = (L.dealt[k] || 0) + this.lastPHp - p.hp;
    if (b.hp < this.lastHp) L.taken[k] = (L.taken[k] || 0) + this.lastHp - b.hp;
    this.lastPHp = p.hp; this.lastHp = b.hp;

    if (this.switchT > 0) {
      c.moveX = 0; c.down = false; c.setGuard(false, now); b.stance = false;
      if (this.switchT === Math.ceil(D.switchFrames / 2)) this.enter(g, this.next);
      b.switchT = --this.switchT;
      if (this.switchT === 0) {
        const k = this.kid; k.set('observe', 12); k.lastAttackStart = Math.max(k.lastAttackStart, now - D.ai.minAttackInterval + 24);
      }
      return;
    }
    this.stanceT--;
    if ((this.stanceT <= 0 || this.dmgIn >= D.stanceDamage) && b.actionable && b.state !== 'dodge' && !b.airborne) { this.beginSwitch(g); return; }
    this.kid.update(g);
  }

  // the middle of the switch: new moves / AI / silhouette, the name over his head, the stance's own sound
  enter(g, key) {
    const b = g.boss, st = this.def.stances[key];
    this.apply(key, g);
    this.stanceT = Math.min(this.durationFor(key), st.maxTime ?? Infinity);   // mist / cloud stances are capped
    this.dmgIn = 0; this.switches++;
    g.bigName = { text: st.label, color: st.color, at: g.time };            // big centre flash (render.js)
    this.kid.set('observe', 20);
    g.sfx.play(st.sfx);
    g.fx.text(b.x, b.y - b.def.hurt.h - 40, st.label, 30, st.color, { life: 70 });
    g.fx.ring(b.x, b.y - b.def.hurt.h * 0.55, st.color, 150, 22);
    if (this.why) g.hintOnce('read_' + this.why, 4.5);
    if (!g.hinted.has(key)) g.hintOnce(key, 5); else g.hintText(key + 'Short', 3);
  }

  durationFor() { const r = this.def.stanceTime; return Math.round(r[0] + Math.random() * (r[1] - r[0])); }

  onMoveStart(g, f, m) {
    this.kid.onMoveStart(g, f, m);
    if (m.glow === 'eye') g.hintOnce('eye', 4);
    if (m.proj?.hound) { g.hintOnce('hound', 4); g.sfx.play('bark'); }
  }
  onShotBlocked(g, perfect) { this.kid.onShotBlocked?.(g, perfect); }
  onBellLand(g, x) { this.kid.onBellLand?.(g, x); }
  onBroken(g) { this.kid.onBroken?.(g); }
  onUnblockable(g, t) { this.kid.onUnblockable?.(g, t); }
  onDrained(g, a) { this.kid.onDrained?.(g, a); }
  tutorial(g) { if (this.switchT <= 0) this.kid.tutorial(g); }
}

// ⑦ 齊天大聖 — the final exam: StanceAI's switching, plus phases by HP (def.phases). Phase 1 rotates his own two
// styles; from phase 2 every other stance is a 七十二變 disguise (an earlier bell-keeper's moves and AI, a shorter
// spell, his tail still showing); phase 3 adds 一棒擎天 on a timer. A phase change wraps him in a gold cloud for
// phaseFrames (can't be hit, does nothing — your breather), the great bell answers, the phase name shows.
export class MonkeyAI extends StanceAI {
  reset() {
    this.phase = 0; this.phaseT = 0; this.nextPillar = Infinity; this.pillars = 0; this.pillarSeen = -1;
    super.reset();
  }

  durationFor(key) {
    const P = this.def.phases[this.phase], r = (this.def.stances[key].borrowed && P.borrowTime) || P.stanceTime;
    return Math.round(r[0] + Math.random() * (r[1] - r[0]));
  }

  // own → disguise → own …, the least-recently used first
  pickNext() {
    const D = this.def, P = D.phases[this.phase];
    const own = P.pool.filter((k) => !D.stances[k].borrowed), bor = P.pool.filter((k) => D.stances[k].borrowed);
    let c = !D.stances[this.cur].borrowed && bor.length ? bor : own.filter((k) => k !== this.cur);
    if (!c.length) c = own;
    c = c.map((k) => [k, (this.used[k] ?? -1e9) + Math.random() * 600]).sort((a, b) => a[1] - b[1]);
    this.why = null;
    return c[0][0];
  }

  beginPhase(g) {
    const b = g.boss, D = this.def, nx = D.phases[this.phase + 1];
    this.phaseT = D.phaseFrames; b.veil = this.phaseT;
    this.switchT = 0; b.switchT = 0; b.stance = false;
    g.bossCtrl.setGuard(false, g.frame);
    g.sfx.play('phase'); g.ringT = g.frame;
    g.fx.text(b.x, b.y - b.def.hurt.h - 50, nx.label, 34, '#ffd860', { life: 90 });
    g.fx.ring(b.x, b.y - b.def.hurt.h * 0.55, '#ffd860', 220, 30);
    g.fx.addShake(CONFIG.shake.heavy, 1);
  }

  update(g) {
    const b = g.boss, c = g.bossCtrl, D = this.def, now = g.frame;
    if (g.scene === 'fight') {
      if (this.phaseT > 0) {
        c.moveX = 0; c.down = false; c.setGuard(false, now);
        if (this.phaseT === Math.ceil(D.phaseFrames / 2)) {
          this.phase++;
          this.enter(g, 'bang');
          g.hintText('phase' + (this.phase + 1), 5);
        }
        b.veil = --this.phaseT;
        if (this.phaseT === 0 && D.phases[this.phase].pillar) this.nextPillar = now + 30;   // 法天象地: straight into 一棒擎天
        this.lastHp = b.hp;
        return;
      }
      const nx = D.phases[this.phase + 1];
      if (nx && b.hp / b.def.hp <= nx.at && b.actionable && !b.airborne && b.state !== 'dodge') { this.beginPhase(g); return; }
      // 一棒擎天: you weren't hit by it → it counts as cleared
      if (b.moveName === 'pillar') {
        const m = b.move, hitAt = m.tell + m.startup, id = b.age - b.mf;
        if (b.mf === hitAt) { { const [a, d, z] = CONFIG.shake.heavy; g.fx.addShake([a * 2, d * 1.6, z], b.facing); }; g.sfx.play('pillarSlam'); g.ringT = now; }
        if (b.mf > hitAt + m.active && this.pillarSeen !== id) {
          this.pillarSeen = id;
          if (!b.hitDone) { g.stats.pillarsCleared = (g.stats.pillarsCleared || 0) + 1; g.fx.text(g.player.x, g.player.y - 190, '擎天不倒', 26, '#ffd860', { life: 60 }); g.hintOnce('pillarCleared', 4); }
        }
      }
      const P = D.phases[this.phase];
      if (P.pillar && now >= this.nextPillar && this.switchT <= 0 && b.actionable && !b.airborne && b.state !== 'dodge') {
        b.startMove('pillar', g); this.pillars++;
        this.nextPillar = now + Math.round(P.pillar[0] + Math.random() * (P.pillar[1] - P.pillar[0]));
        this.kid.lastAttackStart = now;
        this.lastHp = b.hp;
        return;
      }
    }
    super.update(g);
  }

  onMoveStart(g, f, m) {
    super.onMoveStart(g, f, m);
    if (f.moveName === 'pillar') { g.hintOnce('pillar', 5); g.sfx.play('pillarRise'); }
  }
  onUnblockable(g, t) { if (g.boss.moveName === 'pillar') g.hintText('pillarGuard', 4); else super.onUnblockable(g, t); }
  tutorial(g) { if (this.phaseT <= 0) super.tutorial(g); }
}

const TYPES = { brute: BruteAI, mist: MistAI, string: StringAI, quarry: QuarryAI, raider: RaiderAI, stance: StanceAI, monkey: MonkeyAI };
export function makeAI(def) { return new TYPES[def.ai.type](def); }
