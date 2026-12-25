// Procedural WebAudio SFX & looping tropical/volcanic/boss chiptune music.

let ctx = null;
let sfxMuted = false;
let musicMuted = false;
let musicTimer = null;
let musicStep = 0;
let musicTheme = 'island';

try {
  sfxMuted = localStorage.getItem('superJumper2SfxMuted') === '1';
  musicMuted = localStorage.getItem('superJumper2MusicMuted') === '1';
} catch (e) {}

const rep = (a, b) => [...a, ...b];

export const SONGS = {
  island: {
    bpm: 132,
    lead: rep(
      [523, 659, 784, 659, 880, 784, 659, 523, 587, 698, 880, 698, 784, 659, 587, 0],
      [659, 784, 1047, 784, 880, 784, 659, 587, 523, 659, 784, 880, 784, 659, 523, 0]
    ),
    harmony: rep(
      [392, 0, 523, 0, 523, 0, 494, 0, 440, 0, 523, 0, 494, 0, 392, 0],
      [523, 0, 659, 0, 587, 0, 523, 0, 392, 0, 440, 0, 494, 0, 392, 0]
    ),
    bass: rep(
      [131, 0, 196, 0, 175, 0, 196, 0, 147, 0, 196, 0, 165, 0, 196, 0],
      [131, 0, 196, 262, 175, 0, 196, 0, 147, 0, 196, 0, 165, 0, 131, 0]
    ),
    drums: 'K.H.S.H.K.H.S.H.K.H.S.H.K.K.S.HS',
  },
  mystic: {
    bpm: 124,
    lead: rep(
      [440, 523, 659, 587, 523, 494, 440, 0, 392, 440, 523, 659, 587, 523, 440, 0],
      [523, 659, 784, 659, 587, 523, 494, 0, 440, 523, 659, 784, 659, 523, 440, 0]
    ),
    harmony: rep(
      [330, 0, 440, 0, 392, 0, 330, 0, 294, 0, 392, 0, 440, 0, 330, 0],
      [392, 0, 494, 0, 440, 0, 392, 0, 330, 0, 440, 0, 494, 0, 330, 0]
    ),
    bass: rep(
      [110, 0, 165, 0, 131, 0, 165, 0, 98, 0, 147, 0, 110, 0, 165, 0],
      [131, 0, 196, 0, 147, 0, 196, 0, 110, 0, 165, 0, 131, 0, 110, 0]
    ),
    drums: 'K.H.S.H.K.H.S.H.K.H.S.H.K.H.S.KS',
  },
  boss: {
    bpm: 162,
    lead: rep(
      [220, 262, 330, 262, 294, 349, 440, 349, 330, 392, 494, 392, 440, 330, 262, 220],
      [330, 392, 440, 392, 349, 440, 523, 440, 392, 494, 587, 494, 440, 392, 330, 220]
    ),
    harmony: rep(
      [165, 196, 220, 196, 220, 262, 330, 262, 247, 294, 330, 294, 330, 247, 196, 165],
      [220, 262, 330, 262, 262, 330, 392, 330, 294, 349, 440, 349, 330, 294, 220, 165]
    ),
    bass: rep(
      [110, 110, 110, 131, 147, 147, 147, 165, 165, 165, 165, 196, 110, 131, 165, 110],
      [110, 110, 131, 110, 147, 147, 165, 147, 165, 165, 196, 165, 196, 165, 131, 110]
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
  try { localStorage.setItem('superJumper2SfxMuted', sfxMuted ? '1' : '0'); } catch (e) {}
  return sfxMuted;
}

export function toggleMusicMute() {
  musicMuted = !musicMuted;
  try { localStorage.setItem('superJumper2MusicMuted', musicMuted ? '1' : '0'); } catch (e) {}
  if (musicMuted) stopMusic();
  else startMusic(musicTheme);
  return musicMuted;
}

function tone(freq, dur, type = 'square', vol = 0.06, slideTo = null, delay = 0) {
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

export function startMusic(theme = 'island') {
  musicTheme = SONGS[theme] ? theme : 'island';
  stopMusic();
  if (musicMuted || !ctx) return;

  const beginLoop = () => {
    if (musicMuted || !ctx || musicTimer) return;
    const tick = () => {
      if (musicMuted || !ctx || ctx.state !== 'running') {
        musicTimer = null;
        return;
      }
      const song = SONGS[musicTheme] || SONGS.island;
      const stepSec = (60 / song.bpm) / 2;
      const now = ctx.currentTime;
      const idx = musicStep % song.lead.length;
      const leadF = song.lead[idx];
      const harmF = song.harmony?.[idx] || 0;
      const bassF = song.bass[idx];
      const d = song.drums?.[idx] || '.';

      if (leadF > 0) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = musicTheme === 'boss' ? 'square' : 'triangle';
        o.frequency.setValueAtTime(leadF, now);
        g.gain.setValueAtTime(0.025, now);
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
        tone(125, 0.08, 'sine', 0.03, 42);
      } else if (d === 'S' || d === 'H') {
        tone(d === 'S' ? 240 : 980, d === 'S' ? 0.05 : 0.025, 'triangle', d === 'S' ? 0.016 : 0.008, d === 'S' ? 110 : 620);
      }
      musicStep = (musicStep + 1) % song.lead.length;
      musicTimer = setTimeout(tick, Math.max(70, stepSec * 1000));
    };
    tick();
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
  jump() { tone(300, 0.18, 'square', 0.05, 620); },
  doubleJump() { tone(440, 0.16, 'triangle', 0.06, 880); },
  spring() { tone(260, 0.25, 'sine', 0.07, 940); },
  coin() {
    tone(1175, 0.06, 'square', 0.05);
    tone(1568, 0.12, 'square', 0.05, null, 0.055);
  },
  brick() { tone(180, 0.09, 'triangle', 0.07, 95); },
  stomp(combo = 1) {
    const base = 220 + Math.min(5, Math.max(0, combo - 1)) * 75;
    tone(base, 0.13, 'triangle', 0.08, base * 0.45);
  },
  laserHit() { tone(620, 0.08, 'square', 0.055, 220); },
  shieldBreak() {
    tone(680, 0.14, 'sine', 0.07, 260);
    tone(420, 0.18, 'triangle', 0.05, 180, 0.05);
  },
  lowFuel() {
    tone(980, 0.08, 'square', 0.05, 740);
    tone(980, 0.08, 'square', 0.05, 740, 0.14);
  },
  pistol() { tone(880, 0.08, 'square', 0.045, 280); },
  ship() {
    tone(360, 0.24, 'sawtooth', 0.05, 860);
    tone(720, 0.18, 'triangle', 0.04, 1140, 0.05);
  },
  powerup() {
    [440, 587, 784, 1047].forEach((f, i) => tone(f, 0.1, 'triangle', 0.06, null, i * 0.055));
  },
  aloha() {
    [523, 659, 880, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.07, null, i * 0.075));
  },
  checkpoint() {
    [523, 659, 784].forEach((f, i) => tone(f, 0.12, 'sine', 0.06, null, i * 0.07));
  },
  scream() { tone(1080, 0.34, 'sawtooth', 0.05, 420); },
  hurt() { tone(220, 0.28, 'sawtooth', 0.08, 70); },
  bossHit() {
    tone(180, 0.16, 'sawtooth', 0.08, 65);
    tone(440, 0.12, 'square', 0.05, 220, 0.04);
  },
  win() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.2, 'square', 0.065, null, i * 0.11));
  },
  lose() {
    [392, 349, 311, 262].forEach((f, i) => tone(f, 0.22, 'triangle', 0.06, null, i * 0.14));
  },
};
