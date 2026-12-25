// Sci-fi WebAudio SFX, speed-reactive thruster hum & 32-step 4-voice synthwave OST.

let ctx = null;
let sfxMuted = false;
let musicMuted = false;
let musicTimer = null;
let musicPlaying = false;
let stepIdx = 0;
let musicTheme = 'synth';
let thrustOsc = null;
let thrustGain = null;

try {
  sfxMuted = localStorage.getItem('spaceshipRacers2SfxMuted') === '1';
  musicMuted = localStorage.getItem('spaceshipRacers2MusicMuted') === '1';
} catch (e) {}

const rep = (a, b) => [...a, ...b];

export const SONGS = {
  beach: {
    bpm: 136,
    lead: rep(
      [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784, 698, 659, 587, 0],
      [659, 784, 1047, 784, 880, 784, 659, 523, 587, 659, 784, 880, 784, 659, 523, 0]
    ),
    harmony: rep(
      [392, 0, 523, 0, 523, 0, 440, 0, 392, 0, 440, 0, 494, 0, 392, 0],
      [523, 0, 659, 0, 587, 0, 523, 0, 440, 0, 523, 0, 494, 0, 392, 0]
    ),
    bass: rep(
      [131, 0, 196, 0, 175, 0, 196, 0, 165, 0, 196, 0, 147, 0, 196, 0],
      [131, 0, 196, 262, 175, 0, 196, 0, 165, 0, 220, 0, 196, 0, 131, 0]
    ),
    drums: 'K.H.S.H.K.H.S.H.K.H.S.H.K.K.S.HS',
  },
  synth: {
    bpm: 146,
    lead: rep(
      [440, 523, 659, 523, 494, 587, 740, 587, 523, 659, 784, 659, 698, 587, 523, 0],
      [523, 659, 880, 659, 587, 740, 988, 740, 659, 784, 1047, 784, 698, 659, 587, 0]
    ),
    harmony: rep(
      [330, 0, 440, 0, 370, 0, 494, 0, 392, 0, 523, 0, 440, 0, 392, 0],
      [392, 0, 523, 0, 440, 0, 587, 0, 494, 0, 659, 0, 523, 0, 440, 0]
    ),
    bass: rep(
      [110, 110, 110, 110, 123, 123, 123, 123, 131, 131, 131, 131, 147, 147, 165, 165],
      [110, 110, 165, 110, 123, 123, 185, 123, 131, 131, 196, 131, 147, 165, 196, 165]
    ),
    drums: 'K.H.S.HHK.H.S.H.K.K.S.HHK.H.S.KS',
  },
  boss: {
    bpm: 168,
    lead: rep(
      [220, 330, 440, 330, 262, 392, 523, 392, 247, 370, 494, 370, 220, 294, 392, 440],
      [330, 440, 659, 440, 349, 494, 698, 494, 330, 440, 587, 440, 294, 330, 392, 440]
    ),
    harmony: rep(
      [165, 220, 262, 220, 196, 262, 330, 262, 185, 247, 330, 247, 165, 220, 294, 330],
      [220, 330, 392, 330, 262, 349, 440, 349, 247, 330, 392, 330, 220, 247, 294, 330]
    ),
    bass: rep(
      [110, 0, 110, 110, 131, 0, 131, 131, 123, 0, 123, 123, 110, 131, 147, 165],
      [110, 110, 0, 131, 131, 131, 0, 147, 147, 147, 0, 165, 196, 165, 147, 110]
    ),
    drums: 'KKH.S.HSKKH.S.HSKKH.S.HSKKK.S.SS',
  },
};

export function getMusicTheme() { return musicTheme; }

export function unlockAudio() {
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}
export function isSfxMuted() { return sfxMuted; }
export function isMusicMuted() { return musicMuted; }

export function toggleSfxMute() {
  sfxMuted = !sfxMuted;
  try { localStorage.setItem('spaceshipRacers2SfxMuted', sfxMuted ? '1' : '0'); } catch (e) {}
  if (sfxMuted) stopThrusterAudio();
  return sfxMuted;
}
export function toggleMusicMute() {
  musicMuted = !musicMuted;
  try { localStorage.setItem('spaceshipRacers2MusicMuted', musicMuted ? '1' : '0'); } catch (e) {}
  if (musicMuted) stopMusic(); else startMusic(musicTheme);
  return musicMuted;
}

function tone(freq, dur, type = 'sawtooth', vol = 0.055, slideTo = null, delay = 0) {
  if (!ctx || sfxMuted) return;
  const now = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(40, freq), now);
  if (slideTo !== null) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(now); o.stop(now + dur + 0.01);
}

