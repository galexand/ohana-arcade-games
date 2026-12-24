import {
  ARENA_W,
  ARENA_H,
  SEG_SPACING,
  COMBO_WINDOW,
  HEAD_TURN_RATE,
  KEY_TURN_RATE,
  createSnake,
  headOf,
  lengthSegs,
  segRadius,
  turnToward,
  advanceSnake,
} from './snake.js';
import { updateAnimalAI, updateRobotAI, updateBossAI } from './ai.js';
import { POWERUPS, POWERUP_TYPES } from '../data/arenas.js';
import { BOT_NAMES, ROBOT_NAMES, BOSS_NAME } from '../data/skins.js';

const CANDY_COLORS = ['#ff6b6b', '#facc15', '#38bdf8', '#4ade80', '#f472b6', '#fb923c', '#c084fc'];
const TARGET_CANDIES = 280;
const MAX_CANDIES = 380;
const MAX_POWERUPS = 5;

export class SnakeWorld {
  constructor({
    mode = 'endless',
    arenaId = 'jungle',
    p1Skin = 'stitch',
    p2Skin = 'dragon',
    onEvent = null,
    langT = (k) => k,
  } = {}) {
    this.mode = mode; // 'endless' | 'boss' | '2p' | 'attract'
    this.arenaId = arenaId;
    this.p1Skin = p1Skin;
    this.p2Skin = p2Skin === p1Skin ? 'dragon' : p2Skin;
    this.onEvent = onEvent;
    this.t = langT;

    this.snakes = [];
    this.candies = [];
    this.powerups = [];
    this.particles = [];
    this.popups = [];
    this.shockwaves = [];
    this.nextId = 1;

    this.runTime = 0;
    this.shakeT = 0;
    this.bossWave = 0;
    this.killsTowardBoss = 0;
    this.nextBossTime = mode === 'boss' ? 18 : 65;
    this.bossAlertT = 0;
    this.powerupSpawnT = 4;

    this.leaderId = null;
    this.gameOver = false;
    this.gameOverReason = '';
    this.winner = null; // 'p1' | 'p2' | 'draw' | null
    this.p2VictoryDelay = -1;

    this._initEntities();
  }

  _emit(type, payload) {
    if (this.onEvent) this.onEvent(type, payload);
  }

  _initEntities() {
    if (this.mode === '2p') {
      const p1 = createSnake({
        id: this.nextId++,
        kind: 'player',
        name: this.t('p1Label'),
        x: ARENA_W / 2 - 220,
        y: ARENA_H / 2,
        angle: 0,
        skinId: this.p1Skin,
        colorIdx: 0,
      });
      const p2 = createSnake({
        id: this.nextId++,
        kind: 'player',
        name: this.t('p2Label'),
        x: ARENA_W / 2 + 220,
        y: ARENA_H / 2,
        angle: Math.PI,
        skinId: this.p2Skin,
        colorIdx: 1,
      });
      p2.isPlayer2 = true;
      this.snakes.push(p1, p2);
      for (let i = 0; i < 6; i++) this.spawnAI('animal');
      for (let i = 0; i < 2; i++) this.spawnAI('robot');
    } else if (this.mode === 'attract') {
      for (let i = 0; i < 8; i++) this.spawnAI('animal');
      for (let i = 0; i < 3; i++) this.spawnAI('robot');
      this.spawnPowerup(ARENA_W / 2 + 120, ARENA_H / 2 - 80, 'shield');
      this.spawnPowerup(ARENA_W / 2 - 140, ARENA_H / 2 + 90, 'magnet');
    } else {
      const p1 = createSnake({
        id: this.nextId++,
        kind: 'player',
        name: 'YOU',
        x: ARENA_W / 2,
        y: ARENA_H / 2,
        angle: 0,
        skinId: this.p1Skin,
        colorIdx: 0,
      });
      this.snakes.push(p1);
      for (let i = 0; i < 6; i++) this.spawnAI('animal');
      for (let i = 0; i < 2; i++) this.spawnAI('robot');
      // Place 2 visible candies & 1 powerup near spawn for an inviting start
      this.spawnCandy(ARENA_W / 2 + 130, ARENA_H / 2, 1, true);
      this.spawnCandy(ARENA_W / 2 + 200, ARENA_H / 2 + 28, 1, true);
      this.spawnPowerup(ARENA_W / 2 + 290, ARENA_H / 2 - 70, 'magnet');
      if (this.mode === 'boss') {
        this.nextBossTime = 12;
      }
    }

    this.maintainCandies();
    for (let i = 0; i < 3; i++) this.spawnPowerup();
    this._updateLeader();
  }

