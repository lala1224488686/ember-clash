// Ember Clash — the fighter.
// One clear job: one fighter's body, state machine and brain. It knows how
// to walk, jump, block, throw a punch/kick/special, take a hit and fall —
// and, when asked, how to play itself (the CPU and the attract-mode AI).
//
// States: idle, walk, jump, crouch, block, attack, hit, ko, win.
// An attack is startup -> active -> recovery; the hitbox only lives while
// the move is active, so spacing and timing are the whole game.

import { GRAVITY, GROUND_Y, MAX_HP, MAX_METER, MOVES, BLOCK_CHIP, METER_ON_TAKEN, THROW_DAMAGE, THROW_RANGE } from './config.js';

const BODY_HALF = 26; // half-width of the hurtbox
const BODY_HEIGHT = 96;

export class Fighter {
  constructor(def, x, facing, isP2) {
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.isP2 = isP2;
    this.hp = MAX_HP;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateT = 0; // frames spent in this state
    this.move = null; // active move key, while attacking
    this.moveT = 0;
    this.hasHit = false; // this swing already connected
    this.blocking = false;
    this.crouching = false;
    this.onGround = true;
    this.walkPhase = 0;
    this.flash = 0; // white hit-flash frames
    this.ai = null; // set to an AI brain for CPU / demo control
    this.aiT = 0;
    this.aiPlan = null;
    this.dead = false;
  }

  get cx() { return this.x; }
  get top() { return this.y - BODY_HEIGHT * this.def.scale; }
  get hurtHalf() { return BODY_HALF * this.def.scale; }

  setState(s) {
    if (this.state === s) return;
    this.state = s;
    this.stateT = 0;
  }

  startMove(kind) {
    const m = MOVES[kind];
    if (!m) return false;
    if (kind === 'special' && this.meter < 50) return false;
    if (kind === 'special') this.meter -= 50;
    this.move = kind;
    this.moveT = 0;
    this.hasHit = false;
    this.setState('attack');
    return true;
  }

  moveData() {
    if (!this.move) return null;
    const base = MOVES[this.move];
    // Per-fighter flavour: Rook hits a touch harder with a longer jab,
    // Mira's kick reaches further. The matchup is not a mirror.
    const dmg = this.move === 'punch' ? this.def.punchDamage
      : this.move === 'kick' ? this.def.kickDamage
      : base.damage;
    const reach = this.move === 'punch' ? base.range * this.def.punchReach
      : this.move === 'kick' ? base.range * this.def.kickReach
      : base.range;
    return { ...base, damage: dmg, range: reach };
  }

  // Where the fist/boot is right now, while the move is active.
  attackBox() {
    const m = this.moveData();
    if (!m || this.state !== 'attack') return null;
    if (this.moveT < m.startup || this.moveT >= m.startup + m.active) return null;
    // A jump kick only threatens on the way down: pressing it on the way up
    // whiffs, so jump-ins must be timed instead of thrown out for free.
    if (this.move === 'jumpKick' && !this.onGround && this.vy < 1) return null;
    const reach = m.range;
    // The box spans from the body's front edge out to the fist/boot, in
    // whichever direction the fighter faces: min/max keeps it correct when
    // facing is -1 (front then lies to the left of the body).
    const front = this.x + this.facing * (BODY_HALF + reach * 0.55);
    return {
      x0: Math.min(this.x + this.facing * BODY_HALF, front + this.facing * reach * 0.45),
      x1: Math.max(this.x + this.facing * BODY_HALF, front + this.facing * reach * 0.45),
      y0: this.y - 88 * this.def.scale,
      y1: this.y - 28 * this.def.scale,
      move: this.move,
      damage: m.damage,
      knock: m.knock,
    };
  }

  hurtBox() {
    return {
      x0: this.x - this.hurtHalf, x1: this.x + this.hurtHalf,
      y0: this.top, y1: this.y,
    };
  }

