import { createSoundEngine } from '../../shared/engine.js';

// 32-step Ukulele & Tropical Bistro Bossa-Jazz BGM (F major, 128 -> 146 BPM urgent)
const COOKING_V3_SONG = {
  bpm: 128,
  subdiv: 2,
  urgentBpm: 146,
  urgentPitch: 1.05946,
  leadType: 'triangle',
  leadVol: 0.038,
  harmonyType: 'sine',
  harmonyVol: 0.018,
  bassType: 'triangle',
  bassVol: 0.046,
  lead: [
    698.46, 0, 880.0, 698.46, 587.33, 659.25, 698.46, 0,
    783.99, 0, 880.0, 1046.5, 880.0, 0, 698.46, 0,
    587.33, 659.25, 698.46, 880.0, 1046.5, 0, 880.0, 783.99,
    698.46, 659.25, 587.33, 523.25, 698.46, 0, 880.0, 0,
  ],
  harmony: [
    [349.23, 440.0, 523.25], null, null, null, null, null, null, null,
    [293.66, 349.23, 440.0], null, null, null, null, null, null, null,
    [233.08, 293.66, 349.23], null, null, null, null, null, null, null,
    [261.63, 329.63, 392.0], null, null, null, [349.23, 440.0], null, null, null,
  ],
  bass: [
    174.61, 0, 130.81, 0, 174.61, 0, 130.81, 164.81,
    146.83, 0, 110.0, 0, 146.83, 0, 110.0, 130.81,
    116.54, 0, 174.61, 0, 116.54, 0, 146.83, 174.61,
    130.81, 0, 196.0, 164.81, 174.61, 0, 130.81, 174.61,
  ],
  drums: [
    1, 2, 4, 2, 2, 4, 1, 2,
    1, 2, 4, 2, 3, 2, 1, 4,
    1, 2, 4, 2, 2, 4, 1, 2,
    1, 2, 3, 2, 4, 2, 3, 4,
  ],
};

const engine = createSoundEngine(COOKING_V3_SONG);

export const sfx = {
  unlock() { engine.unlock(); },
  isMuted() { return engine.isMuted(); },
  setMuted(m) { engine.setMuted(Boolean(m)); },
  isMusicMuted() { return engine.isMusicMuted(); },
  setMusicMuted(m) { engine.setMusicMuted(Boolean(m)); },
  startMusic() { engine.startBgm(false); },
  stopMusic() { engine.stopBgm(); },
  setPaused(p) { engine.pauseBgm(Boolean(p)); },
  setUrgent(u) { engine.setBgmUrgent(Boolean(u)); },
  tap() { engine.tone(580, 0.06, 'triangle', 0.08, 0, 740); },
  toss() { engine.tone(360, 0.12, 'sine', 0.09, 0, 620); },
  correct() {
    engine.tone(660, 0.09, 'triangle', 0.11, 0);
    engine.tone(980, 0.11, 'sine', 0.11, 0.06);
  },
  chop() {
    engine.tone(240, 0.06, 'square', 0.09, 0, 95);
    engine.noise(0.04, 0.08, 0, 1600);
  },
  swirl() { engine.tone(355, 0.05, 'sine', 0.04, 0, 410); },
  bubble() { engine.tone(245, 0.07, 'sine', 0.045, 0, 350); },
  sizzle() { engine.noise(0.11, 0.035, 0, 2400); },
  flip() {
    engine.tone(360, 0.14, 'triangle', 0.11, 0, 680);
    engine.noise(0.09, 0.05, 0, 1800);
  },
  garnish() {
    engine.tone(880, 0.1, 'sine', 0.1, 0);
    engine.tone(1320, 0.18, 'sine', 0.1, 0.06);
  },
  bell() {
    engine.tone(1396.9, 0.35, 'sine', 0.13, 0);
    engine.tone(2793.8, 0.28, 'sine', 0.055, 0);
  },
  buzz() { engine.tone(160, 0.16, 'sawtooth', 0.08, 0, 105); },
  star() { engine.arpeggio([659, 880, 1318], 0.16, 0.08, 'triangle', 0.11); },
  bigStar() { engine.arpeggio([523, 659, 784, 1047, 1319], 0.22, 0.09, 'triangle', 0.12); },
  fever() { engine.arpeggio([587.33, 739.99, 880, 1174.66], 0.18, 0.055, 'triangle', 0.13); },
  tip() { engine.arpeggio([1046.5, 1318.5, 1567.98], 0.14, 0.05, 'sine', 0.11); },
};