  getPlayer(idx = 0) {
    if (this.mode === 'attract') return null;
    if (idx === 1) return this.snakes.find((s) => s.kind === 'player' && s.isPlayer2) || null;
    return this.snakes.find((s) => s.kind === 'player' && !s.isPlayer2) || null;
  }

  randomArenaPoint(margin = 200) {
    return {
      x: margin + Math.random() * (ARENA_W - margin * 2),
      y: margin + Math.random() * (ARENA_H - margin * 2),
    };
  }

  spawnCandy(x, y, val = 1, forced = false) {
    if (!forced && this.candies.length >= MAX_CANDIES) return null;
    const pt = x !== undefined && y !== undefined ? { x, y } : this.randomArenaPoint(90);
    const clampedX = Math.max(24, Math.min(ARENA_W - 24, pt.x));
    const clampedY = Math.max(24, Math.min(ARENA_H - 24, pt.y));
    const c = {
      x: clampedX,
      y: clampedY,
      r: val >= 3 ? 8.5 : (val === 2 ? 7 : 5 + Math.random() * 2.2),
      color: val >= 3 ? '#facc15' : CANDY_COLORS[Math.floor(Math.random() * CANDY_COLORS.length)],
      val,
      wob: Math.random() * Math.PI * 2,
    };
    this.candies.push(c);
    return c;
  }

  maintainCandies() {
    while (this.candies.length < TARGET_CANDIES) {
      this.spawnCandy();
    }
  }

  spawnPowerup(x, y, forcedType = null) {
    if (this.powerups.length >= MAX_POWERUPS && !forcedType) return null;
    const type = forcedType || POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    const pt = x !== undefined && y !== undefined ? { x, y } : this.randomArenaPoint(260);
    const p = {
      x: pt.x,
      y: pt.y,
      type,
      r: 18,
      pulse: Math.random() * Math.PI * 2,
      life: 32,
    };
    this.powerups.push(p);
    return p;
  }

  spawnAI(kind = 'animal') {
    const p1 = this.getPlayer(0);
    const p2 = this.getPlayer(1);
    let pt;
    let tries = 0;
    do {
      pt = this.randomArenaPoint(260);
      tries++;
    } while (
      tries < 14 &&
      ((p1 && p1.alive && Math.hypot(pt.x - headOf(p1).x, pt.y - headOf(p1).y) < 460) ||
        (p2 && p2.alive && Math.hypot(pt.x - headOf(p2).x, pt.y - headOf(p2).y) < 460))
    );
    const colorIdx = Math.floor(Math.random() * 6);
    const namePool = kind === 'robot' ? ROBOT_NAMES : BOT_NAMES;
    const name = namePool[Math.floor(Math.random() * namePool.length)];
    const s = createSnake({
      id: this.nextId++,
      kind,
      name,
      x: pt.x,
      y: pt.y,
      angle: Math.random() * Math.PI * 2,
      colorIdx,
    });
    this.snakes.push(s);
    return s;
  }

  spawnBoss() {
    if (this.snakes.some((s) => s.isBoss && s.alive)) return null;
    const p1 = this.getPlayer(0);
    let pt;
    let tries = 0;
    do {
      pt = this.randomArenaPoint(360);
      tries++;
    } while (p1 && p1.alive && Math.hypot(pt.x - headOf(p1).x, pt.y - headOf(p1).y) < 720 && tries < 14);
    this.bossWave++;
    const boss = createSnake({
      id: this.nextId++,
      kind: 'boss',
      name: BOSS_NAME,
      x: pt.x,
      y: pt.y,
      angle: Math.random() * Math.PI * 2,
      isBoss: true,
      startSegs: 32 + this.bossWave * 4,
    });
    this.snakes.push(boss);
    this.bossAlertT = 3.2;
    this._emit('bossAlert', { wave: this.bossWave });
    return boss;
  }