  takeHit(box, attacker) {
    if (this.dead || this.state === 'ko') return null;
    const blocked = this.blocking && this.onGround && this.facing === -attacker.facing;
    // The mixup: a punch that lands on a blocking foe at point-blank range
    // is a throw — it cannot be blocked. Turtling forever loses.
    const isThrow = blocked && box.move === 'punch'
      && Math.abs(this.x - attacker.x) < THROW_RANGE;
    const dmg = isThrow ? THROW_DAMAGE : blocked ? BLOCK_CHIP : box.damage;
    this.hp = Math.max(0, this.hp - dmg);
    this.meter = Math.min(MAX_METER, this.meter + METER_ON_TAKEN);
    this.flash = 4;
    if (this.hp <= 0) {
      this.dead = true;
      this.setState('ko');
      // Knock away from the attacker; if the two stand on the exact same
      // pixel, fall back to the attacker's facing so the push never goes
      // through the attacker's body.
      const dir = this.x === attacker.x ? -attacker.facing : (this.x < attacker.x ? -1 : 1);
      this.vx = dir * box.knock * 1.4;
      this.vy = -4;
      return { kind: 'ko', damage: dmg, blocked };
    }
    this.setState('hit');
    this.move = null;
    const dir = this.x === attacker.x ? -attacker.facing : (this.x < attacker.x ? -1 : 1);
    this.vx = dir * (isThrow ? box.knock * 1.6 : box.knock);
    return { kind: isThrow ? 'throw' : blocked ? 'block' : 'hit', damage: dmg, blocked: blocked && !isThrow };
  }

  gainMeter(n) {
    this.meter = Math.min(MAX_METER, this.meter + n);
  }

  resetRound(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0; this.vy = 0;
    this.facing = facing;
    this.hp = MAX_HP;
    this.meter = Math.min(this.meter, MAX_METER);
    this.state = 'idle';
    this.stateT = 0;
    this.move = null;
    this.hasHit = false;
    this.dead = false;
    this.blocking = false;
    this.crouching = false;
    this.onGround = true;
    this.flash = 0;
  }

  // One tick of the fighter. `input` is this fighter's intents (or the AI's),
  // `foe` the other fighter. Returns a sound cue name, or null.
  update(input, foe, dt) {
    this.stateT++;
    if (this.flash > 0) this.flash--;
    if (this.state === 'ko') {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      this.x += this.vx * dt;
      if (this.y >= GROUND_Y) { this.y = GROUND_Y; this.vy = 0; this.vx *= 0.8; }
      return null;
    }
    if (this.state === 'win') { this.walkPhase += 0.05 * dt; return null; }

    // Face the foe, always (no cross-ups through the body).
    this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === 'hit') {
      this.x += this.vx * dt;
      this.vx *= 0.86;
      if (this.stateT > 12) this.setState('idle');
    } else if (this.state === 'attack') {
      const m = this.moveData();
      this.moveT += dt;
      // A special lunges forward through its active frames.
      if (this.move === 'special' && this.moveT >= m.startup && this.moveT < m.startup + m.active) {
        this.x += this.facing * 4.2 * dt;
      }
      if (this.moveT >= m.startup + m.active + m.recovery) {
        this.move = null;
        this.setState('idle');
      }
    } else {
      // Free to act.
      this.blocking = false;
      this.crouching = false;
      const wantLeft = input.left;
      const wantRight = input.right;
      if (input.block && this.onGround) {
        this.blocking = true;
        this.setState('block');
        this.vx = 0;
      } else if (input.jump && this.onGround) {
        this.vy = this.def.jump;
        this.onGround = false;
        this.setState('jump');
        // Jump and kick together: a jump-in kick, with the swing cue.
        if (input.kick && this.startMove('jumpKick')) return 'jumpKick';
        return 'jump';
      } else if (input.punch) {
        if (this.startMove('punch')) return 'swing';
      } else if (input.kick) {
        if (this.onGround) {
          if (this.startMove('kick')) return 'swing';
        } else if (this.startMove('jumpKick')) return 'swing';
      } else if (input.special) {
        if (this.startMove('special')) return 'special';
      } else if ((wantLeft || wantRight) && this.onGround) {
        const dir = wantLeft ? -1 : 1;
        this.x += dir * this.def.speed * dt;
        this.setState('walk');
        this.walkPhase += 0.22 * dt;
      } else if (this.onGround) {
        this.setState('idle');
        this.walkPhase += 0.03 * dt;
      }
      // Air drift while jumping. (The jump-kick itself is started only by the
      // branches above: pressing kick while airborne reaches the kick branch,
      // pressing it with jump reaches the jump branch, so there is exactly
      // one path that starts it — no second start can double-fire it.)
      if (!this.onGround) {
        if (wantLeft) this.x -= this.def.speed * 0.7 * dt;
        if (wantRight) this.x += this.def.speed * 0.7 * dt;
      }
    }

