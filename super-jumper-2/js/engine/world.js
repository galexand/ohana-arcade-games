// SuperJumperWorld: orchestrates 1P (Stitch or Lilo) & 2P Co-Op,
// block bonks, Ohana Friends, Coin Magnet, Spacecraft, Enemies, Bosses & Finale.

import { FRIEND_BY_CODE } from '../data/characters.js';
import { TILES, TILE_SIZE, buildWorldData } from '../data/worlds.js';
import { createPlayer, stepPlayer, hurtPlayer } from './player.js';
import { createEnemy, createBoss, stepEnemy, stepBoss } from './enemies.js';
import { tr } from '../i18n.js';

export class SuperJumperWorld {
  constructor(worldIdx, { mode = 'stitch' } = {}) {
    this.worldIdx = worldIdx;
    this.mode = mode; // 'stitch' | 'lilo' | '2p'
    this.level = buildWorldData(worldIdx);
    this.status = 'playing'; // 'playing' | 'clear' | 'victory' | 'gameover'
    this.score = 0;
    this.coins = 0;
    this.stars = 1;
    this.time = 0;
    this.shakeT = 0;
    this.popups = [];
    this.particles = [];
    this.playerShots = [];
    this.enemyShots = [];
    this.sprouts = []; // panini / ice cream emerging from M blocks

    this.movingPlatforms = this.level.movingPlatforms.map(mp => ({ ...mp, dx: 0 }));
    this.checkpoints = this.level.checkpoints.map(cp => ({ ...cp }));
    this.enemies = this.level.enemies.map(createEnemy);
    this.boss = this.level.bossSpawn ? createBoss(this.level.bossSpawn) : null;

    if (mode === '2p') {
      this.players = [
        createPlayer('p1', 'stitch', this.level.spawn.x, this.level.spawn.y, 0),
        createPlayer('p2', 'lilo', this.level.spawn.x + 36, this.level.spawn.y, 1),
      ];
    } else {
      const heroId = mode === 'lilo' ? 'lilo' : 'stitch';
      this.players = [createPlayer('p1', heroId, this.level.spawn.x, this.level.spawn.y, 0)];
    }
  }

  addPopup(x, y, text, color = '#fde047') {
    this.popups.push({ x, y, text, color, life: 1.05 });
  }

