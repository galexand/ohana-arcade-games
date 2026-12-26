// SpaceRaceWorld: 1P Galactic Cup & 2P Split-Screen, curve-aware AI,
// slipstream drafting, ship-vs-ship bumps, bolt interception, Leroy telegraph
// & toward-player laser ballistics, and 4 bespoke pilot perks.

import { SHIPS, getShip } from '../data/ships.js';
import { buildSpaceLevel, getSegmentAt } from '../data/levels.js';
import { stepShipPhysics, triggerWarp } from './physics.js';

export const CUP_POINTS = [10, 8, 6, 4, 2, 1];

export function aggregateCupPoints(prevMap, results) {
  const out = { ...(prevMap || {}) };
  results.forEach((r, idx) => {
    const key = r.isHuman ? (r.playerIndex === 0 ? 'p1' : 'p2') : r.id;
    out[key] = (out[key] || 0) + (CUP_POINTS[idx] || 0);
  });
  return out;
}

function computeAiControl(world, r) {
  const level = world.level;
  const seg = getSegmentAt(level, r.z);
  const ahead = getSegmentAt(level, r.z + 1000);
  let targetX = r.aiBaseLane;

  // Seek upcoming Warp Ring or Shield Pad (when shield < 55)
  const segLen = level.segmentLength;
  const curIdx = seg.index;
  for (let off = 1; off <= 12; off++) {
    const s = level.segments[curIdx + off];
    if (!s) break;
    if (r.shield < 55 && s.hasRecharge) {
      targetX = s.rechargeLane;
      break;
    }
    if (s.warpRingLane !== null) {
      targetX = s.warpRingLane;
      break;
    }
  }

  // Dodge ahead enemies
  for (const en of level.enemies) {
    if (!en.alive) continue;
    const dz = en.z - r.z;
    if (dz > 120 && dz < 1600 && Math.abs(en.x - targetX) < 0.38) {
      targetX = en.x >= 0 ? -0.62 : 0.62;
    }
  }

  // Dodge / Barrel Roll incoming Leroy bolts
  let roll = false;
  for (const es of world.enemyShots) {
    const dz = es.z - r.z;
    if (dz > 60 && dz < 1200 && Math.abs(es.x - r.x) < 0.42) {
      targetX = es.x >= 0 ? -0.7 : 0.7;
      if (dz < 550 && r.rollCd <= 0) roll = true;
    }
  }

  // Curve counter-steer so AI rails stay clean even on Level 4/5!
  const curveComp = seg.curve * 0.42 + ahead.curve * 0.22;
  const steer = Math.max(-1, Math.min(1, (targetX - r.x) * 2.6 + curveComp));

  // Use Afterburner boost cleanly on straights when trailing
  const lead = world.racers.reduce((a, b) => (a.z >= b.z ? a : b));
  const gas = Math.abs(seg.curve) < 1.8 && r.z < lead.z - 250 && r.boostEnergy > 45;

  // Occasional shot at aligned enemy ahead
  const fire = r.ammo > 2 && level.enemies.some(en => en.alive && en.z - r.z > 240 && en.z - r.z < 2000 && Math.abs(en.x - r.x) < 0.28);
  return { steer, gas, brake: false, roll, fire };
}

