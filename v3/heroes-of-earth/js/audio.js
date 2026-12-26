// Procedural WebAudio synthesizer + 4-theme looping BGM sequencer for Heroes of Earth v3.
// Safe in headless/blocked environments — never throws.

let audioCtx = null;
let muted = false;
let musicMuted = false;
let currentScene = 'silent';
let bgmTimer = null;
let bgmStep = 0;

try {
  muted = localStorage.getItem('heroesEarthMuted') === '1';
  musicMuted = localStorage.getItem('heroesEarthMusicMuted') === '1';
} catch (e) {
  muted = false;
  musicMuted = false;
}

const BGM_THEMES = {
  title: {
    tempoMs: 420,
    type: 'triangle',
    vol: 0.028,
    melody: [262, 330, 392, 523, 494, 392, 330, 294, 262, 330, 440, 523, 494, 392, 330, 262],
    bass:   [131, 0,   131, 0,   165, 0,   165, 0,   175, 0,   175, 0,   196, 0,   131, 0],
  },
  adventure: {
    tempoMs: 360,
    type: 'triangle',
    vol: 0.024,
    melody: [392, 440, 523, 587, 523, 440, 392, 330, 294, 330, 392, 440, 392, 330, 262, 0],
    bass:   [196, 0,   196, 0,   175, 0,   175, 0,   147, 0,   147, 0,   131, 0,   196, 0],
  },
  town: {
    tempoMs: 500,
    type: 'sine',
    vol: 0.026,
    melody: [330, 392, 494, 587, 523, 440, 392, 330, 294, 349, 440, 523, 494, 392, 330, 294],
    bass:   [165, 0,   0,   165, 131, 0,   0,   131, 147, 0,   0,   147, 196, 0,   0,   165],
  },
  combat: {
    tempoMs: 220,
    type: 'square',
    vol: 0.015,
    melody: [220, 0, 262, 0, 294, 0, 330, 294, 262, 0, 220, 0, 196, 0, 220, 0],
    bass:   [110, 110, 0, 110, 131, 0, 147, 0, 110, 110, 0, 110, 98, 0, 110, 0],
  },
};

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
  if (!ctx || !freq) return;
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

function noiseBurst(duration = 0.08, volume = 0.06, freq = 900) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  } catch (e) {
    // Ignore audio errors
  }
}

function stopBgm() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function tickBgm() {
  if (muted || musicMuted || currentScene === 'silent') return;
  const theme = BGM_THEMES[currentScene];
  if (!theme) return;
  if (!audioCtx || audioCtx.state !== 'running') return;
  const idx = bgmStep % theme.melody.length;
  const mNote = theme.melody[idx];
  const bNote = theme.bass[idx];
  const dur = Math.min(0.42, (theme.tempoMs / 1000) * 0.92);
  if (mNote > 0) tone(mNote, dur, theme.type, theme.vol);
  if (bNote > 0) tone(bNote, dur * 1.15, 'triangle', theme.vol * 0.78);
  bgmStep += 1;
}

function startBgmLoop() {
  stopBgm();
  const theme = BGM_THEMES[currentScene];
  if (!theme || muted || musicMuted) return;
  bgmTimer = setInterval(tickBgm, theme.tempoMs);
}

export const sound = {
  unlock() {
    getCtx();
    if (currentScene !== 'silent' && !bgmTimer && !muted && !musicMuted) {
      startBgmLoop();
    }
  },
  isMuted() { return muted; },
  setMuted(next) {
    muted = Boolean(next);
    try { localStorage.setItem('heroesEarthMuted', muted ? '1' : '0'); } catch (e) {}
    if (muted) stopBgm();
    else if (currentScene !== 'silent' && !musicMuted) startBgmLoop();
  },
  toggleMute() {
    this.setMuted(!muted);
    if (!muted) this.click();
    return muted;
  },
  isMusicMuted() { return musicMuted; },
  setMusicMuted(next) {
    musicMuted = Boolean(next);
    try { localStorage.setItem('heroesEarthMusicMuted', musicMuted ? '1' : '0'); } catch (e) {}
    if (musicMuted) stopBgm();
    else if (currentScene !== 'silent' && !muted) startBgmLoop();
  },
  toggleMusic() {
    this.setMusicMuted(!musicMuted);
    return musicMuted;
  },
  getScene() { return currentScene; },
  setScene(scene) {
    const valid = BGM_THEMES[scene] ? scene : 'silent';
    if (valid === currentScene) return currentScene;
    currentScene = valid;
    bgmStep = 0;
    if (valid === 'silent' || muted || musicMuted) stopBgm();
    else startBgmLoop();
    return currentScene;
  },
  click() { tone(520, 0.055, 'triangle', 0.06, 0, 620); },
  open() { tone(380, 0.08, 'sine', 0.06, 0, 520); },
  error() { tone(190, 0.14, 'sawtooth', 0.06, 0, 140); },
  step() { tone(175 + Math.random() * 40, 0.05, 'triangle', 0.045, 0, 110); },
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
  build() {
    tone(220, 0.09, 'triangle', 0.08, 0, 180);
    tone(330, 0.11, 'triangle', 0.08, 0.08, 392);
    tone(523, 0.2, 'triangle', 0.09, 0.16);
  },
  shrine() {
    tone(440, 0.18, 'sine', 0.08, 0);
    tone(554, 0.18, 'sine', 0.07, 0.1);
    tone(659, 0.2, 'sine', 0.07, 0.2);
    tone(880, 0.32, 'sine', 0.08, 0.3);
  },
  teleport() {
    tone(300, 0.22, 'sine', 0.08, 0, 1180);
    tone(980, 0.22, 'triangle', 0.07, 0.08, 420);
  },
  melee() {
    tone(190, 0.09, 'sawtooth', 0.09, 0, 72);
    noiseBurst(0.06, 0.11, 1100);
  },
  shoot() {
    tone(640, 0.07, 'triangle', 0.07, 0, 260);
    noiseBurst(0.04, 0.06, 2200);
  },
  laser() {
    tone(1280, 0.11, 'sawtooth', 0.06, 0, 260);
  },
  fireball() {
    tone(260, 0.22, 'sawtooth', 0.09, 0, 75);
    noiseBurst(0.18, 0.13, 520);
  },
  lightning() {
    tone(1100, 0.09, 'square', 0.07, 0, 180);
    noiseBurst(0.1, 0.12, 2800);
  },
  heal() {
    tone(523, 0.16, 'sine', 0.08, 0);
    tone(659, 0.16, 'sine', 0.08, 0.08);
    tone(784, 0.24, 'sine', 0.08, 0.16);
  },
  morale() {
    tone(440, 0.09, 'triangle', 0.08, 0);
    tone(659, 0.14, 'triangle', 0.09, 0.07);
    tone(880, 0.2, 'triangle', 0.09, 0.14);
  },
  luck() {
    tone(587, 0.09, 'sine', 0.08, 0);
    tone(880, 0.16, 'sine', 0.09, 0.07);
  },
  wallBreach() {
    tone(130, 0.26, 'sawtooth', 0.11, 0, 48);
    noiseBurst(0.24, 0.15, 360);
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
  victory() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.2, 'triangle', 0.09, i * 0.09));
  },
  defeat() {
    [330, 294, 262, 196].forEach((f, i) => tone(f, 0.24, 'sawtooth', 0.07, i * 0.14));
  },
};
