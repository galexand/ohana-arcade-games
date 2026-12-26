// RaceWorld simulation: countdown + Start Mega-Rocket Boost, 6-racer standings,
// Coins, Moving Obstacles, Slipstream Drafting, Incoming Warning, Items & Cup points.

import { RACERS, getRacer } from '../data/racers.js';
import { buildTrack, TOTAL_LAPS } from '../data/tracks.js';
import { getCcMultiplier, stepKartPhysics, triggerBoost, hitRacer } from './physics.js';
import { initItemBoxes, stepItemBoxes, stepHazards, useItem, wrappedDist, isTargetedByHoming } from './items.js';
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

function initCoins(track) {
  const coins = [];
  for (const seg of track.segments) {
    if (seg.coinArc === null || seg.coinArc === undefined) continue;
    coins.push({
      id: `coin_${seg.index}`,
      segIndex: seg.index,
      z: seg.z,
      x: seg.coinArc,
      cooldown: 0,
    });
  }
  return coins;
}

function initObstacles(track) {
  const obs = [];
  const n = track.segments.length;
  for (let i = 48; i < n - 30; i += 66) {
    const seg = track.segments[i];
    if (seg.hasItemRow || seg.hasRamp) continue;
    obs.push({
      id: `obs_${i}`,
      type: track.obstacleType || 'crab',
      segIndex: i,
      z: seg.z,
      baseX: 0,
      x: 0,
      amp: 0.68,
      speed: 1.2 + (i % 3) * 0.38,
      phase: i * 0.7,
    });
  }
  return obs;
}

