// All 10 villains/experiments + 3 multi-phase Act Bosses (Gantu, Hämsterviel, Leroy).

import { TILES, TILE_SIZE } from '../data/worlds.js';

export const ENEMY_META = {
  H: { id: 'hamster',  hp: 1, speed: 68,  score: 100, color: '#f8fafc' },
  G: { id: 'gantu',    hp: 2, speed: 52,  score: 200, color: '#475569' },
  R: { id: 'leroy',    hp: 1, speed: 92,  score: 180, color: '#dc2626' },
  B: { id: 'reuben',   hp: 1, speed: 46,  score: 150, color: '#eab308' },
  T: { id: 'mertle',   hp: 1, speed: 34,  score: 140, color: '#f472b6' },
  '1': { id: 'babyfier', hp: 1, speed: 78, score: 160, color: '#c084fc' },
  '3': { id: 'amnesio',  hp: 1, speed: 72, score: 180, color: '#38bdf8' },
  '2': { id: 'sample',   hp: 1, speed: 112, score: 190, color: '#f97316' },
  '0': { id: 'fibber',   hp: 2, speed: 64, score: 220, color: '#84cc16' },
  '4': { id: 'dupe',     hp: 1, speed: 68, score: 180, color: '#a78bfa' },
};

export function createEnemy(spawn) {
  const m = ENEMY_META[spawn.code] || ENEMY_META.H;
  return {
    id: m.id,
    code: spawn.code,
    x: spawn.x,
    y: spawn.y + TILE_SIZE * 0.5,
    w: spawn.code === 'G' ? 40 : 32,
    h: spawn.code === 'G' ? 44 : 34,
    vx: -m.speed,
    speed: m.speed,
    hp: m.hp,
    maxHp: m.hp,
    score: m.score,
    homeX: spawn.homeX,
    patrolRange: 150,
    attackTimer: 1.8 + Math.random() * 1.4,
    hurtCd: 0,
    flashT: 0,
    alive: true,
    facing: -1,
    animT: Math.random() * 6,
  };
}

export function createBoss(spawn) {
  const maxHp = spawn.kind === 'leroy' ? 14 : spawn.kind === 'hamster' ? 11 : 8;
  return {
    kind: spawn.kind,
    x: spawn.x,
    y: spawn.y,
    w: 76,
    h: 72,
    vx: -115,
    vy: 0,
    hp: maxHp,
    maxHp,
    phase: 1,
    arenaLeft: spawn.arenaLeft,
    arenaRight: spawn.arenaRight,
    fireTimer: 1.5,
    chargeT: 0,
    swoopT: 0,
    specialCd: 4.5,
    flashT: 0,
    invulnT: 0,
    alive: true,
    defeated: false,
    animT: 0,
  };
}

export function stepEnemy(en, world, dt) {
  if (!en.alive) return;
  en.animT += dt * 6;
  if (en.flashT > 0) en.flashT = Math.max(0, en.flashT - dt);
  if (en.hurtCd > 0) en.hurtCd = Math.max(0, en.hurtCd - dt);

  en.x += en.vx * dt;
  en.facing = en.vx >= 0 ? 1 : -1;

  // Turn at patrol bounds or gap edges
  const aheadCol = Math.floor((en.x + en.facing * 20) / TILE_SIZE);
  const floorRow = Math.floor((en.y + en.h * 0.5 + 8) / TILE_SIZE);
  const onFloor = aheadCol >= 0 && aheadCol < world.level.cols && floorRow < world.level.rows
    && world.level.grid[floorRow][aheadCol] !== TILES.EMPTY;

  if (!onFloor || Math.abs(en.x - en.homeX) > en.patrolRange) {
    en.vx = -en.vx;
  }

  // Reuben tosses sandwiches & Mertle sends sonic notes
  if (en.code === 'B' || en.code === 'T') {
    en.attackTimer -= dt;
    if (en.attackTimer <= 0) {
      en.attackTimer = en.code === 'B' ? 2.4 : 3.2;
      const target = world.players.find(p => p.alive);
      if (target && Math.abs(target.x - en.x) < 360) {
        const dir = target.x >= en.x ? 1 : -1;
        world.enemyShots.push({
          kind: en.code === 'B' ? 'sandwich' : 'sonic',
          x: en.x,
          y: en.y - 6,
          vx: dir * (en.code === 'B' ? 185 : 220),
          vy: en.code === 'B' ? -150 : 0,
          life: 2.2,
        });
      }
    }
  }
}

