// 32-step 4-voice Tropical Stadium WebAudio OST + Biquad-filtered realistic soccer SFX.

let ctx = null;
let muted = false;
let musicMuted = false;
let musicTimer = null;
let musicPlaying = false;
let musicStep = 0;
let musicTheme = 'day';

const rep = (a, b) => [...a, ...b];

export const SONGS = {
  day: {
    bpm: 134,
    lead: rep(
      [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784, 698, 659, 587, 0],
      [659, 784, 1047, 784, 880, 784, 659, 523, 587, 659, 784, 880, 784, 659, 523, 0]
    ),
    harmony: rep(
      [392, 0, 523, 0, 523, 0, 440, 0, 392, 0, 440, 0, 494, 0, 392, 0],
      [523, 0, 659, 0, 587, 0, 523, 0, 440, 0, 523, 0, 494, 0, 392, 0]
    ),
    bass: rep(
      [131, 0, 196, 131, 175, 0, 196, 175, 165, 0, 196, 165, 147, 0, 196, 0],
      [131, 0, 196, 262, 175, 0, 196, 175, 165, 0, 220, 196, 147, 196, 131, 0]
    ),
    drums: 'K.H.S.HSK.H.S.H.K.H.S.HSK.K.S.HS',
  },
  sunset: {
    bpm: 128,
    lead: rep(
      [440, 523, 659, 587, 523, 659, 784, 659, 587, 698, 880, 784, 659, 587, 523, 0],
      [523, 659, 880, 784, 698, 784, 988, 784, 659, 784, 880, 784, 659, 523, 440, 0]
    ),
    harmony: rep(
      [330, 0, 440, 0, 392, 0, 523, 0, 440, 0, 587, 0, 494, 0, 392, 0],
      [392, 0, 523, 0, 440, 0, 587, 0, 494, 0, 659, 0, 523, 0, 330, 0]
    ),
    bass: rep(
      [110, 0, 165, 0, 131, 0, 196, 0, 147, 0, 220, 0, 165, 0, 196, 0],
      [131, 0, 196, 0, 147, 0, 220, 0, 165, 0, 196, 0, 147, 131, 110, 0]
    ),
    drums: 'K.H.S.H.K.H.S.HSK.H.S.H.K.K.S.KS',
  },
  night: {
    bpm: 152,
    lead: rep(
      [330, 392, 494, 440, 392, 494, 659, 587, 523, 659, 784, 659, 587, 494, 440, 392],
      [440, 523, 659, 587, 523, 659, 880, 784, 659, 784, 988, 880, 784, 659, 494, 330]
    ),
    harmony: rep(
      [247, 294, 370, 330, 294, 370, 494, 440, 392, 494, 587, 494, 440, 370, 330, 294],
      [330, 392, 494, 440, 392, 494, 659, 587, 494, 587, 740, 659, 587, 494, 370, 247]
    ),
    bass: rep(
      [165, 165, 0, 165, 196, 196, 0, 196, 131, 131, 0, 131, 147, 147, 196, 147],
      [165, 165, 196, 165, 131, 131, 165, 131, 147, 147, 196, 147, 123, 147, 165, 123]
    ),
    drums: 'KKH.S.HSKKH.S.HSKKH.S.HSKKK.S.SS',
  },
};

function ensureRawCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function withRunningCtx(fn) {
  if (muted) return;
  const c = ensureRawCtx();
  if (!c) return;
  if (c.state === 'running') fn(c);
  else c.resume().then(() => { if (!muted && c.state === 'running') fn(c); }).catch(() => {});
}

function tone(freq, dur, type = 'sine', vol = 0.11, delay = 0, endFreq = null) {
  withRunningCtx((c) => {
    const t0 = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (endFreq !== null) o.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  });
}

function filteredNoise(dur, vol = 0.07, filterType = 'bandpass', freq = 900, q = 1.4) {
  withRunningCtx((c) => {
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, c.currentTime);
    flt.Q.setValueAtTime(q, c.currentTime);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    src.connect(flt); flt.connect(g); g.connect(c.destination);
    src.start();
  });
}

