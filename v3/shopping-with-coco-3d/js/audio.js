import { createSoundEngine } from '../../shared/engine.js';

const POP_NOTES = [440, 493.88, 523.25, 587.33, 659.25, 783.99, 880];

// Upbeat 32-step Synth-Funk / Vaporwave Hypermarket 3D BGM (Fmaj7 -> G6 -> Em7 -> Am9)
const SYNTH_FUNK_MALL_SONG = {
  bpm: 126,
  urgentBpm: 148,
  subdiv: 2,
  steps: 32,
  leadType: 'triangle',
  leadVol: 0.044,
  leadDur: 0.14,
  lead: [
    523.25, 659.25, 0, 783.99, 880.00, 0, 783.99, 659.25,
    587.33, 0, 783.99, 0, 987.77, 880.00, 783.99, 0,
    659.25, 783.99, 0, 987.77, 880.00, 783.99, 659.25, 0,
    523.25, 587.33, 659.25, 783.99, 880.00, 0, 659.25, 0,
  ],
  harmonyType: 'sine',
  harmonyVol: 0.017,
  harmonyDur: 0.22,
  harmony: [
    [349.23, 440.00, 523.25], null, null, null, [349.23, 440.00, 523.25], null, null, null,
    [392.00, 493.88, 587.33], null, null, null, [392.00, 493.88, 659.25], null, null, null,
    [329.63, 392.00, 493.88], null, null, null, [329.63, 392.00, 587.33], null, null, null,
    [220.00, 329.63, 493.88], null, null, null, [220.00, 329.63, 523.25], null, null, null,
  ],
  bassType: 'sawtooth',
  bassVol: 0.042,
  bassDur: 0.16,
  bass: [
    87.31, 0, 87.31, 174.61, 0, 87.31, 130.81, 0,
    98.00, 0, 98.00, 196.00, 0, 98.00, 146.83, 0,
    82.41, 0, 82.41, 164.81, 0, 82.41, 123.47, 0,
    110.00, 0, 110.00, 220.00, 196.00, 0, 146.83, 130.81,
  ],
  drums: [
    1, 2, 3, 2, 1, 2, 3, 2,
    1, 2, 3, 2, 1, 1, 3, 2,
    1, 2, 3, 2, 1, 2, 3, 2,
    1, 2, 3, 4, 1, 3, 4, 2,
  ],
};

export class ShopAudio {
  constructor(muted = false, musicMuted = false) {
    this.engine = createSoundEngine(SYNTH_FUNK_MALL_SONG);
    this.engine.setMuted(muted);
    this.engine.setMusicMuted(musicMuted);
  }

  get muted() {
    return this.engine.isMuted();
  }

  get musicMuted() {
    return this.engine.isMusicMuted();
  }

  unlock() {
    this.engine.unlock();
  }

  setMuted(m) {
    this.engine.setMuted(m);
  }

  toggleMute() {
    const next = !this.engine.isMuted();
    this.engine.setMuted(next);
    return next;
  }

  setMusicMuted(m) {
    this.engine.setMusicMuted(m);
  }

  toggleMusic() {
    const next = !this.engine.isMusicMuted();
    this.engine.setMusicMuted(next);
    return next;
  }

  setUrgent(flag) {
    this.engine.setBgmUrgent(flag);
  }

  pauseMusic(flag) {
    this.engine.pauseBgm(flag);
  }

  pop(streak = 1) {
    const idx = Math.min(POP_NOTES.length - 1, Math.max(0, streak - 1));
    const f = POP_NOTES[idx];
    this.engine.tone(f, 0.12, 'sine', 0.12, 0, f * 1.4);
  }

  promo() {
    this.engine.arpeggio([587.33, 783.99, 1046.5, 1318.5], 0.16, 0.055, 'triangle', 0.12);
  }

  powerup() {
    this.engine.arpeggio([523.25, 783.99, 1046.5], 0.14, 0.06, 'sine', 0.12);
  }

  slip() {
    this.engine.tone(640, 0.16, 'sine', 0.11, 0, 220);
    this.engine.tone(300, 0.14, 'triangle', 0.09, 0.07, 540);
  }

  wrong() {
    this.engine.tone(175, 0.2, 'sawtooth', 0.09, 0, 95, 1200);
  }

  turn() {
    this.engine.tone(360, 0.09, 'triangle', 0.08, 0, 620);
  }

  laneShift() {
    this.engine.tone(310, 0.055, 'sine', 0.05, 0, 420);
  }

  scanBeep(idx = 0) {
    this.engine.tone(1680 + (idx % 4) * 90, 0.09, 'triangle', 0.1);
  }

  fanfare() {
    this.engine.arpeggio([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.24, 0.085, 'triangle', 0.12);
  }

  timerWarn() {
    this.engine.tone(920, 0.07, 'square', 0.045);
  }

  gameOver() {
    [392, 349.23, 293.66, 220].forEach((f, i) => {
      this.engine.tone(f, 0.22, 'sawtooth', 0.065, i * 0.12, f * 0.9, 1100);
    });
  }

  click() {
    this.engine.tone(540, 0.05, 'triangle', 0.06, 0, 680);
  }

  startMusic(urgent = false) {
    this.engine.startBgm(urgent);
  }

  stopMusic() {
    this.engine.stopBgm();
  }
}
