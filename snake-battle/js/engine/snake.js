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
  return {
    id,
    kind, // 'player' | 'animal' | 'robot' | 'boss'
    name,
    path,
    angle,
    length,
    speed: isBoss ? BASE_SPEED * 1.12 : (kind === 'robot' ? BASE_SPEED * 1.04 : BASE_SPEED),
    boosting: false,
    boostFx: 0,
    alive: true,
    skinId,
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
      shield: 0,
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
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function turnToward(snake, targetAngle, dt, rate = HEAD_TURN_RATE) {
  const diff = normalizeAngle(targetAngle - snake.angle);
  const maxStep = rate * dt;
  if (Math.abs(diff) <= maxStep) snake.angle = targetAngle;
  else snake.angle += Math.sign(diff) * maxStep;
}

export function advanceSnake(snake, dt, runTime = 0, onDropCandy = null) {
  if (!snake.alive || dt <= 0) return;

  const hasTurbo = snake.effects.turbo > 0;
  const canBoost = snake.boosting && (hasTurbo || lengthSegs(snake) > MIN_LEN_TO_BOOST);
  const baseSpd = snake.kind === 'player' ? snake.speed * playerSpeedRamp(snake, runTime) : snake.speed;
  const mult = hasTurbo ? (canBoost ? TURBO_MULT : 1.45) : (canBoost ? BOOST_MULT : 1);
  const spd = baseSpd * mult;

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

    // If distance to path[1] is already >= SEG_SPACING, push intermediate nodes
    while (remaining >= SEG_SPACING && guard < 20) {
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

  // Boost shedding (free while turbo powerup is active)
  if (canBoost && !hasTurbo) {
    snake.length = Math.max(MIN_LEN_TO_BOOST * SEG_SPACING, snake.length - spd * dt * 0.42);
    snake.boostFx += dt;
    if (snake.boostFx >= 0.11) {
      snake.boostFx = 0;
      const tail = snake.path[snake.path.length - 1];
      if (tail && onDropCandy && Math.random() < 0.7) {
        onDropCandy(tail.x + (Math.random() - 0.5) * 6, tail.y + (Math.random() - 0.5) * 6, 1);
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
