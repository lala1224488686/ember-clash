// Ember Clash — drawing.
// One clear job: everything the eye sees. The sunset rooftop, two
// articulated fighters drawn from joint poses, hit sparks and dust, and the
// HUD: health bars, timer, round pips, meters and banners. No game logic.

import { VIEW_W, VIEW_H, GROUND_Y, STAGE, MAX_HP, MAX_METER } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x0, y0, x1, y1, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

// Joint pose for one fighter, in local space: +x faces the foe, y grows down
// from the feet. Returns joints the draw step connects.
function poseFor(f) {
  const s = f.def.scale;
  const t = f.stateT;
  const bob = Math.sin(f.walkPhase * 2) * 2;
  const p = {
    hip: { x: 0, y: -52 * s + bob * 0.3 },
    shoulder: { x: 0, y: -82 * s + bob * 0.4 },
    head: { x: 2 * f.facing, y: -98 * s + bob * 0.4 },
    elbowF: { x: 16 * f.facing, y: -74 * s },
    handF: { x: 24 * f.facing, y: -66 * s },
    elbowB: { x: -14 * f.facing, y: -74 * s },
    handB: { x: -18 * f.facing, y: -60 * s },
    kneeF: { x: 10 * f.facing, y: -28 * s },
    footF: { x: 14 * f.facing, y: -2 },
    kneeB: { x: -10 * f.facing, y: -28 * s },
    footB: { x: -16 * f.facing, y: -2 },
  };
  const st = f.state;
  if (st === 'walk') {
    const sw = Math.sin(f.walkPhase * 2) * 14;
    p.footF.x = sw * f.facing; p.footB.x = -sw * f.facing;
    p.kneeF.x = sw * 0.5 * f.facing; p.kneeB.x = -sw * 0.5 * f.facing;
    p.kneeF.y = -26 * s; p.kneeB.y = -26 * s;
  } else if (st === 'jump') {
    p.kneeF = { x: 16 * f.facing, y: -26 * s };
    p.footF = { x: 22 * f.facing, y: -12 * s };
    p.kneeB = { x: -6 * f.facing, y: -24 * s };
    p.footB = { x: -14 * f.facing, y: -10 * s };
    p.handF.y = -84 * s; p.handB.y = -80 * s;
  } else if (st === 'block' || st === 'crouch') {
    p.elbowF = { x: 22 * f.facing, y: -76 * s };
    p.handF = { x: 30 * f.facing, y: -82 * s };
    p.elbowB = { x: 18 * f.facing, y: -66 * s };
    p.handB = { x: 28 * f.facing, y: -70 * s };
    p.hip.y = -46 * s; p.shoulder.y = -74 * s; p.head.y = -88 * s;
    p.kneeF.y = -24 * s; p.kneeB.y = -24 * s;
  } else if (st === 'attack' && f.move) {
    const m = f.move;
    const ext = m === 'punch' ? 52 : m === 'kick' ? 62 : m === 'special' ? 58 : 46;
    if (m === 'punch') {
      p.handF = { x: ext * f.facing, y: -78 * s };
      p.elbowF = { x: 26 * f.facing, y: -76 * s };
      p.shoulder.x = 6 * f.facing;
    } else if (m === 'kick' || m === 'jumpKick') {
      p.footF = { x: ext * f.facing, y: -58 * s };
      p.kneeF = { x: 30 * f.facing, y: -46 * s };
      p.handB = { x: -22 * f.facing, y: -70 * s };
      p.hip.x = -6 * f.facing;
    } else if (m === 'special') {
      // Spinning slash: arms wide, body leaned into the lunge.
      p.handF = { x: 44 * f.facing, y: -92 * s };
      p.elbowF = { x: 22 * f.facing, y: -84 * s };
      p.handB = { x: -30 * f.facing, y: -60 * s };
      p.elbowB = { x: -16 * f.facing, y: -72 * s };
      p.footF.x = 26 * f.facing; p.footB.x = -20 * f.facing;
      p.shoulder.x = 8 * f.facing;
    }
  } else if (st === 'hit') {
    const lean = Math.min(10, t) * 0.8;
    p.head.x = -lean * f.facing; p.shoulder.x = -lean * 0.7 * f.facing;
    p.handF.y = -88 * s; p.handB.y = -86 * s;
  } else if (st === 'ko') {
    // Limp: arms slack at the sides, legs slightly bent — the fallen body
    // never keeps the joints of the move it died in.
    p.handF = { x: 6 * f.facing, y: -50 * s };
    p.elbowF = { x: 10 * f.facing, y: -64 * s };
    p.handB = { x: -8 * f.facing, y: -48 * s };
    p.elbowB = { x: -12 * f.facing, y: -62 * s };
    p.footF.x = 20 * f.facing; p.footB.x = -18 * f.facing;
    p.kneeF.y = -24 * s; p.kneeB.y = -24 * s;
  } else if (st === 'win') {
    const wave = Math.sin(t * 0.12) * 6;
    p.handF = { x: 10 * f.facing, y: -118 * s + wave };
    p.elbowF = { x: 16 * f.facing, y: -96 * s };
  }
  return p;
}

