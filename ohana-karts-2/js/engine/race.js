// RaceWorld simulation: countdown + Start Rocket Boost, 6-racer standings,
// lap tracking, kart-to-kart collisions, items, particles & Grand Prix points.

import { RACERS, getRacer } from '../data/racers.js';
import { buildTrack, TOTAL_LAPS } from '../data/tracks.js';
import { getCcMultiplier, stepKartPhysics, triggerBoost, hitRacer } from './physics.js';
import { initItemBoxes, stepItemBoxes, stepHazards, useItem, wrappedDist } from './items.js';
import { computeAiInput, getAiCcRubberband } from './ai.js';
import { tr } from '../i18n.js';

export const CUP_POINTS = [10, 6, 4, 3, 2, 1];

export function aggregateCupStandings(prevPoints, raceResults) {
  const map = { ...(prevPoints || {}) };
  raceResults.forEach((entry, idx) => {
    const pts = CUP_POINTS[idx] || 0;
    map[entry.id] = (map[entry.id] || 0) + pts;
  });
  return map;
}

export class RaceWorld {
  constructor({
    mode = 'quick',
    cc = 100,
    trackId = 'beach',
    p1Char = 'stitch',
    p2Char = 'lilo',
  } = {}) {
    this.mode = mode; // 'gp' | 'quick' | '2p'
    this.cc = cc;
    this.ccMult = getCcMultiplier(cc);
    this.track = buildTrack(trackId);
    this.phase = 'countdown'; // 'countdown' | 'race' | 'finished'
    this.countdownTimer = 3.2;
    this.lastCountInt = 4;
    this.goBannerT = 0;
    this.raceTime = 0;
    this.lightningFlash = 0;
    this.hazardSeq = 0;
    this.hazards = [];
    this.particles = [];
    this.itemBoxes = initItemBoxes(this.track);
    this.finalResults = null;

    // Build 6 unique racers: human(s) start at back/middle for exciting overtakes
    const picked = [p1Char];
    if (mode === '2p') picked.push(p2Char === p1Char ? (RACERS.find(r => r.id !== p1Char)?.id || 'lilo') : p2Char);
    for (const r of RACERS) {
      if (picked.length >= 6) break;
      if (!picked.includes(r.id)) picked.push(r.id);
    }

    // Starting grid order: place AI slightly ahead in 2×3 staggered grid
    const gridSlots = mode === '2p'
      ? [picked[2], picked[3], picked[4], picked[5], picked[0], picked[1]]
      : [picked[1], picked[2], picked[3], picked[4], picked[5], picked[0]];

    this.racers = gridSlots.map((id, idx) => {
      const def = getRacer(id);
      const isP1 = id === p1Char;
      const isP2 = mode === '2p' && id === picked[1];
      const row = Math.floor(idx / 2); // 0=front, 2=back
      const col = idx % 2 === 0 ? -0.45 : 0.45;
      const startZ = (this.track.totalLength - 420 - row * 480) % this.track.totalLength;
      return {
        id,
        def,
        isHuman: isP1 || isP2,
        playerIndex: isP1 ? 0 : isP2 ? 1 : -1,
        x: col,
        z: startZ,
        y: 0,
        vy: 0,
        speed: 0,
        steerVis: 0,
        offRoad: false,
        driftActive: false,
        driftDir: 0,
        driftTime: 0,
        driftTier: 0,
        airTrick: false,
        boostT: 0,
        boostPower: 1,
        starT: 0,
        shield: false,
        shieldT: 0,
        spinT: 0,
        shrinkT: 0,
        invulnT: 0,
        item: null,
        itemSpinT: 0,
        itemTickAccum: 0,
        pendingItem: null,
        lap: 0, // turns 1 when crossing start line first time? Start just behind line: set lap 1 immediately via distance check
        lapStartTime: 0,
        lapTimes: [],
        bestLap: null,
        raceTime: 0,
        totalProgress: -420 - row * 480,
        place: idx + 1,
        prevPlace: idx + 1,
        finished: false,
        finishTime: null,
        lastPadSeg: -1,
        tauntT: 0,
        tauntMsg: '',
        aiLaneBase: (idx % 3 - 1) * 0.42,
        aiItemDelay: 1.5 + idx * 0.4,
      };
    });

    // Make sure lap starts at 1 visually as soon as they start right before the start line
    for (const r of this.racers) {
      r.lap = 1;
      // Place cleanly ahead of Z=0 so crossing Z=0 after a full lap increments lap to 2
      const row = 2 - Math.floor(gridSlots.indexOf(r.id) / 2);
      r.z = 260 + row * 420;
      r.totalProgress = r.z;
    }
  }

  getHumanRacers() {
    return this.racers.filter(r => r.isHuman).sort((a, b) => a.playerIndex - b.playerIndex);
  }

