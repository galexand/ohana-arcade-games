const RING_NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
const BASS = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];

export class RingsAudio {
  constructor(muted = false) {
    this.ctx = null;
    this.muted = Boolean(muted);
    this.musicTimer = null;
    this.step = 0;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.muted) this.stopMusic();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.07, slideTo = 0, delay = 0) {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(40, freq), now);
      if (slideTo > 0) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    } catch {
      // ignore
    }
  }

  ringPass(combo = 1) {
    const f = RING_NOTES[Math.min(RING_NOTES.length - 1, Math.max(0, combo - 1))];
    this.tone(f, 0.12, 'sine', 0.085, f * 1.25);
    this.tone(f * 1.5, 0.14, 'triangle', 0.05, f * 1.6, 0.05);
  }

  goldRing() {
    [659.25, 880, 1174.66, 1567.98].forEach((f, i) => {
      this.tone(f, 0.16, 'triangle', 0.07, f * 1.04, i * 0.05);
    });
  }

  jump() {
    this.tone(380, 0.1, 'triangle', 0.07, 680);
  }

  doubleJump() {
    this.tone(540, 0.1, 'sine', 0.08, 980);
    this.tone(820, 0.12, 'triangle', 0.05, 1280, 0.04);
  }

  land() {
    this.tone(175, 0.06, 'sine', 0.05, 90);
  }

  launch() {
    this.tone(190, 0.22, 'sawtooth', 0.06, 980);
    this.tone(760, 0.16, 'triangle', 0.06, 1320, 0.08);
  }

  speedPad() {
    this.tone(320, 0.18, 'sawtooth', 0.05, 920);
  }

  bouncePad() {
    this.tone(240, 0.16, 'sine', 0.09, 780);
  }

  crumble() {
    this.tone(140, 0.12, 'square', 0.045, 72);
  }

  checkpoint() {
    this.tone(660, 0.09, 'sine', 0.065, 920);
    this.tone(990, 0.14, 'triangle', 0.06, 1240, 0.07);
  }

  fall() {
    this.tone(260, 0.24, 'sawtooth', 0.075, 85);
  }

  respawn() {
    [440, 350, 290].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.055, 0, i * 0.07));
  }

  levelDone() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.08, 0, i * 0.095));
  }

  unlock() {
    [660, 880, 1108.73].forEach((f, i) => this.tone(f, 0.16, 'square', 0.05, 0, i * 0.08));
  }

  champion() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, 0.26, 'triangle', 0.09, 0, i * 0.11));
  }

  click() {
    this.tone(540, 0.05, 'triangle', 0.045, 680);
  }

  startMusic() {
    if (this.musicTimer || this.muted) return;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const f = BASS[this.step % BASS.length];
      this.tone(f, 0.19, 'triangle', 0.02);
      if (this.step % 2 === 1) this.tone(f * 4, 0.06, 'sine', 0.01);
      this.step++;
    }, 300);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