function drawFighter(ctx, f) {
  const c = f.def.colors;
  const s = f.def.scale;
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.state === 'ko') {
    // Fallen: draw the body lying flat, head away from the winner.
    ctx.rotate(f.facing * Math.PI * 0.48);
    ctx.translate(0, 6);
  }
  const p = poseFor(f);
  const flash = f.flash > 0;

  // Shadow.
  if (f.state !== 'ko') {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 34 * s, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const body = flash ? '#ffffff' : c.cloth;
  const dark = flash ? '#ffffff' : c.clothDark;
  const skin = flash ? '#ffffff' : c.skin;

  // Legs (behind torso).
  limb(ctx, p.hip.x, p.hip.y, p.kneeB.x, p.kneeB.y, 11 * s, dark);
  limb(ctx, p.kneeB.x, p.kneeB.y, p.footB.x, p.footB.y, 9 * s, c.boot);
  limb(ctx, p.hip.x, p.hip.y, p.kneeF.x, p.kneeF.y, 11 * s, body);
  limb(ctx, p.kneeF.x, p.kneeF.y, p.footF.x, p.footF.y, 9 * s, c.boot);
  // Back arm.
  limb(ctx, p.shoulder.x, p.shoulder.y, p.elbowB.x, p.elbowB.y, 9 * s, dark);
  limb(ctx, p.elbowB.x, p.elbowB.y, p.handB.x, p.handB.y, 8 * s, skin);
  // Torso.
  ctx.fillStyle = body;
  rr(ctx, p.hip.x - 15 * s, p.shoulder.y - 4, 30 * s, (p.hip.y - p.shoulder.y) + 10, 9 * s);
  ctx.fill();
  // Belt and trim.
  ctx.fillStyle = flash ? '#ffffff' : c.trim;
  ctx.fillRect(p.hip.x - 15 * s, p.hip.y - 4, 30 * s, 5 * s);
  // Front arm.
  limb(ctx, p.shoulder.x, p.shoulder.y, p.elbowF.x, p.elbowF.y, 9 * s, body);
  limb(ctx, p.elbowF.x, p.elbowF.y, p.handF.x, p.handF.y, 8 * s, skin);
  // Head with hair / headband.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(p.head.x, p.head.y, 11 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : c.hair;
  ctx.beginPath();
  ctx.arc(p.head.x - 1 * f.facing, p.head.y - 3 * s, 10.5 * s, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  // Headband tails for Mira, horn crest for Rook.
  if (f.def.id === 'mira') {
    ctx.strokeStyle = c.trim; ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(p.head.x - 8 * f.facing, p.head.y - 4 * s);
    ctx.quadraticCurveTo(p.head.x - 22 * f.facing, p.head.y + 2, p.head.x - 26 * f.facing, p.head.y + 12 * s);
    ctx.stroke();
  } else {
    ctx.fillStyle = c.trim;
    ctx.beginPath();
    ctx.moveTo(p.head.x - 4 * f.facing, p.head.y - 10 * s);
    ctx.lineTo(p.head.x + 2 * f.facing, p.head.y - 20 * s);
    ctx.lineTo(p.head.x + 8 * f.facing, p.head.y - 9 * s);
    ctx.closePath();
    ctx.fill();
  }
  // Glowing special aura when the meter is full.
  if (f.meter >= 50 && f.state !== 'ko') {
    ctx.strokeStyle = c.glow;
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(Date.now() / 160);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -52 * s, 42 * s, 56 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawStage(ctx, t) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.55, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);
  // Sun with glow.
  const gx = 480, gy = 300;
  const glow = ctx.createRadialGradient(gx, gy, 10, gx, gy, 150);
  glow.addColorStop(0, STAGE.sunGlow);
  glow.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(gx - 160, gy - 160, 320, 320);
  ctx.fillStyle = STAGE.sun;
  ctx.beginPath();
  ctx.arc(gx, gy, 46, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = STAGE.cloud;
  for (let i = 0; i < 4; i++) {
    const cx = ((t * 0.008 + i * 260) % 1100) - 70;
    const cy = 60 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 48, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far rooftops and a pagoda silhouette.
  ctx.fillStyle = STAGE.farRoof;
  ctx.fillRect(0, 330, 180, 130);
  ctx.fillRect(780, 350, 180, 110);
  ctx.beginPath();
  ctx.moveTo(60, 330); ctx.lineTo(150, 268); ctx.lineTo(240, 330); ctx.closePath();
  ctx.fill();
  ctx.fillRect(836, 300, 68, 160);
  ctx.beginPath();
  ctx.moveTo(824, 302); ctx.lineTo(870, 262); ctx.lineTo(916, 302); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(830, 268); ctx.lineTo(870, 238); ctx.lineTo(910, 268); ctx.closePath();
  ctx.fill();
  // Paper lanterns on poles.
  for (const lx of [96, 864]) {
    ctx.strokeStyle = '#1c1026'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(lx, 330); ctx.lineTo(lx, 396); ctx.stroke();
    ctx.fillStyle = STAGE.lantern;
    ctx.beginPath(); ctx.ellipse(lx, 408, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,160,0.85)';
    ctx.fillRect(lx - 8, 402, 16, 3);
  }
  // The rooftop floor: tiles with a warm edge.
  ctx.fillStyle = STAGE.nearRoof;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = STAGE.tile;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  ctx.strokeStyle = STAGE.tileLine;
  ctx.lineWidth = 2;
  for (let x = 0; x < VIEW_W; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, GROUND_Y + 10); ctx.lineTo(x - 18, VIEW_H); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, GROUND_Y + 44); ctx.lineTo(VIEW_W, GROUND_Y + 44); ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 5);
  ctx.fill();
  ctx.fillStyle = '#3a0d12';
  rr(ctx, x, y, w, h, 3);
  ctx.fill();
  const fw = Math.max(0, w * Math.min(1, frac));
  ctx.fillStyle = color;
  if (flip) { rr(ctx, x + w - fw, y, fw, h, 3); }
  else { rr(ctx, x, y, fw, h, 3); }
  ctx.fill();
  // Low-health pulse.
  if (frac < 0.25 && frac > 0) {
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(Date.now() / 120);
    ctx.fillStyle = '#ffffff';
    if (flip) rr(ctx, x + w - fw, y, fw, h, 3); else rr(ctx, x, y, fw, h, 3);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(game) {
    const { ctx } = this;
    const { a, b, particles, floats, banner, shake } = game;
    ctx.save();
    if (shake > 0.5) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    drawStage(ctx, game.time);
    // Fighters: the one further back draws first.
    if (a.y < b.y) { drawFighter(ctx, b); drawFighter(ctx, a); }
    else { drawFighter(ctx, a); drawFighter(ctx, b); }
    // Particles: sparks, dust, shockwaves.
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06);
        ctx.stroke();
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    // Floating damage numbers.
    ctx.textAlign = 'center';
    for (const f of floats) {
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      ctx.font = `bold ${f.big ? 30 : 20}px sans-serif`;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    this.drawHUD(game);
    // Banner text (ROUND 1 / FIGHT! / K.O.! ...).
    if (banner && banner.text) {
      ctx.textAlign = 'center';
      const scale = banner.pop || 1;
      ctx.save();
      ctx.translate(VIEW_W / 2, 218);
      ctx.scale(scale, scale);
      ctx.font = 'bold 64px sans-serif';
      ctx.lineWidth = 10;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.strokeText(banner.text, 0, 0);
      ctx.fillStyle = banner.color || '#ffd94d';
      ctx.fillText(banner.text, 0, 0);
      if (banner.sub) {
        ctx.font = 'bold 22px sans-serif';
        ctx.lineWidth = 6;
        ctx.strokeText(banner.sub, 0, 40);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(banner.sub, 0, 40);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  drawHUD(game) {
    const { ctx } = this;
    const { a, b } = game;
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px sans-serif';
    // Names.
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`P1 · ${a.name}`, 28, 30);
    ctx.textAlign = 'right';
    ctx.fillText(`P2 · ${b.name}`, VIEW_W - 28, 30);
    // Health bars.
    bar(ctx, 28, 40, 360, 20, a.hp / MAX_HP, '#ffb347', false);
    bar(ctx, VIEW_W - 388, 40, 360, 20, b.hp / MAX_HP, '#5fd4e6', true);
    // Timer.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath(); ctx.arc(VIEW_W / 2, 52, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(VIEW_W / 2, 52, 27, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(game.timeLeft))), VIEW_W / 2, 61);
    // Round pips.
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < a.roundsWon ? '#ffb347' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(44 + i * 22, 76, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < b.roundsWon ? '#5fd4e6' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(VIEW_W - 44 - i * 22, 76, 7, 0, Math.PI * 2); ctx.fill();
    }
    // Meters.
    ctx.textAlign = 'left';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('METER', 28, 100);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5fd4e6';
    ctx.fillText('METER', VIEW_W - 28, 100);
    bar(ctx, 28, 106, 180, 10, a.meter / MAX_METER, a.meter >= 50 ? '#ff7a2f' : '#c98a2e', false);
    bar(ctx, VIEW_W - 208, 106, 180, 10, b.meter / MAX_METER, b.meter >= 50 ? '#39c2d7' : '#2e7d8c', true);
    if (a.meter >= 50) {
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.font = 'bold 11px sans-serif';
      ctx.fillText('SPECIAL READY — R', 216, 115);
    }
    if (b.meter >= 50) {
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right';
      ctx.fillText('SPECIAL READY — O', VIEW_W - 216, 115);
    }
  }

  // Full-screen overlay screens: title, versus, match end, help.
  overlay(kind, game) {
    const { ctx } = this;
    if (kind === 'title') {
      drawStage(ctx, game.time);
      ctx.fillStyle = 'rgba(20,8,32,0.45)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.textAlign = 'center';
      ctx.font = 'bold 84px sans-serif';
      ctx.lineWidth = 12;
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.strokeText('EMBER CLASH', VIEW_W / 2, 168);
      const grad = ctx.createLinearGradient(0, 100, 0, 175);
      grad.addColorStop(0, '#ffd94d');
      grad.addColorStop(1, '#ff7a2f');
      ctx.fillStyle = grad;
      ctx.fillText('EMBER CLASH', VIEW_W / 2, 168);
      ctx.font = 'bold 24px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('A two-player fighting game — one keyboard, two fighters', VIEW_W / 2, 212);
      ctx.font = '20px sans-serif';
      ctx.fillStyle = '#ffe9b8';
      ctx.fillText('ROOK, the Ember Knight  vs  MIRA, the Storm Dancer', VIEW_W / 2, 252);
      ctx.font = 'bold 22px sans-serif';
      ctx.fillStyle = game.blink ? '#ffffff' : '#ffd94d';
      ctx.fillText('Press  1  — vs CPU      2  — 2 players', VIEW_W / 2, 316);
      ctx.font = '17px sans-serif';
      ctx.fillStyle = '#d8c8ee';
      ctx.fillText('P1:  A / D move · W jump · S block · F punch · G kick · R special', VIEW_W / 2, 366);
      ctx.fillText('P2:  ← / → move · ↑ jump · ↓ block · K punch · L kick · O special', VIEW_W / 2, 392);
      ctx.fillText('First to 2 rounds wins · 60 second rounds · M mute', VIEW_W / 2, 420);
      ctx.fillStyle = '#9d8fc0';
      ctx.font = '15px sans-serif';
      ctx.fillText('Built for make.fun · best-two-player-fighting-game-20261129-1200', VIEW_W / 2, 508);
    } else if (kind === 'versus') {
      drawStage(ctx, game.time);
      ctx.fillStyle = 'rgba(16,6,28,0.88)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.textAlign = 'center';
      ctx.font = 'bold 56px sans-serif';
      ctx.fillStyle = '#ffb347';
      ctx.fillText('ROOK', VIEW_W / 2 - 220, 250);
      ctx.fillStyle = '#5fd4e6';
      ctx.fillText('MIRA', VIEW_W / 2 + 220, 250);
      ctx.font = 'bold 44px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('VS', VIEW_W / 2, 250);
      ctx.font = '20px sans-serif';
      ctx.fillStyle = '#e8ddff';
      ctx.fillText('the Ember Knight', VIEW_W / 2 - 220, 286);
      ctx.fillText('the Storm Dancer', VIEW_W / 2 + 220, 286);
      ctx.font = 'bold 22px sans-serif';
      ctx.fillStyle = '#ffd94d';
      ctx.fillText(game.versusText || 'ROUND 1 — first to 2 rounds', VIEW_W / 2, 350);
    } else if (kind === 'matchEnd') {
      const w = game.matchWinner;
      ctx.fillStyle = 'rgba(16,6,28,0.72)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.textAlign = 'center';
      ctx.font = 'bold 68px sans-serif';
      ctx.lineWidth = 10;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.strokeText(`${w.name} WINS!`, VIEW_W / 2, 220);
      ctx.fillStyle = w.def.colors.glow;
      ctx.fillText(`${w.name} WINS!`, VIEW_W / 2, 220);
      ctx.font = '22px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(w.def.blurb, VIEW_W / 2, 268);
      ctx.font = 'bold 22px sans-serif';
      ctx.fillStyle = game.blink ? '#ffffff' : '#ffd94d';
      ctx.fillText('Press R for a rematch · Enter for the title screen', VIEW_W / 2, 330);
    }
  }
}
