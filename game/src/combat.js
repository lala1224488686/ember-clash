// Ember Clash — combat resolution.
// One clear job: decide what happens when a swing meets a body, and when a
// round is over. No drawing, no input — just the rules of the fight.

import { HITSTOP_LIGHT, HITSTOP_HEAVY } from './config.js';

export function boxesOverlap(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

// Check both fighters' active hitboxes against the other's hurtbox.
// Returns a list of hit events: { attacker, defender, result, box }.
export function resolveHits(a, b) {
  const events = [];
  for (const [atk, def] of [[a, b], [b, a]]) {
    if (atk.state !== 'attack' || atk.hasHit || atk.dead || def.dead) continue;
    const box = atk.attackBox();
    if (!box) continue;
    if (boxesOverlap(box, def.hurtBox())) {
      atk.hasHit = true;
      const result = def.takeHit(box, atk);
      if (result) {
        atk.gainMeter(box.move === 'special' ? 0 : (box.move === 'punch' ? 7 : 10));
        events.push({ attacker: atk, defender: def, result, box });
      }
    }
  }
  return events;
}

// Freeze frames for a hit, so blows land with weight. A throw gets the
// heavy freeze: it must feel different from a blocked jab.
export function hitstopFor(events) {
  let stop = 0;
  for (const e of events) {
    if (e.result.kind === 'ko') stop = Math.max(stop, HITSTOP_HEAVY + 6);
    else if (e.result.kind === 'throw') stop = Math.max(stop, HITSTOP_HEAVY);
    else if (e.box.move === 'special' || e.box.move === 'kick') stop = Math.max(stop, HITSTOP_HEAVY);
    else stop = Math.max(stop, HITSTOP_LIGHT);
  }
  return stop;
}

// Round outcome: 'ko' with a winner, 'time' with a winner (or a draw),
// or null while the fight goes on.
export function roundOutcome(a, b, timeLeft) {
  if (a.hp <= 0 && b.hp <= 0) return { type: 'draw', winner: null };
  if (a.hp <= 0) return { type: 'ko', winner: b };
  if (b.hp <= 0) return { type: 'ko', winner: a };
  if (timeLeft <= 0) {
    if (a.hp === b.hp) return { type: 'draw', winner: null };
    return { type: 'time', winner: a.hp > b.hp ? a : b };
  }
  return null;
}
