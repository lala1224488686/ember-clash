// Ember Clash — sound.
// One clear job: every noise the game makes, synthesised with WebAudio so
// the game ships no audio files. A short thud, a clink, a boom.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  unlock() {
    this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(freq, dur, type = 'sine', vol = 0.5, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(dur, vol = 0.4, low = 400) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = low;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
  }

  play(name) {
    this.ensure();
    if (!this.ctx) return;
    switch (name) {
      case 'swing': this.noise(0.08, 0.15, 1800); break;
      case 'punch': this.blip(160, 0.09, 'square', 0.5, -90); this.noise(0.06, 0.3, 900); break;
      case 'kick': this.blip(110, 0.12, 'square', 0.55, -60); this.noise(0.09, 0.35, 700); break;
      case 'block': this.blip(620, 0.07, 'triangle', 0.4, -120); break;
      case 'jump': this.blip(300, 0.12, 'sine', 0.25, 260); break;
      case 'special': this.blip(220, 0.35, 'sawtooth', 0.45, 660); this.noise(0.25, 0.25, 2400); break;
      case 'ko': this.blip(70, 0.5, 'sine', 0.7, -30); this.noise(0.4, 0.5, 500); break;
      case 'round': this.blip(440, 0.12, 'triangle', 0.4); setTimeout(() => this.blip(660, 0.18, 'triangle', 0.4), 120); break;
      case 'select': this.blip(520, 0.07, 'triangle', 0.35); break;
      case 'count': this.blip(330, 0.09, 'triangle', 0.35); break;
      default: break;
    }
  }
}
