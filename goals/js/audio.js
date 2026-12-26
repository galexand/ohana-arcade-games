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
function noise(dur, vol = 0.07) {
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
  tap() { tone(560, 0.06, 'triangle', 0.07, 0, 720); },
  whistle() { tone(1680, 0.2, 'sine', 0.08, 0, 1920); },
  kick() { tone(150, 0.14, 'sawtooth', 0.15, 0, 52); noise(0.08, 0.11); },
  postClang() { tone(1180, 0.26, 'square', 0.09, 0, 820); tone(540, 0.3, 'triangle', 0.12, 0, 380); },
  save() { tone(240, 0.15, 'triangle', 0.14, 0, 95); noise(0.09, 0.09); },
  netSwish() { noise(0.24, 0.08); tone(920, 0.12, 'sine', 0.06, 0, 420); },
  cheer() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.07));
    noise(0.5, 0.05);
  },
  topBins() {
    [783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => tone(f, 0.25, 'sine', 0.12, i * 0.06));
  },
  aww() { tone(260, 0.28, 'sawtooth', 0.07, 0, 165); },
  levelWin() { [587.3, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.1)); },
  champion() { [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => tone(f, 0.26, 'triangle', 0.12, i * 0.09)); },
  fail() { tone(280, 0.18, 'sawtooth', 0.08, 0, 210); tone(195, 0.28, 'sawtooth', 0.08, 0.16, 130); },
};