  spawnBurst(z, x, color, count = 10) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        z: z + (Math.random() - 0.5) * 140,
        x: x + (Math.random() - 0.5) * 0.25,
        y: 18 + Math.random() * 24,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 140 + Math.random() * 260,
        vz: (Math.random() - 0.5) * 500,
        life: 0.45 + Math.random() * 0.35,
        color,
      });
    }
  }

  step(inputs, dt, callbacks = {}) {
    if (this.goBannerT > 0) this.goBannerT = Math.max(0, this.goBannerT - dt);
    if (this.lightningFlash > 0) this.lightningFlash = Math.max(0, this.lightningFlash - dt);

    // Update particles always
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 920 * dt;
      p.z = (p.z + p.vz * dt + this.track.totalLength) % this.track.totalLength;
    }

    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      const curInt = Math.ceil(this.countdownTimer);
      if (curInt < this.lastCountInt && curInt >= 1 && curInt <= 3) {
        this.lastCountInt = curInt;
        callbacks.onCountdown?.(curInt);
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'race';
        this.goBannerT = 1.25;
        callbacks.onGo?.();
        // Start-line Rocket Boost if holding gas!
        for (const r of this.racers) {
          if (r.isHuman && inputs[r.playerIndex]?.gas) {
            triggerBoost(r, 1.0, 1.38);
            this.spawnBurst(r.z, r.x, '#38bdf8', 12);
            callbacks.onRocketStart?.(r);
          }
        }
      }
      return;
    }

    if (this.phase === 'finished') return;

    this.raceTime += dt;

    // Step every racer
    for (const r of this.racers) {
      let inp;
      let scale = this.ccMult;
      if (r.finished) {
        inp = computeAiInput(this, r, dt);
        scale = this.ccMult * 0.85;
      } else if (r.isHuman) {
        inp = inputs[r.playerIndex] || { gas: false, brake: false, steer: 0, drift: false, useItem: false };
      } else {
        inp = computeAiInput(this, r, dt);
        scale = this.ccMult * getAiCcRubberband(this, r);
      }

      if (inp.useItem && r.item && !r.finished) {
        useItem(this, r, {
          onTurbo: callbacks.onTurbo,
          onThrow: callbacks.onThrow,
          onShield: callbacks.onShield,
          onThunder: callbacks.onThunder,
          onStar: callbacks.onStar,
        });
      }

      stepKartPhysics(r, inp, this.track, scale, dt, {
        onHop: callbacks.onHop,
        onDriftSpark: callbacks.onDriftSpark,
        onTurbo: callbacks.onTurbo,
        onLap: (lapRacer) => {
          if (lapRacer.lap > TOTAL_LAPS && !lapRacer.finished) {
            lapRacer.finished = true;
            lapRacer.finishTime = this.raceTime;
            callbacks.onFinishRacer?.(lapRacer);
          } else if (lapRacer.isHuman) {
            callbacks.onLap?.(lapRacer, lapRacer.lap === TOTAL_LAPS);
          }
        },
      });
    }

    // Step item boxes & active hazards
    stepItemBoxes(this, dt, {
      onItemTick: callbacks.onItemTick,
      onItemLock: callbacks.onItemLock,
    });
    stepHazards(this, dt, {
      onHit: callbacks.onHit,
    });

    // Kart-to-kart collisions (bump or Star Rush knock!)
    for (let i = 0; i < this.racers.length; i++) {
      for (let j = i + 1; j < this.racers.length; j++) {
        const a = this.racers[i];
        const b = this.racers[j];
        if (Math.abs(a.y - b.y) > 40) continue;
        const dz = Math.abs(wrappedDist(this.track, a.z, b.z));
        const dx = b.x - a.x;
        if (dz < 170 && Math.abs(dx) < 0.34) {
          if (a.starT > 0 && b.starT <= 0) {
            hitRacer(b, 'spin', 1.1);
            this.spawnBurst(b.z, b.x, '#ec4899', 10);
            callbacks.onHit?.(b, 'hit', 'star');
          } else if (b.starT > 0 && a.starT <= 0) {
            hitRacer(a, 'spin', 1.1);
            this.spawnBurst(a.z, a.x, '#ec4899', 10);
            callbacks.onHit?.(a, 'hit', 'star');
          } else {
            const push = (dx >= 0 ? 1 : -1) * 0.14;
            const totalW = a.def.weight + b.def.weight;
            a.x -= push * (b.def.weight / totalW);
            b.x += push * (a.def.weight / totalW);
            callbacks.onBump?.(a, b);
          }
        }
      }
    }

    // Recompute live standings
    const ranked = this.racers.slice().sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalProgress - a.totalProgress;
    });
    ranked.forEach((r, idx) => {
      r.prevPlace = r.place;
      r.place = idx + 1;
      if (r.isHuman && r.place < r.prevPlace && r.tauntT <= 0 && !r.finished) {
        const lines = tr(`taunt_${r.id}`);
        if (Array.isArray(lines) && lines.length > 0) {
          r.tauntMsg = lines[Math.floor(Math.random() * lines.length)];
          r.tauntT = 1.65;
        }
      }
    });

    // Finish race once all human players cross the finish line
    const humans = this.getHumanRacers();
    if (humans.length > 0 && humans.every(h => h.finished)) {
      this.phase = 'finished';
      // Estimate finish times for unfinished AI racers cleanly
      const estList = ranked.map(r => {
        if (r.finished) return r;
        const rem = Math.max(0, TOTAL_LAPS * this.track.totalLength - r.totalProgress);
        r.finishTime = this.raceTime + rem / Math.max(2200, r.speed || 3000);
        return r;
      });
      this.finalResults = estList.map((r, i) => ({
        id: r.id,
        isHuman: r.isHuman,
        playerIndex: r.playerIndex,
        place: i + 1,
        finishTime: r.finishTime,
        bestLap: r.bestLap,
        points: CUP_POINTS[i] || 0,
      }));
      callbacks.onRaceComplete?.(this.finalResults);
    }
  }
}
