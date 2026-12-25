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

  tone(freq, endFreq, dur, type = 'sine', vol = 0.16, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur = 0.08, vol = 0.12, filterFreq = 900) {
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  pop() {
    this.tone(240, 460, 0.075, 'sine', 0.06);
  }

  bonk(combo = 1) {
    const pitchBoost = Math.min(260, combo * 16);
    this.tone(210 + pitchBoost * 0.4, 88, 0.12, 'triangle', 0.24);
    this.tone(420 + pitchBoost, 180, 0.07, 'square', 0.08);
    this.noise(0.06, 0.13, 1200);
  }

  clang() {
    this.tone(760, 520, 0.13, 'square', 0.14);
    this.tone(1180, 910, 0.18, 'triangle', 0.12);
    this.noise(0.05, 0.11, 2600);
  }

  golden() {
    this.tone(523, 523, 0.08, 'triangle', 0.18, 0);
    this.tone(659, 659, 0.09, 'triangle', 0.18, 0.06);
    this.tone(784, 784, 0.11, 'triangle', 0.19, 0.12);
    this.tone(1047, 1318, 0.2, 'sine', 0.2, 0.18);
  }

  freeze() {
    this.tone(988, 1480, 0.16, 'sine', 0.15, 0);
    this.tone(1318, 1976, 0.2, 'sine', 0.13, 0.07);
    this.tone(1760, 2349, 0.24, 'triangle', 0.11, 0.13);
  }

  shockwave() {
    this.tone(140, 620, 0.14, 'sawtooth', 0.16, 0);
    this.tone(620, 90, 0.26, 'sawtooth', 0.14, 0.12);
    this.tone(880, 220, 0.22, 'triangle', 0.12, 0.04);
    this.noise(0.18, 0.16, 1500);
  }

  fever() {
    const notes = [523, 659, 784, 1047, 1318];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.04, 0.14, 'triangle', 0.16, i * 0.055);
    });
  }

  ouch() {
    this.tone(280, 110, 0.22, 'sawtooth', 0.18);
    this.tone(190, 95, 0.24, 'square', 0.09, 0.05);
  }

  tick(urgent = false) {
    this.tone(urgent ? 880 : 620, urgent ? 680 : 500, 0.05, 'sine', urgent ? 0.12 : 0.07);
  }

  go() {
    this.tone(440, 440, 0.1, 'triangle', 0.16, 0);
    this.tone(660, 880, 0.2, 'triangle', 0.18, 0.09);
  }

  over() {
    this.tone(523, 494, 0.16, 'triangle', 0.16, 0);
    this.tone(440, 392, 0.18, 'triangle', 0.15, 0.14);
    this.tone(330, 262, 0.34, 'triangle', 0.16, 0.3);
  }
}

export const sound = new SoundEngine();
