const PENTATONIC = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];
const BASS_LINE = [65.41, 65.41, 77.78, 87.31, 65.41, 65.41, 98.0, 87.31];

export class SnakeAudio {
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

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) this.stopMusic();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.06, slideTo = 0, delay = 0) {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(30, freq), now);
      if (slideTo > 0) {
        o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
      }
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    } catch {
      // ignore audio glitches
    }
  }

  noise(dur = 0.16, vol = 0.07, delay = 0) {
    if (this.muted || !this.ctx) return;
    try {
      const size = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < size; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / size);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const g = this.ctx.createGain();
      const now = this.ctx.currentTime + delay;
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(g);
      g.connect(this.ctx.destination);
      src.start(now);
    } catch {
      // ignore
    }
  }

  candy(combo = 1) {
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1));
    const f = PENTATONIC[idx] + Math.random() * 24;
    this.tone(f, 0.08, 'sine', 0.045, f * 1.24);
  }

  powerup(type) {
    if (type === 'shield') {
      this.tone(523, 0.12, 'triangle', 0.06, 784);
      this.tone(784, 0.18, 'sine', 0.05, 1046, 0.08);
    } else if (type === 'turbo') {
      this.tone(330, 0.12, 'sawtooth', 0.04, 880);
      this.tone(660, 0.18, 'triangle', 0.05, 1320, 0.07);
    } else {
      [523, 659, 784, 1046].forEach((f, i) => {
        this.tone(f, 0.11, 'triangle', 0.055, f * 1.05, i * 0.055);
      });
    }
  }

  shieldDeflect() {
    this.tone(920, 0.14, 'triangle', 0.08, 360);
    this.tone(1280, 0.16, 'sine', 0.05, 640, 0.04);
    this.noise(0.08, 0.04);
  }

  boostPulse() {
    this.tone(130, 0.09, 'sawtooth', 0.022, 190);
  }

  kill(isRobot = false, isBoss = false) {
    if (isBoss) {
      this.noise(0.32, 0.1);
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this.tone(f, 0.22, 'square', 0.055, 0, i * 0.07);
      });
      return;
    }
    this.noise(0.14, 0.06);
    const notes = isRobot ? [480, 680, 920, 1240] : [640, 860, 1120];
    notes.forEach((f, i) => {
      this.tone(f, 0.11, isRobot ? 'square' : 'triangle', 0.055, 0, i * 0.055);
    });
  }

  bossAlert() {
    [165, 220, 165, 220].forEach((f, i) => {
      this.tone(f, 0.16, 'sawtooth', 0.055, f * 0.86, i * 0.18);
    });
  }

  wallHit() {
    this.tone(155, 0.18, 'sawtooth', 0.08, 60);
    this.noise(0.15, 0.07);
  }

  death() {
    this.tone(240, 0.15, 'sawtooth', 0.085, 90);
    this.noise(0.24, 0.09);
    this.tone(135, 0.26, 'sawtooth', 0.065, 52, 0.09);
  }

  start() {
    this.tone(440, 0.1, 'triangle', 0.06, 620);
    this.tone(660, 0.16, 'triangle', 0.065, 880, 0.08);
  }

  gameOver() {
    [400, 340, 260, 190].forEach((f, i) => {
      this.tone(f, 0.2, 'sawtooth', 0.05, f * 0.88, i * 0.12);
    });
  }

  click() {
    this.tone(580, 0.05, 'triangle', 0.04, 720);
  }

  startMusic() {
    if (this.musicActive || this.muted) return;
    this.musicActive = true;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const freq = BASS_LINE[this.musicStep % BASS_LINE.length];
      this.tone(freq, 0.2, 'triangle', 0.022, freq * 0.98);
      if (this.musicStep % 2 === 1) {
        this.tone(freq * 4, 0.05, 'sine', 0.012);
      }
      this.musicStep++;
    }, 260);
  }

  stopMusic() {
    this.musicActive = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
