// Fighter: one state machine shared by the player and the boss.
// The boss uses exactly the same rules; only its Controls are driven by the AI.
import { CONFIG as C } from './config.js';
import { targetPose, poseBlend, lerpPose, POSES } from './poses.js';

const NEUTRAL = new Set(['idle', 'walk', 'crouch', 'guard']);
const TAU = Math.PI * 2;

export class Fighter {
  constructor(def, ctrl, id) {
    this.def = def; this.ctrl = ctrl; this.id = id;
    this.reset(0, 1);
  }

  reset(x, facing) {
    const ground = C.arena.groundY;
    Object.assign(this, {
      x, y: ground, prevX: x, prevY: ground, vx: 0, vy: 0, kb: 0, facing,
      hp: this.def.hp, hpTrail: this.def.hp, stamina: this.staminaMax, staminaDelay: 0,
      state: 'idle', t: 0, timer: 0, age: 0,
      move: null, moveName: null, mf: 0, hitDone: false, armorLeft: 0,
      combo: 0, empowered: false, flash: 0, armorFlash: 0, lowStaminaFlash: 0,
      wobble: 0, wobbleV: 0, walkPhase: 0, dodgeDir: -facing, dodgePerfect: false,
      trail: [], ghosts: [], ghostT: 0,
      stance: false, dodgeChain: 0, lastDodgeAt: -9999,
      slowT: 0, slowMult: 1, landLag: C.physics.landFrames,
      vaultFrom: 0, resting: false, jingleT: 0, switchT: 0, switchTo: null, switchFrom: null, stanceKey: null, veil: 0,     // jingleT: 甘寧's belt bells ringing (tell for a move or his roll)
      broken: false,                               // a perfect-guarded 崩岩 (move.breakStun): hits don't shorten the stun
    });
    this.pose = POSES.idle.slice();
    this.prevPose = this.pose.slice();
  }

  get grounded() { return this.y >= C.arena.groundY - 0.01; }
  get actionable() { return NEUTRAL.has(this.state); }
  get airborne() { return !this.grounded; }
  get speedMult() { return this.slowT > 0 ? this.slowMult : 1; }   // 繫鈴 slow
  get staminaMax() { return this.def.staminaMax ?? C.stamina.max; }   // 架 (player outfit)
  get dodgeCost() { return this.def.dodge?.stamina ?? C.dodge.stamina; }

  setState(s, force = false) { if (force || this.state !== s) { this.state = s; this.t = 0; } }

  savePrev() {
    this.prevX = this.x; this.prevY = this.y;
    for (let i = 0; i < this.pose.length; i++) this.prevPose[i] = this.pose[i];
  }

  hurtbox() {
    const h = this.def.hurt, s = this.state;
    let hh = h.h;
    if (s === 'crouch' || (s === 'guard' && this.ctrl.down) || s === 'dodge' || s === 'exhausted') hh = h.crouchH;
    if (s === 'knockdown' || s === 'ko') hh = 30;
    return { x: this.x - h.w / 2, y: this.y - hh, w: h.w, h: hh };
  }

  activeHitbox() {
    if (this.state !== 'attack' || this.hitDone || !this.move.hitbox) return null;   // ranged moves have no melee box
    const m = this.move, st = (m.tell || 0) + m.startup;
    if (this.mf <= st || this.mf > st + m.active) return null;
    const hb = m.hitbox;
    const x = this.facing > 0 ? this.x + hb.x : this.x - hb.x - hb.w;
    return { x, y: this.y + hb.y, w: hb.w, h: hb.h };
  }

  isInvuln() {
    const s = this.state;
    if (this.veil > 0) return true;                  // 悟空's phase change: wrapped in cloud
    if (s === 'dodge') return this.t >= C.dodge.invulnFrom && this.t <= C.dodge.invulnTo;
    if (s === 'knockdown' || s === 'ko' || s === 'win') return true;
    if (s === 'getup') return this.t < C.hitstun.getupInvuln;
    return false;
  }

  // Frames until the current move ends (used for stagger after a perfect block).
  remainingMoveFrames() {
    const m = this.move; if (!m) return 0;
    return (m.tell || 0) + m.startup + m.active + m.recovery - this.mf;
  }

  spend(n) {
    if (n <= 0) return;
    this.stamina = Math.max(0, this.stamina - n);
    this.staminaDelay = C.stamina.regenDelay;
  }

  faceToward(opp) { const d = opp.x - this.x; if (Math.abs(d) > 2) this.facing = Math.sign(d); }

  startMove(name, g) {
    const m = this.def.moves[name];
    this.move = m; this.moveName = name; this.mf = 0; this.hitDone = false;
    this.armorLeft = m.armor ? m.armor.hits : 0;
    this.trail.length = 0;
    this.spend(m.stamina);
    this.setState('attack', true);
    g.onMoveStart(this, m);
  }