export function startMusic(theme = 'day') {
  musicTheme = SONGS[theme] ? theme : 'day';
  stopMusic();
  musicPlaying = true;
  if (musicMuted) return;
  const c = ensureRawCtx();
  if (!c) return;

  const begin = () => {
    if (musicMuted || !musicPlaying || !ctx || musicTimer) return;
    const tick = () => {
      if (musicMuted || !musicPlaying || !ctx || ctx.state !== 'running') {
        musicTimer = null;
        return;
      }
      const song = SONGS[musicTheme] || SONGS.day;
      const stepSec = (60 / song.bpm) / 2;
      const idx = musicStep % song.lead.length;
      const now = ctx.currentTime;
      const lf = song.lead[idx];
      const hf = song.harmony[idx];
      const bf = song.bass[idx];
      const d = song.drums[idx];

      if (lf > 0) {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = musicTheme === 'night' ? 'square' : 'triangle';
        o.frequency.setValueAtTime(lf, now);
        g.gain.setValueAtTime(0.022, now); g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.84);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + stepSec);
      }
      if (hf > 0) {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(hf, now);
        g.gain.setValueAtTime(0.011, now); g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.8);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + stepSec);
      }
      if (bf > 0) {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(bf, now);
        g.gain.setValueAtTime(0.018, now); g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.75);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + stepSec);
      }
      if (d === 'K') {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(130, now); o.frequency.exponentialRampToValueAtTime(45, now + 0.08);
        g.gain.setValueAtTime(0.03, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.09);
      } else if (d === 'S' || d === 'H') {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(d === 'S' ? 280 : 940, now);
        g.gain.setValueAtTime(d === 'S' ? 0.015 : 0.007, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.045);
      }

      musicStep = (musicStep + 1) % song.lead.length;
      musicTimer = setTimeout(tick, Math.max(65, stepSec * 1000));
    };
    tick();
  };

  if (c.state === 'running') begin();
  else c.resume().then(begin).catch(() => {});
}

export function stopMusic() {
  musicPlaying = false;
  if (musicTimer) {
    clearTimeout(musicTimer);
    musicTimer = null;
  }
}

export const sfx = {
  unlock() { ensureRawCtx(); },
  isMuted() { return muted; },
  setMuted(m) { muted = Boolean(m); },
  isMusicMuted() { return musicMuted; },
  setMusicMuted(m) {
    musicMuted = Boolean(m);
    if (musicMuted) stopMusic();
    else startMusic(musicTheme);
  },
  tap() { tone(560, 0.06, 'triangle', 0.07, 0, 720); },
  whistle() {
    // Trilled dual-oscillator referee pea-whistle!
    for (let i = 0; i < 4; i++) {
      tone(2640, 0.055, 'sine', 0.065, i * 0.055, 2760);
      tone(2790, 0.055, 'triangle', 0.035, i * 0.055, 2680);
    }
  },
  kick() {
    tone(145, 0.13, 'sine', 0.18, 0, 48);
    filteredNoise(0.07, 0.12, 'lowpass', 520, 1.0);
  },
  superKick() {
    tone(180, 0.22, 'sawtooth', 0.14, 0, 860);
    tone(440, 0.18, 'triangle', 0.11, 0.03, 1240);
    filteredNoise(0.14, 0.13, 'bandpass', 1100, 1.2);
  },
  bounce() { tone(110, 0.07, 'sine', 0.08, 0, 62); },
  wallBlock() {
    tone(160, 0.12, 'triangle', 0.14, 0, 72);
    filteredNoise(0.06, 0.09, 'lowpass', 400, 0.9);
  },
  postClang() {
    tone(1180, 0.26, 'square', 0.08, 0, 820);
    tone(540, 0.32, 'triangle', 0.12, 0, 380);
    tone(1760, 0.18, 'sine', 0.05, 0.01, 1520);
  },
  save() {
    tone(240, 0.15, 'triangle', 0.14, 0, 95);
    filteredNoise(0.08, 0.09, 'bandpass', 720, 1.3);
  },
  heroSave() {
    tone(320, 0.16, 'triangle', 0.13, 0, 640);
    tone(640, 0.18, 'sine', 0.10, 0.05, 960);
  },
  netSwish() {
    filteredNoise(0.24, 0.10, 'bandpass', 1850, 1.6);
    tone(920, 0.12, 'sine', 0.05, 0, 420);
  },
  cheer() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.07));
    filteredNoise(0.55, 0.07, 'bandpass', 950, 0.8);
  },
  topBins() {
    [783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => tone(f, 0.25, 'sine', 0.12, i * 0.06));
  },
  aww() {
    tone(260, 0.28, 'sawtooth', 0.065, 0, 165);
    filteredNoise(0.28, 0.04, 'bandpass', 480, 1.5);
  },
  levelWin() { [587.3, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.1)); },
  champion() { [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => tone(f, 0.26, 'triangle', 0.12, i * 0.09)); },
  fail() { tone(280, 0.18, 'sawtooth', 0.08, 0, 210); tone(195, 0.28, 'sawtooth', 0.08, 0.16, 130); },
};