  spawnBurst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 240,
        vy: -80 - Math.random() * 200,
        life: 0.4 + Math.random() * 0.35,
        color,
      });
    }
  }

  spawnPlayerLaser(player) {
    const mkShot = (yOff) => ({
      x: player.x + player.facing * 20,
      y: player.y + yOff,
      vx: player.facing * player.def.laserSpeed,
      life: player.def.laserRange,
      color: player.shipT > 0 ? '#fde047' : '#38bdf8',
    });
    this.playerShots.push(mkShot(player.shipT > 0 ? -8 : 0));
    if (player.shipT > 0) this.playerShots.push(mkShot(10));
  }

  bonkBlock(col, row, tileType, player) {
    const grid = this.level.grid;
    const bx = col * TILE_SIZE + TILE_SIZE * 0.5;
    const by = row * TILE_SIZE;
    grid[row][col] = TILES.USED;
    if (tileType === TILES.QBLOCK) {
      this.coins += 1;
      this.score += 50;
      this.spawnBurst(bx, by, '#fde047', 6);
      this.addPopup(bx, by - 12, '+50', '#fde047');
      this.callbacks?.onCoin?.();
    } else if (tileType === TILES.MBLOCK) {
      const kind = player.hearts < player.maxHearts ? 'panini' : 'icecream';
      this.sprouts.push({ kind, x: bx, y: by - 14, vy: -140, collected: false });
      this.spawnBurst(bx, by, '#fb923c', 8);
      this.callbacks?.onPowerup?.();
    }
  }

  applyFriendPower(player, code) {
    const fr = FRIEND_BY_CODE[code];
    if (!fr) return;
    if (!player.friends.includes(fr.id)) player.friends.push(fr.id);
    this.score += 250;
    this.addPopup(player.x, player.y - 36, `${fr.icon} ${tr(`friendBuff_${fr.id}`)}`, fr.color);
    switch (fr.buff) {
      case 'speed': player.speedBuff = true; break;
      case 'maxHeart': player.maxHearts = Math.min(6, player.maxHearts + 1); player.hearts = Math.min(player.maxHearts, player.hearts + 1); break;
      case 'jump': player.jumpBuff = true; break;
      case 'magnet': player.magnetBuff = true; break;
      case 'heal': player.hearts = player.maxHearts; break;
      case 'shield': player.shield = true; break;
      default: break;
    }
    this.callbacks?.onFriend?.(fr);
  }

  applyEnemyEffect(player, en, callbacks) {
    switch (en.code) {
      case '3': // Amnesio dizzy controls
        player.confusedT = 4.0;
        this.addPopup(player.x, player.y - 36, tr('amnesioMsg'), '#38bdf8');
        callbacks.onHurt?.(player);
        break;
      case '2': // Sample hyper speed
        player.hyperT = 4.5;
        this.addPopup(player.x, player.y - 36, tr('sampleMsg'), '#f97316');
        callbacks.onPowerup?.();
        break;
      case '4': // Dupe split power halved
        player.halfPowerT = 4.2;
        this.addPopup(player.x, player.y - 36, tr('dupeMsg'), '#a78bfa');
        callbacks.onHurt?.(player);
        break;
      case 'T': // Mertle scream nap
        player.napT = 1.6;
        this.addPopup(player.x, player.y - 36, tr('mertleMsg'), '#f472b6');
        callbacks.onScream?.();
        break;
      case '0': // Fibber costs 2 hearts!
        this.addPopup(player.x, player.y - 36, tr('fibberMsg'), '#ef4444');
        hurtPlayer(player, 2, callbacks);
        break;
      default:
        hurtPlayer(player, 1, callbacks);
        break;
    }
  }

  damageBoss(dmg, callbacks) {
    if (!this.boss || !this.boss.alive || this.boss.invulnT > 0) return;
    this.boss.hp = Math.max(0, this.boss.hp - dmg);
    this.boss.flashT = 0.22;
    this.boss.invulnT = 0.35;
    this.shakeT = 0.16;
    this.spawnBurst(this.boss.x, this.boss.y, '#fde047', 12);
    callbacks.onBossHit?.();
    if (this.boss.hp <= 0) {
      this.boss.alive = false;
      this.boss.defeated = true;
      this.score += 1000;
      this.spawnBurst(this.boss.x, this.boss.y, '#fb7185', 26);
      this.addPopup(this.boss.x, this.boss.y - 32, '+1000!', '#fde047');
    }
  }

  step(inputs, dt, callbacks = {}) {
    this.callbacks = callbacks;
    if (this.status !== 'playing') return;
    this.time += dt;
    if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt);

    // Moving platforms
    for (const mp of this.movingPlatforms) {
      const prevX = mp.x;
      mp.x = mp.baseX + Math.sin(this.time * mp.speed) * mp.amp;
      mp.dx = mp.x - prevX;
    }

    // Step players
    for (const p of this.players) {
      if (!p.alive) continue;
      const inp = inputs[p.index] || { left: false, right: false, jump: false, down: false, fire: false };
      stepPlayer(p, inp, this, dt, callbacks);

      // Checkpoints
      for (const cp of this.checkpoints) {
        if (!cp.lit && Math.abs(p.x - cp.x) < 34 && Math.abs(p.y - (cp.y - 24)) < 54) {
          cp.lit = true;
          p.respawnX = cp.x;
          p.respawnY = cp.y - 26;
          this.addPopup(cp.x, cp.y - 54, tr('checkpointMsg'), '#4ade80');
          callbacks.onCheckpoint?.();
        }
      }

      // Coins (+ Pleakley Coin Magnet!)
      for (const c of this.level.coins) {
        if (c.collected) continue;
        const dx = p.x - c.x, dy = p.y - c.y;
        const dist = Math.hypot(dx, dy);
        if (p.magnetBuff && dist < 175 && dist > 1) {
          c.x += (dx / dist) * 320 * dt;
          c.y += (dy / dist) * 320 * dt;
        }
        if (dist < 28) {
          c.collected = true;
          this.coins += 1;
          this.score += 25;
          callbacks.onCoin?.();
        }
      }

      // Pickups (Friends, Plasma Pistol, Rideable Spacecraft)
      for (const pk of this.level.pickups) {
        if (pk.collected) continue;
        if (Math.hypot(p.x - pk.x, p.y - pk.y) < 36) {
          pk.collected = true;
          if (pk.type === 'friend') {
            this.applyFriendPower(p, pk.friendCode);
          } else if (pk.type === 'pistol') {
            p.pistolAmmo = 24;
            this.addPopup(p.x, p.y - 34, tr('pistolMsg'), '#38bdf8');
            callbacks.onPowerup?.();
          } else if (pk.type === 'ship') {
            p.shipT = 12.0;
            this.addPopup(p.x, p.y - 34, tr('shipMsg'), '#fde047');
            callbacks.onShip?.();
          }
        }
      }

      // Goal house / flag check (if boss exists, must defeat boss first)
      const bossClear = !this.boss || !this.boss.alive;
      if (bossClear && Math.abs(p.x - this.level.goal.x) < 48 && Math.abs(p.y - (this.level.goal.y - 30)) < 90) {
        const collectedAll = this.level.coins.filter(c => c.collected).length;
        this.stars = collectedAll >= Math.ceil(this.level.coins.length * 0.65) ? 3 : p.hearts >= 3 ? 2 : 1;
        this.score += 500 + p.hearts * 100;
        this.status = this.worldIdx === 11 ? 'victory' : 'clear';
        callbacks.onClear?.(this.status === 'victory');
        return;
      }
    }

    // 2P partner catch-up if far behind
    if (this.players.length === 2 && this.players[0].alive && this.players[1].alive) {
      const [p1, p2] = this.players;
      if (Math.abs(p1.x - p2.x) > 540) {
        const lead = p1.x >= p2.x ? p1 : p2;
        const lag = p1.x >= p2.x ? p2 : p1;
        lag.x = lead.x - lead.facing * 50;
        lag.y = lead.y - 20;
      }
    }

    // Block sprouts (Panini / Ice Cream)
    for (let i = this.sprouts.length - 1; i >= 0; i--) {
      const sp = this.sprouts[i];
      if (sp.collected) { this.sprouts.splice(i, 1); continue; }
      sp.y += sp.vy * dt;
      sp.vy += 480 * dt;
      if (sp.vy > 80) sp.vy = 0;
      for (const p of this.players) {
        if (!p.alive) continue;
        if (Math.hypot(p.x - sp.x, p.y - sp.y) < 34) {
          sp.collected = true;
          if (sp.kind === 'panini') {
            p.hearts = Math.min(p.maxHearts, p.hearts + 1);
            this.addPopup(sp.x, sp.y - 16, tr('paniniMsg'), '#4ade80');
          } else {
            this.score += 150;
            this.addPopup(sp.x, sp.y - 16, tr('iceCreamMsg'), '#f472b6');
          }
          callbacks.onPowerup?.();
        }
      }
    }

    // Player plasma shots vs enemies & boss
    for (let i = this.playerShots.length - 1; i >= 0; i--) {
      const s = this.playerShots[i];
      s.x += s.vx * dt;
      s.life -= dt;
      if (s.life <= 0) { this.playerShots.splice(i, 1); continue; }
      let hit = false;
      for (const en of this.enemies) {
        if (!en.alive) continue;
        if (Math.abs(s.x - en.x) < 24 && Math.abs(s.y - en.y) < 26) {
          en.hp -= 1; en.flashT = 0.16; hit = true;
          if (en.hp <= 0) {
            en.alive = false;
            this.score += en.score;
            this.spawnBurst(en.x, en.y, '#fde047', 10);
          }
          callbacks.onStomp?.();
          break;
        }
      }
      if (!hit && this.boss && this.boss.alive) {
        if (Math.abs(s.x - this.boss.x) < 42 && Math.abs(s.y - this.boss.y) < 42) {
          this.damageBoss(1, callbacks);
          hit = true;
        }
      }
      if (hit) this.playerShots.splice(i, 1);
    }

    // Enemies
    for (const en of this.enemies) {
      if (!en.alive) continue;
      stepEnemy(en, this, dt);
      for (const p of this.players) {
        if (!p.alive) continue;
        if (Math.abs(p.x - en.x) < (p.w + en.w) * 0.44 && Math.abs(p.y - en.y) < (p.h + en.h) * 0.44) {
          const isStomp = p.vy > 0 && p.y < en.y - 6;
          if (isStomp || p.shipT > 0) {
            en.hp -= 1; en.flashT = 0.15;
            if (!p.shipT) p.vy = -420;
            callbacks.onStomp?.();
            if (en.hp <= 0) {
              en.alive = false;
              this.score += en.score;
              this.spawnBurst(en.x, en.y, '#38bdf8', 10);
              this.addPopup(en.x, en.y - 20, `+${en.score}`, '#fde047');
            }
          } else {
            this.applyEnemyEffect(p, en, callbacks);
          }
        }
      }
    }

    // Boss
    if (this.boss && this.boss.alive) {
      stepBoss(this.boss, this, dt);
      for (const p of this.players) {
        if (!p.alive) continue;
        if (Math.abs(p.x - this.boss.x) < 52 && Math.abs(p.y - this.boss.y) < 48) {
          if (p.vy > 0 && p.y < this.boss.y - 16) {
            p.vy = -480;
            this.damageBoss(2, callbacks);
          } else {
            hurtPlayer(p, 1, callbacks);
          }
        }
      }
    }

    // Enemy shots
    for (let i = this.enemyShots.length - 1; i >= 0; i--) {
      const sh = this.enemyShots[i];
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      if (sh.kind === 'sandwich') sh.vy += 420 * dt;
      sh.life -= dt;
      if (sh.life <= 0) { this.enemyShots.splice(i, 1); continue; }
      for (const p of this.players) {
        if (!p.alive) continue;
        if (Math.abs(p.x - sh.x) < 22 && Math.abs(p.y - sh.y) < 22) {
          if (sh.kind === 'sonic') {
            p.napT = 1.4;
            this.addPopup(p.x, p.y - 32, tr('mertleMsg'), '#f472b6');
            callbacks.onScream?.();
          } else {
            hurtPlayer(p, 1, callbacks);
          }
          this.enemyShots.splice(i, 1);
          break;
        }
      }
    }

    // Particles & popups
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { this.particles.splice(i, 1); continue; }
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 680 * dt;
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) { this.popups.splice(i, 1); continue; }
      pop.y -= 38 * dt;
    }

    // Game Over check
    if (this.players.every(p => !p.alive)) {
      this.status = 'gameover';
      callbacks.onGameOver?.();
    }
  }
}
