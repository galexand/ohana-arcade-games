import { createSoundEngine } from '../../shared/engine.js';

// Cheerful 32-step Bossa-Nova / Hypermarket Pop WebAudio BGM (C6 -> Am7 -> Dm9 -> G13)
const BOSSA_MALL_SONG = {
  bpm: 122,
  urgentBpm: 144,
  subdiv: 2,
  steps: 32,
  leadType: 'sine',
  leadVol: 0.044,
  leadDur: 0.14,
  lead: [
    523.25, 0, 659.25, 783.99, 0, 659.25, 587.33, 0,
    440.00, 0, 523.25, 659.25, 0, 587.33, 523.25, 0,
    587.33, 0, 698.46, 880.00, 0, 783.99, 698.46, 659.25,
    587.33, 0, 783.99, 0, 659.25, 587.33, 523.25, 0,
  ],
  harmonyType: 'sine',
  harmonyVol: 0.017,
  harmonyDur: 0.22,
  harmony: [
    [261.63, 329.63, 440.00], null, null, [261.63, 329.63, 440.00], null, null, [261.63, 329.63, 392.00], null,
    [220.00, 261.63, 392.00], null, null, [220.00, 329.63, 392.00], null, null, [220.00, 261.63, 392.00], null,
    [293.66, 349.23, 440.00], null, null, [293.66, 349.23, 523.25], null, null, [293.66, 349.23, 440.00], null,
    [246.94, 349.23, 440.00], null, null, [246.94, 349.23, 392.00], null, [246.94, 329.63, 392.00], null, null,
  ],
  bassType: 'triangle',
  bassVol: 0.052,
  bassDur: 0.20,
  bass: [
    130.81, 0, 0, 196.00, 130.81, 0, 196.00, 0,
    110.00, 0, 0, 164.81, 110.00, 0, 164.81, 0,
    146.83, 0, 0, 220.00, 146.83, 0, 220.00, 0,
    196.00, 0, 0, 146.83, 196.00, 0, 246.94, 0,
  ],
  drums: [
    1, 2, 4, 2, 1, 4, 2, 2,
    2, 4, 1, 2, 4, 2, 1, 2,
    1, 2, 4, 2, 1, 4, 2, 2,
    2, 4, 1, 2, 4, 2, 1, 4,
  ],
};

const engine = createSoundEngine(BOSSA_MALL_SONG);

export const sfx = {
  unlock: () => engine.unlock(),
  isMuted: () => engine.isMuted(),
  setMuted: (f) => engine.setMuted(f),
  isMusicMuted: () => engine.isMusicMuted(),
  setMusicMuted: (f) => engine.setMusicMuted(f),
  startBgm: (u = false) => engine.startBgm(u),
  setBgmUrgent: (u) => engine.setBgmUrgent(u),
  pauseBgm: (f) => engine.pauseBgm(f),
  stopBgm: () => engine.stopBgm(),
  click() {
    engine.tone(520, 0.06, 'triangle', 0.08, 0, 660);
  },
  paChime() {
    engine.tone(659.25, 0.24, 'sine', 0.085, 0);
    engine.tone(523.25, 0.34, 'sine', 0.085, 0.20);
  },
  grab() {
    engine.arpeggio([523.25, 659.25, 783.99], 0.12, 0.06, 'triangle', 0.14);
  },
  promoGrab() {
    engine.arpeggio([587.33, 880.0, 1174.66, 1567.98], 0.16, 0.06, 'triangle', 0.14);
  },
  powerup() {
    engine.arpeggio([523.25, 783.99, 1046.5], 0.13, 0.06, 'sine', 0.13);
  },
  returnItem() {
    engine.tone(460, 0.09, 'sine', 0.11, 0, 310);
  },
  beep() {
    engine.tone(1760, 0.085, 'square', 0.075, 0, 1740);
  },
  bump() {
    engine.tone(155, 0.11, 'triangle', 0.16, 0, 72);
    engine.tone(290, 0.07, 'sine', 0.08, 0.01, 140);
  },
  slip() {
    engine.tone(680, 0.16, 'sine', 0.12, 0, 220);
    engine.tone(320, 0.14, 'triangle', 0.09, 0.08, 590);
  },
  sprint() {
    engine.tone(240, 0.12, 'sawtooth', 0.035, 0, 480, 1400);
  },
  error() {
    engine.tone(190, 0.14, 'sawtooth', 0.09, 0, 150, 1200);
    engine.tone(140, 0.18, 'sawtooth', 0.09, 0.11, 110, 1200);
  },
  tick() {
    engine.tone(980, 0.04, 'square', 0.045, 0, 820);
  },
  levelWin() {
    engine.arpeggio([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.24, 0.09, 'triangle', 0.14);
  },
  gameOver() {
    engine.tone(392.0, 0.22, 'sawtooth', 0.08, 0, 350, 1100);
    engine.tone(329.6, 0.24, 'sawtooth', 0.08, 0.18, 290, 1100);
    engine.tone(261.6, 0.42, 'triangle', 0.11, 0.36, 196);
  },
};
