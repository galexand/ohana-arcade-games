// All 6 weapon projectile physics: Blaster, Bouncer, Freezer, RF Missiles, Toaster, Seeker.

import { TILES, TILE_SIZE } from '../data/levels.js';
import { getWeaponDef } from '../data/weapons.js';
import { getTileAt, isSolidTile } from './physics.js';

export class Projectile {
  constructor(x, y, vx, vy, weaponId, ownerPlayer, isEnemy = false) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.weaponId = weaponId;
    this.def = getWeaponDef(weaponId);
    this.owner = ownerPlayer;
    this.isEnemy = isEnemy;
    this.dmg = isEnemy ? 1 : this.def.dmg;
    this.life = weaponId === 'toaster' ? 0.55 : (weaponId === 'bouncer' ? 2.4 : 1.7);
    this.bounces = weaponId === 'bouncer' ? 4 : 0;
    this.r = weaponId === 'rf' || weaponId === 'seeker' ? 7 : 5;
    this.color = isEnemy ? '#fb7185' : this.def.color;
    this.alive = true;
    this.deflected = false;
    this.pierce = weaponId === 'toaster' && !isEnemy;
    this.isCryo = false;
    this.trail = [];
  }

  update(dt, world) {
    if (!this.alive) return;
    this.life -= dt;
    if (this.life <= 0) { this.alive = false; return; }

    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 6) this.trail.shift();

    // Weapon-specific steering/gravity
    if (this.weaponId === 'bouncer') {
      this.vy += 680 * dt;
    } else if (!this.isEnemy && this.weaponId === 'toaster') {
      this.vy += 240 * dt;
      this.r = Math.min(13, this.r + dt * 16);
    } else if (!this.isEnemy && this.weaponId === 'seeker') {
      // Smoothly home toward nearest living enemy or boss
      let best = null;
      let bestD = 520;
      const targets = [...world.enemies.filter(e => e.alive && e.frozenTimer <= 0)];
      if (world.boss && world.boss.alive) targets.push(world.boss);
      for (const tgt of targets) {
        const tx = tgt.x + tgt.w * 0.5;
        const ty = tgt.y + tgt.h * 0.5;
        const d = Math.hypot(tx - this.x, ty - this.y);
        if (d < bestD) { bestD = d; best = { tx, ty }; }
      }
      if (best) {
        const desiredAng = Math.atan2(best.ty - this.y, best.tx - this.x);
        const speed = this.def.speed;
        this.vx += (Math.cos(desiredAng) * speed - this.vx) * Math.min(1, dt * 7);
        this.vy += (Math.sin(desiredAng) * speed - this.vy) * Math.min(1, dt * 7);
      }
    }

    const nextX = this.x + this.vx * dt;
    const nextY = this.y + this.vy * dt;
    const ts = world.level.tileSize || TILE_SIZE;
    const col = Math.floor(nextX / ts);
    const row = Math.floor(nextY / ts);
    const tile = getTileAt(world.level, col, row);

    if (tile === TILES.CRATE && !this.isEnemy) {
      world.breakCrate(col, row, this.owner);
      if (this.weaponId === 'rf') this.explode(world);
      this.alive = false;
      return;
    }
    if (tile === TILES.SECRET && !this.isEnemy) {
      world.revealSecret(col, row);
    }

    if (isSolidTile(tile)) {
      if (this.bounces > 0) {
        const prevCol = Math.floor(this.x / ts);
        const prevRow = Math.floor(this.y / ts);
        const hitVert = prevRow !== row && isSolidTile(getTileAt(world.level, prevCol, row));
        const hitHoriz = prevCol !== col && isSolidTile(getTileAt(world.level, col, prevRow));
        if (hitHoriz && !hitVert) {
          this.vx = -this.vx;
        } else {
          this.vy = -Math.abs(this.vy) * 0.88;
        }
        this.bounces--;
        world.spawnParticles(this.x, this.y, this.color, 3);
        return;
      }
      if (this.weaponId === 'rf' && !this.isEnemy) this.explode(world);
      world.spawnParticles(this.x, this.y, this.color, 4);
      this.alive = false;
      return;
    }

    this.x = nextX;
    this.y = nextY;

    // Collisions
    if (this.isEnemy) {
      for (const p of world.players) {
        if (!p.alive) continue;
        const hb = p.getHurtbox ? p.getHurtbox() : p;
        if (this.x > hb.x && this.x < hb.x + hb.w && this.y > hb.y && this.y < hb.y + hb.h) {
          if (this.isCryo && p.shield !== 'water') {
            p.frozenTimer = Math.max(p.frozenTimer, 1.0);
            world.addPopup(p.x, p.y - 8, '❄️', '#7dd3fc');
          }
          world.damagePlayer(p, 1);
          this.alive = false;
          return;
        }
      }
      return;
    }

    // 2P Gem Rush PvP hit (freeze or knockback drops 3 gems!)
    if (world.level.isRushArena) {
      for (const p of world.players) {
        if (!p.alive || p === this.owner) continue;
        if (this.x > p.x && this.x < p.x + p.w && this.y > p.y && this.y < p.y + p.h) {
          world.rushHitPlayer(this.owner, p, this.weaponId === 'freezer');
          this.alive = false;
          return;
        }
      }
    }

    // Enemy hits
    for (const e of world.enemies) {
      if (!e.alive || this.deflected) continue;
      if (this.x > e.x - 4 && this.x < e.x + e.w + 4 && this.y > e.y - 4 && this.y < e.y + e.h + 4) {
        if (this.weaponId === 'freezer') {
          e.frozenTimer = 4.5;
          world.spawnParticles(e.x + e.w * 0.5, e.y + e.h * 0.5, '#7dd3fc', 10);
          world.addPopup(e.x, e.y - 8, '❄️', '#7dd3fc');
          this.alive = false;
          return;
        }
        // Toaster melts frozen enemies instantly!
        if (this.weaponId === 'toaster' && e.frozenTimer > 0) {
          e.frozenTimer = 0;
          world.damageEnemy(e, this.dmg * 2, this.owner);
          continue;
        }
        // Helmet turtle blocks front blaster shots cleanly without self-hit next frame!
        const fromFront = Math.sign(this.vx) === -Math.sign(e.dir || 1);
        if (e.type === 'helmetTurtle' && fromFront && this.weaponId === 'blaster' && e.frozenTimer <= 0) {
          this.vx = -this.vx;
          this.vy = -120;
          this.deflected = true;
          this.x = this.vx < 0 ? e.x - 8 : e.x + e.w + 8;
          world.spawnParticles(this.x, this.y, '#e2e8f0', 4);
          return;
        }
        if (this.weaponId === 'rf') {
          this.explode(world);
          this.alive = false;
          return;
        }
        world.damageEnemy(e, this.dmg, this.owner);
        if (!this.pierce) {
          this.alive = false;
          return;
        }
      }
    }

    // Boss hit
    if (world.boss && world.boss.alive) {
      const b = world.boss;
      if (this.x > b.x && this.x < b.x + b.w && this.y > b.y && this.y < b.y + b.h) {
        if (this.weaponId === 'freezer') {
          b.slowTimer = 3.0;
        }
        if (this.weaponId === 'rf') this.explode(world);
        else world.damageBoss(this.dmg, this.owner);
        this.alive = false;
      }
    }
  }

  explode(world) {
    const radius = 68;
    world.spawnParticles(this.x, this.y, '#fb923c', 16);
    for (const e of world.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x + e.w * 0.5 - this.x, e.y + e.h * 0.5 - this.y) <= radius) {
        world.damageEnemy(e, this.dmg, this.owner);
      }
    }
    if (world.boss && world.boss.alive) {
      const b = world.boss;
      if (Math.hypot(b.x + b.w * 0.5 - this.x, b.y + b.h * 0.5 - this.y) <= radius + 36) {
        world.damageBoss(this.dmg, this.owner);
      }
    }
  }
}
