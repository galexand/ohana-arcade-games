/**
 * Ohana Arcade • Carbon v3 Shared WebAudio DSP & 32-Step Multi-Voice BGM Sequencer
 * Handles async AudioContext unlock, visibilitychange suspend/resume, master & music mute,
 * filtered synthesis, and lookahead step scheduling with zero audio leaks.
 */

export function createSoundEngine(songConfig = null) {
  let ctx = null;
  let muted = false;
  let musicMuted = false;
  let unlocked = false;

  let currentSong = songConfig;
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmNextTime = 0;
  let bgmActive = false;
  let bgmPaused = false;
  let bgmUrgent = false;

  function ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => { unlocked = true; }).catch(() => {});
    } else if (ctx.state === 'running') {
      unlocked = true;
    }
    return ctx;
  }

  function baseTime(c, delay = 0) {
    return Math.max(c.currentTime, 0) + 0.012 + delay;
  }

  function toneAt(c, t0, freq, dur, opts = {}) {
    if (!c || !freq || freq <= 0) return;
    const {
      type = 'sine',
      vol = 0.12,
      endFreq = null,
      attack = 0.01,
      filterType = null,
      filterFreq = 0,
    } = opts;

    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(attack, dur * 0.45));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    if (filterType && filterFreq > 0) {
      const f = c.createBiquadFilter();
      f.type = filterType;
      f.frequency.setValueAtTime(filterFreq, t0);
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.025);
  }

  function noiseAt(c, t0, dur, opts = {}) {
    if (!c || dur <= 0) return;
    const {
      vol = 0.06,
      filterType = 'bandpass',
      filterFreq = 1800,
      q = 1.2,
    } = opts;

    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    if (filterType && filterFreq > 0) {
      const f = c.createBiquadFilter();
      f.type = filterType;
      f.frequency.setValueAtTime(filterFreq, t0);
      f.Q.setValueAtTime(q, t0);
      src.connect(f);
      f.connect(g);
    } else {
      src.connect(g);
    }
    g.connect(c.destination);
    src.start(t0);
  }

  function tone(freq, dur, type = 'sine', vol = 0.12, delay = 0, endFreq = null, filterFreq = 0) {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;
    toneAt(c, baseTime(c, delay), freq, dur, {
      type,
      vol,
      endFreq,
      filterType: filterFreq > 0 ? 'lowpass' : null,
      filterFreq,
    });
  }

  function noise(dur, vol = 0.07, delay = 0, filterFreq = 1800, filterType = 'bandpass') {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;
    noiseAt(c, baseTime(c, delay), dur, { vol, filterType, filterFreq });
  }

  function arpeggio(notes, dur = 0.12, stepDelay = 0.07, type = 'triangle', vol = 0.12) {
    notes.forEach((f, idx) => {
      if (f > 0) tone(f, dur, type, vol, idx * stepDelay);
    });
  }

  function scheduleStep(c, t0, stepIdx) {
    const song = currentSong;
    if (!song) return;
    const len = song.steps || (song.lead ? song.lead.length : 32);
    const idx = stepIdx % len;
    const pMult = bgmUrgent ? (song.urgentPitch || 1.05946) : 1.0;

    if (song.lead && song.lead[idx] > 0) {
      toneAt(c, t0, song.lead[idx] * pMult, song.leadDur || 0.14, {
        type: song.leadType || 'triangle',
        vol: song.leadVol || 0.042,
        filterType: song.leadFilter ? 'lowpass' : null,
        filterFreq: song.leadFilter || 0,
      });
    }

    if (song.harmony && song.harmony[idx]) {
      const h = song.harmony[idx];
      const list = Array.isArray(h) ? h : [h];
      for (const f of list) {
        if (f > 0) {
          toneAt(c, t0, f * pMult, song.harmonyDur || 0.22, {
            type: song.harmonyType || 'sine',
            vol: song.harmonyVol || 0.018,
          });
        }
      }
    }

    if (song.bass && song.bass[idx] > 0) {
      toneAt(c, t0, song.bass[idx] * pMult, song.bassDur || 0.19, {
        type: song.bassType || 'triangle',
        vol: song.bassVol || 0.052,
        endFreq: song.bass[idx] * pMult * 0.98,
      });
    }

    if (song.drums && song.drums[idx]) {
      const d = song.drums[idx];
      if (d === 1 || d === 'kick') {
        toneAt(c, t0, 102, 0.10, { type: 'sine', vol: 0.06, endFreq: 46 });
      } else if (d === 2 || d === 'hat') {
        noiseAt(c, t0, 0.024, { vol: 0.013, filterType: 'highpass', filterFreq: 4200 });
      } else if (d === 3 || d === 'snare') {
        toneAt(c, t0, 210, 0.06, { type: 'triangle', vol: 0.03, endFreq: 120 });
        noiseAt(c, t0, 0.045, { vol: 0.024, filterType: 'bandpass', filterFreq: 1800 });
      } else if (d === 4 || d === 'rim') {
        toneAt(c, t0, 1220, 0.032, { type: 'triangle', vol: 0.026, endFreq: 940 });
      }
    }

    if (typeof song.onStep === 'function') {
      song.onStep({ ctx: c, t0, idx, urgent: bgmUrgent, toneAt, noiseAt });
    }
  }

  function tickBgm() {
    if (!bgmActive || bgmPaused || muted || musicMuted || !currentSong) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const c = ensureContext();
    if (!c || c.state !== 'running') return;

    const baseBpm = currentSong.bpm || 124;
    const bpm = bgmUrgent ? (currentSong.urgentBpm || Math.round(baseBpm * 1.15)) : baseBpm;
    const subdiv = currentSong.subdiv || 2; // 2 = eighth notes, 4 = sixteenth notes
    const stepSec = 60 / bpm / subdiv;

    if (bgmNextTime < c.currentTime) {
      bgmNextTime = c.currentTime + 0.03;
    }
    while (bgmNextTime < c.currentTime + 0.14) {
      scheduleStep(c, bgmNextTime, bgmStep);
      const len = currentSong.steps || (currentSong.lead ? currentSong.lead.length : 32);
      bgmStep = (bgmStep + 1) % len;
      bgmNextTime += stepSec;
    }
  }

  function ensureBgmLoop() {
    if (bgmTimer !== null || typeof window === 'undefined') return;
    bgmTimer = window.setInterval(tickBgm, 50);
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
      } else if (!muted && bgmActive && !bgmPaused && unlocked && ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    });
  }

  return {
    unlock() {
      const c = ensureContext();
      if (c && c.state === 'running') unlocked = true;
    },
    getContext: ensureContext,
    isMuted: () => muted,
    setMuted(flag) {
      muted = Boolean(flag);
      if (muted && ctx && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      } else if (!muted && ctx && ctx.state === 'suspended' && unlocked) {
        ctx.resume().catch(() => {});
      }
    },
    isMusicMuted: () => musicMuted,
    setMusicMuted(flag) {
      musicMuted = Boolean(flag);
    },
    setSong(song, resetStep = false) {
      currentSong = song;
      if (resetStep) {
        bgmStep = 0;
        bgmNextTime = 0;
      }
    },
    startBgm(urgent = false) {
      bgmUrgent = Boolean(urgent);
      if (!bgmActive) {
        bgmActive = true;
        bgmStep = 0;
        bgmNextTime = 0;
      }
      bgmPaused = false;
      ensureBgmLoop();
    },
    setBgmUrgent(urgent) {
      bgmUrgent = Boolean(urgent);
    },
    pauseBgm(flag) {
      bgmPaused = Boolean(flag);
      if (!bgmPaused) bgmNextTime = 0;
    },
    stopBgm() {
      bgmActive = false;
      bgmPaused = false;
    },
    tone,
    noise,
    arpeggio,
  };
}