  addPopup(x, y, text, color = '#facc15', big = false) {
    this.popups.push({ x, y, text, color, t: 0, life: big ? 1.35 : 0.85, big });
  }

  addBurst(x, y, count, colors, speedScale = 1) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (55 + Math.random() * 190) * speedScale;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        t: 0,
        life: 0.45 + Math.random() * 0.4,
        color: colors[Math.floor(Math.random() * colors.length)],
        r: 2.5 + Math.random() * 3.2,
      });
    }
  }

  addShockwave(x, y, color = '#38bdf8', maxR = 110) {
    this.shockwaves.push({ x, y, color, r: 14, maxR, t: 0, life: 0.48 });
  }

  difficultyFactor() {
    const p1 = this.getPlayer(0);
    const lenF = p1 ? Math.min(1, lengthSegs(p1) / 90) : 0.25;
    const timeF = Math.min(1, this.runTime / 180);
    return Math.max(lenF, timeF);
  }

  scatterCandiesFromSnake(snake) {
    const val = snake.isBoss ? 3 : (snake.kind === 'robot' ? 2 : 1);
    const step = snake.isBoss ? 1 : 2;
    for (let i = 0; i < snake.path.length; i += step) {
      const p = snake.path[i];
      this.spawnCandy(
        p.x + (Math.random() - 0.5) * 14,
        p.y + (Math.random() - 0.5) * 14,
        val,
        true,
      );
    }
  }

  eatCandy(snake, idx) {
    const c = this.candies[idx];
    this.candies.splice(idx, 1);
    snake.growPending += c.val * SEG_SPACING * 1.45;
    snake.pulse = 1;

    // Feast combo
    if (snake.comboT > 0) snake.combo++;
    else snake.combo = 1;
    snake.comboT = COMBO_WINDOW;
    if (snake.combo > snake.maxCombo) snake.maxCombo = snake.combo;

    const comboMult = 1 + Math.min(4, Math.floor(snake.combo / 5));
    const doubleMult = snake.effects.double > 0 ? 2 : 1;
    const pts = c.val * 2 * comboMult * doubleMult;
    snake.score += pts;

    if (snake.kind === 'player') {
      this._emit('candy', { snake, combo: snake.combo, pts });
      const label = doubleMult > 1 || comboMult > 1 ? `+${pts} x${comboMult * doubleMult}` : `+${pts}`;
      this.addPopup(headOf(snake).x, headOf(snake).y - 18, label, c.val >= 2 ? '#facc15' : '#fef08a', false);
    }
    this.addBurst(c.x, c.y, 5, [c.color, '#ffffff'], 0.55);
  }

  collectPowerup(snake, idx) {
    const pu = this.powerups[idx];
    const def = POWERUPS[pu.type];
    if (!def) return;
    this.powerups.splice(idx, 1);
    snake.effects[pu.type] = Math.max(snake.effects[pu.type], def.duration);
    snake.pulse = 1;
    this.addShockwave(pu.x, pu.y, def.color, 90);
    this.addBurst(pu.x, pu.y, 14, [def.color, '#ffffff'], 0.9);
    if (snake.kind === 'player') {
      this._emit('powerup', { type: pu.type, snake });
      this.addPopup(pu.x, pu.y - 24, `${def.icon} ${this.t(def.labelKey)}`, def.color, true);
    }
  }

  killSnake(snake, cause = 'body', killer = null) {
    if (!snake.alive) return;
    snake.alive = false;
    snake.deathT = 0;
    this.scatterCandiesFromSnake(snake);
    const h = headOf(snake);
    const burstColors = snake.isBoss
      ? ['#facc15', '#fb7185', '#ffffff', '#fb923c']
      : (snake.kind === 'robot'
        ? ['#94a3b8', '#e2e8f0', '#fb7185', '#facc15']
        : ['#facc15', '#38bdf8', '#4ade80', '#f472b6', '#ffffff']);
    this.addBurst(h.x, h.y, snake.isBoss ? 48 : 24, burstColors, snake.isBoss ? 1.45 : 1.0);
    if (snake.isBoss) {
      this.addShockwave(h.x, h.y, '#facc15', 220);
      this.shakeT = Math.max(this.shakeT, 0.5);
    }

    if (killer && killer.alive && killer !== snake) {
      killer.kills++;
      const baseBonus = snake.isBoss ? 250 : (snake.kind === 'robot' ? 80 : 35);
      const mult = killer.effects.double > 0 ? 2 : 1;
      const bonus = baseBonus * mult;
      killer.score += bonus;

      if (killer.kind === 'player') {
        this.killsTowardBoss++;
        if (snake.isBoss) {
          this.addPopup(headOf(killer).x, headOf(killer).y - 38, this.t('bossDefeated', { n: bonus }), '#facc15', true);
          this._emit('kill', { isRobot: true, isBoss: true, killer });
        } else {
          this.addPopup(headOf(killer).x, headOf(killer).y - 30, `+${bonus} KO!`, snake.kind === 'robot' ? '#fb923c' : '#4ade80', true);
          this._emit('kill', { isRobot: snake.kind === 'robot', isBoss: false, killer });
        }
      }
    }

    if (snake.kind === 'player') {
      this.shakeT = Math.max(this.shakeT, 0.36);
      if (cause === 'wall') this._emit('wallHit', { snake });
      else this._emit('death', { snake, cause });
    } else {
      const p1 = this.getPlayer(0);
      if (p1 && p1.alive && Math.hypot(h.x - headOf(p1).x, h.y - headOf(p1).y) < 1200) {
        this.shakeT = Math.max(this.shakeT, 0.14);
      }
    }
  }

  step(dt, inputs = {}) {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.runTime += safeDt;

    if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - safeDt);
    if (this.bossAlertT > 0) this.bossAlertT = Math.max(0, this.bossAlertT - safeDt);

    for (const c of this.candies) c.wob += safeDt * 3.2;
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.pulse += safeDt * 3.5;
      p.life -= safeDt;
      if (p.life <= 0) this.powerups.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.t += safeDt;
      if (p.t >= p.life) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.t += safeDt;
      if (p.t >= p.life) this.popups.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.t += safeDt;
      sw.r = 14 + (sw.maxR - 14) * (sw.t / sw.life);
      if (sw.t >= sw.life) this.shockwaves.splice(i, 1);
    }

    if (this.gameOver) return;

    // 2P victory countdown after one player falls
    if (this.p2VictoryDelay >= 0) {
      this.p2VictoryDelay -= safeDt;
      if (this.p2VictoryDelay <= 0) {
        const p1 = this.getPlayer(0);
        const p2 = this.getPlayer(1);
        const p1Alive = p1 && p1.alive;
        const p2Alive = p2 && p2.alive;
        if (p1Alive && !p2Alive) this.winner = 'p1';
        else if (p2Alive && !p1Alive) this.winner = 'p2';
        else this.winner = 'draw';
        this.gameOver = true;
        this._emit('gameOver', { winner: this.winner });
        return;
      }
    }

    const diff = this.difficultyFactor();

    // Update each snake
    for (const s of this.snakes) {
      if (!s.alive) {
        s.deathT += safeDt;
        continue;
      }

      if (s.spawnGraceT > 0) s.spawnGraceT = Math.max(0, s.spawnGraceT - safeDt);
      if (s.shieldGraceT > 0) s.shieldGraceT = Math.max(0, s.shieldGraceT - safeDt);
      if (s.pulse > 0) s.pulse = Math.max(0, s.pulse - safeDt * 3.5);
      if (s.comboT > 0) {
        s.comboT = Math.max(0, s.comboT - safeDt);
        if (s.comboT === 0) s.combo = 0;
      }
      for (const k of POWERUP_TYPES) {
        if (s.effects[k] > 0) s.effects[k] = Math.max(0, s.effects[k] - safeDt);
      }

      if (s.kind === 'player') {
        const inp = s.isPlayer2 ? inputs.p2 : inputs.p1;
        let desired = inp && inp.steerAngle !== null && inp.steerAngle !== undefined ? inp.steerAngle : s.angle;
        const keyHeld = Boolean(inp && inp.keyHeld);

        // Spawn grace gently keeps idle players away from walls
        if (s.spawnGraceT > 0) {
          const h = headOf(s);
          const margin = 160;
          if (h.x < margin || h.x > ARENA_W - margin || h.y < margin || h.y > ARENA_H - margin) {
            desired = Math.atan2(ARENA_H / 2 - h.y, ARENA_W / 2 - h.x);
          }
        }
        turnToward(s, desired, safeDt, keyHeld ? KEY_TURN_RATE : HEAD_TURN_RATE);
        s.boosting = Boolean(inp && inp.boosting);
      } else if (s.kind === 'animal') {
        updateAnimalAI(this, s, safeDt);
      } else if (s.kind === 'robot') {
        updateRobotAI(this, s, safeDt, diff);
      } else if (s.kind === 'boss') {
        updateBossAI(this, s, safeDt);
      }

      advanceSnake(s, safeDt, this.runTime, (x, y, val) => this.spawnCandy(x, y, val, true));

      if (s.kind === 'player' && s.spawnGraceT > 0) {
        const h = headOf(s);
        h.x = Math.max(24, Math.min(ARENA_W - 24, h.x));
        h.y = Math.max(24, Math.min(ARENA_H - 24, h.y));
      }
    }

    // Magnet pull
    for (const s of this.snakes) {
      if (!s.alive || s.effects.magnet <= 0) continue;
      const h = headOf(s);
      for (const c of this.candies) {
        const dx = h.x - c.x;
        const dy = h.y - c.y;
        const d = Math.hypot(dx, dy);
        if (d > 1 && d < 230) {
          const pull = (1 - d / 230) * 520 + 180;
          c.x += (dx / d) * pull * safeDt;
          c.y += (dy / d) * pull * safeDt;
        }
      }
    }

    // Pickups: candies & powerups
    for (const s of this.snakes) {
      if (!s.alive) continue;
      const h = headOf(s);
      const r = segRadius(s) + 6;
      for (let i = this.candies.length - 1; i >= 0; i--) {
        const c = this.candies[i];
        if (Math.hypot(c.x - h.x, c.y - h.y) < r + c.r) {
          this.eatCandy(s, i);
        }
      }
      for (let i = this.powerups.length - 1; i >= 0; i--) {
        const pu = this.powerups[i];
        if (Math.hypot(pu.x - h.x, pu.y - h.y) < r + pu.r) {
          this.collectPowerup(s, i);
        }
      }
    }

    // Collisions
    const toKill = [];
    for (const s of this.snakes) {
      if (!s.alive || s.spawnGraceT > 0) continue;
      const h = headOf(s);
      const myR = segRadius(s);

      // Wall collision
      if (h.x < 8 || h.x > ARENA_W - 8 || h.y < 8 || h.y > ARENA_H - 8) {
        toKill.push({ snake: s, cause: 'wall', killer: null });
        continue;
      }

      if (s.shieldGraceT > 0) continue;

      let hit = null;
      // Head vs body (skip first 5 neck nodes of other snake)
      for (const other of this.snakes) {
        if (other === s || !other.alive) continue;
        const otherR = segRadius(other);
        const startI = 5;
        for (let i = startI; i < other.path.length; i++) {
          const p = other.path[i];
          if (Math.hypot(p.x - h.x, p.y - h.y) < myR + otherR * 0.72) {
            hit = { cause: 'body', killer: other, ox: p.x, oy: p.y };
            break;
          }
        }
        if (hit) break;
      }

      // Head vs head
      if (!hit) {
        for (const other of this.snakes) {
          if (other === s || !other.alive || other.spawnGraceT > 0) continue;
          const oh = headOf(other);
          if (Math.hypot(oh.x - h.x, oh.y - h.y) < myR + segRadius(other)) {
            const myLen = lengthSegs(s);
            const otherLen = lengthSegs(other);
            if (myLen < otherLen) {
              hit = { cause: 'head', killer: other, ox: oh.x, oy: oh.y };
            } else if (myLen === otherLen) {
              hit = { cause: 'head', killer: other, ox: oh.x, oy: oh.y };
            }
            break;
          }
        }
      }

      if (!hit) continue;

      // Active Plasma Shield absorbs one fatal body/head hit!
      if (s.effects.shield > 0) {
        s.effects.shield = 0;
        s.shieldGraceT = 0.85;
        const away = Math.atan2(h.y - hit.oy, h.x - hit.ox);
        s.angle = away;
        this.addShockwave(h.x, h.y, '#38bdf8', 115);
        this.addBurst(h.x, h.y, 16, ['#38bdf8', '#e0f2fe', '#ffffff'], 1.1);
        if (s.kind === 'player') {
          this.addPopup(h.x, h.y - 26, this.t('shieldSaved'), '#38bdf8', true);
          this._emit('shieldDeflect', { snake: s });
        }
        continue;
      }

      toKill.push({ snake: s, cause: hit.cause, killer: hit.killer });
    }

    const deadIds = new Set();
    for (const k of toKill) {
      if (deadIds.has(k.snake.id)) continue;
      deadIds.add(k.snake.id);
      this.killSnake(k.snake, k.cause, k.killer);

      if (this.mode === '2p') {
        const p1 = this.getPlayer(0);
        const p2 = this.getPlayer(1);
        if ((p1 && !p1.alive) || (p2 && !p2.alive)) {
          if (this.p2VictoryDelay < 0) this.p2VictoryDelay = 1.25;
        }
      } else if (k.snake.kind === 'player' && !this.gameOver) {
        this.gameOver = true;
        if (k.cause === 'wall') {
          this.gameOverReason = this.t('killedByWall');
        } else if (k.killer && k.killer.isBoss) {
          this.gameOverReason = this.t('killedByBoss');
        } else if (k.killer && k.killer.kind === 'robot') {
          this.gameOverReason = this.t('killedByRobot', { name: k.killer.name });
        } else if (k.killer) {
          this.gameOverReason = this.t('killedBySnake', { name: k.killer.name });
        } else {
          this.gameOverReason = this.t('killedByWall');
        }
        this._emit('gameOver', { reason: this.gameOverReason });
      }
    }

    // Prune long-dead non-player snakes and replenish ecosystem
    this.snakes = this.snakes.filter((s) => s.alive || s.kind === 'player' || s.deathT < 2.5);

    const animalCount = this.snakes.filter((s) => s.kind === 'animal' && s.alive).length;
    const robotCount = this.snakes.filter((s) => s.kind === 'robot' && s.alive).length;
    const targetAnimals = this.mode === 'attract' ? 8 : (6 + Math.floor(diff * 3));
    const targetRobots = this.mode === 'attract' ? 3 : (2 + Math.floor(diff * 4));

    if (animalCount < targetAnimals && Math.random() < 0.04) this.spawnAI('animal');
    if (robotCount < targetRobots && Math.random() < 0.025) this.spawnAI('robot');

    // Boss spawn logic
    if (this.mode === 'boss' || this.mode === 'endless') {
      const hasBoss = this.snakes.some((s) => s.isBoss && s.alive);
      if (!hasBoss && (this.runTime >= this.nextBossTime || (this.mode === 'boss' && this.killsTowardBoss >= 4))) {
        this.killsTowardBoss = 0;
        this.spawnBoss();
        this.nextBossTime = this.runTime + (this.mode === 'boss' ? 45 : 75);
      }
    }

    this.powerupSpawnT -= safeDt;
    if (this.powerupSpawnT <= 0) {
      this.spawnPowerup();
      this.powerupSpawnT = 7.5 + Math.random() * 4.5;
    }

    this.maintainCandies();
    this._updateLeader();
  }

  _updateLeader() {
    let best = null;
    let bestLen = -1;
    for (const s of this.snakes) {
      if (!s.alive) continue;
      const l = s.length;
      if (l > bestLen) {
        bestLen = l;
        best = s;
      }
    }
    this.leaderId = best ? best.id : null;
  }

  getLeaderboardTop5() {
    return this.snakes
      .filter((s) => s.alive)
      .map((s) => ({
        id: s.id,
        name: s.name,
        length: lengthSegs(s),
        score: s.score,
        kind: s.kind,
        isPlayer2: s.isPlayer2,
        isBoss: s.isBoss,
      }))
      .sort((a, b) => b.length - a.length || b.score - a.score)
      .slice(0, 5);
  }
}
