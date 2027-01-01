import { angleDiff } from '../../../shared/engine.js';
import { getSkin } from '../data/skins.js';

export const ARENA_W = 3600;
export const ARENA_H = 3600;
export const SEG_SPACING = 8;
export const START_LEN = 10;
export const MIN_LEN_TO_BOOST = 8;
export const BASE_SPEED = 118;
export const BOOST_MULT = 1.85;
export const TURBO_MULT = 2.1;
export const HEAD_TURN_RATE = 3.5;
export const KEY_TURN_RATE = 6.6;
export const PLAYER_SPAWN_GRACE = 3.0;
export const PLAYER_START_SPEED_FACTOR = 0.62;
export const PLAYER_SPEED_RAMP_TIME = 35;
export const PLAYER_SPEED_RAMP_LEN = 70;
export const COMBO_WINDOW = 3.6;
export const SHED_DROP_UNIT = 8.5;

export function createSnake({
  id = 1,
  kind = 'animal',
  name = 'Snake',
  x = ARENA_W / 2,
  y = ARENA_H / 2,
  angle = 0,
  skinId = 'stitch',
  colorIdx = 0,
  isBoss = false,
  startSegs = null,
}) {
  const segs = startSegs ?? (isBoss ? 34 : (kind === 'robot' ? START_LEN + 4 : START_LEN));
  const length = segs * SEG_SPACING;
  const path = [];
  for (let i = 0; i <= segs; i++) {
    path.push({
      x: x - Math.cos(angle) * i * SEG_SPACING,
      y: y - Math.sin(angle) * i * SEG_SPACING,
    });
  }

  const skin = kind === 'player' ? getSkin(skinId) : null;
  const perk = {
    turnMult: skin?.turnMult || 1,
    startShield: skin?.startShield || 0,
    eatBonusR: skin?.eatBonusR || 0,
    comboWindowMult: skin?.comboWindowMult || 1,
    boostBonus: skin?.boostBonus || 0,
    shedMult: skin?.shedMult || 1,
    passiveMagnetR: skin?.passiveMagnetR || 0,
    powerupDurMult: skin?.powerupDurMult || 1,
    koBonusMult: skin?.koBonusMult || 1,
    ramTieWin: Boolean(skin?.ramTieWin),
    speedMult: skin?.speedMult || 1,
    slipstreamRate: skin?.slipstreamRate || 1,
  };

  return {
    id,
    kind, // 'player' | 'animal' | 'robot' | 'boss'
    name,
    path,
    angle,
    length,
    speed: (isBoss ? BASE_SPEED * 1.12 : (kind === 'robot' ? BASE_SPEED * 1.04 : BASE_SPEED)) * perk.speedMult,
    boosting: false,
    boostFx: 0,
    shedAcc: 0,
    slipstream: 0,
    jetBoostT: 0,
    warpCd: 0,
    alive: true,
    skinId,
    perk,
    colorIdx,
    isBoss: Boolean(isBoss),
    growPending: 0,
    score: 0,
    kills: 0,
    combo: 0,
    comboT: 0,
    maxCombo: 0,
    maxLen: segs,
    aiT: Math.random() * 1.6,
    aiRepathT: 0,
    aiTargetCandy: null,
    aiTargetPowerup: null,
    aiWanderAngle: angle,
    aiBossPhaseT: 0,
    pulse: 0,
    deathT: 0,
    spawnGraceT: kind === 'player' ? PLAYER_SPAWN_GRACE : (isBoss ? 1.5 : 1.2),
    shieldGraceT: 0,
    effects: {
      magnet: 0,
      shield: kind === 'player' ? perk.startShield : 0,
      turbo: 0,
      double: 0,
    },
    isPlayer2: false,
  };
}

export function headOf(snake) {
  return snake.path[0];
}

export function lengthSegs(snake) {
  return Math.max(1, Math.round(snake.length / SEG_SPACING));
}

export function segRadius(snake) {
  const segs = snake.length / SEG_SPACING;
  if (snake.isBoss) return Math.min(22, 14.5 + segs * 0.06);
  return Math.min(16.5, 7.6 + segs * 0.052);
}

export function playerSpeedRamp(snake, runTime) {
  const rampT = Math.min(1, runTime / PLAYER_SPEED_RAMP_TIME);
  const rampLen = Math.min(1, lengthSegs(snake) / PLAYER_SPEED_RAMP_LEN);
  const ramp = Math.max(rampT, rampLen);
  return PLAYER_START_SPEED_FACTOR + (1 - PLAYER_START_SPEED_FACTOR) * ramp;
}