export class RaceWorld {
  constructor({
    mode = 'quick',
    cc = 100,
    trackId = 'beach',
    p1Char = 'stitch',
    p2Char = 'lilo',
  } = {}) {
    this.mode = mode;
    this.cc = cc;
    this.ccMult = getCcMultiplier(cc);
    this.track = buildTrack(trackId);
    this.phase = 'countdown';
    this.countdownTimer = 3.2;
    this.lastCountInt = 4;
    this.goBannerT = 0;
    this.finalLapTriggered = false;
    this.raceTime = 0;
    this.lightningFlash = 0;
    this.hazardSeq = 0;
    this.hazards = [];
    this.particles = [];
    this.itemBoxes = initItemBoxes(this.track);
    this.coins = initCoins(this.track);
    this.obstacles = initObstacles(this.track);
    this.finalResults = null;

    const picked = [p1Char];
    if (mode === '2p') picked.push(p2Char === p1Char ? (RACERS.find(r => r.id !== p1Char)?.id || 'lilo') : p2Char);
    for (const r of RACERS) {
      if (picked.length >= 6) break;
      if (!picked.includes(r.id)) picked.push(r.id);
    }

    const gridSlots = mode === '2p'
      ? [picked[2], picked[3], picked[4], picked[5], picked[0], picked[1]]
      : [picked[1], picked[2], picked[3], picked[4], picked[5], picked[0]];

    this.racers = gridSlots.map((id, idx) => {
      const def = getRacer(id);
      const isP1 = id === p1Char;
      const isP2 = mode === '2p' && id === picked[1];
      const row = 2 - Math.floor(idx / 2);
      const col = idx % 2 === 0 ? -0.45 : 0.45;
      const z = 260 + row * 420;
      return {
        id,
        def,
        isHuman: isP1 || isP2,
        playerIndex: isP1 ? 0 : isP2 ? 1 : -1,
        x: col,
        vx: 0,
        z,
        y: 0,
        vy: 0,
        speed: 0,
        steerVis: 0,
        offRoad: false,
        coins: def.perkId === 'plasma_drift' ? 2 : 0,
        draftT: 0,
        revCharge: 0,
        burnoutT: 0,
        trickWindowT: 0,
        trickTriggered: false,
        stuntSpinT: 0,
        rescueT: 0,
        aiDriftCommitT: 0,
        shakeT: 0,
        boostShockT: 0,
        camFovKick: 0,
        driftBufferT: 0,
        incomingWarn: false,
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
        lap: 1,
        lapStartTime: 0,
        lapTimes: [],
        bestLap: null,
        raceTime: 0,
        totalProgress: z,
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
  }

  getHumanRacers() {
    return this.racers.filter(r => r.isHuman).sort((a, b) => a.playerIndex - b.playerIndex);
  }

  spawnBurst(z, x, color, count = 10) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        z: ((z + (Math.random() - 0.5) * 140) % this.track.totalLength + this.track.totalLength) % this.track.totalLength,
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

    // Update particles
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
      // Skill-timed Countdown Rev Gauge: hold Drift (or manual Gas) around countdown 2!
      for (const r of this.racers) {
        if (!r.isHuman) continue;
        const inp = inputs[r.playerIndex];
        const revving = Boolean(inp?.drift || (inp?.gas && this.countdownTimer < 2.1));
        if (revving) r.revCharge = Math.min(1.0, (r.revCharge || 0) + dt * 0.44);
        else r.revCharge = Math.max(0, (r.revCharge || 0) - dt * 0.65);
      }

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
        for (const r of this.racers) {
          if (!r.isHuman) continue;
          const rc = r.revCharge || 0;
          if (rc > 0.96) {
            // Over-rev Burnout Sputter!
            r.burnoutT = 0.65;
            this.spawnBurst(r.z, r.x, '#475569', 12);
          } else if (rc >= 0.55) {
            const mega = rc >= 0.80;
            triggerBoost(r, mega ? 1.35 : 0.98, mega ? 1.46 : 1.36);
            this.spawnBurst(r.z, r.x, mega ? '#f472b6' : '#38bdf8', mega ? 16 : 12);
            callbacks.onRocketStart?.(r, mega);
          }
          r.revCharge = 0;
        }
      }
      return;
    }

    if (this.phase === 'finished') return;

    this.raceTime += dt;

    // Patrol moving obstacles
    for (const obs of this.obstacles) {
      obs.x = obs.baseX + Math.sin(this.raceTime * obs.speed + obs.phase) * obs.amp;
    }

    for (const r of this.racers) {
      if ((r.sirenStealCd || 0) > 0) r.sirenStealCd = Math.max(0, r.sirenStealCd - dt);
    }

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
          onHit: callbacks.onHit,
        }, { backward: Boolean(inp.brake && r.item === 'coconut'), forward: Boolean(inp.brake && r.item === 'sandwich') });
      }

      stepKartPhysics(r, inp, this.track, scale, dt, {
        onHop: callbacks.onHop,
        onDriftSpark: callbacks.onDriftSpark,
        onTurbo: callbacks.onTurbo,
        onTrick: callbacks.onTrick,
        onRescue: callbacks.onRescue,
        onLap: (lapRacer) => {
          if (lapRacer.lap > TOTAL_LAPS && !lapRacer.finished) {
            lapRacer.finished = true;
            lapRacer.finishTime = this.raceTime;
            callbacks.onFinishRacer?.(lapRacer);
          } else if (lapRacer.isHuman) {
            const isFinal = lapRacer.lap === TOTAL_LAPS && !this.finalLapTriggered;
            if (isFinal) this.finalLapTriggered = true;
            callbacks.onLap?.(lapRacer, isFinal);
          }
        },
      });

      // Track-matched dust particles when driving off-road
      if (r.offRoad && r.speed > 900 && Math.random() < 0.35) {
        this.spawnBurst(r.z, r.x, this.track.dustColor || '#fde68a', 1);
      }
    }

    // Slipstream drafting behind a rival!
    for (const r of this.racers) {
      if (r.finished || r.speed < 2500 || r.spinT > 0) {
        r.draftT = Math.max(0, (r.draftT || 0) - dt * 1.4);
        continue;
      }
      const drafting = this.racers.some(other => {
        if (other.id === r.id) return false;
        const ahead = wrappedDist(this.track, r.z, other.z);
        return ahead > 180 && ahead < 1180 && Math.abs(other.x - r.x) < 0.38;
      });
      if (drafting) {
        const draftThreshold = r.def?.perkId === 'ohana_spirit' ? 0.70 : 1.0;
        r.draftT = (r.draftT || 0) + dt;
        if (r.draftT >= draftThreshold) {
          r.draftT = 0;
          triggerBoost(r, 1.05, 1.34);
          this.spawnBurst(r.z, r.x, '#e0f2fe', 10);
          callbacks.onSlipstream?.(r);
        }
      } else {
        r.draftT = Math.max(0, (r.draftT || 0) - dt * 1.2);
      }
    }

    // Coins pickup & respawn
    for (const c of this.coins) {
      if (c.cooldown > 0) {
        c.cooldown = Math.max(0, c.cooldown - dt);
        continue;
      }
      for (const r of this.racers) {
        if (r.finished || r.y > 60) continue;
        const dz = Math.abs(wrappedDist(this.track, r.z, c.z));
        if (dz < 190 && Math.abs(r.x - c.x) < 0.36) {
          c.cooldown = 8.0;
          r.coins = Math.min(10, (r.coins || 0) + 1);
          r.speed += 120;
          this.spawnBurst(c.z, c.x, '#fde047', 6);
          callbacks.onCoin?.(r);
          break;
        }
      }
    }

    // Moving obstacle collisions (jumping over clears them!)
    for (const obs of this.obstacles) {
      for (const r of this.racers) {
        if (r.finished || r.y >= 32) continue;
        const dz = Math.abs(wrappedDist(this.track, r.z, obs.z));
        if (dz < 185 && Math.abs(r.x - obs.x) < 0.34) {
          const outcome = hitRacer(r, 'spin', 0.95);
          if (outcome !== 'immune') {
            this.spawnBurst(obs.z, obs.x, '#fb923c', 12);
            callbacks.onHit?.(r, outcome, 'obstacle', null);
          }
        }
      }
    }

    // Step item boxes & active hazards
    stepItemBoxes(this, dt, {
      onItemTick: callbacks.onItemTick,
      onItemLock: callbacks.onItemLock,
    });
    stepHazards(this, dt, {
      onHit: callbacks.onHit,
      onBlock: callbacks.onBlock,
    });

    // Update incoming Homing Orb warning flag for human players
    for (const r of this.racers) {
      if (r.isHuman) {
        const prev = r.incomingWarn;
        r.incomingWarn = isTargetedByHoming(this, r.id);
        if (r.incomingWarn && !prev) callbacks.onIncomingWarn?.(r);
      }
    }

    // Kart-to-kart collisions
    for (let i = 0; i < this.racers.length; i++) {
      for (let j = i + 1; j < this.racers.length; j++) {
        const a = this.racers[i];
        const b = this.racers[j];
        if (Math.abs(a.y - b.y) > 40) continue;
        const dz = Math.abs(wrappedDist(this.track, a.z, b.z));
        const dx = b.x - a.x;
        if (dz < 170 && Math.abs(dx) < 0.34) {
          if (a.starT > 0 && b.starT <= 0) {
            const out = hitRacer(b, 'spin', 1.1);
            this.spawnBurst(b.z, b.x, '#ec4899', 10);
            callbacks.onHit?.(b, out, 'star', a.id);
          } else if (b.starT > 0 && a.starT <= 0) {
            const out = hitRacer(a, 'spin', 1.1);
            this.spawnBurst(a.z, a.x, '#ec4899', 10);
            callbacks.onHit?.(a, out, 'star', b.id);
          } else {
            const aPushMult = a.def?.perkId === 'red_menace' ? 1.35 : 1.0;
            const bPushMult = b.def?.perkId === 'red_menace' ? 1.35 : 1.0;
            const push = (dx >= 0 ? 1 : -1) * 0.14;
            const totalW = a.def.weight + b.def.weight;
            a.x -= push * (b.def.weight / totalW) * bPushMult;
            b.x += push * (a.def.weight / totalW) * aPushMult;
            // Angel siren_charm: steal 1 coin on bump while shielded or boosting
            if (a.def?.perkId === 'siren_charm' && (a.shield || a.boostT > 0) && (b.coins || 0) > 0 && (a.sirenStealCd || 0) <= 0) {
              b.coins -= 1;
              a.coins = Math.min(10, (a.coins || 0) + 1);
              a.sirenStealCd = 1.2;
              this.spawnBurst(b.z, b.x, '#f472b6', 6);
              callbacks.onCoin?.(a);
            } else if (b.def?.perkId === 'siren_charm' && (b.shield || b.boostT > 0) && (a.coins || 0) > 0 && (b.sirenStealCd || 0) <= 0) {
              a.coins -= 1;
              b.coins = Math.min(10, (b.coins || 0) + 1);
              b.sirenStealCd = 1.2;
              this.spawnBurst(a.z, a.x, '#f472b6', 6);
              callbacks.onCoin?.(b);
            }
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

    const humans = this.getHumanRacers();
    if (humans.length > 0 && humans.every(h => h.finished)) {
      this.phase = 'finished';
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
