// Procedural WebAudio SFX + 6-world upbeat 90s chiptune step sequencer.

let ctx = null;
let sfxMuted = false;
let musicMuted = false;
let musicTimer = null;
let currentWorld = 0;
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
  if (isMusic ? musicMuted : sfxMuted) return;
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

// 6 distinct upbeat 90s chiptune motifs (bass + lead frequencies in Hz)
const TRACKS = [
  { bpm: 152, bass: [130.8, 130.8, 164.8, 196.0, 146.8, 146.8, 196.0, 174.6], lead: [523, 659, 784, 659, 587, 740, 880, 784] }, // Carrotus
  { bpm: 140, bass: [110.0, 130.8, 164.8, 130.8, 123.5, 146.8, 185.0, 146.8], lead: [440, 523, 659, 784, 659, 587, 494, 587] }, // Diamondus
  { bpm: 162, bass: [98.0, 116.5, 146.8, 116.5, 130.8, 146.8, 174.6, 130.8], lead: [587, 784, 880, 1046, 880, 784, 698, 784] }, // Tubeopolis
  { bpm: 146, bass: [123.5, 123.5, 146.8, 185.0, 110.0, 110.0, 146.8, 164.8], lead: [494, 587, 740, 659, 587, 494, 440, 587] }, // Jungleville
  { bpm: 136, bass: [103.8, 123.5, 155.6, 123.5, 92.5, 110.0, 138.6, 123.5], lead: [622, 740, 830, 740, 622, 554, 494, 622] }, // Medivo
  { bpm: 168, bass: [82.4, 82.4, 98.0, 123.5, 87.3, 87.3, 110.0, 130.8], lead: [659, 622, 659, 784, 880, 784, 659, 587] }, // Devan Fortress
];

export const audio = {
  unlock() { ensureCtx(); },
  isSfxMuted() { return sfxMuted; },
  isMusicMuted() { return musicMuted; },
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
    else this.startMusic(currentWorld);
    return musicMuted;
  },
  startMusic(worldIdx = 0) {
    currentWorld = worldIdx % TRACKS.length;
    this.stopMusic();
    if (musicMuted) return;
    const track = TRACKS[currentWorld];
    const stepMs = Math.round((60 / track.bpm) * 500);
    stepIdx = 0;
    musicTimer = setInterval(() => {
      if (musicMuted) return;
      const i = stepIdx % track.bass.length;
      playTone(track.bass[i], 0.14, 'triangle', 0.035, 0, null, true);
      if (stepIdx % 2 === 0) {
        playTone(track.lead[i], 0.1, 'square', 0.018, 0, null, true);
      }
      stepIdx++;
    }, stepMs);
  },
  stopMusic() {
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
