let ctx = null;
let muted = false;
let musicMuted = false;
let unlocked = false;

// Procedural 32-step Japanese Yo-pentatonic (D, E, G, A, B) Matsuri Dohyo BGM
const SHAMISEN_LEAD = [
  293.66, 0, 329.63, 392.00, 440.00, 0, 493.88, 440.00,
  392.00, 329.63, 293.66, 0, 392.00, 440.00, 587.33, 0,
  659.25, 587.33, 493.88, 440.00, 392.00, 0, 440.00, 493.88,
  440.00, 392.00, 329.63, 392.00, 293.66, 0, 293.66, 0,
];

const SHAKUHACHI_VOICE = [
  0, 0, 0, 0, 587.33, 587.33, 659.25, 587.33,
  0, 0, 440.00, 392.00, 0, 0, 0, 0,
  880.00, 0, 783.99, 659.25, 587.33, 0, 0, 0,
  659.25, 587.33, 493.88, 440.00, 587.33, 0, 0, 0,
];

// 1 = O-Daiko deep boom, 2 = Shime-Daiko rim snap, 3 = Hyoshigi wood clack
const TAIKO_PATTERN = [
  1, 0, 2, 0, 1, 0, 2, 2,
  1, 0, 2, 0, 1, 2, 3, 0,
  1, 0, 2, 0, 1, 0, 2, 2,
  1, 1, 2, 0, 1, 2, 3, 3,
];

let bgmTimer = null;
let bgmStep = 0;
let bgmNextTime = 0;
let bgmActive = false;
let bgmUrgent = false;
let bgmPaused = false;

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().then(() => { unlocked = true; }).catch(() => {});
  } else if (ctx.state === 'running') {
    unlocked = true;
  }
  return ctx;
}

function baseTime(c, delay = 0) {
  return Math.max(c.currentTime, 0) + 0.012 + delay;
}

function toneAt(c, t0, freq, dur, type = 'sine', vol = 0.12, endFreq = null, filterFreq = 0) {
  if (!c || freq <= 0) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), t0 + dur);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

  if (filterFreq > 0) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(filterFreq, t0);
    osc.connect(f);
    f.connect(g);
  } else {
    osc.connect(g);
  }
  g.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.025);
}

function tone(freq, dur, type = 'sine', vol = 0.12, delay = 0, endFreq = null, filterFreq = 0) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  toneAt(c, baseTime(c, delay), freq, dur, type, vol, endFreq, filterFreq);
}

function noiseAt(c, t0, dur, vol = 0.08, bandFreq = 0) {
  if (!c) return;
  const bufSize = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, bufSize, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  if (bandFreq > 0) {
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(bandFreq, t0);
    f.Q.setValueAtTime(1.4, t0);
    src.connect(f);
    f.connect(g);
  } else {
    src.connect(g);
  }
  g.connect(c.destination);
  src.start(t0);
}

function noiseBurst(dur, vol = 0.08, delay = 0, bandFreq = 0) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  noiseAt(c, baseTime(c, delay), dur, vol, bandFreq);
}

function scheduleBgmStep(c, t0, stepIdx, urgent) {
  const idx = stepIdx % 32;
  const pitchMult = urgent ? 1.05946 : 1.0; // +1 semitone intensity during Tide Rising!

  const lead = SHAMISEN_LEAD[idx];
  if (lead > 0) {
    // Plucked Shamisen: bright attack + resonant body
    toneAt(c, t0, lead * pitchMult, 0.13, 'sawtooth', 0.042, lead * pitchMult * 0.995, 1850);
    noiseAt(c, t0, 0.018, 0.018, 2200);
  }

  const flute = SHAKUHACHI_VOICE[idx];
  if (flute > 0) {
    toneAt(c, t0, flute * pitchMult, 0.22, 'triangle', 0.032, flute * pitchMult * 1.004, 1500);
  }

  const drum = TAIKO_PATTERN[idx];
  if (drum === 1) {
    toneAt(c, t0, 108, 0.19, 'sine', 0.082, 46);
    toneAt(c, t0, 146.83, 0.09, 'triangle', 0.035, 73.4);
  } else if (drum === 2) {
    toneAt(c, t0, 240, 0.065, 'triangle', 0.036, 130);
    noiseAt(c, t0, 0.032, 0.024, 1600);
  } else if (drum === 3) {
    toneAt(c, t0, 1520, 0.045, 'triangle', 0.04, 1240);
  }
}

function tickBgm() {
  if (!bgmActive || bgmPaused || muted || musicMuted) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  const c = ensureCtx();
  if (!c || c.state !== 'running') return;

  const bpm = bgmUrgent ? 154 : 132;
  const stepSec = 60 / bpm / 2; // eighth-note Matsuri pulse
  if (bgmNextTime < c.currentTime) {
    bgmNextTime = c.currentTime + 0.03;
  }
  while (bgmNextTime < c.currentTime + 0.14) {
    scheduleBgmStep(c, bgmNextTime, bgmStep, bgmUrgent);
    bgmStep = (bgmStep + 1) % 32;
    bgmNextTime += stepSec;
  }
}

function ensureBgmLoop() {
  if (bgmTimer !== null || typeof window === 'undefined') return;
  bgmTimer = window.setInterval(tickBgm, 50);
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    } else if (!muted && bgmActive && !bgmPaused && unlocked && ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  });
}

