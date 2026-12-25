class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, endFreq, dur, type = 'triangle', vol = 0.14, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (endFreq !== freq) {
      o.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  noise(dur = 0.07, vol = 0.12, filterFreq = 1100) {
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start();
  }

  click() { this.tone(540, 680, 0.05, 'triangle', 0.09); }
  charge() { this.tone(240, 420, 0.14, 'sine', 0.06); }
  launch() {
    this.tone(185, 85, 0.13, 'sawtooth', 0.11);
    this.noise(0.08, 0.11, 700);
  }
  whoosh() {
    this.tone(280, 520, 0.12, 'sine', 0.07);
    this.noise(0.09, 0.08, 1600);
  }
  crack(quality = 'good') {
    const boost = quality === 'perfect' ? 1.25 : quality === 'good' ? 1.0 : 0.82;
    this.tone(360 * boost, 110, 0.11, 'triangle', 0.24);
    this.tone(920 * boost, 340, 0.05, 'square', 0.09);
    this.noise(0.055, 0.22, 1800 * boost);
  }
  homerun() {
    this.crack('perfect');
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f * 1.02, 0.16, 'triangle', 0.14, 0.05 + i * 0.06));
  }
  supernova() {
    this.crack('perfect');
    this.tone(120, 560, 0.18, 'sawtooth', 0.14, 0.02);
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, f * 1.03, 0.19, 'triangle', 0.15, 0.05 + i * 0.055));
  }
  gold() {
    [659, 880, 1175, 1568].forEach((f, i) => this.tone(f, f * 1.02, 0.15, 'sine', 0.16, i * 0.05));
  }
  powerUp() {
    [440, 554, 659, 880, 1109].forEach((f, i) => this.tone(f, f * 1.05, 0.18, 'triangle', 0.15, i * 0.05));
  }
  miss() {
    this.tone(160, 75, 0.2, 'sawtooth', 0.13);
    this.tone(130, 62, 0.22, 'square', 0.06, 0.05);
  }
  levelWin() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.18, 'triangle', 0.16, i * 0.085));
  }
  champion() {
    [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.16, i * 0.085));
  }
  fail() {
    this.tone(240, 190, 0.16, 'sawtooth', 0.12, 0);
    this.tone(175, 115, 0.28, 'sawtooth', 0.12, 0.14);
  }
}

export const sound = new SoundEngine();
