// Procedural WebAudio SFX, speed-reactive engine hum, and chiptune soundtrack.

let ctx = null;
let sfxMuted = false;
let musicMuted = false;
let engineOsc = null;
let engineGain = null;
let musicTimer = null;
let musicStep = 0;
let musicTheme = 'aloha';
let musicTempoMult = 1;

try {
  sfxMuted = localStorage.getItem('ohanaKarts2SfxMuted') === '1';
  musicMuted = localStorage.getItem('ohanaKarts2MusicMuted') === '1';
} catch (e) {}

const rep = (a, b) => [...a, ...b];

export const MELODIES = {
  aloha: {
    bpm: 138,
    lead: rep(
      [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784, 698, 659, 587, 0],
      [659, 784, 1047, 784, 880, 784, 659, 523, 587, 659, 784, 880, 784, 659, 523, 0]
    ),
    harmony: rep(
      [392, 0, 523, 0, 523, 0, 494, 0, 392, 0, 440, 0, 440, 0, 392, 0],
      [523, 0, 659, 0, 587, 0, 523, 0, 440, 0, 523, 0, 494, 0, 392, 0]
    ),
    bass: rep(
      [131, 0, 196, 0, 175, 0, 196, 0, 165, 0, 196, 0, 147, 0, 196, 0],
      [131, 0, 196, 262, 175, 0, 196, 0, 165, 0, 220, 0, 196, 0, 131, 0]
    ),
    drums: 'K.H.S.H.K.H.S.H.K.H.S.H.K.K.S.HS',
  },
  galactic: {
    bpm: 148,
    lead: rep(
      [440, 523, 659, 880, 784, 659, 587, 659, 523, 659, 784, 1047, 988, 784, 659, 0],
      [659, 784, 880, 1047, 988, 880, 784, 659, 587, 659, 784, 880, 784, 659, 440, 0]
    ),
    harmony: rep(
      [330, 0, 440, 0, 523, 0, 440, 0, 392, 0, 523, 0, 494, 0, 440, 0],
      [440, 0, 523, 0, 659, 0, 523, 0, 440, 0, 523, 0, 494, 0, 330, 0]
    ),
    bass: rep(
      [110, 110, 165, 0, 147, 147, 196, 0, 131, 131, 196, 0, 123, 123, 165, 0],
      [110, 165, 220, 0, 147, 196, 220, 0, 131, 196, 262, 0, 165, 147, 123, 0]
    ),
    drums: 'K.H.S.HHK.H.S.H.K.K.S.HHK.H.S.KS',
  },
  rainbow: {
    bpm: 162,
    lead: rep(
      [523, 659, 784, 1047, 1175, 1047, 784, 659, 587, 740, 880, 1175, 1319, 1175, 880, 740],
      [659, 880, 1047, 1319, 1175, 1047, 880, 659, 784, 988, 1175, 1568, 1319, 1175, 988, 0]
    ),
    harmony: rep(
      [392, 523, 659, 784, 659, 523, 659, 784, 440, 587, 740, 880, 740, 587, 740, 880],
      [523, 659, 880, 1047, 880, 659, 880, 1047, 587, 784, 988, 1175, 988, 784, 587, 0]
    ),
    bass: rep(
      [131, 262, 131, 262, 165, 330, 165, 330, 147, 294, 147, 294, 196, 392, 196, 392],
      [175, 349, 175, 349, 165, 330, 165, 330, 147, 294, 147, 294, 196, 247, 294, 0]
    ),
    drums: 'KKH.S.HSKKH.S.HSKKH.S.HSK.K.S.SS',
  },
  star: {
    bpm: 186,
    lead: rep(
      [784, 784, 988, 784, 1047, 988, 880, 784, 659, 784, 880, 1047, 1175, 1047, 988, 880],
      [784, 988, 1175, 988, 1319, 1175, 1047, 988, 880, 1047, 1175, 1319, 1568, 1319, 1175, 1047]
    ),
    harmony: rep(
      [523, 523, 659, 523, 784, 659, 587, 523, 440, 523, 587, 659, 784, 659, 587, 523],
      [523, 659, 784, 659, 880, 784, 659, 587, 587, 659, 784, 880, 1047, 880, 784, 659]
    ),
    bass: rep(
      [196, 262, 196, 262, 220, 294, 220, 294, 196, 262, 196, 262, 247, 330, 247, 330],
      [196, 262, 196, 262, 220, 294, 220, 294, 247, 330, 247, 330, 262, 392, 262, 392]
    ),
    drums: 'KKH.S.HSKKH.S.HSKKH.S.HSKKH.S.SS',
  },
};