export class SpaceRaceWorld {
  constructor({ mode = '1p', levelIdx = 0, p1Ship = 'stitch', p2Ship = 'lilo' } = {}) {
    this.mode = mode; // '1p' | '2p'
    this.levelIdx = levelIdx;
    this.level = buildSpaceLevel(levelIdx);
    this.phase = 'countdown'; // 'countdown' | 'race' | 'finished'
    this.countdownTimer = 3.0;
    this.lastCountInt = 4;
    this.goBannerT = 0;
    this.raceTime = 0;
    this.score = 0;

    this.playerShots = [];
    this.enemyShots = [];
    this.particles = [];
    this.results = null;

    // Build racers: player(s) + 4 AI rivals on a fair staggered starting grid!
    const picks = [p1Ship];
    if (mode === '2p') picks.push(p2Ship === p1Ship ? (SHIPS.find(s => s.id !== p1Ship)?.id || 'lilo') : p2Ship);
    for (const s of SHIPS) {
      if (picks.length >= (mode === '2p' ? 6 : 5)) break;
      picks.push(s.id);
    }

    const humanCount = mode === '2p' ? 2 : 1;
    this.racers = picks.map((id, i) => {
      const def = getShip(id);
      const isP1 = i === 0;
      const isP2 = mode === '2p' && i === 1;
      const lane = ((i % 3) - 1) * 0.48;
      return {
        uid: `r_${i}`,
        id: def.id,
        def,
        isHuman: isP1 || isP2,
        playerIndex: isP1 ? 0 : isP2 ? 1 : -1,
        x: lane,
        vx: 0,
        z: 300 + (i < humanCount ? 0 : 180 + i * 110),
        speed: 0,
        bankAngle: 0,
        shield: def.maxShield,
        maxShield: def.maxShield,
        ammo: 12,
        fireCd: 0,
        rollT: 0,
        rollCd: 0,
        rollDir: 1,
        invulnT: 0,
        shakeT: 0,
        warpT: 0,
        warpPower: 1,
        fovKick: 0,
        boostEnergy: 100,
        overheatT: 0,
        boosting: false,
        outOfCombatT: 5,
        railSfxCd: 0,
        stunT: 0,
        draftT: 0,
        score: 0,
        lastWarpSeg: -1,
        lastShieldSeg: -1,
        progress: 0,
        place: i + 1,
        finished: false,
        finishTime: null,
        raceTime: 0,
        aiBaseLane: lane,
      };
    });

    // Leroy boss chaser state (with lock-on telegraph!)
    this.leroy = {
      active: false,
      waveIdx: 0,
      hp: 3,
      x: 0,
      z: 0,
      fireCd: 1.4,
      telegraphT: 0,
      aimX: 0,
      flashT: 0,
      retreatedT: 0,
    };
  }

  getHumanRacers() {
    return this.racers.filter(r => r.isHuman).sort((a, b) => a.playerIndex - b.playerIndex);
  }

