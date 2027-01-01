import { createSoundEngine } from '../../shared/engine.js';

// 32-step Stadium Organ & Hawaiian Surf-Rock Walk-Up BGM (C major / G mixolydian, 138 -> 156 BPM)
const BATTER_V3_SONG = {
  bpm: 138,
  subdiv: 2,
  urgentBpm: 156,
  urgentPitch: 1.05946,
  leadType: 'triangle',
  leadVol: 0.036,
  harmonyType: 'sine',
  harmonyVol: 0.017,
  bassType: 'triangle',
  bassVol: 0.048,
  lead: [
    523.25, 0, 659.25, 783.99, 1046.5, 0, 880.0, 783.99,
    659.25, 783.99, 880.0, 0, 783.99, 659.25, 587.33, 0,
    523.25, 659.25, 783.99, 880.0, 1046.5, 0, 1174.66, 1046.5,
    880.0, 783.99, 659.25, 587.33, 783.99, 0, 1046.5, 0,
  ],
  harmony: [
    [261.63, 329.63, 392.0], null, null, null, null, null, null, null,
    [349.23, 440.0, 523.25], null, null, null, null, null, null, null,
    [261.63, 329.63, 392.0], null, null, null, null, null, null, null,
    [392.0, 493.88, 587.33], null, null, null, [261.63, 392.0], null, null, null,
  ],
  bass: [
    130.81, 0, 130.81, 164.81, 196.0, 0, 164.81, 130.81,
    174.61, 0, 174.61, 220.0, 196.0, 0, 146.83, 98.0,
    130.81, 0, 130.81, 164.81, 196.0, 0, 220.0, 196.0,
    196.0, 174.61, 164.81, 146.83, 130.81, 0, 196.0, 130.81,
  ],
  drums: [
    1, 2, 3, 2, 1, 1, 3, 2,
    1, 2, 3, 2, 1, 2, 3, 4,
    1, 2, 3, 2, 1, 1, 3, 2,
    1, 1, 3, 2, 4, 3, 1, 3,
  ],
};

class SoundEngine {
  constructor() {
    this.engine = createSoundEngine(BATTER_V3_SONG);
  }

  get muted() {
    return this.engine.isMuted();
  }

  get musicMuted() {
    return this.engine.isMusicMuted();
  }

  setMuted(muted) {
    this.engine.setMuted(Boolean(muted));
  }

  toggleMute() {
    const next = !this.engine.isMuted();
    this.engine.setMuted(next);
    return next;
  }

  setMusicMuted(musicMuted) {
    this.engine.setMusicMuted(Boolean(musicMuted));
  }

  toggleMusicMute() {
    const next = !this.engine.isMusicMuted();
    this.engine.setMusicMuted(next);
    return next;
  }

  ensure() {
    this.engine.unlock();
  }

  startMusic() {
    this.engine.startBgm(false);
  }

  stopMusic() {
    this.engine.stopBgm();
  }

  setPaused(paused) {
    this.engine.pauseBgm(Boolean(paused));
  }

  setUrgent(urgent) {
    this.engine.setBgmUrgent(Boolean(urgent));
  }

  click() {
    this.engine.tone(540, 0.05, 'triangle', 0.08, 0, 680);
  }

  charge() {
    this.engine.tone(240, 0.14, 'sine', 0.06, 0, 420);
  }

  chargeHold() {
    this.engine.tone(330, 0.08, 'triangle', 0.045, 0, 520);
  }

  launch() {
    this.engine.tone(185, 0.13, 'sawtooth', 0.09, 0, 85);
    this.engine.noise(0.08, 0.09, 0, 700);
  }

  whoosh() {
    this.engine.tone(280, 0.12, 'sine', 0.07, 0, 520);
    this.engine.noise(0.09, 0.07, 0, 1600);
  }

  crack(quality = 'good') {
    const boost = quality === 'perfect' ? 1.25 : quality === 'good' ? 1.0 : 0.82;
    this.engine.tone(360 * boost, 0.11, 'triangle', 0.2, 0, 110);
    this.engine.tone(920 * boost, 0.05, 'square', 0.08, 0, 340);
    this.engine.noise(0.055, 0.18, 0, 1800 * boost);
  }

  homerun() {
    this.crack('perfect');
    [523, 659, 784, 1047].forEach((f, i) => this.engine.tone(f, 0.16, 'triangle', 0.12, 0.05 + i * 0.06, f * 1.02));
  }

  supernova() {
    this.crack('perfect');
    this.engine.tone(120, 0.18, 'sawtooth', 0.12, 0.02, 560);
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) =>
      this.engine.tone(f, 0.19, 'triangle', 0.13, 0.05 + i * 0.055, f * 1.03),
    );
  }

  gold() {
    this.engine.arpeggio([659, 880, 1175, 1568], 0.15, 0.05, 'sine', 0.14);
  }

  targetHit() {
    this.engine.arpeggio([784, 988, 1319], 0.12, 0.045, 'triangle', 0.12);
  }

  scoreboardHit() {
    this.engine.noise(0.16, 0.12, 0, 1400);
    this.engine.arpeggio([523, 784, 1047, 1568], 0.16, 0.05, 'square', 0.09);
  }

  powerUp() {
    [440, 554, 659, 880, 1109].forEach((f, i) => this.engine.tone(f, 0.18, 'triangle', 0.13, i * 0.05, f * 1.05));
  }

  miss() {
    this.engine.tone(160, 0.2, 'sawtooth', 0.11, 0, 75);
    this.engine.tone(130, 0.22, 'square', 0.055, 0.05, 62);
  }

  levelWin() {
    this.engine.arpeggio([523, 659, 784, 1047], 0.18, 0.085, 'triangle', 0.14);
  }

  champion() {
    this.engine.arpeggio([523, 659, 784, 1047, 1319, 1568, 2093], 0.22, 0.085, 'triangle', 0.14);
  }

  fail() {
    this.engine.tone(240, 0.16, 'sawtooth', 0.11, 0, 190);
    this.engine.tone(175, 0.28, 'sawtooth', 0.11, 0.14, 115);
  }
}

export const sound = new SoundEngine();
