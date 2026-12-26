// GameWorld simulation coordinator: pickups, crates, secret walls, checkpoints,
// boss arena lock, particles, floating popups, 2P camera & Gem Rush 60s mode.

import { TILES, TILE_SIZE } from '../data/levels.js';
import { Player } from './player.js';
import { Enemy, Boss } from './enemies.js';
import { audio } from '../audio.js';

export class GameWorld {
  constructor(level, { mode = '1p', p1Char = 'jazz', p2Char = 'spaz' } = {}) {
    this.level = level;
    this.mode = mode; // '1p' | '2p' | 'rush'
    this.players = [new Player(1, p1Char, level.spawn.x, level.spawn.y)];
    if (mode === '2p' || mode === 'rush') {
      const sp2 = level.spawnP2 || { x: level.spawn.x + 42, y: level.spawn.y };
      this.players.push(new Player(2, p2Char, sp2.x, sp2.y));
    }

    this.enemies = level.enemySpawns.map(s => new Enemy(s.type, s.c, s.r));
    this.boss = level.bossSpawn ? new Boss(level.bossSpawn) : null;
    this.bossLockLeft = null;
    this.bossLockRight = null;
    this.pickups = level.pickups.map(p => ({ ...p, alive: true }));
    this.movingPlatforms = level.movingPlatforms.map(mp => ({ ...mp, vx: mp.speed * mp.dir }));
    this.projectiles = [];
    this.particles = [];
    this.popups = [];
    this.elapsed = 0;
    this.rushTimer = level.isRushArena ? 60.0 : 0;
    this.rushRespawnTimer = 0;
    this.checkpoint = { ...level.checkpoint };
    this.activatedCheckpoints = new Set();
    this.status = 'playing'; // 'playing' | 'worldClear' | 'gameOver' | 'rushOver'
    this.events = [];
    this.screenShake = 0;
    this.sepTimer = 0;
  }

  warpPartnerToLeader(lead, follower) {
    follower.x = lead.x - lead.facing * 36;
    follower.y = lead.y;
    follower.vx = 0;
    follower.vy = 0;
    this.spawnParticles(follower.x + 16, follower.y + 22, '#38bdf8', 12);
    this.addPopup(follower.x, follower.y - 10, 'WARP!', '#38bdf8');
  }

  revivePartner(nearPlayer) {
    const dead = this.players.find(p => !p.alive && p !== nearPlayer);
    if (!dead) return false;
    dead.alive = true;
    dead.hp = 2;
    dead.invulnTimer = 2.0;
    dead.x = nearPlayer.x - nearPlayer.facing * 32;
    dead.y = nearPlayer.y;
    dead.vx = 0;
    dead.vy = 0;
    this.spawnParticles(dead.x + 16, dead.y + 22, '#4ade80', 14);
    this.addPopup(dead.x, dead.y - 12, 'REVIVED!', '#4ade80');
    return true;
  }

  step(dt, inputs = [{}, {}]) {
    if (this.status !== 'playing') return;
    this.elapsed += dt;
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 18);

    // Moving platforms
    for (const mp of this.movingPlatforms) {
      mp.x += mp.dir * mp.speed * dt;
      if (mp.x <= mp.startX) { mp.x = mp.startX; mp.dir = 1; }
      if (mp.x >= mp.endX) { mp.x = mp.endX; mp.dir = -1; }
      mp.vx = mp.dir * mp.speed;
    }

    // Players
    this.players.forEach((p, i) => p.update(dt, inputs[i] || {}, this));

    // Boss activation when player approaches arena
    if (this.boss && this.boss.alive && !this.boss.activated) {
      const enter = this.players.find(p => p.alive && p.x >= this.boss.arenaLeft + 80);
      if (enter) {
        this.boss.activated = true;
        this.bossLockLeft = this.boss.arenaLeft;
        this.bossLockRight = this.boss.arenaRight;
        // Warp trailing co-op partner cleanly inside the boss arena!
        for (const other of this.players) {
          if (other !== enter && other.alive && other.x < this.bossLockLeft + 16) {
            this.warpPartnerToLeader(enter, other);
          }
        }
        this.events.push({ type: 'bossIncoming' });
      }
    }

