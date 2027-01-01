import { createSoundEngine } from '../../shared/engine.js';

const PENTATONIC = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];

// 32-step 4-voice Cyberpunk Synth-Arena groove (E minor pentatonic, 134 BPM -> 152 BPM urgent)
const SNAKE_V3_SONG = {
  bpm: 134,
  subdiv: 2,
  urgentBpm: 152,
  urgentPitch: 1.05946,
  leadType: 'sawtooth',
  leadVol: 0.02,
  leadFilter: 2400,
  harmonyType: 'triangle',
  harmonyVol: 0.015,
  bassType: 'triangle',
  bassVol: 0.045,
  lead: [
    659.25, 0, 783.99, 659.25, 587.33, 0, 523.25, 587.33,
    659.25, 0, 987.77, 880.0, 783.99, 0, 587.33, 0,
    659.25, 0, 783.99, 880.0, 987.77, 0, 880.0, 783.99,
    659.25, 587.33, 493.88, 0, 587.33, 659.25, 783.99, 0,
  ],
  harmony: [
    [329.63, 493.88], null, null, null, null, null, null, null,
    [261.63, 392.0], null, null, null, null, null, null, null,
    [293.66, 440.0], null, null, null, null, null, null, null,
    [246.94, 369.99], null, null, null, [293.66, 440.0], null, null, null,
  ],
  bass: [
    82.41, 82.41, 164.81, 82.41, 82.41, 0, 123.47, 98.0,
    65.41, 65.41, 130.81, 65.41, 65.41, 0, 98.0, 130.81,
    73.42, 73.42, 146.83, 73.42, 73.42, 0, 110.0, 146.83,
    61.74, 61.74, 123.47, 73.42, 82.41, 98.0, 110.0, 123.47,
  ],
  drums: [
    1, 2, 2, 2, 3, 2, 1, 2,
    1, 2, 1, 2, 3, 2, 4, 2,
    1, 2, 2, 1, 3, 2, 1, 2,
    1, 1, 3, 2, 4, 2, 3, 2,
  ],
};

export class SnakeAudio {
  constructor(muted = false, musicMuted = false) {
    this.engine = createSoundEngine(SNAKE_V3_SONG);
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
    this.engine.unlock();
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

  setPaused(paused) {
    this.engine.pauseBgm(Boolean(paused));
  }

  setUrgent(urgent) {
    this.engine.setBgmUrgent(Boolean(urgent));
  }

  candy(combo = 1) {
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1));
    const f = PENTATONIC[idx] + (combo % 3) * 8;
    this.engine.tone(f, 0.08, 'sine', 0.045, 0, f * 1.24);
  }

  powerup(type) {
    if (type === 'shield') {
      this.engine.tone(523, 0.12, 'triangle', 0.06, 0, 784);
      this.engine.tone(784, 0.18, 'sine', 0.05, 0.08, 1046);
    } else if (type === 'turbo') {
      this.engine.tone(330, 0.12, 'sawtooth', 0.04, 0, 880);
      this.engine.tone(660, 0.18, 'triangle', 0.05, 0.07, 1320);
    } else {
      this.engine.arpeggio([523, 659, 784, 1046], 0.11, 0.055, 'triangle', 0.052);
    }
  }

  shieldDeflect() {
    this.engine.tone(920, 0.14, 'triangle', 0.08, 0, 360);
    this.engine.tone(1280, 0.16, 'sine', 0.05, 0.04, 640);
    this.engine.noise(0.08, 0.04, 0, 1800);
  }

  warp() {
    this.engine.tone(320, 0.18, 'sine', 0.055, 0, 1180);
    this.engine.tone(640, 0.16, 'triangle', 0.045, 0.05, 1480);
  }

  ventErupt() {
    this.engine.noise(0.22, 0.07, 0, 720);
    this.engine.tone(140, 0.2, 'sawtooth', 0.055, 0, 68);
  }

  boostPulse() {
    this.engine.tone(130, 0.09, 'sawtooth', 0.022, 0, 190);
  }

  kill(isRobot = false, isBoss = false) {
    if (isBoss) {
      this.engine.noise(0.32, 0.1, 0, 1200);
      this.engine.arpeggio([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.22, 0.07, 'square', 0.055);
      return;
    }
    this.engine.noise(0.14, 0.06, 0, 1600);
    const notes = isRobot ? [480, 680, 920, 1240] : [640, 860, 1120];
    this.engine.arpeggio(notes, 0.11, 0.055, isRobot ? 'square' : 'triangle', 0.055);
  }

  bossAlert() {
    [165, 220, 165, 220].forEach((f, i) => {
      this.engine.tone(f, 0.16, 'sawtooth', 0.055, i * 0.18, f * 0.86);
    });
  }

  wallHit() {
    this.engine.tone(155, 0.18, 'sawtooth', 0.08, 0, 60);
    this.engine.noise(0.15, 0.07, 0, 900);
  }

  death() {
    this.engine.tone(240, 0.15, 'sawtooth', 0.085, 0, 90);
    this.engine.noise(0.24, 0.09, 0, 1100);
    this.engine.tone(135, 0.26, 'sawtooth', 0.065, 0.09, 52);
  }

  start() {
    this.engine.tone(440, 0.1, 'triangle', 0.06, 0, 620);
    this.engine.tone(660, 0.16, 'triangle', 0.065, 0.08, 880);
  }

  victory() {
    this.engine.arpeggio([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.24, 0.075, 'triangle', 0.065);
  }

  gameOver() {
    [400, 340, 260, 190].forEach((f, i) => {
      this.engine.tone(f, 0.2, 'sawtooth', 0.05, i * 0.12, f * 0.88);
    });
  }

  click() {
    this.engine.tone(580, 0.05, 'triangle', 0.04, 0, 720);
  }

  startMusic() {
    this.engine.startBgm(false);
  }

  stopMusic() {
    this.engine.stopBgm();
  }
}
