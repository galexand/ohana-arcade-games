// Procedural WebAudio synthesizer for Heroes of Earth.
// Safe in headless/blocked environments — never throws.

let audioCtx = null;
let muted = false;

try {
  muted = localStorage.getItem('heroesEarthMuted') === '1';
} catch (e) {
  muted = false;
}

function getCtx() {
  if (muted) return null;
  if (!audioCtx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      audioCtx = new AudioCtor();
    } catch (e) {
      return null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(freq, duration = 0.09, type = 'triangle', volume = 0.08, delay = 0, freqEnd = null) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch (e) {
    // Ignore audio errors on restricted devices
  }
}

export const sound = {
  unlock() {
    getCtx();
  },
  isMuted() {
    return muted;
  },
  setMuted(next) {
    muted = Boolean(next);
    try {
      localStorage.setItem('heroesEarthMuted', muted ? '1' : '0');
    } catch (e) {}
  },
  toggleMute() {
    this.setMuted(!muted);
    if (!muted) this.click();
    return muted;
  },
  click() {
    tone(520, 0.055, 'triangle', 0.06, 0, 620);
  },
  open() {
    tone(380, 0.08, 'sine', 0.06, 0, 520);
  },
  error() {
    tone(190, 0.14, 'sawtooth', 0.06, 0, 140);
  },
  step() {
    tone(175 + Math.random() * 40, 0.05, 'triangle', 0.045, 0, 110);
  },
  pickup() {
    tone(587, 0.09, 'triangle', 0.08, 0);
    tone(784, 0.14, 'triangle', 0.08, 0.07);
  },
  chest() {
    tone(523, 0.1, 'triangle', 0.08, 0);
    tone(659, 0.1, 'triangle', 0.08, 0.08);
    tone(784, 0.12, 'triangle', 0.08, 0.16);
    tone(1046, 0.24, 'triangle', 0.09, 0.24);
  },
  mine() {
    tone(330, 0.11, 'square', 0.05, 0);
    tone(440, 0.12, 'square', 0.05, 0.09);
    tone(554, 0.22, 'triangle', 0.07, 0.18);
  },
  shrine() {
    tone(440, 0.18, 'sine', 0.08, 0);
    tone(554, 0.18, 'sine', 0.07, 0.1);
    tone(659, 0.2, 'sine', 0.07, 0.2);
    tone(880, 0.32, 'sine', 0.08, 0.3);
  },
  day() {
    tone(440, 0.11, 'triangle', 0.06, 0);
    tone(554, 0.16, 'triangle', 0.07, 0.1);
  },
  week() {
    tone(392, 0.14, 'triangle', 0.08, 0);
    tone(494, 0.14, 'triangle', 0.08, 0.12);
    tone(587, 0.14, 'triangle', 0.08, 0.24);
    tone(784, 0.34, 'triangle', 0.09, 0.36);
  },
  levelUp() {
    tone(523, 0.12, 'triangle', 0.09, 0);
    tone(659, 0.12, 'triangle', 0.09, 0.1);
    tone(784, 0.14, 'triangle', 0.09, 0.2);
    tone(1046, 0.3, 'triangle', 0.1, 0.32);
  },
};