    // 2P Co-Op Partner Warp if separated too far so neither scrolls off-screen
    if (this.mode === '2p' && !this.level.isRushArena) {
      const alive = this.players.filter(p => p.alive);
      if (alive.length === 2) {
        const dx = Math.abs(alive[0].x - alive[1].x);
        const dy = Math.abs(alive[0].y - alive[1].y);
        if (dx > 950 || dy > 520) {
          this.sepTimer += dt;
          if (this.sepTimer >= 1.2) {
            this.sepTimer = 0;
            const lead = alive[0].x >= alive[1].x ? alive[0] : alive[1];
            const trail = lead === alive[0] ? alive[1] : alive[0];
            this.warpPartnerToLeader(lead, trail);
          }
        } else {
          this.sepTimer = 0;
        }
      }
    }

    // Enemies & Boss
    for (const e of this.enemies) e.update(dt, this);
    if (this.boss) this.boss.update(dt, this);

    // Projectiles
    for (const pr of this.projectiles) pr.update(dt, this);
    this.projectiles = this.projectiles.filter(pr => pr.alive);

    // Pickups & Player-Enemy / Player-Boss contacts
    for (const p of this.players) {
      if (!p.alive) continue;

      for (const pk of this.pickups) {
        if (!pk.alive) continue;
        if (Math.hypot(p.x + p.w * 0.5 - (pk.x + 12), p.y + p.h * 0.5 - (pk.y + 12)) < 32) {
          this.collectPickup(p, pk);
        }
      }

      for (const e of this.enemies) {
        if (!e.alive) continue;
        const hb = p.getHurtbox ? p.getHurtbox() : p;
        if (hb.x + hb.w > e.x + 4 && hb.x < e.x + e.w - 4 && hb.y + hb.h > e.y + 4 && hb.y < e.y + e.h - 4) {
          if (p.sugarTimer > 0 || p.specialTimer > 0) {
            if (e.frozenTimer > 0) {
              this.damageEnemy(e, 99, p);
              p.score += 150;
              this.spawnParticles(e.x + e.w * 0.5, e.y + e.h * 0.5, '#7dd3fc', 16);
              this.addPopup(e.x, e.y - 12, 'SHATTER +150!', '#7dd3fc');
            } else {
              this.damageEnemy(e, 10, p);
            }
          } else if (e.frozenTimer > 0) {
            if (p.isStomping) {
              this.damageEnemy(e, 99, p);
              p.vy = -540;
              p.isStomping = false;
              p.score += 150;
              this.spawnParticles(e.x + e.w * 0.5, e.y + e.h * 0.5, '#7dd3fc', 16);
              this.addPopup(e.x, e.y - 12, 'SHATTER +150!', '#7dd3fc');
              audio.stomp();
            }
            continue; // climbable ice block when walking/landing gently!
          } else if (p.isStomping || (p.vy > 80 && p.y + p.h - 14 < e.y + e.h * 0.5)) {
            this.damageEnemy(e, p.isStomping ? 3 : 2, p);
            p.vy = p.shield === 'water' ? -640 : -540;
            p.isStomping = false;
            audio.stomp();
          } else if (p.shield === 'fire') {
            p.shieldHp = (p.shieldHp || 1) - 1;
            if (p.shieldHp <= 0) { p.shield = null; p.shieldHp = 0; }
            p.invulnTimer = 1.1;
            this.damageEnemy(e, 4, p);
            this.addPopup(p.x, p.y - 8, '🔥', '#fb923c');
          } else {
            this.damagePlayer(p, 1);
          }
        }
      }

      if (this.boss && this.boss.alive) {
        const b = this.boss;
        if (p.x + p.w > b.x + 6 && p.x < b.x + b.w - 6 && p.y + p.h > b.y + 6 && p.y < b.y + b.h - 6) {
          if (p.isStomping || (p.vy > 80 && p.y + p.h - 16 < b.y + 24)) {
            this.damageBoss(2, p);
            p.vy = -580;
            p.isStomping = false;
          } else if (p.sugarTimer <= 0) {
            this.damagePlayer(p, 1);
          }
        }
      }
    }

