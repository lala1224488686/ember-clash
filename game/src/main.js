// Ember Clash — the game itself.
// One clear job: own the match. Screens (title / versus / fight / round end /
// match end), the fixed-step loop, hitstop and slow-mo, particles and
// floating damage numbers, the timer, and the demo/attract mode the
// screenshots are taken from (?demo=1, ?seed=N, ?p2hp=N, ?speed=N).
//
// Modes: 'title' -> 'versus' -> 'fight' -> 'roundEnd' -> 'versus' ...
// -> 'matchEnd'. Press 1 for vs CPU, 2 for two players on one keyboard.

import { VIEW_W, VIEW_H, GROUND_Y, ROUND_TIME, ROUNDS_TO_WIN, FIGHTERS, MAX_HP } from './config.js';
import { Fighter, makeAI } from './fighter.js';
import { Input } from './input.js';
import { resolveHits, hitstopFor, roundOutcome } from './combat.js';
import { Renderer } from './render.js';
import { Sfx } from './audio.js';
import { mulberry32 } from './random.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = new Renderer(canvas);
const sfx = new Sfx();
const input = new Input();

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  renderer.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(location.search);
const DEMO = params.has('demo');
const DEMO_SEED = Number(params.get('seed') || 7);
const DEMO_SPEED = Math.min(8, Math.max(1, Number(params.get('speed') || 1)));
const DEMO_P2HP = params.has('p2hp') ? Number(params.get('p2hp')) : null;

export class Game {
  constructor() {
    this.a = new Fighter(FIGHTERS.rook, 300, 1, false);
    this.b = new Fighter(FIGHTERS.mira, 660, -1, true);
    this.mode = 'title';
    this.modeT = 0;
    this.round = 1;
    this.time = 0;
    this.timeLeft = ROUND_TIME;
    this.particles = [];
    this.floats = [];
    this.banner = null;
    this.bannerT = 0;
    this.shake = 0;
    this.hitstop = 0;
    this.slowmo = 0;
    this.blink = true;
    this.vsCPU = false;
    this.matchWinner = null;
    this.versusText = '';
    this.statusTimer = 0;
  }

  say(text) {
    if (statusEl) statusEl.textContent = text;
  }

  showBanner(text, sub, color, hold = 70) {
    this.banner = { text, sub: sub || '', color: color || '#ffd94d', pop: 1.25 };
    this.bannerT = hold;
  }