export function updateThrusterAudio(speedRatio = 0, boosting = false, warp = false, active = false) {
  if (!ctx || sfxMuted || !active) {
    if (thrustGain && ctx) thrustGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
    return;
  }
  if (!thrustOsc) {
    thrustOsc = ctx.createOscillator();
    thrustGain = ctx.createGain();
    thrustOsc.type = 'sawtooth';
    thrustGain.gain.value = 0.0001;
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 380;
    thrustOsc.connect(flt); flt.connect(thrustGain); thrustGain.connect(ctx.destination);
    thrustOsc.start();
  }
  const f = 68 + Math.max(0, Math.min(1.8, speedRatio)) * 90 + (boosting ? 35 : 0) + (warp ? 55 : 0);
  thrustOsc.frequency.setTargetAtTime(f, ctx.currentTime, 0.05);
  thrustGain.gain.setTargetAtTime(warp ? 0.026 : boosting ? 0.022 : 0.012, ctx.currentTime, 0.06);
}

export function stopThrusterAudio() {
  if (thrustGain && ctx) thrustGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
}

export function startMusic(theme = 'synth') {
  musicTheme = SONGS[theme] ? theme : 'synth';
  stopMusic();
  musicPlaying = true;
  if (musicMuted || !ctx) return;

  const beginLoop = () => {
    if (musicMuted || !musicPlaying || !ctx || musicTimer) return;
    const tick = () => {
      if (musicMuted || !musicPlaying || !ctx || ctx.state !== 'running') {
        musicTimer = null;
        return;
      }
      const song = SONGS[musicTheme] || SONGS.synth;
      const stepSec = (60 / song.bpm) / 2;
      const now = ctx.currentTime;
      const idx = stepIdx % song.lead.length;
      const lf = song.lead[idx];
      const hf = song.harmony?.[idx] || 0;
      const bf = song.bass[idx];
      const d = song.drums?.[idx] || '.';
      if (lf > 0) {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = musicTheme === 'boss' ? 'sawtooth' : 'triangle'; o.frequency.setValueAtTime(lf, now);
        g.gain.setValueAtTime(0.024, now); g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.85);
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
        o.type = 'sawtooth'; o.frequency.setValueAtTime(bf, now);
        g.gain.setValueAtTime(0.012, now); g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.72);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + stepSec);
      }
      if (d === 'K') tone(120, 0.08, 'sine', 0.028, 42);
      else if (d === 'S' || d === 'H') tone(d === 'S' ? 230 : 960, d === 'S' ? 0.05 : 0.024, 'triangle', d === 'S' ? 0.016 : 0.008, d === 'S' ? 110 : 600);
      stepIdx = (stepIdx + 1) % song.lead.length;
      musicTimer = setTimeout(tick, Math.max(65, stepSec * 1000));
    };
    tick();
  };

  if (ctx.state === 'running') beginLoop();
  else ctx.resume().then(beginLoop).catch(() => {});
}
export function stopMusic() {
  musicPlaying = false;
  if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
}

export const sfx = {
  click() { tone(640, 0.05, 'triangle', 0.05, 840); },
  countdown() { tone(440, 0.16, 'square', 0.06); },
  go() { tone(880, 0.36, 'square', 0.075, 1175); },
  laser() { tone(1040, 0.1, 'sawtooth', 0.05, 260); },
  barrelRoll() { tone(360, 0.24, 'sine', 0.06, 820); },
  boost() { tone(280, 0.16, 'sawtooth', 0.05, 620); },
  overheat() { tone(460, 0.28, 'sawtooth', 0.07, 140); },
  railScrape() { tone(190, 0.08, 'square', 0.04, 120); },
  slipstream() { tone(320, 0.24, 'sine', 0.055, 880); },
  intercept() { tone(780, 0.09, 'square', 0.055, 1280); },
  leroyLock() { tone(1120, 0.07, 'square', 0.05, 980); },
  deflect() {
    tone(784, 0.08, 'square', 0.06);
    tone(1175, 0.14, 'square', 0.06, 1480, 0.06);
  },
  warpGate() {
    tone(320, 0.32, 'sawtooth', 0.07, 1280);
    tone(640, 0.24, 'sine', 0.05, 1560, 0.04);
  },
  pickup() {
    tone(660, 0.08, 'triangle', 0.06);
    tone(990, 0.14, 'triangle', 0.06, null, 0.06);
  },
  shieldRecharge() { tone(520, 0.2, 'sine', 0.05, 920); },
  hit() { tone(180, 0.24, 'sawtooth', 0.085, 62); },
  enemyBoom() { tone(240, 0.18, 'sawtooth', 0.07, 52); },
  leroyWarn() {
    tone(920, 0.08, 'square', 0.055);
    tone(920, 0.08, 'square', 0.055, null, 0.11);
  },
  leroyShoot() { tone(260, 0.15, 'sawtooth', 0.065, 90); },
  leroyRetreat() { [784, 659, 523, 392].forEach((f, i) => tone(f, 0.14, 'sawtooth', 0.06, null, i * 0.08)); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'square', 0.07, null, i * 0.11)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.24, 'triangle', 0.06, null, i * 0.14)); },
  champion() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.24, 'square', 0.075, null, i * 0.11)); },
};