export const sfx = {
  unlock() {
    const c = ensureCtx();
    if (c && c.state === 'running') unlocked = true;
  },
  isMuted() { return muted; },
  setMuted(m) {
    muted = Boolean(m);
    if (muted && ctx && ctx.state === 'running') {
      ctx.suspend().catch(() => {});
    } else if (!muted && ctx && ctx.state === 'suspended' && unlocked) {
      ctx.resume().catch(() => {});
    }
  },
  isMusicMuted() { return musicMuted; },
  setMusicMuted(m) { musicMuted = Boolean(m); },
  startBgm(urgent = false) {
    bgmUrgent = Boolean(urgent);
    if (!bgmActive) {
      bgmActive = true;
      bgmStep = 0;
      bgmNextTime = 0;
    }
    bgmPaused = false;
    ensureBgmLoop();
  },
  setBgmUrgent(urgent) {
    bgmUrgent = Boolean(urgent);
  },
  pauseBgm(flag) {
    bgmPaused = Boolean(flag);
    if (!bgmPaused) bgmNextTime = 0;
  },
  stopBgm() {
    bgmActive = false;
    bgmPaused = false;
  },
  hyoshigi() {
    tone(1480, 0.055, 'triangle', 0.12, 0, 1180);
    noiseBurst(0.04, 0.06, 0, 2100);
  },
  saltToss() {
    noiseBurst(0.18, 0.065, 0, 3200);
    tone(880, 0.08, 'sine', 0.04, 0.03, 1240);
  },
  taiko() {
    tone(120, 0.28, 'sine', 0.2, 0, 48);
    tone(185, 0.12, 'triangle', 0.09, 0, 70);
  },
  hajime() {
    tone(110, 0.34, 'sine', 0.22, 0, 46);
    tone(132, 0.4, 'sine', 0.24, 0.14, 52);
    tone(660, 0.52, 'triangle', 0.11, 0.14, 440);
    noiseBurst(0.06, 0.07, 0.14, 2000);
  },
  thud(intensity = 0.6) {
    const v = Math.min(1, Math.max(0.25, intensity));
    tone(140, 0.14, 'sawtooth', 0.12 * v, 0, 52, 900);
    noiseBurst(0.07, 0.07 * v, 0, 800);
  },
  clash() {
    tone(520, 0.22, 'sawtooth', 0.12, 0, 210, 2200);
    tone(1040, 0.35, 'triangle', 0.11, 0, 540);
    tone(95, 0.26, 'sine', 0.22, 0, 42);
    noiseBurst(0.14, 0.11, 0, 1500);
  },
  armorClang() {
    tone(740, 0.16, 'triangle', 0.13, 0, 480);
    tone(1110, 0.22, 'sine', 0.10, 0.02, 820);
  },
  chargeBreak() {
    tone(420, 0.12, 'sawtooth', 0.11, 0, 165, 1600);
    tone(660, 0.10, 'triangle', 0.09, 0.04, 280);
  },
  hatakikomi() {
    tone(587.33, 0.09, 'triangle', 0.11, 0, 880);
    tone(1174.66, 0.16, 'sine', 0.11, 0.05, 1318.5);
  },
  kiaiReady() {
    tone(587.33, 0.08, 'triangle', 0.09, 0);
    tone(880, 0.14, 'sine', 0.1, 0.06);
  },
  kiaiSpecial() {
    tone(130, 0.32, 'sine', 0.22, 0, 48);
    tone(440, 0.24, 'sawtooth', 0.12, 0, 880, 2400);
    tone(880, 0.30, 'triangle', 0.12, 0.08, 1174.66);
    noiseBurst(0.18, 0.11, 0, 1800);
  },
  shove() {
    tone(220, 0.09, 'square', 0.085, 0, 110, 1400);
    noiseBurst(0.06, 0.08, 0, 1200);
  },
  dash() {
    tone(200, 0.14, 'sawtooth', 0.09, 0, 410, 1800);
    noiseBurst(0.1, 0.05, 0, 1400);
  },
  dodge() {
    tone(540, 0.1, 'sine', 0.08, 0, 880);
    noiseBurst(0.07, 0.04, 0, 2400);
  },
  whiff() {
    tone(160, 0.18, 'triangle', 0.09, 0, 85);
  },
  pickup() {
    tone(587.3, 0.09, 'triangle', 0.12, 0);
    tone(880, 0.14, 'sine', 0.13, 0.06);
  },
  tideHorn() {
    tone(196, 0.48, 'sawtooth', 0.11, 0, 220, 900);
    tone(293.66, 0.48, 'triangle', 0.09, 0.05, 329.63);
  },
  ringOut(arenaId = 'beach') {
    tone(360, 0.32, 'sawtooth', 0.11, 0, 105, 1600);
    if (arenaId === 'ice') {
      tone(1320, 0.14, 'triangle', 0.09, 0.08, 720);
      noiseBurst(0.18, 0.08, 0.08, 3400);
    } else if (arenaId === 'volcano') {
      tone(88, 0.34, 'sawtooth', 0.13, 0.08, 42, 650);
      noiseBurst(0.26, 0.10, 0.08, 950);
    } else if (arenaId === 'galactic') {
      tone(640, 0.30, 'sine', 0.10, 0.06, 160);
    } else {
      noiseBurst(0.26, 0.095, 0.10, 1400);
    }
  },
  ventBlast() {
    tone(92, 0.35, 'sawtooth', 0.15, 0, 36, 850);
    noiseBurst(0.28, 0.1, 0, 1100);
  },
  drawGong() {
    tone(220, 0.42, 'triangle', 0.14, 0, 208);
    tone(330, 0.38, 'sine', 0.10, 0.04, 315);
  },
  roundWin() {
    [523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, i * 0.1));
  },
  matchWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.24, 'triangle', 0.13, i * 0.11));
    tone(1318.5, 0.45, 'sine', 0.11, 0.44);
  },
};