export function getMusicTheme() { return musicTheme; }

export function unlockAudio() {
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

export function isSfxMuted() { return sfxMuted; }
export function isMusicMuted() { return musicMuted; }

export function toggleSfxMute() {
  sfxMuted = !sfxMuted;
  try { localStorage.setItem('ohanaKarts2SfxMuted', sfxMuted ? '1' : '0'); } catch (e) {}
  if (sfxMuted) stopEngine();
  return sfxMuted;
}

export function toggleMusicMute() {
  musicMuted = !musicMuted;
  try { localStorage.setItem('ohanaKarts2MusicMuted', musicMuted ? '1' : '0'); } catch (e) {}
  if (musicMuted) stopMusic();
  else startMusic(musicTheme, musicTempoMult);
  return musicMuted;
}

function tone(freq, dur, type = 'square', vol = 0.06, slideTo = null, delay = 0) {
  if (!ctx || sfxMuted) return;
  const now = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(40, freq), now);
  if (slideTo !== null) {
    o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
  }
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  o.connect(g);
  g.connect(ctx.destination);
  o.start(now);
  o.stop(now + dur + 0.01);
}

export function updateEngine(speedRatio = 0, boosting = false, active = false) {
  if (!ctx || sfxMuted || !active) {
    if (engineGain && ctx) {
      engineGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
    }
    return;
  }
  if (!engineOsc) {
    engineOsc = ctx.createOscillator();
    engineGain = ctx.createGain();
    engineOsc.type = 'sawtooth';
    engineGain.gain.value = 0.0001;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    engineOsc.connect(filter);
    filter.connect(engineGain);
    engineGain.connect(ctx.destination);
    engineOsc.start();
  }
  const baseF = 58 + Math.max(0, Math.min(1.5, speedRatio)) * 105 + (boosting ? 42 : 0);
  engineOsc.frequency.setTargetAtTime(baseF, ctx.currentTime, 0.04);
  engineGain.gain.setTargetAtTime(0.022 + Math.min(0.024, speedRatio * 0.02), ctx.currentTime, 0.06);
}

export function stopEngine() {
  if (engineGain && ctx) {
    engineGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
  }
}

