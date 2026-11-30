// Ember Clash — keyboard input.
// One clear job: turn raw key events into per-player intents, with edge
// detection (pressed-this-frame) so a held key never auto-fires a punch.
//
// Player 1: A/D move, W jump, S block, F punch, G kick, R special.
// Player 2: arrows move/jump/block, K punch, L kick, O special.
// Shared: Enter start/confirm, R rematch, M mute, 1 = vs CPU, 2 = 2 players.

const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'],
  punch: ['KeyF'], kick: ['KeyG'], special: ['KeyR'],
};
const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
  punch: ['KeyK'], kick: ['KeyL'], special: ['KeyO'],
};

export class Input {
  constructor() {
    this.down = new Set(); // codes held right now
    this.pressed = new Set(); // codes pressed since the last frame was read
    this.anyPressed = new Set();
    this.onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault(); // keep the page from scrolling mid-fight
      }
      if (!e.repeat) {
        this.pressed.add(e.code);
        this.anyPressed.add(e.code);
      }
      this.down.add(e.code);
    };
    this.onKeyUp = (e) => this.down.delete(e.code);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  // Read one player's intents for this frame, then clear the edges.
  player(map) {
    const held = (action) => map[action].some((c) => this.down.has(c));
    const hit = (action) => map[action].some((c) => this.pressed.has(c));
    return {
      left: held('left'),
      right: held('right'),
      jump: hit('up'),
      block: held('down'),
      punch: hit('punch'),
      kick: hit('kick'),
      special: hit('special'),
    };
  }

  read() {
    const out = { p1: this.player(P1_KEYS), p2: this.player(P2_KEYS) };
    this.pressed.clear();
    return out;
  }

  // One-shot UI keys (menu confirm, rematch, mute). Consumed on read.
  consume(code) {
    if (this.anyPressed.has(code)) {
      this.anyPressed.delete(code);
      return true;
    }
    return false;
  }

  endFrame() {
    this.anyPressed.clear();
  }
}