export function stepBoss(boss, world, dt) {
  if (!boss || !boss.alive) return;
  boss.animT += dt * 4;
  if (boss.flashT > 0) boss.flashT = Math.max(0, boss.flashT - dt);
  if (boss.invulnT > 0) boss.invulnT = Math.max(0, boss.invulnT - dt);

  boss.phase = boss.hp <= boss.maxHp * 0.45 ? 2 : 1;
  let spdMult = boss.phase === 2 ? 1.45 : 1.0;

  // Distinct periodic special moves per Act Boss
  boss.specialCd = Math.max(0, (boss.specialCd ?? 4.5) - dt);
  if (boss.swoopT > 0) {
    boss.swoopT = Math.max(0, boss.swoopT - dt);
    if (boss.kind === 'gantu') spdMult *= 1.55;
    if (boss.kind === 'leroy') spdMult *= 1.85;
  } else if (boss.specialCd === 0 && (boss.kind === 'gantu' || boss.kind === 'leroy')) {
    boss.swoopT = boss.kind === 'leroy' ? 1.15 : 1.4;
    boss.specialCd = boss.phase === 2 ? 3.8 : 5.4;
  }

  boss.x += boss.vx * spdMult * dt;
  if (boss.x < boss.arenaLeft + 44) { boss.x = boss.arenaLeft + 44; boss.vx = Math.abs(boss.vx); }
  if (boss.x > boss.arenaRight - 44) { boss.x = boss.arenaRight - 44; boss.vx = -Math.abs(boss.vx); }

  // Hover height (Gantu swoops low during swoopT!)
  const baseHoverY = (boss.kind === 'gantu' && boss.swoopT > 0) ? 6.6 * TILE_SIZE : 5.0 * TILE_SIZE;
  const targetY = baseHoverY + Math.sin(boss.animT * (boss.phase === 2 ? 1.5 : 1)) * 42;
  boss.y += (targetY - boss.y) * Math.min(1, dt * 6);

  // Telegraph glow (chargeT > 0) before firing distinct boss attacks
  if (boss.chargeT > 0) {
    boss.chargeT = Math.max(0, boss.chargeT - dt);
    if (boss.chargeT === 0) {
      const target = world.players.find(p => p.alive);
      if (target && Math.abs(target.x - boss.x) < 680) {
        const dx = target.x - boss.x;
        const dy = target.y - boss.y;
        const mag = Math.max(1, Math.hypot(dx, dy));
        const ux = dx / mag, uy = dy / mag;
        if (boss.kind === 'gantu') {
          world.enemyShots.push({ kind: 'plasma', x: boss.x, y: boss.y + 10, vx: ux * 270, vy: uy * 270, life: 3.0 });
          if (boss.phase === 2) {
            world.enemyShots.push({ kind: 'plasma', x: boss.x, y: boss.y + 10, vx: ux * 235, vy: uy * 235 + 65, life: 3.0 });
          }
        } else if (boss.kind === 'hamster') {
          // Twin sine-wave bolts + downward shock orb
          world.enemyShots.push({ kind: 'wave', baseY: boss.y + 6, waveT: 0, x: boss.x, y: boss.y + 6, vx: Math.sign(dx || -1) * 230, vy: 0, life: 3.2 });
          world.enemyShots.push({ kind: 'wave', baseY: boss.y + 18, waveT: Math.PI, x: boss.x, y: boss.y + 18, vx: Math.sign(dx || -1) * 230, vy: 0, life: 3.2 });
          world.enemyShots.push({ kind: 'plasma', x: boss.x, y: boss.y + 20, vx: 0, vy: 210, life: 2.2 });
        } else {
          // Leroy: aimed bolt (3-way fan spread in phase 2!)
          world.enemyShots.push({ kind: 'plasma', x: boss.x, y: boss.y + 10, vx: ux * 285, vy: uy * 285, life: 3.0 });
          if (boss.phase === 2) {
            const ang = Math.atan2(uy, ux);
            for (const dAng of [-0.32, 0.32]) {
              world.enemyShots.push({
                kind: 'plasma', x: boss.x, y: boss.y + 10,
                vx: Math.cos(ang + dAng) * 260, vy: Math.sin(ang + dAng) * 260, life: 3.0,
              });
            }
          }
        }
      }
      boss.fireTimer = boss.phase === 2 ? 1.65 : 2.1;
    }
  } else {
    boss.fireTimer -= dt * spdMult;
    if (boss.fireTimer <= 0) {
      boss.chargeT = 0.45;
    }
  }
}
