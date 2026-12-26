// Player state machine: coyote time, jump buffer, variable jump, Turbo Sprint,
// Butt-Stomp, Jazz/Spaz/Lori signature moves, Sugar Rush, 3 Shields & 6 weapons.

import { getCharacter } from '../data/characters.js';
import { WEAPONS, getWeaponDef } from '../data/weapons.js';
import { resolveEntityPhysics } from './physics.js';
import { Projectile } from './projectiles.js';
import { audio } from '../audio.js';

export class Player {
  constructor(id, charId, x, y) {
    this.id = id;
    this.charId = charId;
    this.char = getCharacter(charId);
    this.x = x;
    this.y = y;
    this.w = 32;
    this.h = 44;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.isGrounded = false;
    this.isDucking = false;
    this.isStomping = false;
    this.stompFreeze = 0;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.prevJumpHeld = false;
    this.doubleJumpReady = true;
    this.runTime = 0;
    this.turboTimer = 0;
    this.afterimages = [];
    this.hp = 4;
    this.maxHp = 4;
    this.score = 0;
    this.gems = 0;
    this.sugarMeter = 0;
    this.sugarTimer = 0;
    this.shield = null; // null | 'plasma' | 'fire' | 'water'
    this.shieldHp = 0;
    this.dropHoldTimer = 0;
    this.dropTimer = 0;
    this.rapidTimer = 0;
    this.invulnTimer = 0;
    this.frozenTimer = 0;
    this.alive = true;
    this.fireCooldown = 0;
    this.animTime = 0;
    this.onIce = false;
    this.conveyorVx = 0;
    this.specialTimer = 0;

    // Weapons
    this.unlocked = new Set(['blaster']);
    this.ammo = { blaster: Infinity, bouncer: 0, freezer: 0, rf: 0, toaster: 0, seeker: 0 };
    this.weaponId = 'blaster';
  }

  getHurtbox() {
    const shrink = this.isDucking ? 16 : 0;
    return { x: this.x, y: this.y + shrink, w: this.w, h: this.h - shrink };
  }

  giveShield(type = 'plasma') {
    this.shield = type;
    this.shieldHp = 2;
  }

  giveWeapon(weaponId) {
    const def = getWeaponDef(weaponId);
    this.unlocked.add(def.id);
    if (!def.infinite) this.ammo[def.id] = Math.min(99, (this.ammo[def.id] || 0) + def.pickupAmmo);
    this.weaponId = def.id;
  }

  selectWeaponBySlot(slot) {
    const def = WEAPONS.find(w => w.slot === slot);
    if (!def) return false;
    if (!this.unlocked.has(def.id)) return false;
    if (!def.infinite && (this.ammo[def.id] || 0) <= 0) return false;
    this.weaponId = def.id;
    return true;
  }

  cycleWeapon() {
    const avail = WEAPONS.filter(w => this.unlocked.has(w.id) && (w.infinite || (this.ammo[w.id] || 0) > 0));
    if (avail.length <= 1) return;
    const idx = avail.findIndex(w => w.id === this.weaponId);
    this.weaponId = avail[(idx + 1) % avail.length].id;
  }

  addSugar(amount) {
    if (this.sugarTimer > 0) return false;
    this.sugarMeter = Math.min(100, this.sugarMeter + amount);
    if (this.sugarMeter >= 100) {
      this.sugarMeter = 0;
      this.sugarTimer = 8.0;
      audio.sugarRush();
      return true;
    }
    return false;
  }

  update(dt, input, world) {
    if (!this.alive) return;

    this.animTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.sugarTimer > 0) this.sugarTimer = Math.max(0, this.sugarTimer - dt);
    if (this.rapidTimer > 0) this.rapidTimer = Math.max(0, this.rapidTimer - dt);
    if (this.turboTimer > 0) this.turboTimer = Math.max(0, this.turboTimer - dt);
    if (this.specialTimer > 0) this.specialTimer = Math.max(0, this.specialTimer - dt);
    if (this.frozenTimer > 0) {
      this.frozenTimer = Math.max(0, this.frozenTimer - dt);
      this.vx *= 0.85;
      return;
    }