export function startMusic(theme = 'aloha', tempoMult = 1) {
  musicTheme = MELODIES[theme] ? theme : 'aloha';
  musicTempoMult = tempoMult || 1;
  stopMusic();
  if (musicMuted || !ctx) return;

  const beginLoop = () => {
    if (musicMuted || !ctx || musicTimer) return;
    const scheduleTick = () => {
      if (musicMuted || !ctx || ctx.state !== 'running') {
        musicTimer = null;
        return;
      }
      const song = MELODIES[musicTheme] || MELODIES.aloha;
      const idx = musicStep % song.lead.length;
      const leadF = song.lead[idx];
      const harmF = song.harmony?.[idx] || 0;
      const bassF = song.bass[idx];
      const d = song.drums?.[idx] || '.';
      const now = ctx.currentTime;
      const stepSec = (60 / (song.bpm * musicTempoMult)) / 2;

      if (leadF > 0) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = musicTheme === 'star' || musicTheme === 'rainbow' ? 'square' : 'triangle';
        o.frequency.setValueAtTime(leadF, now);
        g.gain.setValueAtTime(0.024, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.85);
        o.connect(g); g.connect(ctx.destination);
        o.start(now); o.stop(now + stepSec);
      }
      if (harmF > 0) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(harmF, now);
        g.gain.setValueAtTime(0.012, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.82);
        o.connect(g); g.connect(ctx.destination);
        o.start(now); o.stop(now + stepSec);
      }
      if (bassF > 0) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(bassF, now);
        g.gain.setValueAtTime(0.014, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.78);
        o.connect(g); g.connect(ctx.destination);
        o.start(now); o.stop(now + stepSec);
      }
      if (d === 'K') {
        tone(125, 0.08, 'sine', 0.032, 42);
      } else if (d === 'S' || d === 'H') {
        tone(d === 'S' ? 240 : 980, d === 'S' ? 0.05 : 0.025, 'triangle', d === 'S' ? 0.018 : 0.009, d === 'S' ? 110 : 620);
      }
      musicStep = (musicStep + 1) % song.lead.length;
      musicTimer = setTimeout(scheduleTick, Math.max(65, stepSec * 1000));
    };
    scheduleTick();
  };

  if (ctx.state === 'running') {
    beginLoop();
  } else {
    ctx.resume().then(beginLoop).catch(() => {});
  }
}

export function stopMusic() {
  if (musicTimer) {
    clearTimeout(musicTimer);
    musicTimer = null;
  }
}

export const sfx = {
  click() { tone(620, 0.05, 'triangle', 0.05, 780); },
  countdown() { tone(440, 0.16, 'square', 0.07); },
  go() {
    tone(880, 0.36, 'square', 0.08, 1046);
    tone(660, 0.25, 'triangle', 0.05, 880, 0.05);
  },
  hop() { tone(240, 0.09, 'triangle', 0.06, 420); },
  driftSpark(tier) {
    const f = tier === 3 ? 1120 : tier === 2 ? 880 : 660;
    tone(f, 0.08, 'sine', 0.055, f * 1.25);
  },
  turbo() {
    tone(320, 0.28, 'sawtooth', 0.07, 940);
    tone(520, 0.22, 'square', 0.04, 1240, 0.04);
  },
  itemTick() { tone(780 + Math.random() * 260, 0.04, 'square', 0.035); },
  itemLock() {
    tone(660, 0.08, 'square', 0.06);
    tone(990, 0.14, 'square', 0.07, 1180, 0.07);
  },
  throwItem() { tone(520, 0.12, 'triangle', 0.06, 860); },
  splat() { tone(220, 0.24, 'sawtooth', 0.09, 75); },
  zap() { tone(420, 0.18, 'sawtooth', 0.08, 110); },
  shield() { tone(480, 0.22, 'sine', 0.06, 920); },
  thunder() {
    tone(140, 0.45, 'sawtooth', 0.12, 48);
    tone(880, 0.18, 'square', 0.06, 160, 0.02);
  },
  star() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'square', 0.06, null, i * 0.06));
  },
  bump() { tone(130, 0.1, 'triangle', 0.07, 65); },
  coin() {
    tone(988, 0.06, 'sine', 0.055);
    tone(1319, 0.11, 'sine', 0.055, null, 0.055);
  },
  slipstream() {
    tone(260, 0.28, 'sine', 0.05, 840);
  },
  warn() {
    tone(880, 0.07, 'square', 0.04, 620);
  },
  lap() {
    [523, 659, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.07, null, i * 0.08));
  },
  finalLap() {
    [587, 740, 880, 1175].forEach((f, i) => tone(f, 0.16, 'square', 0.07, null, i * 0.08));
  },
  win() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.22, 'square', 0.07, null, i * 0.12));
  },
  lose() {
    [392, 349, 311, 262].forEach((f, i) => tone(f, 0.24, 'triangle', 0.06, null, i * 0.14));
  },
};