export function normalizeAngle(a) {
  return angleDiff(0, a);
}

export function turnToward(snake, targetAngle, dt, rate = HEAD_TURN_RATE) {
  const effRate = rate * (snake.perk?.turnMult || 1);
  const diff = angleDiff(snake.angle, targetAngle);
  const maxStep = effRate * dt;
  if (Math.abs(diff) <= maxStep) snake.angle = targetAngle;
  else snake.angle = normalizeAngle(snake.angle + Math.sign(diff) * maxStep);
}

/**
 * Squared distance from point (px, py) to segment (ax, ay)-(bx, by).
 * Used for tunnel-proof continuous head-vs-spine collision & slipstream drafting.
 */
export function distToSegmentSq(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 0.0001) return wx * wx + wy * wy;
  let t = (wx * vx + wy * vy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const dx = px - (ax + t * vx);
  const dy = py - (ay + t * vy);
  return dx * dx + dy * dy;
}

export function advanceSnake(snake, dt, runTime = 0, onDropCandy = null) {
  if (!snake.alive || dt <= 0) return;

  const hasTurbo = snake.effects.turbo > 0;
  const canBoost = snake.boosting && (hasTurbo || lengthSegs(snake) > MIN_LEN_TO_BOOST);
  const baseSpd = snake.kind === 'player' ? snake.speed * playerSpeedRamp(snake, runTime) : snake.speed;
  const boostMult = BOOST_MULT + (snake.perk?.boostBonus || 0);
  const mult = hasTurbo ? (canBoost ? TURBO_MULT : 1.45) : (canBoost ? boostMult : 1);
  const slipBonus = snake.slipstream > 0.25 ? 1 + snake.slipstream * 0.18 : 1;
  const jetBonus = snake.jetBoostT > 0 ? 1.24 : 1;
  const spd = baseSpd * mult * slipBonus * jetBonus;

  const h = snake.path[0];
  const nx = h.x + Math.cos(snake.angle) * spd * dt;
  const ny = h.y + Math.sin(snake.angle) * spd * dt;

  // Insert uniformly spaced points along the traveled segment
  const dx = nx - h.x;
  const dy = ny - h.y;
  const dist = Math.hypot(dx, dy);

  if (dist > 0.001) {
    const ux = dx / dist;
    const uy = dy / dist;
    let remaining = dist;
    let cx = h.x;
    let cy = h.y;
    let guard = 0;

    while (remaining >= SEG_SPACING && guard < 24) {
      cx += ux * SEG_SPACING;
      cy += uy * SEG_SPACING;
      snake.path.unshift({ x: cx, y: cy });
      remaining -= SEG_SPACING;
      guard++;
    }

    if (remaining > 0.001) {
      const p0 = snake.path[0];
      const p1 = snake.path[1];
      if (p1 && Math.hypot(nx - p1.x, ny - p1.y) < SEG_SPACING * 1.15) {
        p0.x = nx;
        p0.y = ny;
      } else {
        snake.path.unshift({ x: nx, y: ny });
      }
    }
  }

  // Deterministic dt-invariant boost mass shedding (free while turbo powerup is active)
  if (canBoost && !hasTurbo) {
    const shedMult = snake.perk?.shedMult || 1;
    const prevLen = snake.length;
    snake.length = Math.max(MIN_LEN_TO_BOOST * SEG_SPACING, snake.length - spd * dt * 0.42 * shedMult);
    const actualShed = prevLen - snake.length;
    snake.shedAcc = (snake.shedAcc || 0) + actualShed;
    while (snake.shedAcc >= SHED_DROP_UNIT) {
      snake.shedAcc -= SHED_DROP_UNIT;
      const tail = snake.path[snake.path.length - 1];
      if (tail && onDropCandy) {
        const jx = Math.sin(snake.length * 1.7 + snake.id) * 3.5;
        const jy = Math.cos(snake.length * 2.3 + snake.id) * 3.5;
        onDropCandy(tail.x + jx, tail.y + jy, 1);
      }
    }
  }

  if (snake.growPending > 0) {
    const grow = Math.min(snake.growPending, Math.max(40, spd * 2.1) * dt);
    snake.length += grow;
    snake.growPending -= grow;
  }

  const maxPts = Math.ceil(snake.length / SEG_SPACING) + 2;
  if (snake.path.length > maxPts) snake.path.length = maxPts;

  const curSegs = lengthSegs(snake);
  if (curSegs > snake.maxLen) snake.maxLen = curSegs;
}
