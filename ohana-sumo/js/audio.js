let ctx = null;
let muted = false;

function ensureCtx() {
  if (muted || typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.12, delay = 0, endFreq = null) {
  const c = ensureCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol = 0.08, delay = 0) {
  const c = ensureCtx();
  if (!c) return;
  const bufSize = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, bufSize, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
  const src = c.createBufferSource();
  src.buffer = buf;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, c.currentTime + delay);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + delay + dur);
  src.connect(g);
  g.connect(c.destination);
  src.start(c.currentTime + delay);
}

export const sfx = {
  unlock() { ensureCtx(); },
  isMuted() { return muted; },
  setMuted(m) { muted = Boolean(m); },
  hyoshigi() {
    tone(1480, 0.055, 'triangle', 0.12, 0, 1180);
    noiseBurst(0.04, 0.06, 0);
  },
  taiko() {
    tone(120, 0.28, 'sine', 0.2, 0, 48);
    tone(185, 0.12, 'triangle', 0.09, 0, 70);
  },
  hajime() {
    tone(110, 0.34, 'sine', 0.22, 0, 46);
    tone(132, 0.4, 'sine', 0.24, 0.14, 52);
    tone(660, 0.52, 'triangle', 0.11, 0.14, 440);
  },
  thud(intensity = 0.6) {
    const v = Math.min(1, Math.max(0.25, intensity));
    tone(140, 0.14, 'sawtooth', 0.12 * v, 0, 52);
    noiseBurst(0.07, 0.07 * v, 0);
  },
  clash() {
    tone(520, 0.22, 'sawtooth', 0.12, 0, 210);
    tone(1040, 0.35, 'triangle', 0.11, 0, 540);
    tone(95, 0.26, 'sine', 0.22, 0, 42);
    noiseBurst(0.14, 0.11, 0);
  },
  shove() {
    tone(220, 0.09, 'square', 0.09, 0, 110);
    noiseBurst(0.06, 0.09, 0);
  },
  dash() {
    tone(200, 0.14, 'sawtooth', 0.09, 0, 410);
    noiseBurst(0.1, 0.05, 0);
  },
  dodge() {
    tone(540, 0.1, 'sine', 0.08, 0, 880);
    noiseBurst(0.07, 0.04, 0);
  },
  whiff() {
    tone(160, 0.18, 'triangle', 0.09, 0, 85);
  },
  pickup() {
    tone(587.3, 0.09, 'triangle', 0.12, 0);
    tone(880, 0.14, 'sine', 0.13, 0.06);
  },
  ringOut() {
    tone(360, 0.35, 'sawtooth', 0.11, 0, 110);
    noiseBurst(0.22, 0.08, 0.12);
  },
  ventBlast() {
    tone(92, 0.35, 'sawtooth', 0.16, 0, 36);
    noiseBurst(0.28, 0.1, 0);
  },
  roundWin() {
    [523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, i * 0.1));
  },
  matchWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.24, 'triangle', 0.13, i * 0.11));
    tone(1318.5, 0.45, 'sine', 0.11, 0.44);
  },
};
