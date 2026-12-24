// Sci-fi WebAudio SFX & energetic synthwave arpeggio chiptune soundtrack.

let ctx = null;
let sfxMuted = false;
let musicMuted = false;
let musicTimer = null;
let stepIdx = 0;
let musicTheme = 'synth';

try {
  sfxMuted = localStorage.getItem('spaceshipRacers2SfxMuted') === '1';
  musicMuted = localStorage.getItem('spaceshipRacers2MusicMuted') === '1';
} catch (e) {}

const SONGS = {
  synth: {
    bpm: 146,
    lead: [440, 523, 659, 523, 494, 587, 740, 587, 523, 659, 784, 659, 698, 587, 523, 0],
    bass: [110, 110, 110, 110, 123, 123, 123, 123, 131, 131, 131, 131, 147, 147, 165, 165],
  },
  boss: {
    bpm: 168,
    lead: [220, 330, 440, 330, 262, 392, 523, 392, 247, 370, 494, 370, 220, 294, 392, 440],
    bass: [110, 0, 110, 110, 131, 0, 131, 131, 123, 0, 123, 123, 110, 131, 147, 165],
  },
};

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

export function startMusic(theme = 'synth') {
  musicTheme = SONGS[theme] ? theme : 'synth';
  stopMusic();
  if (musicMuted || !ctx) return;
  const tick = () => {
    if (musicMuted || !ctx || ctx.state !== 'running') return;
    const song = SONGS[musicTheme];
    const stepSec = (60 / song.bpm) / 2;
    const now = ctx.currentTime;
    const lf = song.lead[stepIdx % song.lead.length];
    const bf = song.bass[stepIdx % song.bass.length];
    if (lf > 0) {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(lf, now);
      g.gain.setValueAtTime(0.025, now); g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.85);
      o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + stepSec);
    }
    if (bf > 0) {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(bf, now);
      g.gain.setValueAtTime(0.012, now); g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.72);
      o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + stepSec);
    }
    stepIdx = (stepIdx + 1) % 16;
    musicTimer = setTimeout(tick, Math.max(70, stepSec * 1000));
  };
  tick();
}
export function stopMusic() {
  if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
}

export const sfx = {
  click() { tone(640, 0.05, 'triangle', 0.05, 840); },
  countdown() { tone(440, 0.16, 'square', 0.06); },
  go() { tone(880, 0.36, 'square', 0.075, 1175); },
  laser() { tone(1040, 0.1, 'sawtooth', 0.05, 260); },
  barrelRoll() { tone(360, 0.24, 'sine', 0.06, 820); },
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
