const POP_NOTES = [440, 493.88, 523.25, 587.33, 659.25, 783.99, 880];
const MUZAK_SEQ = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 783.99];

export class ShopAudio {
  constructor(muted = false) {
    this.ctx = null;
    this.muted = Boolean(muted);
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicActive = false;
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

  tone(freq, dur, type = 'sine', vol = 0.08, slideTo = 0, delay = 0) {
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

  pop(streak = 1) {
    const idx = Math.min(POP_NOTES.length - 1, Math.max(0, streak - 1));
    const f = POP_NOTES[idx];
    this.tone(f, 0.12, 'sine', 0.11, f * 1.4);
  }

  promo() {
    [587.33, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, 0.16, 'triangle', 0.09, f * 1.04, i * 0.055);
    });
  }

  wrong() {
    this.tone(175, 0.2, 'sawtooth', 0.09, 95);
  }

  turn() {
    this.tone(360, 0.09, 'triangle', 0.07, 620);
  }

  scanBeep(idx = 0) {
    this.tone(1680 + (idx % 4) * 90, 0.09, 'triangle', 0.1);
  }

  fanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.24, 'triangle', 0.1, 0, i * 0.085);
    });
  }

  timerWarn() {
    this.tone(920, 0.07, 'square', 0.045);
  }

  gameOver() {
    [392, 349.23, 293.66, 220].forEach((f, i) => {
      this.tone(f, 0.22, 'sawtooth', 0.06, f * 0.9, i * 0.12);
    });
  }

  click() {
    this.tone(540, 0.05, 'triangle', 0.05, 680);
  }

  startMusic() {
    if (this.musicActive || this.muted) return;
    this.musicActive = true;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const f = MUZAK_SEQ[this.musicStep % MUZAK_SEQ.length];
      this.tone(f, 0.22, 'sine', 0.018);
      if (this.musicStep % 2 === 0) this.tone(f / 2, 0.3, 'triangle', 0.015);
      this.musicStep++;
    }, 460);
  }

  stopMusic() {
    this.musicActive = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
