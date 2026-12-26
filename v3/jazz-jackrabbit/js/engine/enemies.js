// 8 enemy archetypes (all freezable into climbable ice blocks!) + 6 themed bosses
// including the 3-phase Devan Shell Mecha finale.

import { TILE_SIZE, TILES } from '../data/levels.js';
import { resolveEntityPhysics, getTileAt, isSolidTile, isOneWayTile } from './physics.js';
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
    this.hitFlashTimer = 0;
  }

  update(dt, world) {
    if (!this.alive) return;
    this.t += dt;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);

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

    // Ground patrollers (fix right-wall turnaround + ONEWAY ledge edge turnaround!)
    const speed = this.type === 'lizard' ? 120 : (this.type === 'frostKnight' ? 95 : 75);
    this.vx = this.dir * speed;
    this.vy += 1200 * dt;
    if (this.vy > 700) this.vy = 700;
    const oldX = this.x;
    resolveEntityPhysics(this, world, dt, { isPlayer: false, bounceOnWall: true });
    if (this.x < this.patrolLeft) this.dir = 1;
    else if (this.x > this.patrolRight) this.dir = -1;
    else if (Math.abs(this.x - oldX) < 0.05) this.dir = -this.dir;

    // Turn around at ledges so deck patrollers don't walk off ONEWAY platforms
    if (this.isGrounded) {
      const aheadX = this.dir > 0 ? this.x + this.w + 4 : this.x - 4;
      const aheadCol = Math.floor(aheadX / TILE_SIZE);
      const footRow = Math.floor((this.y + this.h + 4) / TILE_SIZE);
      const belowTile = getTileAt(world.level, aheadCol, footRow);
      if (!isSolidTile(belowTile) && !isOneWayTile(belowTile)) {
        this.dir = -this.dir;
      }
    }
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
    this.hitFlashTimer = 0;
    this.windupTimer = 0;
    this.chargeTimer = 0;
    this.vx = -120;
    this.vy = 0;
    this.dir = -1;
    this.phase = 1;
    this.attackTimer = 1.6;
    this.attackCount = 0;
    this.t = 0;
    this.baseY = def.y;
    this.groundY = def.y;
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
    if (!this.alive || !this.activated) return;

    this.t += dt;
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.windupTimer > 0) this.windupTimer = Math.max(0, this.windupTimer - dt);
    const speedMult = this.slowTimer > 0 ? 0.55 : 1.0;

    this.phase = this.getPhase();
    const target = world.players.find(p => p.alive) || { x: this.arenaLeft + 80, y: this.y };
    this.dir = target.x < this.x ? -1 : 1;

    // Horizontal motion (with Shell Charge burst for roboTurtle / frostBoss!)
    if (this.chargeTimer > 0) {
      this.chargeTimer = Math.max(0, this.chargeTimer - dt);
      const chargeSpd = 340 * speedMult;
      this.x += (Math.sign(this.vx) || this.dir) * chargeSpd * dt;
    } else {
      const moveSpd = (120 + this.phase * 48) * speedMult;
      this.x += (this.vx === 0 ? this.dir : Math.sign(this.vx)) * moveSpd * dt;
    }
    if (this.x < this.arenaLeft + 24) { this.x = this.arenaLeft + 24; this.vx = Math.abs(this.vx) || 120; }
    if (this.x + this.w > this.arenaRight - 24) { this.x = this.arenaRight - 24 - this.w; this.vx = -(Math.abs(this.vx) || 120); }

    // Vertical positioning by boss type (grounded bosses stay in player's firing line!)
    if (this.type === 'crystalSpider' || (this.type === 'devanMecha' && this.phase === 2)) {
      this.y = this.baseY - 58 + Math.sin(this.t * 2.8) * 48;
    } else if (this.type === 'tikiGolem' && (this.vy !== 0 || this.y < this.groundY)) {
      this.vy += 1200 * dt;
      this.y += this.vy * dt;
      if (this.y >= this.groundY) {
        this.y = this.groundY;
        this.vy = 0;
        world.screenShake = Math.max(world.screenShake || 0, 10);
        const cx = this.x + this.w * 0.5;
        const fy = this.y + this.h - 14;
        world.projectiles.push(new Projectile(cx - 20, fy, -340, 0, 'blaster', null, true));
        world.projectiles.push(new Projectile(cx + 20, fy, 340, 0, 'blaster', null, true));
      }
    } else {
      this.y = this.groundY;
    }

    // Distinct attack patterns for all 6 bosses!
    this.attackTimer -= dt * speedMult;
    if (this.attackTimer <= 0.35 && this.attackTimer > 0 && this.windupTimer <= 0) {
      this.windupTimer = 0.35;
    }
    if (this.attackTimer <= 0) {
      this.attackCount++;
      this.attackTimer = this.type === 'devanMecha'
        ? Math.max(0.8, 1.75 - this.phase * 0.3)
        : 1.65;

      const cx = this.x + this.w * 0.5;
      const cy = this.y + this.h - 26; // Chest/player firing height!

      if (this.type === 'roboTurtle') {
        if (this.attackCount % 2 === 0) {
          this.vx = this.dir * 340;
          this.chargeTimer = 0.85;
        } else {
          world.projectiles.push(new Projectile(cx, cy, this.dir * 330, 0, 'blaster', null, true));
        }
      } else if (this.type === 'crystalSpider') {
        for (const vxOff of [-120, 0, 120]) {
          world.projectiles.push(new Projectile(cx, cy, vxOff + this.dir * 120, 220, 'blaster', null, true));
        }
      } else if (this.type === 'cyberSentinel') {
        const orb = new Projectile(cx, cy - 12, this.dir * 320, -160, 'bouncer', null, true);
        orb.bounces = 4;
        orb.color = '#fb7185';
        world.projectiles.push(orb);
      } else if (this.type === 'tikiGolem') {
        if (this.y >= this.groundY) {
          this.vy = -560; // Ground Pound leap!
        }
      } else if (this.type === 'frostBoss') {
        if (this.attackCount % 2 === 0) {
          this.vx = this.dir * 320;
          this.chargeTimer = 0.7;
        } else {
          const ice = new Projectile(cx, cy, this.dir * 360, 0, 'freezer', null, true);
          ice.color = '#7dd3fc';
          ice.isCryo = true;
          world.projectiles.push(ice);
        }
      } else if (this.type === 'devanMecha') {
        if (this.phase === 1) {
          world.projectiles.push(new Projectile(cx, cy, this.dir * 370, 0, 'blaster', null, true));
          world.projectiles.push(new Projectile(cx, cy - 22, this.dir * 350, 0, 'blaster', null, true));
        } else if (this.phase === 2) {
          const pod = new Projectile(cx, this.y + this.h * 0.5, this.dir * 300, -40, 'seeker', null, true);
          pod.color = '#fb7185';
          world.projectiles.push(pod);
        } else {
          for (const vy of [-130, 0, 130]) {
            world.projectiles.push(new Projectile(cx, cy, this.dir * 400, vy, 'blaster', null, true));
          }
        }
      }
    }
  }
}
