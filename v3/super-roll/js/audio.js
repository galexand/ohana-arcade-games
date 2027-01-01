import { createSoundEngine } from '../../shared/engine.js';

// 32-step Tropical Sonic-Surf Chiptune BGM (G major / E minor high-momentum bounce, 142 -> 160 BPM)
const ROLL_V3_SONG = {
  bpm: 142,
  subdiv: 2,
  urgentBpm: 160,
  urgentPitch: 1.05946,
  leadType: 'square',
  leadVol: 0.019,
  leadFilter: 2800,
  harmonyType: 'triangle',
  harmonyVol: 0.017,
  bassType: 'triangle',
  bassVol: 0.048,
  lead: [
    392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 0,
    329.63, 392.0, 493.88, 659.25, 587.33, 493.88, 392.0, 0,
    523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 523.25,
    587.33, 739.99, 880.0, 783.99, 659.25, 587.33, 783.99, 0,
  ],
  harmony: [
    [196.0, 293.66], null, null, null, [196.0, 293.66], null, null, null,
    [164.81, 246.94], null, null, null, [164.81, 246.94], null, null, null,
    [261.63, 329.63], null, null, null, [220.0, 329.63], null, null, null,
    [293.66, 369.99], null, null, null, [246.94, 392.0], null, null, null,
  ],
  bass: [
    98.0, 98.0, 196.0, 98.0, 123.47, 146.83, 196.0, 146.83,
    82.41, 82.41, 164.81, 82.41, 98.0, 123.47, 164.81, 123.47,
    130.81, 130.81, 261.63, 130.81, 110.0, 110.0, 220.0, 110.0,
    146.83, 146.83, 293.66, 196.0, 146.83, 164.81, 185.0, 196.0,
  ],
  drums: [
    1, 2, 3, 2, 1, 1, 3, 2,
    1, 2, 3, 2, 1, 2, 3, 4,
    1, 2, 3, 2, 1, 1, 3, 2,
    1, 1, 3, 2, 4, 2, 3, 4,
  ],
};

const engine = createSoundEngine(ROLL_V3_SONG);

export const sfx = {
  unlock() { engine.unlock(); },
  isMuted() { return engine.isMuted(); },
  setMuted(m) { engine.setMuted(Boolean(m)); },
  isMusicMuted() { return engine.isMusicMuted(); },
  setMusicMuted(m) { engine.setMusicMuted(Boolean(m)); },
  startBgm(urgent = false) { engine.startBgm(Boolean(urgent)); },
  stopBgm() { engine.stopBgm(); },
  pauseBgm(flag) { engine.pauseBgm(Boolean(flag)); },
  setUrgent(flag) { engine.setBgmUrgent(Boolean(flag)); },
  tap() { engine.tone(560, 0.06, 'triangle', 0.07, 0, 680); },
  locked() { engine.tone(190, 0.1, 'sawtooth', 0.06, 0, 140); },
  jump() { engine.tone(360, 0.13, 'triangle', 0.09, 0, 650); },
  doubleJump() {
    engine.tone(520, 0.14, 'sine', 0.09, 0, 980);
    engine.tone(780, 0.11, 'triangle', 0.06, 0.04, 1240);
  },
  land() { engine.tone(140, 0.07, 'triangle', 0.08, 0, 65); },
  dash() {
    engine.tone(240, 0.16, 'sawtooth', 0.08, 0, 740);
    engine.noise(0.08, 0.055, 0, 2400);
  },
  slam() {
    engine.tone(420, 0.18, 'sawtooth', 0.08, 0, 110);
  },
  slamImpact() {
    engine.tone(130, 0.18, 'square', 0.09, 0, 52);
    engine.noise(0.11, 0.07, 0, 900);
  },
  boost() {
    engine.tone(380, 0.2, 'sawtooth', 0.08, 0, 940);
    engine.tone(760, 0.18, 'sine', 0.06, 0.05, 1280);
  },
  bounce() { engine.tone(220, 0.18, 'sine', 0.11, 0, 840); },
  bumper() {
    engine.tone(480, 0.09, 'square', 0.07, 0, 960);
    engine.tone(960, 0.11, 'triangle', 0.07, 0.04, 1320);
  },
  orb() {
    engine.arpeggio([587.33, 880, 1174.66], 0.12, 0.045, 'sine', 0.075);
  },
  ring(combo = 1) {
    const base = 580 + Math.min(6, combo) * 65;
    engine.tone(base, 0.11, 'triangle', 0.085, 0);
    engine.tone(base * 1.25, 0.14, 'sine', 0.085, 0.05);
  },
  goldRing() {
    engine.arpeggio([660, 880, 1174, 1568], 0.17, 0.05, 'sine', 0.09);
  },
  checkpoint() {
    engine.tone(660, 0.1, 'triangle', 0.085, 0);
    engine.tone(990, 0.16, 'sine', 0.085, 0.07);
  },
  crumble() { engine.tone(220, 0.12, 'sawtooth', 0.065, 0, 90); },
  fall() { engine.tone(320, 0.28, 'sawtooth', 0.085, 0, 95); },
  respawn() { engine.tone(440, 0.15, 'sine', 0.085, 0, 740); },
  complete() { engine.arpeggio([523, 659, 784, 1047], 0.2, 0.09, 'triangle', 0.1); },
  champion() { engine.arpeggio([523, 659, 784, 1047, 1319, 1568], 0.24, 0.1, 'triangle', 0.11); },
};
