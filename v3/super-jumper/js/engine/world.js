// SuperJumperWorld: orchestrates 1P (Stitch or Lilo) & 2P Co-Op,
// block bonks, Ohana Friends, Coin Magnet, Spacecraft, Enemies, Bosses & Finale.

import { FRIEND_BY_CODE } from '../data/characters.js';
import { TILES, TILE_SIZE, buildWorldData } from '../data/worlds.js';
import { createPlayer, stepPlayer, hurtPlayer, isSolidTile } from './player.js';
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
    this.bonkOffsets = []; // visual block bounce timers
    this.springAnims = []; // visual spring squash/rebound timers
    this.bossTriggered = false;
    this.bossAmmoCd = 0;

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

  triggerBonkAnim(col, row) {
    this.bonkOffsets.push({ col, row, t: 0.18 });
  }

  triggerSpringAnim(col, row) {
    this.springAnims.push({ col, row, t: 0.24 });
  }

  smashBrick(col, row) {
    if (this.level.grid[row]?.[col] !== TILES.BRICK) return;
    this.level.grid[row][col] = TILES.EMPTY;
    this.score += 40;
    const bx = col * TILE_SIZE + TILE_SIZE * 0.5;
    const by = row * TILE_SIZE + TILE_SIZE * 0.5;
    this.spawnBurst(bx, by, '#b45309', 10);
    this.addPopup(bx, by - 14, '+40', '#fbbf24');
  }

  bonkBlock(col, row, tileType, player) {
    const grid = this.level.grid;
    const bx = col * TILE_SIZE + TILE_SIZE * 0.5;
    const by = row * TILE_SIZE;
    grid[row][col] = TILES.USED;
    this.triggerBonkAnim(col, row);
    if (tileType === TILES.QBLOCK) {
      this.coins += 1;
      this.score += 50;
      this.spawnBurst(bx, by, '#fde047', 6);
      this.addPopup(bx, by - 12, '+50', '#fde047');
      this.callbacks?.onCoin?.();
    } else if (tileType === TILES.MBLOCK) {
      const kind = player.hearts < player.maxHearts ? 'panini' : 'icecream';
      this.sprouts.push({ kind, x: bx, y: by - 14, vy: -140, life: 14.0, collected: false });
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

  applyEnemyEffect(player, en, callbacks = {}) {
    // Anti-spam guard: ignore if invincible or riding Spacecraft!
    if (player.invulnT > 0 || player.shipT > 0) return 'immune';

    const negDebuff = en.code === '3' || en.code === '4' || en.code === 'T' || en.code === '1';
    if (negDebuff && player.shield) {
      player.shield = false;
      player.invulnT = 1.1;
      callbacks.onShieldBreak?.(player);
      return 'shielded';
    }

    const pushDir = player.x < (en.x ?? player.x + 1) ? -1 : 1;
    switch (en.code) {
      case '1': // Babyfier temporary mini-shrink!
        player.miniT = 5.0;
        player.invulnT = 1.15;
        player.vx = pushDir * 180;
        player.vy = Math.min(player.vy, -180);
        this.addPopup(player.x, player.y - 36, tr('babyfierMsg'), '#c084fc');
        callbacks.onHurt?.(player);
        return 'debuff';
      case '3': // Amnesio dizzy controls
        player.confusedT = 4.0;
        player.invulnT = 1.15;
        player.vx = pushDir * 180;
        player.vy = Math.min(player.vy, -180);
        this.addPopup(player.x, player.y - 36, tr('amnesioMsg'), '#38bdf8');
        callbacks.onHurt?.(player);
        return 'debuff';
      case '2': // Sample hyper speed
        player.hyperT = 4.5;
        player.invulnT = 1.15;
        player.vx = pushDir * 160;
        player.vy = Math.min(player.vy, -140);
        this.addPopup(player.x, player.y - 36, tr('sampleMsg'), '#f97316');
        callbacks.onPowerup?.();
        return 'debuff';
      case '4': // Dupe split power halved
        player.halfPowerT = 4.2;
        player.invulnT = 1.15;
        player.vx = pushDir * 180;
        player.vy = Math.min(player.vy, -180);
        this.addPopup(player.x, player.y - 36, tr('dupeMsg'), '#a78bfa');
        callbacks.onHurt?.(player);
        return 'debuff';
      case 'T': // Mertle scream nap
        player.napT = 1.6;
        player.invulnT = 1.85;
        player.vx = pushDir * 150;
        player.vy = Math.min(player.vy, -140);
        this.addPopup(player.x, player.y - 36, tr('mertleMsg'), '#f472b6');
        callbacks.onScream?.();
        return 'debuff';
      case '0': // Fibber costs 2 hearts!
        this.addPopup(player.x, player.y - 36, tr('fibberMsg'), '#ef4444');
        return hurtPlayer(player, 2, callbacks);
      default:
        return hurtPlayer(player, 1, callbacks);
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
    for (let i = this.bonkOffsets.length - 1; i >= 0; i--) {
      this.bonkOffsets[i].t -= dt;
      if (this.bonkOffsets[i].t <= 0) this.bonkOffsets.splice(i, 1);
    }
    for (let i = this.springAnims.length - 1; i >= 0; i--) {
      this.springAnims[i].t -= dt;
      if (this.springAnims[i].t <= 0) this.springAnims.splice(i, 1);
    }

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

      // Checkpoints (update respawn for all players & revive fallen 2P partner!)
      for (const cp of this.checkpoints) {
        if (!cp.lit && Math.abs(p.x - cp.x) < 34 && Math.abs(p.y - (cp.y - 24)) < 54) {
          cp.lit = true;
          for (const pl of this.players) {
            pl.respawnX = cp.x;
            pl.respawnY = cp.y - 26;
            if (!pl.alive) {
              pl.alive = true;
              pl.hearts = 2;
              pl.x = cp.x;
              pl.y = cp.y - 28;
              pl.vx = 0;
              pl.vy = 0;
              pl.invulnT = 2.0;
              this.addPopup(cp.x, cp.y - 78, tr('reviveMsg'), '#38bdf8');
            }
          }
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
            p.shipWarned = false;
            p.jumpsLeft = Math.max(p.jumpsLeft, 1);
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

    // Safe 2P partner catch-up leash (always behind leader on solid ground, never into pits/bricks!)
    if (this.players.length === 2 && this.players[0].alive && this.players[1].alive) {
      const [p1, p2] = this.players;
      if (Math.abs(p1.x - p2.x) > 540) {
        const lead = p1.x >= p2.x ? p1 : p2;
        const lag = p1.x >= p2.x ? p2 : p1;
        const leadCol = Math.floor(lead.x / TILE_SIZE);
        let safeX = Math.max(TILE_SIZE, lead.x - 52);
        let safeY = lead.y - 12;
        for (let off = 1; off <= 5; off++) {
          const c = leadCol - off;
          if (c < 1 || c >= this.level.cols - 1) continue;
          if (this.level.grid[8][c] === TILES.GROUND && !isSolidTile(this.level.grid[7][c])) {
            safeX = c * TILE_SIZE + TILE_SIZE * 0.5;
            safeY = 7 * TILE_SIZE + 12;
            break;
          }
        }
        lag.x = safeX;
        lag.y = safeY;
        lag.vx = 0;
        lag.vy = 0;
        lag.invulnT = Math.max(lag.invulnT, 1.0);
      }
    }

    // Block sprouts (Panini / Ice Cream) with solid floor landing & lifetime
    for (let i = this.sprouts.length - 1; i >= 0; i--) {
      const sp = this.sprouts[i];
      if (sp.collected) { this.sprouts.splice(i, 1); continue; }
      sp.life = (sp.life ?? 14.0) - dt;
      if (sp.life <= 0) { this.sprouts.splice(i, 1); continue; }
      sp.vy += 480 * dt;
      sp.y += sp.vy * dt;
      const sc = Math.floor(sp.x / TILE_SIZE);
      const sr = Math.floor((sp.y + 12) / TILE_SIZE);
      if (sr >= 0 && sr < this.level.rows && sc >= 0 && sc < this.level.cols && isSolidTile(this.level.grid[sr][sc])) {
        sp.y = sr * TILE_SIZE - 12;
        sp.vy = 0;
      }
      if (sp.y > this.level.heightPx + 40) {
        this.sprouts.splice(i, 1);
        continue;
      }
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

    // Player plasma shots vs solid tiles, enemies & boss
    for (let i = this.playerShots.length - 1; i >= 0; i--) {
      const s = this.playerShots[i];
      s.x += s.vx * dt;
      s.life -= dt;
      if (s.life <= 0) { this.playerShots.splice(i, 1); continue; }
      const tc = Math.floor(s.x / TILE_SIZE);
      const trw = Math.floor(s.y / TILE_SIZE);
      if (tc >= 0 && tc < this.level.cols && trw >= 0 && trw < this.level.rows && isSolidTile(this.level.grid[trw][tc])) {
        this.spawnBurst(s.x, s.y, s.color || '#38bdf8', 5);
        this.playerShots.splice(i, 1);
        continue;
      }
      let hit = false;
      for (const en of this.enemies) {
        if (!en.alive) continue;
        if (Math.abs(s.x - en.x) < 24 && Math.abs(s.y - en.y) < 26) {
          en.hp -= 1; en.flashT = 0.16; en.hurtCd = 0.12; hit = true;
          if (en.hp <= 0) {
            en.alive = false;
            this.score += en.score;
            this.spawnBurst(en.x, en.y, '#fde047', 10);
          }
          (callbacks.onLaserHit || callbacks.onStomp)?.();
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

    // Enemies (with stomp combo ladder & multi-HP hurt cooldown!)
    for (const en of this.enemies) {
      if (!en.alive) continue;
      stepEnemy(en, this, dt);
      for (const p of this.players) {
        if (!p.alive) continue;
        if (Math.abs(p.x - en.x) < (p.w + en.w) * 0.44 && Math.abs(p.y - en.y) < (p.h + en.h) * 0.44) {
          const isStomp = p.vy > 0 && p.y < en.y - 6;
          if (isStomp || p.shipT > 0) {
            if (en.hurtCd > 0) continue;
            en.hp -= 1; en.flashT = 0.15; en.hurtCd = 0.28;
            if (!p.shipT) {
              p.stompCombo = (p.stompCombo || 0) + 1;
              p.jumping = false;
              p.vy = p.heroId === 'stitch' ? -455 : -420;
            }
            const mult = Math.min(4, Math.max(1, p.stompCombo || 1));
            callbacks.onStomp?.(mult);
            if (en.hp <= 0) {
              en.alive = false;
              const pts = en.score * mult;
              this.score += pts;
              this.spawnBurst(en.x, en.y, '#38bdf8', 10);
              this.addPopup(en.x, en.y - 20, mult > 1 ? `+${pts} (${mult}x)` : `+${pts}`, '#fde047');
              if (p.stompCombo === 5 && p.hearts < p.maxHearts) {
                p.hearts += 1;
                this.addPopup(p.x, p.y - 42, tr('comboMsg'), '#4ade80');
              }
            }
          } else {
            this.applyEnemyEffect(p, en, callbacks);
          }
        }
      }
    }

    // Boss (triggers only when entering arena + regenerating ammo pod!)
    if (this.boss && this.boss.alive) {
      if (!this.bossTriggered && this.players.some(p => p.alive && p.x >= this.boss.arenaLeft - 220)) {
        this.bossTriggered = true;
        this.addPopup(this.boss.x, this.boss.y - 54, tr('bossIncoming'), '#f43f5e');
        callbacks.onBossEnter?.();
      }
      if (this.bossTriggered) {
        stepBoss(this.boss, this, dt);
        // Regenerate a Plasma Pistol pod if all alive players are out of ammo
        if (this.level.bossAmmoSpot && this.players.every(p => !p.alive || (p.pistolAmmo <= 0 && p.shipT <= 0))) {
          const hasPod = this.level.pickups.some(pk => pk.type === 'pistol' && !pk.collected && pk.x >= this.boss.arenaLeft);
          if (!hasPod) {
            this.bossAmmoCd += dt;
            if (this.bossAmmoCd >= 9.0) {
              this.bossAmmoCd = 0;
              this.level.pickups.push({
                type: 'pistol',
                x: this.level.bossAmmoSpot.x,
                y: this.level.bossAmmoSpot.y,
                collected: false,
              });
            }
          }
        } else {
          this.bossAmmoCd = 0;
        }
      }
      for (const p of this.players) {
        if (!p.alive) continue;
        if (Math.abs(p.x - this.boss.x) < 52 && Math.abs(p.y - this.boss.y) < 48) {
          if (p.vy > 0 && p.y < this.boss.y - 16) {
            p.jumping = false;
            p.vy = -480;
            this.damageBoss(2, callbacks);
          } else {
            hurtPlayer(p, 1, callbacks);
          }
        }
      }
    }

    // Enemy shots (with solid tile collision + wave bolt motion!)
    for (let i = this.enemyShots.length - 1; i >= 0; i--) {
      const sh = this.enemyShots[i];
      sh.x += sh.vx * dt;
      if (sh.kind === 'wave') {
        sh.waveT = (sh.waveT || 0) + dt * 7;
        sh.y = (sh.baseY ?? sh.y) + Math.sin(sh.waveT) * 34;
      } else {
        sh.y += sh.vy * dt;
      }
      if (sh.kind === 'sandwich') sh.vy += 420 * dt;
      sh.life -= dt;
      if (sh.life <= 0) { this.enemyShots.splice(i, 1); continue; }
      const sc = Math.floor(sh.x / TILE_SIZE);
      const sr = Math.floor(sh.y / TILE_SIZE);
      if (sc >= 0 && sc < this.level.cols && sr >= 0 && sr < this.level.rows && isSolidTile(this.level.grid[sr][sc])) {
        this.spawnBurst(sh.x, sh.y, sh.kind === 'sonic' ? '#f472b6' : '#ef4444', 5);
        this.enemyShots.splice(i, 1);
        continue;
      }
      for (const p of this.players) {
        if (!p.alive) continue;
        if (Math.abs(p.x - sh.x) < 22 && Math.abs(p.y - sh.y) < 22) {
          if (sh.kind === 'sonic') {
            if (p.invulnT <= 0 && p.shipT <= 0) {
              if (p.shield) {
                p.shield = false;
                p.invulnT = 1.1;
                callbacks.onShieldBreak?.(p);
              } else {
                p.napT = 1.4;
                p.invulnT = 1.65;
                this.addPopup(p.x, p.y - 32, tr('mertleMsg'), '#f472b6');
                callbacks.onScream?.();
              }
            }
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