  update(g, opp) {
    this.t++; this.age++;
    if (this.resting && this.state !== 'exhausted') this.resting = false;
    if (this.resting) {                            // 甘寧's 喘氣: a chosen rest refills 氣 fast (a guard-drain 喘息 doesn't)
      this.stamina = Math.min(this.staminaMax, this.stamina + C.stamina.regenPerSec * (this.def.restRegen ?? 1) / 60);
    } else if (this.state !== 'exhausted') {
      if (this.staminaDelay > 0) this.staminaDelay--;
      else this.stamina = Math.min(this.staminaMax, this.stamina + C.stamina.regenPerSec * (this.def.regenMult ?? 1) / 60);
    }
    if (this.jingleT > 0) this.jingleT--;
    if (this.kb) { this.x += this.kb; this.kb *= C.physics.kbFriction; if (Math.abs(this.kb) < 0.15) this.kb = 0; }
    if (this.flash > 0) this.flash--;
    if (this.armorFlash > 0) this.armorFlash--;
    if (this.lowStaminaFlash > 0) this.lowStaminaFlash--;
    if (this.slowT > 0) this.slowT--;
    if (this.broken && this.state !== 'stagger' && this.state !== 'hitstun') this.broken = false;
    this.hpTrail = Math.max(this.hp, this.hpTrail - 0.35);
    // spring-damper wobble layered on top of the pose (hit reactions)
    this.wobbleV += -this.wobble * 0.3 - this.wobbleV * 0.28;
    this.wobble += this.wobbleV;

    switch (this.state) {
      case 'idle': case 'walk': case 'crouch': case 'guard': this.neutral(g, opp); break;
      case 'land': if (this.t >= this.landLag) { this.setState('idle'); this.neutral(g, opp); } break;
      case 'air': this.air(g); break;
      case 'attack': this.attack(g); break;
      case 'dodge': this.dodgeStep(g); break;
      case 'hitstun': case 'blockstun': case 'stagger': case 'exhausted':
        this.fall();
        if (--this.timer <= 0 && this.grounded) this.setState('idle');
        break;
      case 'knockdown':
        this.fall();
        if (this.grounded && --this.timer <= 0) this.setState('getup');
        break;
      case 'getup': if (this.t >= C.hitstun.getup) this.setState('idle'); break;
      case 'ko': this.fall(); break;
      case 'win': break;
    }
    this.updatePose();
  }

  updatePose() {
    const target = targetPose(this);
    target[0] += this.wobble * 0.6; target[1] += this.wobble * 0.8;
    // keep the roll angle continuous so a finished 360° roll doesn't unwind
    while (this.pose[11] - target[11] > Math.PI) { this.pose[11] -= TAU; this.prevPose[11] -= TAU; }
    while (target[11] - this.pose[11] > Math.PI) { this.pose[11] += TAU; this.prevPose[11] += TAU; }
    lerpPose(this.pose, target, poseBlend(this), this.pose);
  }

  neutral(g, opp) {
    const c = this.ctrl, now = g.frame, B = C.inputBuffer;
    this.combo = 0;
    if (g.scene !== 'fight') {                     // intro / KO: no control
      this.setState(g.winner === this ? 'win' : 'idle');
      return;
    }
    this.faceToward(opp);
    for (const a of ['special', 'heavy', 'light']) {
      const name = this.def.actions[a];
      if (!name || !c.peek(a, now, B)) continue;
      if (this.stamina >= this.def.moves[name].stamina) { c.consume(a); this.startMove(name, g); return; }
      this.lowStaminaFlash = 20;                   // stays buffered; fires if stamina arrives in time
    }
    if (c.peek('dodge', now, B)) {
      if (this.stamina >= this.dodgeCost) { c.consume('dodge'); this.startDodge(g); return; }
      this.lowStaminaFlash = 20;
    }
    if (c.peek('jump', now, B)) {
      c.consume('jump');
      // 後跳 (boss def.backJump): a short hop away with a long landing recovery
      const bj = this.def.backJump, back = !!bj && c.moveX !== 0 && Math.sign(c.moveX) !== this.facing;
      this.vy = -(back ? bj.vel : C.physics.jumpVel); this.vx = c.moveX * (back ? bj.carry : C.physics.jumpCarry * this.speedMult);
      this.landLag = back ? bj.recovery : C.physics.landFrames;
      if (back) this.spend(bj.stamina);
      this.setState('air'); g.sfx.play('jump');
      return;
    }
    if (c.guard) { this.setState('guard'); return; }
    if (c.down) { this.setState('crouch'); return; }
    if (c.moveX) {
      const fwd = Math.sign(c.moveX) === this.facing;
      this.x += c.moveX * (fwd ? this.def.speed : this.def.backSpeed) * this.speedMult;
      this.walkPhase += 0.19 * c.moveX * this.facing;
      this.setState('walk');
    } else this.setState('idle');
  }

