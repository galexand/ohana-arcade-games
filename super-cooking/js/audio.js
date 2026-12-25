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

function tone(freq, dur, type = 'sine', vol = 0.11, delay = 0, endFreq = null) {
  const c = ensureCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (endFreq !== null) o.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.05) {
  const c = ensureCtx();
  if (!c) return;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  src.connect(g); g.connect(c.destination);
  src.start();
}

export const sfx = {
  unlock() { ensureCtx(); },
  isMuted() { return muted; },
  setMuted(m) { muted = Boolean(m); },
  tap() { tone(580, 0.06, 'triangle', 0.08, 0, 740); },
  toss() { tone(360, 0.12, 'sine', 0.09, 0, 620); },
  correct() { tone(660, 0.09, 'triangle', 0.11, 0); tone(980, 0.11, 'sine', 0.11, 0.06); },
  chop() { tone(240, 0.06, 'square', 0.09, 0, 95); noise(0.04, 0.09); },
  swirl() { tone(320 + Math.random() * 90, 0.05, 'sine', 0.04); },
  bubble() { tone(210 + Math.random() * 110, 0.07, 'sine', 0.045, 0, 340); },
  sizzle() { noise(0.11, 0.035); },
  flip() { tone(360, 0.14, 'triangle', 0.11, 0, 680); noise(0.09, 0.05); },
  garnish() { tone(880, 0.1, 'sine', 0.1, 0); tone(1320, 0.18, 'sine', 0.1, 0.06); },
  bell() { tone(1396.9, 0.35, 'sine', 0.14, 0); tone(2793.8, 0.28, 'sine', 0.06, 0); },
  buzz() { tone(160, 0.16, 'sawtooth', 0.08, 0, 105); },
  star() { [659, 880, 1318].forEach((f, i) => tone(f, 0.16, 'triangle', 0.11, i * 0.08)); },
  bigStar() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.09)); },
};