    // Gravity and floor.
    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y; this.vy = 0; this.onGround = true;
        if (this.state === 'jump') this.setState('idle');
        if (this.move === 'jumpKick') { this.move = null; this.setState('idle'); }
      }
    }
    // Stay on the stage and out of each other's bodies.
    this.x = Math.max(52, Math.min(908, this.x));
    const gap = BODY_HALF * 2 + 6;
    if (Math.abs(this.x - foe.x) < gap && Math.abs(this.y - foe.y) < 70) {
      const push = (gap - Math.abs(this.x - foe.x)) / 2;
      this.x += this.x < foe.x ? -push : push;
    }
    return null;
  }
}

// ---- The AI brain: plays a fighter with readable, human-ish decisions. ----
// It re-plans every few frames: approach when far, strike in range, block
// sometimes after being hit, jump in now and then, and spend meter on a
// special when it is full. `rand` is injected so demo mode stays seeded.

export function makeAI(rand, skill = 0.75) {
  return {
    rand,
    skill,
    plan: 'approach',
    planT: 0,
    think() {
      this.planT--;
      if (this.planT <= 0) {
        const roll = this.rand();
        this.plan = roll < 0.42 ? 'approach' : roll < 0.62 ? 'poke'
          : roll < 0.74 ? 'jumpIn' : roll < 0.86 ? 'block' : 'retreat';
        this.planT = 18 + Math.floor(this.rand() * 30);
      }
    },
    decide(me, foe) {
      this.think();
      const dist = Math.abs(foe.x - me.x);
      const toward = foe.x > me.x ? 1 : -1;
      const out = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
      const go = (d) => { if (d < 0) out.left = true; else out.right = true; };
      const fumble = this.rand() > this.skill; // lower skill = dumber choices
      if (this.plan === 'retreat') { go(-toward); return out; }
      if (this.plan === 'block') { out.block = true; if (dist < 70 && this.rand() < 0.3) out.punch = true; return out; }
      if (dist > 92) {
        go(toward);
        if (this.plan === 'jumpIn' && dist < 260 && me.onGround && this.rand() < 0.06) out.jump = true;
        return out;
      }
      // In range: strike. Kick out-ranges the punch but recovers slower.
      if (this.plan === 'poke') {
        if (!fumble) { if (this.rand() < 0.55) out.kick = true; else out.punch = true; }
        return out;
      }
      if (this.plan === 'jumpIn') {
        if (me.onGround && this.rand() < 0.12) { out.jump = true; out.kick = true; }
        else if (!fumble && this.rand() < 0.5) out.punch = true;
        return out;
      }
      // approach: close the last step, then swing.
      if (dist > 66) go(toward);
      else if (!fumble) {
        if (me.meter >= 50 && this.rand() < 0.35) out.special = true;
        else if (this.rand() < 0.5) out.punch = true;
        else out.kick = true;
      }
      return out;
    },
  };
}