  burst(x, y, n, color, speed = 5) {
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        kind: 'spark', x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 1,
        life: 14 + Math.random() * 10, max: 24, color, size: 2,
      });
    }
    this.particles.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 12, max: 12, color, size: 6 });
  }

  dust(x, y) {
    for (let i = 0; i < 5; i++) {
      this.particles.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 30, y: y - 2,
        vx: (Math.random() - 0.5) * 1.6, vy: -0.4 - Math.random() * 0.8,
        life: 18, max: 18, color: 'rgba(220,200,180,0.5)', size: 3 + Math.random() * 3,
      });
    }
  }

  floatText(x, y, text, color, big = false) {
    this.floats.push({ x, y, text, color, big, life: 40, max: 40 });
  }

  startMatch(vsCPU) {
    this.vsCPU = vsCPU;
    this.a.roundsWon = 0;
    this.b.roundsWon = 0;
    this.round = 1;
    if (vsCPU) {
      // The CPU plays Mira. Demo mode: both fighters drive themselves.
      this.b.ai = makeAI(mulberry32(DEMO ? DEMO_SEED + 1 : (Math.random() * 1e9) | 0), 0.72);
      this.a.ai = null;
    } else {
      this.a.ai = null;
      this.b.ai = null;
    }
    if (DEMO) {
      this.a.ai = makeAI(mulberry32(DEMO_SEED), 0.8);
      this.b.ai = makeAI(mulberry32(DEMO_SEED + 1), 0.8);
    }
    this.startRound();
  }

  startRound() {
    this.a.resetRound(300, 1);
    this.b.resetRound(660, -1);
    if (DEMO_P2HP !== null && this.round === 1) this.b.hp = DEMO_P2HP;
    this.timeLeft = ROUND_TIME;
    this.particles = [];
    this.floats = [];
    this.hitstop = 0;
    this.slowmo = 0;
    this.mode = 'versus';
    this.modeT = 0;
    this.versusText = `ROUND ${this.round} — first to ${ROUNDS_TO_WIN} rounds`;
    this.say(`Round ${this.round}. ${this.a.name} versus ${this.b.name}.`);
    sfx.play('round');
  }

  beginFight() {
    this.mode = 'fight';
    this.modeT = 0;
    this.showBanner('FIGHT!', '', '#ff5a3c', 46);
    sfx.play('count');
  }

  endRound(outcome) {
    this.mode = 'roundEnd';
    this.modeT = 0;
    this.hitstop = 0;
    this.slowmo = 0;
    if (outcome.type === 'draw') {
      this.showBanner('DRAW', 'nobody takes this round', '#ffffff', 110);
      this.say('Draw round. Nobody takes it.');
      if (this.a.hp <= 0 && this.b.hp <= 0) {
        // Both fell on the same frame: both go down instead of standing in
        // whatever state the hit left them in.
        this.a.setState('ko'); this.a.dead = true;
        this.b.setState('ko'); this.b.dead = true;
        sfx.play('ko');
      } else {
        // Time-up draw with both fighters alive: stand down cleanly, with
        // no stale guard state carried into the next round.
        this.a.setState('idle'); this.a.move = null;
        this.a.blocking = false; this.a.crouching = false;
        this.b.setState('idle'); this.b.move = null;
        this.b.blocking = false; this.b.crouching = false;
      }
    } else {
      const w = outcome.winner;
      const l = w === this.a ? this.b : this.a;
      w.roundsWon++;
      w.setState('win');
      w.blocking = false; w.crouching = false;
      l.setState('ko');
      l.dead = true;
      this.showBanner(outcome.type === 'ko' ? 'K.O.!' : 'TIME UP', `${w.name} takes round ${this.round}`, '#ff5a3c', 130);
      this.say(`${w.name} takes round ${this.round}.`);
      sfx.play('ko');
      this.slowmo = 40;
      this.shake = 14;
    }
  }

  endMatch(winner) {
    this.mode = 'matchEnd';
    this.modeT = 0;
    this.matchWinner = winner;
    this.showBanner('', '', '#ffd94d', 0);
    this.say(`${winner.name} wins the match.`);
  }

  // One fixed step (1/60s). Returns nothing; the loop calls it.
  step(keys) {
    this.time += 1 / 60;
    this.modeT++;
    this.blink = Math.floor(this.time * 2) % 2 === 0;
    if (this.bannerT > 0) {
      this.bannerT--;
      if (this.banner && this.banner.pop > 1) this.banner.pop -= 0.03;
      if (this.bannerT === 0) this.banner = null;
    }
    if (this.shake > 0) this.shake *= 0.86;
    if (this.slowmo > 0) this.slowmo--;

    // Particles and floating text always animate.
    for (const p of this.particles) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life--;
      if (p.kind === 'ring') p.size += 2.4;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floats) { f.y -= 0.9; f.life--; }
    this.floats = this.floats.filter((f) => f.life > 0);

    if (this.mode === 'title') {
      if (keys.p1Enter || input.consume('Digit1') || input.consume('Numpad1')) {
        sfx.unlock(); sfx.play('select');
        this.startMatch(true);
      } else if (input.consume('Digit2') || input.consume('Numpad2')) {
        sfx.unlock(); sfx.play('select');
        this.startMatch(false);
      }
      return;
    }
    if (this.mode === 'versus') {
      if (this.modeT === 1) this.showBanner(`ROUND ${this.round}`, '', '#ffffff', 60);
      if (this.modeT > 85) this.beginFight();
      return;
    }
    if (this.mode === 'roundEnd') {
      // Keep the fighters' physics and hit-flash decaying while the banner
      // shows, so the loser settles on the floor in their own colours.
      const empty = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
      this.a.update(empty, this.b, 1);
      this.b.update(empty, this.a, 1);
      if (this.modeT > 150) {
        const winner = this.a.roundsWon >= ROUNDS_TO_WIN ? this.a
          : this.b.roundsWon >= ROUNDS_TO_WIN ? this.b : null;
        if (winner) this.endMatch(winner);
        else { this.round++; this.startRound(); }
      }
      return;
    }
    if (this.mode === 'matchEnd') {
      // R is also P1's special key, so a rematch only counts once the result
      // has been on screen a beat: a special thrown at the KO moment must
      // never rematch by accident.
      if (input.consume('KeyR') && this.modeT > 30) { sfx.play('select'); this.startMatch(this.vsCPU); }
      else if (keys.p1Enter) { this.mode = 'title'; this.modeT = 0; }
      return;
    }
    if (this.mode !== 'fight') return;

    // ---- the fight ----
    if (this.hitstop > 0) { this.hitstop--; return; }
    const dt = this.slowmo > 0 ? 0.45 : 1;
    const inA = this.a.ai ? this.a.ai.decide(this.a, this.b) : keys.p1;
    const inB = this.b.ai ? this.b.ai.decide(this.b, this.a) : keys.p2;
    const cueA = this.a.update(inA, this.b, dt);
    const cueB = this.b.update(inB, this.a, dt);
    // One cue per fighter: a jump kicks up dust, a swing whooshes, a jump-in
    // kick does both (it is a jump and a swing at once).
    for (const [cue, f] of [[cueA, this.a], [cueB, this.b]]) {
      if (cue === 'jump') { sfx.play('jump'); this.dust(f.x, GROUND_Y); }
      else if (cue === 'jumpKick') { sfx.play('jump'); sfx.play('swing'); this.dust(f.x, GROUND_Y); }
      else if (cue === 'swing') sfx.play('swing');
      else if (cue === 'special') sfx.play('special');
    }

    const events = resolveHits(this.a, this.b);
    if (events.length > 0) {
      this.hitstop = hitstopFor(events);
      for (const e of events) {
        const hx = (e.defender.x + e.attacker.x) / 2 + e.attacker.facing * 30;
        const hy = e.defender.y - 62;
        if (e.result.kind === 'ko') {
          this.burst(hx, hy, 26, '#ff5a3c', 8);
          this.shake = 16;
          this.floatText(hx, hy - 30, `${e.result.damage}`, '#ff5a3c', true);
        } else if (e.result.blocked) {
          this.burst(hx, hy, 8, '#9fd8ff', 4);
          sfx.play('block');
          this.floatText(hx, hy - 20, 'BLOCK', '#9fd8ff');
        } else if (e.result.kind === 'throw') {
          this.burst(hx, hy, 14, '#ff9a4d', 6);
          this.shake = Math.max(this.shake, 7);
          sfx.play('punch');
          this.floatText(hx, hy - 24, 'THROW!', '#ff9a4d', true);
        } else {
          const col = e.box.move === 'special' ? '#ffd94d' : '#ffe9b8';
          this.burst(hx, hy, e.box.move === 'punch' ? 10 : 16, col, 6);
          this.shake = Math.max(this.shake, e.box.move === 'punch' ? 3 : 6);
          if (e.box.move === 'punch') sfx.play('punch'); else sfx.play('kick');
          this.floatText(hx, hy - 24, `${e.result.damage}`, '#ffffff');
        }
        this.say(`${e.attacker.name} hits ${e.defender.name} for ${e.result.damage}. ${e.defender.name} has ${e.defender.hp} health left.`);
      }
    }

    this.timeLeft -= 1 / 60;
    const outcome = roundOutcome(this.a, this.b, this.timeLeft);
    if (outcome) this.endRound(outcome);
  }
}

