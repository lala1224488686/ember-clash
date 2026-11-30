// Ember Clash — tuning and fighter definitions.
// One clear job: every number the fight runs on lives here, so balance
// changes never touch the fighting, drawing or input code.

export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 452;
export const GRAVITY = 0.55;
export const WALK_SPEED = 3.1;
export const JUMP_VEL = -11.5;
export const ROUND_TIME = 60; // seconds
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;

// Damage, reach (px from the fighter's centre) and frame costs.
// Frames run at 60fps: startup frames before the hit lands, active frames
// while the hitbox is out, recovery frames before the fighter can act again.
export const MOVES = {
  punch: { damage: 6, range: 64, startup: 5, active: 4, recovery: 9, knock: 3.2, height: 'mid', meter: 7 },
  kick: { damage: 10, range: 88, startup: 9, active: 5, recovery: 14, knock: 5.0, height: 'mid', meter: 10 },
  jumpKick: { damage: 11, range: 78, startup: 0, active: 40, recovery: 8, knock: 5.5, height: 'mid', meter: 9 }, // a jump kick is a commitment: once thrown, the fighter rides it to the ground (48 frames) and cannot act again until it recovers
  special: { damage: 18, range: 120, startup: 12, active: 8, recovery: 22, knock: 9.0, height: 'mid', meter: -50 },
};
export const BLOCK_CHIP = 1; // damage that leaks through a block
export const THROW_DAMAGE = 8; // a throw's damage: unblockable, point-blank only
export const THROW_RANGE = 54; // px: a punch this close to a blocking foe is a throw
export const HITSTOP_LIGHT = 4; // frozen frames on a light hit
export const HITSTOP_HEAVY = 7; // frozen frames on a heavy hit / KO
export const METER_ON_TAKEN = 5; // meter gained when hurt

// Two original fighters. Rook is a broad ember knight: slower, heavier hits,
// a little more reach on his boot. Mira is a slim storm dancer: quicker,
// her kick reaches further and her special spins through.
export const FIGHTERS = {
  rook: {
    id: 'rook',
    name: 'ROOK',
    title: 'the Ember Knight',
    scale: 1.0,
    speed: 2.9,
    jump: -11.0,
    punchDamage: 7,
    kickDamage: 11,
    punchReach: 1.12, // Rook's jab out-reaches Mira's: the spacing game differs per fighter.
    kickReach: 1.0,
    colors: {
      skin: '#e8b08a', cloth: '#c33d21', clothDark: '#8e2a15', trim: '#ffb347',
      hair: '#3a1c10', belt: '#5c2e12', boot: '#4a2410', glow: '#ff7a2f',
    },
    blurb: 'A furnace-hearted knight. Every blow lands like a hammer.',
  },
  mira: {
    id: 'mira',
    name: 'MIRA',
    title: 'the Storm Dancer',
    scale: 0.94,
    speed: 3.5,
    jump: -12.2,
    punchDamage: 6,
    kickDamage: 9,
    punchReach: 1.0,
    kickReach: 1.15, // Mira's kick out-reaches Rook's: she wins the footsie game, he wins up close.
    colors: {
      skin: '#f0c8a0', cloth: '#1f7a8c', clothDark: '#14586a', trim: '#7fe3f0',
      hair: '#123a4a', belt: '#0f2f3d', boot: '#14343f', glow: '#39c2d7',
    },
    blurb: 'A dancer who rides the wind. Fast feet, faster temper.',
  },
};

// The stage: a dojo rooftop at sunset. Pure canvas gradients and shapes.
export const STAGE = {
  skyTop: '#2b1a4e',
  skyMid: '#c2456d',
  skyLow: '#ff9a4d',
  sun: '#ffd9a0',
  sunGlow: 'rgba(255, 170, 90, 0.45)',
  farRoof: '#3a2350',
  nearRoof: '#241533',
  tile: '#4a2b5e',
  tileLine: '#2c1840',
  lantern: '#ff5a3c',
  cloud: 'rgba(255, 210, 180, 0.16)',
};