  spawnBurst(z, x, color, count = 10) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        z: Math.max(0, Math.min(this.level.totalLength - 1, z + (Math.random() - 0.5) * 140)),
        x: x + (Math.random() - 0.5) * 0.25,
        y: 16 + Math.random() * 26,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 120 + Math.random() * 220,
        life: 0.4 + Math.random() * 0.3,
        color,
      });
    }
  }

  fireLaser(ship, callbacks = {}) {
    if (!ship || ship.ammo <= 0 || ship.fireCd > 0 || ship.finished) return false;
    ship.ammo -= 1;
    ship.fireCd = ship.def.fireRate;
    const perk = ship.def?.perkId || '';
    const vz = Math.max(9200, ship.speed + 4800);
    if (perk === 'twin_blaster') {
      // Stitch Twin Plasma Blasters!
      this.playerShots.push({ ownerUid: ship.uid, z: ship.z + 240, x: ship.x - 0.14, vz, pierce: false, life: 1.4 });
      this.playerShots.push({ ownerUid: ship.uid, z: ship.z + 240, x: ship.x + 0.14, vz, pierce: false, life: 1.4 });
    } else {
      // Jumba Heavy Piercing Cannon passes through drones/asteroids!
      this.playerShots.push({ ownerUid: ship.uid, z: ship.z + 240, x: ship.x, vz, pierce: perk === 'heavy_cannon', life: 1.4 });
    }
    callbacks.onLaser?.(ship);
    return true;
  }

  step(inputs, dt, callbacks = {}) {
    if (this.goBannerT > 0) this.goBannerT = Math.max(0, this.goBannerT - dt);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 560 * dt;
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
        this.goBannerT = 1.2;
        callbacks.onGo?.();
      }
      return;
    }

    if (this.phase === 'finished') return;
    this.raceTime += dt;

    // Move villain drones gently
    for (const en of this.level.enemies) {
      if (!en.alive) continue;
      if (en.type === 'drone') {
        en.x = en.baseX + Math.sin(this.raceTime * 1.9 + en.sway) * 0.35;
      }
    }

    const humans = this.getHumanRacers();
    const leadHuman = humans.reduce((a, b) => (a.z >= b.z ? a : b));

    // Step racers
    for (const r of this.racers) {
      let inp;
      if (r.isHuman && !r.finished) {
        inp = inputs[r.playerIndex] || { steer: 0, gas: false, brake: false, roll: false, fire: false };
      } else {
        inp = computeAiControl(this, r);
      }

      if (inp.fire) this.fireLaser(r, callbacks);

      stepShipPhysics(r, inp, this.level, dt, {
        onRoll: callbacks.onRoll,
        onWarpGate: callbacks.onWarpGate,
        onShieldUp: callbacks.onShieldUp,
        onOverheat: callbacks.onOverheat,
        onRailScrape: (s) => {
          this.spawnBurst(s.z, s.x < 0 ? -1.16 : 1.16, '#38bdf8', 3);
          callbacks.onRailScrape?.(s);
        },
      });

      if (!r.finished && r.z >= this.level.finishDist) {
        r.finished = true;
        r.finishTime = this.raceTime;
        if (r.isHuman) callbacks.onFinishRacer?.(r);
      }

      // Ammo pickup (Lilo gets wider magnet radius!)
      const pickRad = r.def?.perkId === 'ohana_slip' ? 0.54 : 0.38;
      for (const pk of this.level.pickups) {
        if (pk.collected) continue;
        if (Math.abs(pk.z - r.z) < 230 && Math.abs(pk.x - r.x) < pickRad) {
          pk.collected = true;
          r.ammo = Math.min(24, r.ammo + 8);
          if (r.isHuman) {
            r.score = (r.score || 0) + 50;
            this.score += 50;
          }
          this.spawnBurst(pk.z, pk.x, '#38bdf8', 8);
          callbacks.onPickup?.(r);
        }
      }

      // Enemy collision (for both humans AND AI — Jumba takes 30% less penalty!)
      for (const en of this.level.enemies) {
        if (!en.alive) continue;
        if (Math.abs(en.z - r.z) < 210 && Math.abs(en.x - r.x) < 0.34) {
          en.alive = false;
          this.spawnBurst(en.z, en.x, '#f97316', 12);
          if (r.rollT > 0 || r.warpT > 0) {
            if (r.isHuman) {
              r.score = (r.score || 0) + 100;
              this.score += 100;
            }
            r.boostEnergy = Math.min(100, r.boostEnergy + 20);
            callbacks.onDeflect?.(r);
          } else if (r.invulnT <= 0) {
            const pen = r.def?.perkId === 'heavy_cannon' ? 0.70 : 1.0;
            r.shield = Math.max(0, r.shield - 22 * pen);
            r.outOfCombatT = 0;
            r.invulnT = 0.9;
            r.shakeT = 0.28;
            r.speed *= (1 - 0.28 * pen);
            callbacks.onHit?.(r);
          }
        }
      }
    }

    // Ship-vs-ship lateral bumps & Slipstream Drafting!
    for (let i = 0; i < this.racers.length; i++) {
      for (let j = i + 1; j < this.racers.length; j++) {
        const a = this.racers[i];
        const b = this.racers[j];
        const dz = Math.abs(b.z - a.z);
        const dx = b.x - a.x;
        if (dz < 190 && Math.abs(dx) < 0.34) {
          const push = (dx >= 0 ? 1 : -1) * 0.14;
          const aMult = a.def?.perkId === 'heavy_cannon' ? 1.3 : 1.0;
          const bMult = b.def?.perkId === 'heavy_cannon' ? 1.3 : 1.0;
          a.x = Math.max(-1.16, Math.min(1.16, a.x - push * bMult));
          b.x = Math.max(-1.16, Math.min(1.16, b.x + push * aMult));
          this.spawnBurst((a.z + b.z) * 0.5, (a.x + b.x) * 0.5, '#e0f2fe', 4);
          callbacks.onBump?.(a, b);
        }
      }
    }

    for (const r of this.racers) {
      if (r.finished || r.speed < 2500) {
        r.draftT = Math.max(0, (r.draftT || 0) - dt * 1.4);
        continue;
      }
      const isLilo = r.def?.perkId === 'ohana_slip';
      const slipW = isLilo ? 0.48 : 0.36;
      const drafting = this.racers.some(o => o.uid !== r.uid && o.z - r.z > 240 && o.z - r.z < 1350 && Math.abs(o.x - r.x) < slipW);
      if (drafting) {
        r.boostEnergy = Math.min(100, r.boostEnergy + (isLilo ? 24 : 16) * dt);
        r.draftT = (r.draftT || 0) + dt;
        if (r.draftT >= 0.85) {
          r.draftT = 0;
          triggerWarp(r, 0.75, 1.24);
          callbacks.onSlipstream?.(r);
        }
      } else {
        r.draftT = Math.max(0, (r.draftT || 0) - dt * 1.2);
      }
    }

    // Trigger Leroy Chase waves relative to leading human!
    const leroy = this.leroy;
    if (leroy.flashT > 0) leroy.flashT = Math.max(0, leroy.flashT - dt);
    if (leroy.retreatedT > 0) leroy.retreatedT = Math.max(0, leroy.retreatedT - dt);

    if (!leroy.active && leroy.waveIdx < this.level.leroyWaves.length) {
      if (leadHuman.progress >= this.level.leroyWaves[leroy.waveIdx]) {
        leroy.active = true;
        leroy.hp = 3;
        leroy.z = leadHuman.z + 1850;
        leroy.x = 0;
        leroy.fireCd = 1.5;
        leroy.telegraphT = 0;
        callbacks.onLeroyAppear?.();
      }
    }

    if (leroy.active) {
      leroy.z = Math.min(this.level.totalLength - 400, leadHuman.z + 1750);
      leroy.x += (Math.sin(this.raceTime * 1.9) * 0.68 - leroy.x) * Math.min(1, dt * 4);
      if (leroy.telegraphT > 0) {
        leroy.telegraphT = Math.max(0, leroy.telegraphT - dt);
        if (leroy.telegraphT === 0) {
          // Proper toward-player ballistics (vz < 0)!
          this.enemyShots.push({
            z: leroy.z - 200,
            x: leroy.aimX,
            vz: -2600,
            life: 2.5,
          });
          leroy.fireCd = Math.max(0.95, 1.85 - this.levelIdx * 0.16);
          callbacks.onLeroyShoot?.();
        }
      } else {
        leroy.fireCd -= dt;
        if (leroy.fireCd <= 0) {
          leroy.telegraphT = 0.55;
          leroy.aimX = leadHuman.x;
          callbacks.onLeroyLock?.();
        }
      }
    }

    // Player lasers vs Enemy Bolts (intercept!), Enemies, Rival Ships & Leroy
    for (let i = this.playerShots.length - 1; i >= 0; i--) {
      const sh = this.playerShots[i];
      sh.life -= dt;
      sh.z += sh.vz * dt;
      if (sh.life <= 0 || sh.z >= this.level.totalLength) {
        this.playerShots.splice(i, 1);
        continue;
      }
      const shooter = this.racers.find(r => r.uid === sh.ownerUid) || leadHuman;
      let hit = false;

      // 1) Intercept incoming Leroy bolts!
      for (let j = this.enemyShots.length - 1; j >= 0; j--) {
        const es = this.enemyShots[j];
        if (Math.abs(sh.z - es.z) < 260 && Math.abs(sh.x - es.x) < 0.38) {
          this.enemyShots.splice(j, 1);
          this.spawnBurst(es.z, es.x, '#38bdf8', 10);
          if (shooter?.isHuman) {
            shooter.score = (shooter.score || 0) + 75;
            this.score += 75;
          }
          callbacks.onIntercept?.(shooter);
          hit = !sh.pierce;
          break;
        }
      }
      if (hit) { this.playerShots.splice(i, 1); continue; }

      // 2) Enemies (Jumba piercing bolt passes through!)
      for (const en of this.level.enemies) {
        if (!en.alive) continue;
        if (Math.abs(sh.z - en.z) < 280 && Math.abs(sh.x - en.x) < 0.36) {
          en.alive = false;
          if (shooter?.isHuman) {
            shooter.score = (shooter.score || 0) + 150;
            this.score += 150;
          }
          this.spawnBurst(en.z, en.x, '#fde047', 12);
          callbacks.onEnemyBoom?.();
          if (!sh.pierce) { hit = true; break; }
        }
      }
      if (hit) { this.playerShots.splice(i, 1); continue; }

      // 3) Rival starfighters (brief stun + +50 pts)
      for (const rival of this.racers) {
        if (rival.uid === sh.ownerUid || rival.rollT > 0 || rival.invulnT > 0) continue;
        if (Math.abs(sh.z - rival.z) < 220 && Math.abs(sh.x - rival.x) < 0.34) {
          rival.stunT = 0.65;
          rival.speed *= 0.78;
          rival.invulnT = 0.8;
          rival.outOfCombatT = 0;
          this.spawnBurst(rival.z, rival.x, '#facc15', 8);
          if (shooter?.isHuman) {
            shooter.score = (shooter.score || 0) + 50;
            this.score += 50;
          }
          if (!sh.pierce) { hit = true; break; }
        }
      }
      if (hit) { this.playerShots.splice(i, 1); continue; }

      // 4) Leroy boss (awards Warp Boost to actual shooter!)
      if (leroy.active && Math.abs(sh.z - leroy.z) < 340 && Math.abs(sh.x - leroy.x) < 0.42) {
        leroy.hp -= 1;
        leroy.flashT = 0.22;
        this.spawnBurst(leroy.z, leroy.x, '#ef4444', 12);
        callbacks.onEnemyBoom?.();
        hit = true;
        if (leroy.hp <= 0) {
          leroy.active = false;
          leroy.telegraphT = 0;
          leroy.waveIdx += 1;
          leroy.retreatedT = 2.0;
          if (shooter?.isHuman) shooter.score = (shooter.score || 0) + 300;
          this.score += 300;
          triggerWarp(shooter, 1.35, 1.44);
          callbacks.onLeroyRetreat?.(shooter);
        }
      }
      if (hit) this.playerShots.splice(i, 1);
    }

    // Leroy's enemy laser bolts vs Human Ships (Barrel Roll DEFLECTS + refills +25 boostEnergy!)
    for (let i = this.enemyShots.length - 1; i >= 0; i--) {
      const es = this.enemyShots[i];
      es.life -= dt;
      es.z += es.vz * dt;
      if (es.life <= 0 || es.z < 0) { this.enemyShots.splice(i, 1); continue; }
      for (const r of humans) {
        if (r.finished) continue;
        if (Math.abs(es.z - r.z) < 220 && Math.abs(es.x - r.x) < 0.36) {
          if (r.rollT > 0) {
            r.score = (r.score || 0) + 100;
            this.score += 100;
            r.boostEnergy = Math.min(100, r.boostEnergy + 25);
            this.spawnBurst(r.z + 120, r.x, '#38bdf8', 10);
            callbacks.onDeflect?.(r);
          } else if (r.invulnT <= 0) {
            const pen = r.def?.perkId === 'heavy_cannon' ? 0.70 : 1.0;
            r.shield = Math.max(0, r.shield - 25 * pen);
            r.outOfCombatT = 0;
            r.invulnT = 0.9;
            r.shakeT = 0.32;
            r.speed *= (1 - 0.28 * pen);
            this.spawnBurst(r.z, r.x, '#ef4444', 10);
            callbacks.onHit?.(r);
          }
          this.enemyShots.splice(i, 1);
          break;
        }
      }
    }

    // Live standings
    const ranked = this.racers.slice().sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.z - a.z;
    });
    ranked.forEach((r, idx) => { r.place = idx + 1; });

    // End race when all humans cross finish
    if (humans.every(h => h.finished)) {
      this.phase = 'finished';
      this.results = ranked.map((r, i) => ({
        id: r.id,
        uid: r.uid,
        isHuman: r.isHuman,
        playerIndex: r.playerIndex,
        score: r.score || 0,
        place: i + 1,
        finishTime: r.finishTime || (this.raceTime + (this.level.finishDist - r.z) / Math.max(2500, r.speed)),
      }));
      callbacks.onRaceComplete?.(this.results);
    }
  }
}