const game = new Game();
if (DEMO) {
  // Attract mode: skip the title, straight into an AI-vs-AI fight.
  game.startMatch(false);
}

// Fixed-step loop with an accumulator; hitstop freezes the fighters.
// In demo mode each frame runs extra steps, so an attract-mode match plays
// out fast enough for screenshots.
let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(100, now - last);
  last = now;
  acc += elapsed;
  const budget = DEMO ? DEMO_SPEED * 4 : 4;
  let n = 0;
  // Note the ordering: each step reads the keys, consumes the one-shot Enter
  // into keys.p1Enter, runs, then clears the edges with endFrame(). A key
  // pressed between steps is therefore seen by exactly one step, and the
  // mute key (KeyM) is read after the loop on purpose, so it is never eaten
  // by a step's endFrame(). At normal speed (budget 4, one step a frame in
  // practice) this is a non-issue; in demo fast-forward the same rule holds.
  while (acc >= 1000 / 60 && n < budget) {
    acc -= 1000 / 60;
    const keys = input.read();
    keys.p1Enter = input.consume('Enter');
    game.step(keys);
    input.endFrame();
    n++;
  }
  if (input.consume('KeyM')) {
    const muted = sfx.toggleMute();
    game.say(muted ? 'Sound muted.' : 'Sound on.');
  }
  if (game.mode === 'title') renderer.overlay('title', game);
  else if (game.mode === 'versus') renderer.overlay('versus', game);
  else if (game.mode === 'matchEnd') { renderer.draw(game); renderer.overlay('matchEnd', game); }
  else renderer.draw(game);
}
requestAnimationFrame(frame);