  air(g) {
    // 落岩: light in the air (only where the stage enables it, see Game.setStage)
    const dive = this.airAttack && this.def.moves.dive, c = this.ctrl;
    if (dive && g.scene === 'fight' && c.peek('light', g.frame, C.inputBuffer) && C.arena.groundY - this.y >= dive.minHeight) {
      if (this.stamina >= dive.stamina) { c.consume('light'); this.startMove('dive', g); this.attack(g); return; }
      this.lowStaminaFlash = 20;
    }
    this.fallStep(g);
  }

  // airborne physics; returns true on the landing frame
  fallStep(g, landLag) {
    this.vy += C.physics.gravity; this.y += this.vy; this.x += this.vx;
    if (this.y < C.arena.groundY) return false;
    this.y = C.arena.groundY; this.vy = 0; this.vx = 0;
    if (landLag !== undefined) this.landLag = landLag;
    this.setState('land'); g.sfx.play('land');
    return true;
  }

  fall() {
    if (this.grounded && this.vy >= 0) return;
    this.vy += C.physics.gravity; this.y += this.vy; this.x += this.vx;
    if (this.y >= C.arena.groundY) { this.y = C.arena.groundY; this.vy = 0; this.vx = 0; }
  }

  attack(g) {
    const m = this.move;
    this.mf++;
    if (m.air) {                                   // 落岩: keeps falling, ends on landing
      if (this.mf === m.startup + 1) g.onActive(this, m);
      if (this.fallStep(g, m.landLag)) { this.move = null; this.moveName = null; }
      return;
    }
    if (m.vault) return this.vaultStep(g, m);
    const st = (m.tell || 0) + m.startup, end = st + m.active + m.recovery;
    // 旋風斬: a multi-hit move re-arms its hitbox every `multi` frames of its active window
    if (m.multi && this.mf > st + 1 && this.mf <= st + m.active && (this.mf - st - 1) % m.multi === 0) { this.hitDone = false; g.onActive(this, m); }
    if (m.advance && this.mf > st - 4 && this.mf <= st + m.active) this.x += this.facing * m.advance / (m.active + 4);
    if (this.mf === st + 1) g.onActive(this, m);
    if (m.shots) { const k = m.shots.indexOf(this.mf - st - 1); if (k >= 0) g.spawnShot(this, m, k); }
    if (m.chain && this.mf > st + m.active) {
      const next = this.def.moves[m.chain];
      if (this.ctrl.peek('light', g.frame, C.inputBuffer) && this.stamina >= next.stamina) {
        this.ctrl.consume('light'); this.startMove(m.chain, g); return;
      }
    }
    if (this.mf >= end) { this.move = null; this.moveName = null; this.setState('idle'); }
  }

  // 撐地躍 (木棍): plant the staff for `vault.at` frames, then spring forward over the opponent; the hitbox is
  // live from the apex (startup) until landing, then landLag frames of landing recovery.
  vaultStep(g, m) {
    const V = m.vault;
    if (this.mf < V.at) return;
    if (this.mf === V.at) {
      const opp = this === g.player ? g.boss : g.player;
      this.vaultFrom = Math.sign(opp.x - this.x) || this.facing;   // which side the opponent was on at take-off
      this.vy = -V.vy; this.vx = this.facing * V.vx;
      g.sfx.play('jump');
    }
    if (this.mf === m.startup + 1) g.onActive(this, m);
    if (this.fallStep(g, m.landLag)) { this.move = null; this.moveName = null; }
  }

  startDodge(g) {
    const c = this.ctrl;
    this.dodgeDir = c.moveX ? Math.sign(c.moveX) : -this.facing;   // neutral = roll backwards
    this.dodgePerfect = false;
    this.spend(this.dodgeCost);
    const d = this.def.dodge;
    if (d?.chain) {                                // "dodging twice in a row empties stamina"
      this.dodgeChain = g.frame - this.lastDodgeAt <= d.chainWindow ? this.dodgeChain + 1 : 1;
      this.lastDodgeAt = g.frame;
    }
    if (d?.ghosts) this.ghostT = d.ghosts;
    this.setState('dodge');
    g.sfx.play(d?.style === 'step' ? 'mistStep' : 'dodge');
  }

  dodgeStep(g) {
    const D = C.dodge, p = (this.t - 0.5) / D.frames, dist = this.def.dodge?.distance ?? D.distance;
    this.x += this.dodgeDir * (dist / D.frames) * 2 * Math.max(0, 1 - p);  // fast start, eases out
    if (this.t < D.frames) return;
    const d = this.def.dodge;
    if (d?.chain && this.dodgeChain >= d.chain) {
      this.dodgeChain = 0; this.stamina = 0; this.staminaDelay = C.stamina.regenDelay;
      g.exhaust(this);
    } else this.setState('idle');
  }
}
