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
function tone(freq, dur, type = 'sine', vol = 0.1, delay = 0, endFreq = null) {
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

export const sfx = {
  unlock() { ensureCtx(); },
  isMuted() { return muted; },
  setMuted(m) { muted = Boolean(m); },
  tap() { tone(560, 0.06, 'triangle', 0.07); },
  locked() { tone(190, 0.1, 'sawtooth', 0.06, 0, 140); },
  jump() { tone(360, 0.14, 'triangle', 0.11, 0, 640); },
  doubleJump() { tone(520, 0.15, 'sine', 0.11, 0, 960); },
  land() { tone(140, 0.08, 'triangle', 0.09, 0, 65); },
  dash() { tone(240, 0.18, 'sawtooth', 0.09, 0, 680); },
  boost() { tone(380, 0.22, 'sawtooth', 0.09, 0, 920); tone(760, 0.2, 'sine', 0.07, 0.05, 1280); },
  bounce() { tone(220, 0.18, 'sine', 0.14, 0, 820); },
  ring(combo = 1) {
    const base = 580 + Math.min(6, combo) * 65;
    tone(base, 0.11, 'triangle', 0.1, 0);
    tone(base * 1.25, 0.14, 'sine', 0.1, 0.05);
  },
  goldRing() {
    [660, 880, 1174, 1568].forEach((f, i) => tone(f, 0.18, 'sine', 0.1, i * 0.05));
  },
  checkpoint() { tone(660, 0.1, 'triangle', 0.1, 0); tone(990, 0.16, 'sine', 0.1, 0.07); },
  crumble() { tone(220, 0.12, 'sawtooth', 0.07, 0, 90); },
  fall() { tone(320, 0.3, 'sawtooth', 0.09, 0, 95); },
  respawn() { tone(440, 0.15, 'sine', 0.09, 0, 740); },
  complete() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.11, i * 0.09)); },
  champion() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.24, 'triangle', 0.12, i * 0.1)); },
};
