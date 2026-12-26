// Procedural WebAudio SFX + 32-step 4-channel 90s chiptune tracker + Boss BGM.

let ctx = null;
let sfxMuted = false;
let musicMuted = false;
let musicPaused = false;
let musicTimer = null;
let currentWorld = 0;
let musicMode = 'silent'; // 'silent' | 'world' | 'boss'
let stepIdx = 0;

try {
  sfxMuted = localStorage.getItem('jazz2SfxMuted') === '1';
  musicMuted = localStorage.getItem('jazz2MusicMuted') === '1';
} catch (e) {}

function ensureCtx() {
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try { ctx = new AudioCtor(); } catch (e) { return null; }
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(freq, dur, type = 'square', vol = 0.06, delay = 0, freqEnd = null, isMusic = false) {
  if (isMusic ? (musicMuted || musicPaused) : sfxMuted) return;
  if (!freq || freq <= 0) return;
  const ac = ensureCtx();
  if (!ac) return;
  try {
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freq), now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.012, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch (e) {}
}

function playDrum(kind, isMusic = true) {
  if (isMusic && (musicMuted || musicPaused)) return;
  const ac = ensureCtx();
  if (!ac) return;
  try {
    if (kind === 'K') {
      playTone(135, 0.09, 'sine', 0.055, 0, 42, isMusic);
      return;
    }
    const dur = kind === 'S' ? 0.075 : 0.028;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const flt = ac.createBiquadFilter();
    flt.type = kind === 'S' ? 'bandpass' : 'highpass';
    flt.frequency.value = kind === 'S' ? 1400 : 5200;
    const g = ac.createGain();
    g.gain.value = kind === 'S' ? 0.028 : 0.016;
    src.connect(flt);
    flt.connect(g);
    g.connect(ac.destination);
    src.start();
  } catch (e) {}
}

function build32(a, b) {
  return [...a, ...b];
}

// 6 full 32-step (2-bar A/B motif) chiptune tracker themes
export const TRACKS = [
  {
    id: 'carrotus',
    bpm: 152,
    bass: build32(
      [131, 0, 131, 262, 165, 0, 196, 0, 147, 0, 147, 294, 196, 0, 175, 0],
      [131, 0, 196, 262, 165, 0, 220, 0, 175, 0, 175, 349, 196, 0, 247, 0]
    ),
    lead: build32(
      [523, 0, 659, 784, 659, 587, 523, 0, 587, 0, 740, 880, 784, 659, 587, 0],
      [659, 784, 1046, 0, 880, 784, 659, 523, 587, 659, 784, 880, 784, 0, 659, 0]
    ),
    arp: build32(
      [0, 523, 659, 784, 0, 523, 659, 784, 0, 587, 740, 880, 0, 587, 740, 880],
      [523, 659, 784, 1046, 523, 659, 784, 1046, 587, 740, 880, 1175, 587, 784, 988, 1175]
    ),
    drums: 'K.H.S.H.K.K.S.H.K.H.S.H.K.H.S.HS',
  },
  {
    id: 'diamondus',
    bpm: 140,
    bass: build32(
      [110, 0, 131, 165, 110, 0, 196, 0, 123, 0, 147, 185, 123, 0, 165, 0],
      [110, 0, 165, 220, 131, 0, 196, 0, 147, 0, 185, 220, 165, 0, 196, 0]
    ),
    lead: build32(
      [440, 523, 659, 0, 784, 659, 523, 0, 494, 587, 740, 0, 659, 587, 494, 0],
      [659, 0, 784, 880, 784, 659, 587, 523, 494, 587, 740, 880, 784, 0, 659, 0]
    ),
    arp: build32(
      [440, 523, 659, 0, 440, 523, 659, 0, 494, 587, 740, 0, 494, 587, 740, 0],
      [440, 523, 659, 880, 523, 659, 784, 1046, 587, 740, 880, 1175, 659, 784, 988, 1319]
    ),
    drums: 'K..HS..HK..HS.H.K..HS..HK.K.S.HH',
  },
  {
    id: 'tubeopolis',
    bpm: 162,
    bass: build32(
      [98, 196, 117, 147, 98, 196, 131, 147, 131, 262, 147, 175, 131, 262, 117, 147],
      [98, 196, 147, 196, 117, 233, 147, 233, 131, 262, 175, 262, 147, 294, 131, 0]
    ),
    lead: build32(
      [587, 0, 784, 880, 1046, 880, 784, 0, 698, 0, 880, 1046, 880, 698, 587, 0],
      [784, 880, 1046, 0, 1175, 1046, 880, 784, 698, 784, 880, 1046, 880, 0, 784, 0]
    ),
    arp: build32(
      [587, 784, 1046, 784, 587, 784, 1046, 784, 698, 880, 1046, 880, 698, 880, 1046, 880],
      [587, 880, 1175, 880, 698, 880, 1175, 880, 784, 1046, 1319, 1046, 698, 880, 1175, 880]
    ),
    drums: 'K.H.S.H.K.H.S.HHK.K.S.H.K.H.S.KS',
  },
  {
    id: 'jungleville',
    bpm: 146,
    bass: build32(
      [123, 0, 123, 185, 147, 0, 185, 0, 110, 0, 110, 165, 147, 0, 165, 0],
      [123, 0, 147, 247, 165, 0, 196, 0, 147, 0, 185, 220, 165, 0, 196, 0]
    ),
    lead: build32(
      [494, 587, 740, 0, 659, 587, 494, 0, 440, 494, 587, 0, 740, 659, 587, 0],
      [740, 0, 880, 740, 659, 587, 494, 0, 587, 659, 740, 880, 988, 880, 740, 0]
    ),
    arp: build32(
      [0, 494, 587, 740, 0, 494, 587, 740, 0, 440, 587, 659, 0, 440, 587, 659],
      [494, 587, 740, 988, 494, 659, 784, 988, 587, 740, 880, 1175, 494, 659, 784, 988]
    ),
    drums: 'K.KHS.H.K.H.S.H.K.KHS.H.K.K.S.HH',
  },
  {
    id: 'medivo',
    bpm: 136,
    bass: build32(
      [104, 0, 123, 156, 104, 0, 156, 0, 92, 0, 110, 139, 92, 0, 123, 0],
      [104, 0, 156, 208, 123, 0, 185, 0, 139, 0, 165, 208, 156, 0, 123, 0]
    ),
    lead: build32(
      [622, 0, 740, 830, 740, 622, 554, 0, 494, 0, 554, 622, 554, 494, 415, 0],
      [622, 740, 830, 988, 830, 740, 622, 0, 554, 622, 740, 830, 740, 0, 622, 0]
    ),
    arp: build32(
      [0, 622, 740, 932, 0, 622, 740, 932, 0, 554, 698, 830, 0, 554, 698, 830],
      [622, 740, 932, 1244, 622, 740, 932, 1244, 554, 698, 830, 1109, 494, 622, 740, 988]
    ),
    drums: 'K..HS..HK..HS..HK.K.S..HK..HS.HH',
  },
  {
    id: 'devan_fortress',
    bpm: 168,
    bass: build32(
      [82, 82, 98, 123, 82, 82, 110, 131, 87, 87, 110, 131, 98, 98, 123, 147],
      [82, 165, 98, 196, 87, 175, 110, 220, 98, 196, 123, 247, 110, 220, 98, 0]
    ),
    lead: build32(
      [659, 622, 659, 784, 880, 784, 659, 0, 587, 659, 740, 880, 784, 659, 587, 0],
      [880, 784, 659, 784, 988, 880, 784, 659, 1046, 988, 880, 784, 880, 0, 659, 0]
    ),
    arp: build32(
      [659, 784, 988, 784, 659, 784, 988, 784, 587, 740, 880, 740, 587, 740, 880, 740],
      [659, 880, 1046, 880, 659, 880, 1046, 880, 784, 988, 1175, 988, 659, 784, 988, 1319]
    ),
    drums: 'KKH.S.H.KKH.S.HSKKH.S.H.K.K.S.KS',
  },
];

export const BOSS_TRACK = {
  id: 'boss',
  bpm: 178,
  bass: build32(
    [110, 110, 220, 110, 117, 117, 233, 117, 131, 131, 262, 131, 123, 123, 247, 98],
    [110, 110, 220, 131, 147, 147, 294, 147, 165, 165, 330, 165, 147, 131, 123, 0]
  ),
  lead: build32(
    [440, 523, 466, 523, 587, 523, 440, 0, 659, 587, 523, 466, 440, 0, 392, 0],
    [880, 830, 784, 698, 659, 698, 784, 880, 1046, 988, 880, 784, 880, 0, 659, 0]
  ),
  arp: build32(
    [440, 523, 659, 523, 466, 587, 698, 587, 523, 659, 784, 659, 494, 587, 740, 587],
    [880, 1046, 1319, 1046, 830, 1046, 1244, 1046, 784, 988, 1175, 988, 659, 830, 988, 1319]
  ),
  drums: 'KKH.S.HSKKH.S.HSKKKHS.HSK.K.S.SS',
};

function startLoop(track) {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (musicMuted || !track) return;
  const stepMs = Math.round((60 / track.bpm) * 250); // 16th-note tracker clock!
  stepIdx = 0;
  musicTimer = setInterval(() => {
    if (musicMuted || musicPaused) return;
    const i = stepIdx % track.bass.length;
    if (track.bass[i]) playTone(track.bass[i], 0.11, 'triangle', 0.032, 0, null, true);
    if (track.lead[i]) playTone(track.lead[i], 0.12, 'square', 0.017, 0, null, true);
    if (track.arp && track.arp[i] && (i >= 16 || musicMode === 'boss')) {
      playTone(track.arp[i], 0.06, 'square', 0.01, 0, null, true);
    }
    const d = track.drums[i];
    if (d === 'K' || d === 'S' || d === 'H') playDrum(d, true);
    stepIdx++;
  }, stepMs);
}

export const audio = {
  unlock() { ensureCtx(); },
  isSfxMuted() { return sfxMuted; },
  isMusicMuted() { return musicMuted; },
  getMusicMode() { return musicMode; },
  toggleSfx() {
    sfxMuted = !sfxMuted;
    try { localStorage.setItem('jazz2SfxMuted', sfxMuted ? '1' : '0'); } catch (e) {}
    if (!sfxMuted) this.click();
    return sfxMuted;
  },
  toggleMusic() {
    musicMuted = !musicMuted;
    try { localStorage.setItem('jazz2MusicMuted', musicMuted ? '1' : '0'); } catch (e) {}
    if (musicMuted) this.stopMusic();
    else if (musicMode === 'boss') this.startBossMusic();
    else this.startMusic(currentWorld);
    return musicMuted;
  },
  startMusic(worldIdx = 0) {
    currentWorld = Math.max(0, worldIdx % TRACKS.length);
    musicMode = 'world';
    musicPaused = false;
    startLoop(TRACKS[currentWorld]);
  },
  startBossMusic() {
    musicMode = 'boss';
    musicPaused = false;
    startLoop(BOSS_TRACK);
  },
  pauseMusic() {
    musicPaused = true;
  },
  resumeMusic() {
    musicPaused = false;
  },
  stopMusic() {
    musicMode = 'silent';
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  },
  click() { playTone(560, 0.05, 'triangle', 0.05, 0, 720); },
  jump() { playTone(260, 0.12, 'triangle', 0.07, 0, 560); },
  doubleJump() { playTone(380, 0.12, 'square', 0.05, 0, 760); },
  spring() { playTone(240, 0.22, 'sine', 0.08, 0, 920); },
  stomp() { playTone(160, 0.12, 'sawtooth', 0.08, 0, 60); },
  blaster() { playTone(840, 0.08, 'square', 0.045, 0, 220); },
  bouncer() { playTone(460, 0.09, 'triangle', 0.055, 0, 680); },
  freezer() { playTone(1100, 0.14, 'sine', 0.05, 0, 1650); },
  missile() { playTone(190, 0.16, 'sawtooth', 0.06, 0, 95); },
  toaster() { playTone(280, 0.12, 'sawtooth', 0.045, 0, 120); },
  seeker() { playTone(660, 0.12, 'triangle', 0.05, 0, 980); },
  crate() { playTone(180, 0.1, 'square', 0.06, 0, 70); },
  gem() { playTone(880, 0.07, 'sine', 0.055, 0, 1320); },
  carrot() {
    playTone(523, 0.08, 'triangle', 0.065, 0);
    playTone(659, 0.11, 'triangle', 0.065, 0.06);
  },
  shield() {
    playTone(440, 0.1, 'sine', 0.06, 0);
    playTone(660, 0.15, 'sine', 0.06, 0.07);
    playTone(880, 0.2, 'sine', 0.06, 0.14);
  },
  sugarRush() {
    [523, 659, 784, 1046, 1318].forEach((f, idx) => playTone(f, 0.1, 'triangle', 0.065, idx * 0.05));
  },
  checkpoint() {
    playTone(523, 0.1, 'triangle', 0.07, 0);
    playTone(784, 0.18, 'triangle', 0.07, 0.08);
  },
  hit() { playTone(150, 0.16, 'sawtooth', 0.075, 0, 65); },
  bossHit() { playTone(240, 0.12, 'square', 0.065, 0, 90); },
  victory() {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => playTone(f, 0.14, 'triangle', 0.08, i * 0.09));
  },
};