    // Stomp hitstop pause
    if (this.stompFreeze > 0) {
      this.stompFreeze -= dt;
      return;
    }

    const left = Boolean(input.left);
    const right = Boolean(input.right);
    const jumpHeld = Boolean(input.jump);
    const jumpPressed = jumpHeld && !this.prevJumpHeld;
    const down = Boolean(input.down);
    const fire = Boolean(input.fire);

    if (jumpPressed) this.jumpBuffer = 0.12;
    else if (this.jumpBuffer > 0) this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (this.isGrounded) {
      this.coyoteTimer = 0.11;
      this.doubleJumpReady = true;
      this.isStomping = false;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Horizontal movement with Turbo Sprint
    const accel = this.onIce ? 520 : 2100;
    const isTurbo = this.runTime > 0.72 || this.sugarTimer > 0 || this.turboTimer > 0;
    const maxSpeed = (isTurbo ? this.char.turboSpeed : this.char.speed) * (this.sugarTimer > 0 ? 1.15 : 1.0);

    if (left) {
      this.vx -= accel * dt;
      this.facing = -1;
      if (this.isGrounded) this.runTime += dt;
    } else if (right) {
      this.vx += accel * dt;
      this.facing = 1;
      if (this.isGrounded) this.runTime += dt;
    } else {
      const drag = this.onIce ? 0.96 : 0.78;
      this.vx *= drag;
      if (Math.abs(this.vx) < 12) this.vx = 0;
      this.runTime = 0;
    }

    if (this.specialTimer <= 0) {
      const cap = this.isDucking ? maxSpeed * 0.42 : maxSpeed;
      this.vx = Math.max(-cap, Math.min(cap, this.vx));
    }
    this.vx += this.conveyorVx;
    this.isDucking = down && this.isGrounded;

    // One-way drop-through when holding Down (without Jump) for >= 0.08s
    if (this.dropTimer > 0) this.dropTimer = Math.max(0, this.dropTimer - dt);
    if (down && this.isGrounded && !jumpHeld) {
      this.dropHoldTimer += dt;
      if (this.dropHoldTimer >= 0.08) {
        this.dropTimer = 0.16;
        this.isGrounded = false;
        this.vy = Math.max(this.vy, 95);
        this.dropHoldTimer = 0;
      }
    } else {
      this.dropHoldTimer = 0;
    }

    // Grounded Jump or Signature Ground Special (Down + Jump)
    if (this.jumpBuffer > 0 && this.coyoteTimer > 0) {
      if (down) {
        this.performGroundSpecial(world);
      } else {
        this.vy = this.char.jumpVy;
        this.isGrounded = false;
        this.coyoteTimer = 0;
        this.jumpBuffer = 0;
        audio.jump();
        world.spawnParticles(this.x + this.w * 0.5, this.y + this.h, '#ffffff', 5);
      }
    } else if (jumpPressed && !this.isGrounded && this.char.airSpecial === 'doubleJump' && this.doubleJumpReady) {
      // Spaz Double Jump!
      this.vy = this.char.jumpVy * 0.92;
      this.doubleJumpReady = false;
      this.jumpBuffer = 0;
      this.isStomping = false;
      audio.doubleJump();
      world.spawnParticles(this.x + this.w * 0.5, this.y + this.h, '#fca5a5', 7);
    }

    // Variable jump height cut
    if (!jumpHeld && this.prevJumpHeld && this.vy < -260) {
      this.vy *= 0.55;
    }

    // Butt-Stomp (Down while airborne)
    if (down && !this.isGrounded && !this.isStomping && this.vy > -180 && this.specialTimer <= 0) {
      this.isStomping = true;
      this.stompFreeze = 0.06;
      this.vx *= 0.25;
      this.vy = 920;
      audio.stomp();
    }

    // Gravity (lighter for Lori; Jazz Helicopter-Ear glide when holding jump mid-air!)
    let grav = this.char.id === 'lori' ? 1240 : 1380;
    this.vy += grav * dt;
    if (this.char.airSpecial === 'helicopter' && jumpHeld && this.vy > 125 && !this.isStomping) {
      this.vy = 125;
    }
    if (this.vy > 960) this.vy = 960;

    // Physics resolution
    const dropThrough = this.dropTimer > 0;
    resolveEntityPhysics(this, world, dt, { isPlayer: true, dropThrough });

    // Remove temporary conveyor offset so player doesn't permanently keep conveyor vx
    this.vx -= this.conveyorVx;

    // Afterimage trail during Turbo / Sugar Rush / Special
    if ((isTurbo && Math.abs(this.vx) > 380) || this.sugarTimer > 0 || this.specialTimer > 0) {
      if (this.afterimages.length === 0 || Math.hypot(this.x - this.afterimages[0].x, this.y - this.afterimages[0].y) > 12) {
        this.afterimages.unshift({ x: this.x, y: this.y, life: 0.2 });
        if (this.afterimages.length > 5) this.afterimages.pop();
      }
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    // Firing
    if (fire && this.fireCooldown <= 0) {
      this.shoot(world);
    }

    // Fall into pit
    if (this.y > world.level.rows * world.level.tileSize + 80) {
      world.respawnPlayer(this);
    }

    this.prevJumpHeld = jumpHeld;
  }

  performGroundSpecial(world) {
    this.jumpBuffer = 0;
    this.coyoteTimer = 0;
    this.isGrounded = false;
    this.specialTimer = 0.28;

    if (this.char.groundSpecial === 'uppercut') {
      // Jazz Uppercut!
      this.vy = -800;
      this.vx *= 0.35;
      audio.doubleJump();
      world.spawnParticles(this.x + this.w * 0.5, this.y, '#86efac', 10);
    } else if (this.char.groundSpecial === 'karateKick') {
      // Spaz Karate Dash!
      this.vy = -120;
      this.vx = this.facing * 640;
      audio.missile();
      world.spawnParticles(this.x, this.y + 20, '#22d3ee', 10);
    } else {
      // Lori Spin-Kick!
      this.vy = -720;
      this.vx = this.facing * 240;
      audio.doubleJump();
      world.spawnParticles(this.x + this.w * 0.5, this.y + 20, '#fde047', 10);
    }
  }

  shoot(world) {
    let def = getWeaponDef(this.weaponId);
    if (!def.infinite && (this.ammo[def.id] || 0) <= 0) {
      this.weaponId = 'blaster';
      def = getWeaponDef('blaster');
    }
    if (!def.infinite) this.ammo[def.id] -= 1;

    const cdMult = this.rapidTimer > 0 ? 0.55 : 1.0;
    this.fireCooldown = def.cooldown * cdMult;

    const mx = this.x + (this.facing === 1 ? this.w + 4 : -8);
    const my = this.y + (this.isDucking ? 26 : 18);
    const spd = def.speed * this.facing;

    if (def.id === 'rf') {
      world.projectiles.push(new Projectile(mx, my - 4, spd, -95, 'rf', this));
      world.projectiles.push(new Projectile(mx, my + 4, spd, 95, 'rf', this));
      audio.missile();
    } else if (def.id === 'bouncer') {
      world.projectiles.push(new Projectile(mx, my, spd, -160, 'bouncer', this));
      audio.bouncer();
    } else if (def.id === 'freezer') {
      world.projectiles.push(new Projectile(mx, my, spd, 0, 'freezer', this));
      audio.freezer();
    } else if (def.id === 'toaster') {
      world.projectiles.push(new Projectile(mx, my, spd, -90, 'toaster', this));
      audio.toaster();
    } else if (def.id === 'seeker') {
      world.projectiles.push(new Projectile(mx, my, spd, 0, 'seeker', this));
      audio.seeker();
    } else {
      const bp = new Projectile(mx, my, spd, 0, 'blaster', this);
      if (this.shield === 'plasma') {
        bp.dmg = bp.dmg * 1.25;
        bp.r = 7;
        bp.color = '#67e8f9';
      }
      world.projectiles.push(bp);
      audio.blaster();
    }

    if (!def.infinite && this.ammo[def.id] <= 0) {
      this.weaponId = 'blaster';
    }
  }
}
