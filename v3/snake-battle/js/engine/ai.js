import { ARENA_W, ARENA_H, MIN_LEN_TO_BOOST, headOf, lengthSegs, segRadius, turnToward } from './snake.js';

function nearestCandy(candies, x, y, maxDist, preferVal = true) {
  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < candies.length; i++) {
    const c = candies[i];
    const d = Math.hypot(c.x - x, c.y - y);
    if (d > maxDist) continue;
    const score = preferVal ? d / (1 + (c.val - 1) * 0.95) : d;
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

function nearestPowerup(powerups, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (let i = 0; i < powerups.length; i++) {
    const p = powerups[i];
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function nearestPrey(world, snake, maxDist) {
  const h = headOf(snake);
  let best = null;
  let bestD = maxDist;
  for (const other of world.snakes) {
    if (!other.alive || other === snake) continue;
    if (other.isBoss && !snake.isBoss) continue;
    const oh = headOf(other);
    const d = Math.hypot(oh.x - h.x, oh.y - h.y);
    const weight = other.kind === 'player' ? d * 0.72 : d;
    if (d < maxDist && weight < bestD) {
      bestD = weight;
      best = other;
    }
  }
  return best;
}

export function probeBlocked(world, snake, angle, lookDist = 96) {
  const h = headOf(snake);
  const px = h.x + Math.cos(angle) * lookDist;
  const py = h.y + Math.sin(angle) * lookDist;
  const wallPad = snake.isBoss ? 80 : 50;
  if (px < wallPad || px > ARENA_W - wallPad || py < wallPad || py > ARENA_H - wallPad) {
    return true;
  }

  // Respect shrinking Battle Royale Plasma Storm boundary
  if (world.stormActive && world.stormCenter) {
    const sd = Math.hypot(px - world.stormCenter.x, py - world.stormCenter.y);
    if (sd > Math.max(180, world.stormRadius - 55)) {
      const curD = Math.hypot(h.x - world.stormCenter.x, h.y - world.stormCenter.y);
      if (sd >= curD) return true;
    }
  }

  // Respect imminent Volcano Magma Vent eruptions
  if (world.biomeFeatures) {
    for (const feat of world.biomeFeatures) {
      if (feat.kind === 'vent' && feat.phase >= feat.cycle - 1.25) {
        if (Math.hypot(px - feat.x, py - feat.y) < feat.r + 28) return true;
      }
    }
  }

  const myPad = segRadius(snake) + 12;
  for (const other of world.snakes) {
    if (!other.alive) continue;
    const startI = other === snake ? 7 : 0;
    const otherR = segRadius(other);
    for (let i = startI; i < other.path.length; i += 3) {
      const p = other.path[i];
      if (Math.hypot(p.x - px, p.y - py) < otherR + myPad) {
        return true;
      }
    }
  }
  return false;
}

export function aiAvoidance(world, snake, desiredAngle, lookDist = 98) {
  if (!probeBlocked(world, snake, desiredAngle, lookDist)) return null;
  const offsets = [0.35, -0.35, 0.7, -0.7, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5];
  for (const off of offsets) {
    const a = desiredAngle + off;
    if (!probeBlocked(world, snake, a, lookDist)) return a;
  }
  const fallback = [0, 0.6, -0.6, 1.3, -1.3];
  for (const off of fallback) {
    const a = snake.angle + off;
    if (!probeBlocked(world, snake, a, lookDist * 0.75)) return a;
  }
  const cx = world.stormActive && world.stormCenter ? world.stormCenter.x : ARENA_W / 2;
  const cy = world.stormActive && world.stormCenter ? world.stormCenter.y : ARENA_H / 2;
  return Math.atan2(cy - headOf(snake).y, cx - headOf(snake).x);
}

export function updateAnimalAI(world, snake, dt) {
  const h = headOf(snake);
  snake.aiT -= dt;

  // Urgent inward retreat if near Royale storm edge
  if (world.stormActive && world.stormCenter) {
    const sd = Math.hypot(h.x - world.stormCenter.x, h.y - world.stormCenter.y);
    if (sd > world.stormRadius - 120) {
      let inward = Math.atan2(world.stormCenter.y - h.y, world.stormCenter.x - h.x);
      const avoid = aiAvoidance(world, snake, inward, 92);
      if (avoid !== null) inward = avoid;
      turnToward(snake, inward, dt, 2.8);
      snake.boosting = sd > world.stormRadius - 40 && lengthSegs(snake) > MIN_LEN_TO_BOOST + 3;
      return;
    }
  }

  if (!snake.aiTargetPowerup || !world.powerups.includes(snake.aiTargetPowerup)) {
    snake.aiTargetPowerup = nearestPowerup(world.powerups, h.x, h.y, 280);
  }
  if (!snake.aiTargetCandy || !world.candies.includes(snake.aiTargetCandy) || snake.aiT <= 0) {
    snake.aiTargetCandy = nearestCandy(world.candies, h.x, h.y, 760, true);
    snake.aiT = 1.0 + Math.random() * 1.1;
  }

  let desired;
  if (snake.aiTargetPowerup) {
    desired = Math.atan2(snake.aiTargetPowerup.y - h.y, snake.aiTargetPowerup.x - h.x);
  } else if (snake.aiTargetCandy) {
    desired = Math.atan2(snake.aiTargetCandy.y - h.y, snake.aiTargetCandy.x - h.x);
  } else {
    snake.aiRepathT -= dt;
    if (snake.aiRepathT <= 0) {
      snake.aiWanderAngle = snake.angle + (Math.random() - 0.5) * 1.5;
      snake.aiRepathT = 1.4 + Math.random() * 1.8;
    }
    desired = snake.aiWanderAngle;
  }

  const avoid = aiAvoidance(world, snake, desired, 95);
  if (avoid !== null) desired = avoid;
  turnToward(snake, desired, dt, 2.35);
  snake.boosting = Boolean(snake.aiTargetCandy && snake.aiTargetCandy.val >= 2 && lengthSegs(snake) > MIN_LEN_TO_BOOST + 6 && avoid === null);
}

export function updateRobotAI(world, snake, dt, difficulty = 0) {
  const h = headOf(snake);

  if (world.stormActive && world.stormCenter) {
    const sd = Math.hypot(h.x - world.stormCenter.x, h.y - world.stormCenter.y);
    if (sd > world.stormRadius - 100) {
      let inward = Math.atan2(world.stormCenter.y - h.y, world.stormCenter.x - h.x);
      const avoid = aiAvoidance(world, snake, inward, 102);
      if (avoid !== null) inward = avoid;
      turnToward(snake, inward, dt, 3.1);
      snake.boosting = sd > world.stormRadius - 35 && lengthSegs(snake) > MIN_LEN_TO_BOOST + 3;
      return;
    }
  }

  const range = 920 + difficulty * 500;
  const prey = nearestPrey(world, snake, range);
  let desired = snake.angle;

  if (prey) {
    const ph = headOf(prey);
    const dist = Math.hypot(ph.x - h.x, ph.y - h.y);
    // Lateral cut-off lead ahead of prey's heading
    const leadDist = 78 + difficulty * 105;
    const lx = ph.x + Math.cos(prey.angle) * leadDist;
    const ly = ph.y + Math.sin(prey.angle) * leadDist;
    desired = Math.atan2(ly - h.y, lx - h.x);
    snake.boosting = dist < 340 && lengthSegs(snake) > MIN_LEN_TO_BOOST + 5 && Math.sin(world.runTime * 2 + snake.id) > 0.12;
  } else {
    const candy = nearestCandy(world.candies, h.x, h.y, 560, true);
    if (candy) {
      desired = Math.atan2(candy.y - h.y, candy.x - h.x);
    } else {
      snake.aiRepathT -= dt;
      if (snake.aiRepathT <= 0) {
        snake.aiWanderAngle = snake.angle + (Math.random() - 0.5) * 1.3;
        snake.aiRepathT = 1.2 + Math.random() * 1.0;
      }
      desired = snake.aiWanderAngle;
    }
    snake.boosting = false;
  }

  const avoid = aiAvoidance(world, snake, desired, 108);
  if (avoid !== null) {
    desired = avoid;
    snake.boosting = false;
  }
  turnToward(snake, desired, dt, 2.8 + difficulty * 0.75);
}

export function updateBossAI(world, snake, dt) {
  const h = headOf(snake);
  snake.aiBossPhaseT += dt;
  const target = nearestPrey(world, snake, 2200);
  let desired = snake.angle;

  if (target) {
    const th = headOf(target);
    const lead = 120 + Math.sin(snake.aiBossPhaseT * 1.1) * 55;
    const sway = Math.sin(snake.aiBossPhaseT * 2.1) * 0.32;
    const tx = th.x + Math.cos(target.angle) * lead;
    const ty = th.y + Math.sin(target.angle) * lead;
    desired = Math.atan2(ty - h.y, tx - h.x) + sway;
    const surge = Math.sin(snake.aiBossPhaseT * 1.2) > 0.55;
    snake.boosting = surge && lengthSegs(snake) > 20;
  } else {
    desired = Math.atan2(ARENA_H / 2 - h.y, ARENA_W / 2 - h.x);
    snake.boosting = false;
  }

  const avoid = aiAvoidance(world, snake, desired, 145);
  if (avoid !== null) {
    desired = avoid;
    snake.boosting = false;
  }
  turnToward(snake, desired, dt, 2.35);
}
