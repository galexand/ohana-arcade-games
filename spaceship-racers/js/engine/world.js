// SpaceRaceWorld: 1P Galactic Cup & 2P Split-Screen, 4 rival starfighters,
// Leroy Interceptor boss chase (warns, fires lasers, retreats after 3 hits!),
// Plasma Lasers, Barrel Roll shot deflection & finish detection.

import { SHIPS, getShip } from '../data/ships.js';
import { buildSpaceLevel } from '../data/levels.js';
import { stepShipPhysics, triggerWarp } from './physics.js';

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

    // Build racers: player(s) + 4 AI rivals
    const picks = [p1Ship];
    if (mode === '2p') picks.push(p2Ship === p1Ship ? (SHIPS.find(s => s.id !== p1Ship)?.id || 'lilo') : p2Ship);
    for (const s of SHIPS) {
      if (picks.length >= (mode === '2p' ? 6 : 5)) break;
      picks.push(s.id);
    }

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
        z: 300 + (isP1 || isP2 ? 0 : 750 + i * 260),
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

    // Leroy boss chaser state!
    this.leroy = {
      active: false,
      waveIdx: 0,
      hp: 3,
      x: 0,
      z: 0,
      fireCd: 1.4,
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
    this.playerShots.push({
      ownerUid: ship.uid,
      z: ship.z + 240,
      x: ship.x,
      vz: Math.max(9200, ship.speed + 4800),
      life: 1.4,
    });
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

    // Step racers
    for (const r of this.racers) {
      let inp;
      if (r.isHuman && !r.finished) {
        inp = inputs[r.playerIndex] || { steer: 0, gas: false, brake: false, roll: false, fire: false };
      } else {
        // Gentle AI steering & weaving
        const aiSteer = Math.max(-1, Math.min(1, (r.aiBaseLane + Math.sin(this.raceTime * 0.9 + r.z * 0.001) * 0.38 - r.x) * 2.0));
        inp = { steer: aiSteer, gas: false, brake: false, roll: false, fire: false };
      }

      if (inp.fire && r.isHuman) this.fireLaser(r, callbacks);

      stepShipPhysics(r, inp, this.level, dt, {
        onRoll: callbacks.onRoll,
        onWarpGate: callbacks.onWarpGate,
        onShieldUp: callbacks.onShieldUp,
      });

      if (!r.finished && r.z >= this.level.finishDist) {
        r.finished = true;
        r.finishTime = this.raceTime;
        if (r.isHuman) callbacks.onFinishRacer?.(r);
      }

      if (r.isHuman) {
        // Ammo pickup
        for (const pk of this.level.pickups) {
          if (pk.collected) continue;
          if (Math.abs(pk.z - r.z) < 230 && Math.abs(pk.x - r.x) < 0.38) {
            pk.collected = true;
            r.ammo = Math.min(24, r.ammo + 8);
            this.score += 50;
            this.spawnBurst(pk.z, pk.x, '#38bdf8', 8);
            callbacks.onPickup?.(r);
          }
        }
        // Enemy collision
        for (const en of this.level.enemies) {
          if (!en.alive) continue;
          if (Math.abs(en.z - r.z) < 210 && Math.abs(en.x - r.x) < 0.34) {
            en.alive = false;
            this.spawnBurst(en.z, en.x, '#f97316', 12);
            if (r.rollT > 0 || r.warpT > 0) {
              this.score += 100;
              callbacks.onDeflect?.(r);
            } else if (r.invulnT <= 0) {
              r.shield = Math.max(0, r.shield - 22);
              r.invulnT = 0.9;
              r.shakeT = 0.28;
              r.speed *= 0.72;
              callbacks.onHit?.(r);
            }
          }
        }
      }
    }

    // Trigger Leroy Chase waves relative to leading human!
    const leadHuman = this.getHumanRacers().reduce((a, b) => (a.z >= b.z ? a : b));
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
        callbacks.onLeroyAppear?.();
      }
    }

    if (leroy.active) {
      leroy.z = Math.min(this.level.totalLength - 400, leadHuman.z + 1750);
      leroy.x += (Math.sin(this.raceTime * 1.9) * 0.68 - leroy.x) * Math.min(1, dt * 4);
      leroy.fireCd -= dt;
      if (leroy.fireCd <= 0) {
        leroy.fireCd = Math.max(0.95, 1.85 - this.levelIdx * 0.16);
        this.enemyShots.push({
          z: leroy.z - 200,
          x: leroy.x,
          vz: Math.max(1800, leadHuman.speed - 2200),
          life: 2.2,
        });
        callbacks.onLeroyShoot?.();
      }
    }

    // Player lasers vs Enemies & Leroy
    for (let i = this.playerShots.length - 1; i >= 0; i--) {
      const sh = this.playerShots[i];
      sh.life -= dt;
      sh.z += sh.vz * dt;
      if (sh.life <= 0 || sh.z >= this.level.totalLength) {
        this.playerShots.splice(i, 1);
        continue;
      }
      let hit = false;
      for (const en of this.level.enemies) {
        if (!en.alive) continue;
        if (Math.abs(sh.z - en.z) < 280 && Math.abs(sh.x - en.x) < 0.36) {
          en.alive = false;
          this.score += 150;
          this.spawnBurst(en.z, en.x, '#fde047', 12);
          callbacks.onEnemyBoom?.();
          hit = true;
          break;
        }
      }
      if (!hit && leroy.active && Math.abs(sh.z - leroy.z) < 340 && Math.abs(sh.x - leroy.x) < 0.42) {
        leroy.hp -= 1;
        leroy.flashT = 0.22;
        this.spawnBurst(leroy.z, leroy.x, '#ef4444', 12);
        callbacks.onEnemyBoom?.();
        hit = true;
        if (leroy.hp <= 0) {
          leroy.active = false;
          leroy.waveIdx += 1;
          leroy.retreatedT = 2.0;
          this.score += 300;
          triggerWarp(leadHuman, 1.35, 1.44);
          callbacks.onLeroyRetreat?.();
        }
      }
      if (hit) this.playerShots.splice(i, 1);
    }

    // Leroy's enemy laser bolts vs Human Ships (Barrel Roll DEFLECTS them!)
    for (let i = this.enemyShots.length - 1; i >= 0; i--) {
      const es = this.enemyShots[i];
      es.life -= dt;
      es.z += es.vz * dt;
      if (es.life <= 0) { this.enemyShots.splice(i, 1); continue; }
      for (const r of this.getHumanRacers()) {
        if (r.finished) continue;
        if (Math.abs(es.z - r.z) < 220 && Math.abs(es.x - r.x) < 0.36) {
          if (r.rollT > 0) {
            // Barrel Roll deflection!
            this.score += 100;
            this.spawnBurst(r.z + 120, r.x, '#38bdf8', 10);
            callbacks.onDeflect?.(r);
          } else if (r.invulnT <= 0) {
            r.shield = Math.max(0, r.shield - 25);
            r.invulnT = 0.9;
            r.shakeT = 0.32;
            r.speed *= 0.72;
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
    if (this.getHumanRacers().every(h => h.finished)) {
      this.phase = 'finished';
      this.results = ranked.map((r, i) => ({
        id: r.id,
        isHuman: r.isHuman,
        playerIndex: r.playerIndex,
        place: i + 1,
        finishTime: r.finishTime || (this.raceTime + (this.level.finishDist - r.z) / Math.max(2500, r.speed)),
      }));
      callbacks.onRaceComplete?.(this.results);
    }
  }
}
