let ctx = null;
let muted = false;

function ensureContext() {
  if (muted) return null;
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(freq, dur, type = 'sine', gainVal = 0.14, delay = 0, endFreq = null) {
  const c = ensureContext();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gainVal, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  unlock() {
    ensureContext();
  },
  isMuted() {
    return muted;
  },
  setMuted(flag) {
    muted = Boolean(flag);
  },
  click() {
    tone(520, 0.06, 'triangle', 0.08, 0, 660);
  },
  grab() {
    tone(523.25, 0.1, 'triangle', 0.14, 0);
    tone(659.25, 0.1, 'triangle', 0.14, 0.06);
    tone(783.99, 0.15, 'sine', 0.16, 0.12);
  },
  promoGrab() {
    tone(587.33, 0.12, 'triangle', 0.14, 0);
    tone(880.0, 0.14, 'triangle', 0.14, 0.06);
    tone(1174.66, 0.2, 'sine', 0.16, 0.12);
    tone(1567.98, 0.28, 'sine', 0.11, 0.18);
  },
  returnItem() {
    tone(460, 0.09, 'sine', 0.11, 0, 310);
  },
  beep() {
    tone(1760, 0.085, 'square', 0.075, 0, 1740);
  },
  bump() {
    tone(155, 0.11, 'triangle', 0.16, 0, 72);
    tone(290, 0.07, 'sine', 0.08, 0.01, 140);
  },
  slip() {
    tone(680, 0.16, 'sine', 0.12, 0, 220);
    tone(320, 0.14, 'triangle', 0.09, 0.08, 590);
  },
  sprint() {
    tone(240, 0.12, 'sawtooth', 0.035, 0, 480);
  },
  error() {
    tone(190, 0.14, 'sawtooth', 0.09, 0, 150);
    tone(140, 0.18, 'sawtooth', 0.09, 0.11, 110);
  },
  tick() {
    tone(980, 0.04, 'square', 0.045, 0, 820);
  },
  levelWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      tone(n, 0.22, 'triangle', 0.14, i * 0.09);
    });
    tone(1318.5, 0.42, 'sine', 0.12, 0.36);
  },
  gameOver() {
    tone(392.0, 0.22, 'sawtooth', 0.08, 0, 350);
    tone(329.6, 0.24, 'sawtooth', 0.08, 0.18, 290);
    tone(261.6, 0.42, 'triangle', 0.11, 0.36, 196);
  },
};
