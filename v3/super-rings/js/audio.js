import { createSoundEngine } from '../../shared/engine.js';

const RING_NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];

// 32-step Cosmic Synthwave 3D Runner BGM (A minor / C major arpeggios, 136 -> 154 BPM)
const RINGS_V3_SONG = {
  bpm: 136,
  subdiv: 2,
  urgentBpm: 154,
  urgentPitch: 1.05946,
  leadType: 'sawtooth',
  leadVol: 0.02,
  leadFilter: 2600,
  harmonyType: 'triangle',
  harmonyVol: 0.016,
  bassType: 'triangle',
  bassVol: 0.046,
  lead: [
    440.0, 523.25, 659.25, 880.0, 783.99, 659.25, 523.25, 0,
    392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 0,
    349.23, 440.0, 523.25, 698.46, 880.0, 698.46, 523.25, 440.0,
    392.0, 493.88, 587.33, 783.99, 880.0, 0, 987.77, 0,
  ],
  harmony: [
    [220.0, 329.63], null, null, null, null, null, null, null,
    [196.0, 293.66], null, null, null, null, null, null, null,
    [174.61, 261.63], null, null, null, null, null, null, null,
    [196.0, 293.66], null, null, null, [246.94, 392.0], null, null, null,
  ],
  bass: [
    110.0, 110.0, 220.0, 110.0, 110.0, 0, 164.81, 130.81,
    98.0, 98.0, 196.0, 98.0, 98.0, 0, 146.83, 123.47,
    87.31, 87.31, 174.61, 87.31, 87.31, 0, 130.81, 174.61,
    98.0, 98.0, 196.0, 146.83, 130.81, 146.83, 164.81, 196.0,
  ],
  drums: [
    1, 2, 2, 2, 3, 2, 1, 2,
    1, 2, 1, 2, 3, 2, 4, 2,
    1, 2, 2, 1, 3, 2, 1, 2,
    1, 1, 3, 2, 4, 2, 3, 4,
  ],
};

export class RingsAudio {
  constructor(muted = false, musicMuted = false) {
    this.engine = createSoundEngine(RINGS_V3_SONG);
    this.engine.setMuted(Boolean(muted));
    this.engine.setMusicMuted(Boolean(musicMuted));
  }

  get muted() {
    return this.engine.isMuted();
  }

  get musicMuted() {
    return this.engine.isMusicMuted();
  }

  unlock() {
    // Fixed v2 duplicate-method bug where skinUnlock overwrote AudioContext unlock!
    this.engine.unlock();
  }

  skinUnlock() {
    this.engine.arpeggio([660, 880, 1108.73], 0.16, 0.08, 'square', 0.055);
  }

  setMuted(m) {
    this.engine.setMuted(Boolean(m));
  }

  toggleMute() {
    const next = !this.engine.isMuted();
    this.engine.setMuted(next);
    return next;
  }

  setMusicMuted(m) {
    this.engine.setMusicMuted(Boolean(m));
  }

  toggleMusicMute() {
    const next = !this.engine.isMusicMuted();
    this.engine.setMusicMuted(next);
    return next;
  }

  setPaused(p) {
    this.engine.pauseBgm(Boolean(p));
  }

  setUrgent(u) {
    this.engine.setBgmUrgent(Boolean(u));
  }

  ringPass(combo = 1) {
    const f = RING_NOTES[Math.min(RING_NOTES.length - 1, Math.max(0, combo - 1))];
    this.engine.tone(f, 0.12, 'sine', 0.085, 0, f * 1.25);
    this.engine.tone(f * 1.5, 0.14, 'triangle', 0.05, 0.05, f * 1.6);
  }

  goldRing() {
    this.engine.arpeggio([659.25, 880, 1174.66, 1567.98], 0.16, 0.05, 'triangle', 0.07);
  }

  orbPickup() {
    this.engine.arpeggio([587.33, 880, 1174.66], 0.12, 0.045, 'sine', 0.07);
  }

  jump() {
    this.engine.tone(380, 0.1, 'triangle', 0.07, 0, 680);
  }

  doubleJump() {
    this.engine.tone(540, 0.1, 'sine', 0.08, 0, 980);
    this.engine.tone(820, 0.12, 'triangle', 0.05, 0.04, 1280);
  }

  dash() {
    this.engine.tone(280, 0.14, 'sawtooth', 0.06, 0, 960);
    this.engine.noise(0.09, 0.055, 0, 2200);
  }

  land() {
    this.engine.tone(175, 0.06, 'sine', 0.05, 0, 90);
  }

  launch() {
    this.engine.tone(190, 0.22, 'sawtooth', 0.06, 0, 980);
    this.engine.tone(760, 0.16, 'triangle', 0.06, 0.08, 1320);
  }

  speedPad() {
    this.engine.tone(320, 0.18, 'sawtooth', 0.05, 0, 920);
  }

  bouncePad() {
    this.engine.tone(240, 0.16, 'sine', 0.09, 0, 780);
  }

  crumble() {
    this.engine.tone(140, 0.12, 'square', 0.045, 0, 72);
  }

  checkpoint() {
    this.engine.tone(660, 0.09, 'sine', 0.065, 0, 920);
    this.engine.tone(990, 0.14, 'triangle', 0.06, 0.07, 1240);
  }

  fall() {
    this.engine.tone(260, 0.24, 'sawtooth', 0.075, 0, 85);
  }

  respawn() {
    this.engine.arpeggio([440, 350, 290], 0.14, 0.07, 'triangle', 0.055);
  }

  levelDone() {
    this.engine.arpeggio([523.25, 659.25, 783.99, 1046.5], 0.2, 0.095, 'triangle', 0.08);
  }

  champion() {
    this.engine.arpeggio([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.26, 0.11, 'triangle', 0.09);
  }

  click() {
    this.engine.tone(540, 0.05, 'triangle', 0.045, 0, 680);
  }

  startMusic() {
    this.engine.startBgm(false);
  }

  stopMusic() {
    this.engine.stopBgm();
  }
}
