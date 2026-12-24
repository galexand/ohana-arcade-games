// 8 enemy archetypes (all freezable into climbable ice blocks!) + 6 themed bosses
// including the 3-phase Devan Shell Mecha finale.

import { TILE_SIZE } from '../data/levels.js';
import { resolveEntityPhysics } from './physics.js';
import { Projectile } from './projectiles.js';

export class Enemy {
  constructor(type, col, row) {
    this.type = type;
    this.x = col * TILE_SIZE;
    this.y = row * TILE_SIZE;
    this.w = type === 'turret' ? 36 : 38;
    this.h = type === 'bee' || type === 'bat' || type === 'drone' ? 30 : 38;
    this.vx = 0;
    this.vy = 0;
    this.dir = -1;
    this.hp = type === 'helmetTurtle' || type === 'frostKnight' ? 3 : (type === 'lizard' || type === 'turret' ? 2 : 1);
    this.maxHp = this.hp;
    this.alive = true;
    this.frozenTimer = 0;
    this.isBoss = false;
    this.baseY = this.y;
    this.t = Math.random() * 6;
    this.fireTimer = 1.4 + Math.random();
    this.patrolLeft = this.x - TILE_SIZE * 2.5;
    this.patrolRight = this.x + TILE_SIZE * 2.5;
  }

  update(dt, world) {
    if (!this.alive) return;
    this.t += dt;

    if (this.frozenTimer > 0) {
      this.frozenTimer = Math.max(0, this.frozenTimer - dt);
      this.vx = 0;
      return;
    }

    const flyer = this.type === 'bee' || this.type === 'bat' || this.type === 'drone';
    if (flyer) {
      this.x += this.dir * 85 * dt;
      this.y = this.baseY + Math.sin(this.t * 3.5) * 28;
      if (this.x < this.patrolLeft) this.dir = 1;
      if (this.x > this.patrolRight) this.dir = -1;
      if (this.type === 'drone') {
        this.fireTimer -= dt;
        if (this.fireTimer <= 0 && world.nearestPlayerDist(this.x, this.y) < 420) {
          this.fireTimer = 2.4;
          world.projectiles.push(new Projectile(this.x + this.w * 0.5, this.y + this.h, 0, 260, 'blaster', null, true));
        }
      }
      return;
    }

    if (this.type === 'turret') {
      this.fireTimer -= dt;
      if (this.fireTimer <= 0 && world.nearestPlayerDist(this.x, this.y) < 460) {
        this.fireTimer = 2.0;
        const p = world.players.find(pl => pl.alive);
        if (p) {
          const d = Math.sign(p.x - this.x) || -1;
          this.dir = d;
          world.projectiles.push(new Projectile(this.x + this.w * 0.5, this.y + 14, d * 320, 0, 'blaster', null, true));
        }
      }
      return;
    }

    // Ground patrollers
    const speed = this.type === 'lizard' ? 120 : (this.type === 'frostKnight' ? 95 : 75);
    this.vx = this.dir * speed;
    this.vy += 1200 * dt;
    if (this.vy > 700) this.vy = 700;
    const oldX = this.x;
    resolveEntityPhysics(this, world, dt, { isPlayer: false, bounceOnWall: true });
    if (this.x < this.patrolLeft || Math.abs(this.x - oldX) < 0.05) this.dir = 1;
    if (this.x > this.patrolRight) this.dir = -1;
  }
}

export class Boss {
  constructor(def) {
    this.type = def.type;
    this.x = def.x;
    this.y = def.y;
    this.w = def.type === 'devanMecha' ? 92 : 76;
    this.h = def.type === 'devanMecha' ? 96 : 78;
    this.hp = def.hp;
    this.maxHp = def.hp;
    this.arenaLeft = def.arenaLeft;
    this.arenaRight = def.arenaRight;
    this.alive = true;
    this.isBoss = true;
    this.frozenTimer = 0;
    this.slowTimer = 0;
    this.vx = -120;
    this.vy = 0;
    this.dir = -1;
    this.phase = 1;
    this.attackTimer = 1.6;
    this.t = 0;
    this.baseY = def.y;
    this.activated = false;
  }

  getPhase() {
    if (this.type !== 'devanMecha') return 1;
    const pct = this.hp / this.maxHp;
    if (pct <= 0.33) return 3;
    if (pct <= 0.66) return 2;
    return 1;
  }

  update(dt, world) {
    if (!this.alive) return;
    if (!this.activated) return;

    this.t += dt;
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    const speedMult = this.slowTimer > 0 ? 0.55 : 1.0;

    this.phase = this.getPhase();
    const target = world.players.find(p => p.alive) || { x: this.arenaLeft + 80, y: this.y };
    this.dir = target.x < this.x ? -1 : 1;

    // Movement pattern by phase/type
    const moveSpd = (120 + this.phase * 48) * speedMult;
    this.x += this.vx === 0 ? this.dir * moveSpd * dt : Math.sign(this.vx) * moveSpd * dt;
    if (this.x < this.arenaLeft + 24) { this.x = this.arenaLeft + 24; this.vx = moveSpd; }
    if (this.x + this.w > this.arenaRight - 24) { this.x = this.arenaRight - 24 - this.w; this.vx = -moveSpd; }

    if (this.type === 'crystalSpider' || (this.type === 'devanMecha' && this.phase === 2)) {
      this.y = this.baseY - 58 + Math.sin(this.t * 2.8) * 52;
    } else {
      this.y = this.baseY + Math.abs(Math.sin(this.t * (2.2 + this.phase * 0.5))) * -24;
    }

    // Attacks
    this.attackTimer -= dt * speedMult;
    if (this.attackTimer <= 0) {
      this.attackTimer = this.type === 'devanMecha'
        ? Math.max(0.75, 1.8 - this.phase * 0.35)
        : 1.75;

      const cx = this.x + this.w * 0.5;
      const cy = this.y + this.h * 0.48;
      if (this.type === 'devanMecha' && this.phase === 3) {
        // Triple plasma fan!
        for (const vy of [-130, 0, 130]) {
          world.projectiles.push(new Projectile(cx, cy, this.dir * 380, vy, 'blaster', null, true));
        }
      } else if (this.type === 'crystalSpider' || this.type === 'cyberSentinel') {
        world.projectiles.push(new Projectile(cx, cy, this.dir * 340, -100, 'blaster', null, true));
        world.projectiles.push(new Projectile(cx, cy, this.dir * 340, 80, 'blaster', null, true));
      } else {
        world.projectiles.push(new Projectile(cx, cy, this.dir * 340, 0, 'blaster', null, true));
      }
    }
  }
}