    // Particles & floating popups
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 420 * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 44 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }

    // 2P Gem Rush timer & respawn pickups
    if (this.level.isRushArena) {
      this.rushTimer -= dt;
      this.rushRespawnTimer += dt;
      if (this.rushRespawnTimer > 4.2 && this.pickups.filter(pk => pk.alive).length < 6) {
        this.rushRespawnTimer = 0;
        const n = this.level.rushNodes[Math.floor(Math.random() * this.level.rushNodes.length)];
        this.pickups.push({
          kind: Math.random() < 0.25 ? 'weapon' : 'gem',
          weaponId: Math.random() < 0.5 ? 'freezer' : 'bouncer',
          color: Math.random() < 0.5 ? 'gold' : 'cyan',
          x: n.c * TILE_SIZE + 10,
          y: n.r * TILE_SIZE + 8,
          alive: true,
        });
      }
      if (this.rushTimer <= 0) {
        this.rushTimer = 0;
        this.status = 'rushOver';
      }
    }
  }

  collectPickup(p, pk) {
    pk.alive = false;
    if (pk.kind === 'gem') {
      p.gems += 1;
      p.score += pk.color === 'gold' ? 200 : (pk.color === 'purple' ? 150 : 100);
      if (p.addSugar(16)) this.events.push({ type: 'sugarRush' });
      this.addPopup(pk.x, pk.y, `+${pk.color === 'gold' ? 200 : 100}`, '#22d3ee');
      audio.gem();
    } else if (pk.kind === 'carrot' || pk.kind === 'goldenCarrot') {
      const heal = pk.kind === 'goldenCarrot' ? 2 : 1;
      p.hp = Math.min(p.maxHp, p.hp + heal);
      p.score += pk.kind === 'goldenCarrot' ? 350 : 120;
      if (pk.kind === 'goldenCarrot' && this.mode === '2p') this.revivePartner(p);
      if (p.addSugar(22)) this.events.push({ type: 'sugarRush' });
      this.addPopup(pk.x, pk.y, `+${heal} HP`, '#fb923c');
      audio.carrot();
    } else if (pk.kind === 'sugar') {
      p.addSugar(100);
      this.events.push({ type: 'sugarRush' });
      this.addPopup(pk.x, pk.y, 'SUGAR!', '#facc15');
    } else if (pk.kind === 'shield') {
      p.giveShield(pk.shieldType || 'plasma');
      audio.shield();
      this.addPopup(pk.x, pk.y, 'SHIELD ×2', '#38bdf8');
    } else if (pk.kind === 'rapid') {
      p.rapidTimer = 10;
      audio.shield();
      this.addPopup(pk.x, pk.y, 'RAPID!', '#f472b6');
    } else if (pk.kind === 'weapon') {
      p.giveWeapon(pk.weaponId);
      audio.checkpoint();
      this.addPopup(pk.x, pk.y, pk.weaponId.toUpperCase(), '#fde047');
    }
    this.spawnParticles(pk.x + 12, pk.y + 12, '#fde047', 6);
  }

  breakCrate(col, row, byPlayer) {
    if (this.level.grid[row]?.[col] !== TILES.CRATE) return;
    this.level.grid[row][col] = TILES.EMPTY;
    audio.crate();
    const wx = col * TILE_SIZE + 12;
    const wy = row * TILE_SIZE + 12;
    this.spawnParticles(wx, wy, '#d97706', 10);
    if (byPlayer) byPlayer.score += 50;
    const roll = Math.random();
    if (roll < 0.4) this.pickups.push({ kind: 'gem', color: 'gold', x: wx, y: wy, alive: true });
    else if (roll < 0.7) this.pickups.push({ kind: 'carrot', x: wx, y: wy, alive: true });
    else {
      const wList = ['bouncer', 'freezer', 'rf', 'toaster', 'seeker'];
      this.pickups.push({ kind: 'weapon', weaponId: wList[Math.floor(Math.random() * wList.length)], x: wx, y: wy, alive: true });
    }
  }

  revealSecret(col, row) {
    if (this.level.grid[row]?.[col] !== TILES.SECRET) return;
    this.level.grid[row][col] = TILES.EMPTY;
    this.spawnParticles(col * TILE_SIZE + 22, row * TILE_SIZE + 22, '#c084fc', 12);
    this.addPopup(col * TILE_SIZE, row * TILE_SIZE, 'SECRET!', '#c084fc');
    audio.checkpoint();
  }

  activateCheckpoint(col, row) {
    const key = `${col},${row}`;
    if (this.activatedCheckpoints.has(key)) return;
    this.activatedCheckpoints.add(key);
    this.checkpoint = { x: col * TILE_SIZE, y: (row - 1) * TILE_SIZE };
    this.events.push({ type: 'checkpoint' });
    if (this.mode === '2p') {
      const alive = this.players.find(p => p.alive);
      if (alive) this.revivePartner(alive);
    }
    this.addPopup(col * TILE_SIZE, row * TILE_SIZE - 16, 'CHECKPOINT!', '#4ade80');
    audio.checkpoint();
  }

  onSpring(p) {
    audio.spring();
    this.spawnParticles(p.x + p.w * 0.5, p.y + p.h, '#facc15', 7);
  }

  damageEnemy(e, amount, byPlayer) {
    if (!e.alive) return;
    e.hp -= amount;
    e.hitFlashTimer = 0.1;
    this.spawnParticles(e.x + e.w * 0.5, e.y + e.h * 0.5, '#f97316', 6);
    if (e.hp <= 0) {
      e.alive = false;
      this.spawnParticles(e.x + e.w * 0.5, e.y + e.h * 0.5, '#fde047', 14);
      if (byPlayer) {
        byPlayer.score += 250;
        this.addPopup(e.x, e.y, '+250', '#fde047');
      }
    }
  }

  damageBoss(amount, byPlayer) {
    if (!this.boss || !this.boss.alive) return;
    this.boss.hp -= amount;
    this.boss.hitFlashTimer = 0.1;
    this.screenShake = 5;
    audio.bossHit();
    this.spawnParticles(this.boss.x + this.boss.w * 0.5, this.boss.y + this.boss.h * 0.5, '#fb923c', 10);
    if (this.boss.hp <= 0) {
      this.boss.hp = 0;
      this.boss.alive = false;
      this.bossLockLeft = null;
      this.bossLockRight = null;
      if (this.mode === '2p') {
        const alive = this.players.find(p => p.alive);
        if (alive) this.revivePartner(alive);
      }
      this.screenShake = 14;
      this.spawnParticles(this.boss.x + this.boss.w * 0.5, this.boss.y + this.boss.h * 0.5, '#fde047', 36);
      if (byPlayer) byPlayer.score += 1500;
      this.addPopup(this.boss.x, this.boss.y, '+1500!', '#fde047');
      audio.victory();
    }
  }

  rushHitPlayer(attacker, victim, freeze) {
    if (victim.invulnTimer > 0) return;
    if (freeze && victim.shield !== 'water') {
      victim.frozenTimer = 2.0;
      this.addPopup(victim.x, victim.y - 10, '❄️', '#7dd3fc');
    } else {
      victim.vy = -340;
      victim.vx = Math.sign(victim.x - attacker.x || 1) * 320;
    }
    victim.invulnTimer = 1.0;
    const drop = Math.min(3, victim.gems);
    victim.gems -= drop;
    attacker.gems += drop;
    attacker.score += drop * 100;
    this.addPopup(victim.x, victim.y, drop > 0 ? `-${drop}💎` : 'BONK!', '#f87171');
    audio.hit();
  }

  damagePlayer(p, amount) {
    if (p.invulnTimer > 0 || p.sugarTimer > 0) return;
    if (p.shield) {
      p.shieldHp = (p.shieldHp || 1) - 1;
      if (p.shieldHp <= 0) {
        p.shield = null;
        p.shieldHp = 0;
      }
      p.invulnTimer = 1.4;
      audio.shield();
      this.spawnParticles(p.x + p.w * 0.5, p.y + p.h * 0.5, '#38bdf8', 12);
      return;
    }
    p.hp -= amount;
    p.invulnTimer = 1.5;
    p.vy = -340;
    this.screenShake = 7;
    audio.hit();
    this.spawnParticles(p.x + p.w * 0.5, p.y + p.h * 0.5, '#ef4444', 10);
    if (p.hp <= 0) this.respawnPlayer(p);
  }

  respawnPlayer(p) {
    if (this.level.isRushArena) {
      p.hp = p.maxHp;
      const sp = p.id === 1 ? this.level.spawn : this.level.spawnP2;
      p.x = sp.x; p.y = sp.y; p.vx = 0; p.vy = 0;
      return;
    }
    if (p.hp <= 0) {
      p.alive = false;
      // Partner warp in 2P co-op if partner is still alive
      const partner = this.players.find(other => other !== p && other.alive);
      if (!partner) {
        this.status = 'gameOver';
      }
    } else {
      p.x = this.checkpoint.x;
      p.y = this.checkpoint.y;
      p.vx = 0;
      p.vy = 0;
    }
  }

  reachExit() {
    if (this.boss && this.boss.alive) return; // Defeat boss first!
    this.status = 'worldClear';
    audio.victory();
  }

  nearestPlayerDist(x, y) {
    let best = Infinity;
    for (const p of this.players) {
      if (!p.alive) continue;
      best = Math.min(best, Math.hypot(p.x - x, p.y - y));
    }
    return best;
  }

  getTotalScore() {
    return this.players.reduce((acc, p) => acc + p.score, 0);
  }

  computeStars() {
    const score = this.getTotalScore();
    const t = this.level.meta.starScores || [1500, 3000, 4800];
    if (score >= t[2]) return 3;
    if (score >= t[1]) return 2;
    return 1;
  }

  computeCamera(viewW, viewH) {
    const alive = this.players.filter(p => p.alive);
    const focus = alive.length ? alive : this.players;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of focus) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x + p.w);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y + p.h);
    }
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5 - 30;
    const spanX = Math.max(420, (maxX - minX) + 360);
    const spanY = Math.max(280, (maxY - minY) + 260);
    const zoom = alive.length > 1
      ? Math.max(0.62, Math.min(1.08, Math.min(viewW / spanX, viewH / spanY)))
      : 1.0;

    const worldW = this.level.cols * TILE_SIZE;
    const worldH = this.level.rows * TILE_SIZE;
    const visW = viewW / zoom;
    const visH = viewH / zoom;
    const camX = Math.max(0, Math.min(Math.max(0, worldW - visW), cx - visW * 0.5));
    const camY = Math.max(0, Math.min(Math.max(0, worldH - visH), cy - visH * 0.5));
    return { x: camX, y: camY, zoom };
  }

  spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 280,
        vy: -80 - Math.random() * 190,
        size: 3 + Math.random() * 4.5,
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  addPopup(x, y, text, color = '#fff') {
    this.popups.push({ x, y, text, color, life: 0.9 });
  }
}
