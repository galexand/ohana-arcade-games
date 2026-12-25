// Fixed-60Hz tile AABB physics with slopes, one-way platforms, conveyors,
// ice floors, speed pads, directional springs, secret walls & frozen enemy ice blocks.

import { TILES, TILE_SIZE } from '../data/levels.js';

export function isSolidTile(t) {
  return t === TILES.SOLID || t === TILES.CRATE || t === TILES.CONVEYOR_R || t === TILES.CONVEYOR_L || t === TILES.ICE;
}

export function isOneWayTile(t) {
  return t === TILES.ONEWAY;
}

export function isSlopeTile(t) {
  return t === TILES.SLOPE_UP || t === TILES.SLOPE_DOWN;
}

export function getSlopeSurfaceY(tileType, localX, tileTopY, size = TILE_SIZE) {
  const clamped = Math.max(0, Math.min(size, localX));
  if (tileType === TILES.SLOPE_UP) {
    // `/` rises from bottom-left (tileTopY + size) to top-right (tileTopY)
    return tileTopY + size - clamped;
  }
  // `\` falls from top-left (tileTopY) to bottom-right (tileTopY + size)
  return tileTopY + clamped;
}

export function getTileAt(level, col, row) {
  if (col < 0 || col >= level.cols || row < 0) return TILES.SOLID;
  if (row >= level.rows) return TILES.EMPTY;
  return level.grid[row][col];
}

export function resolveEntityPhysics(ent, world, dt, opts = {}) {
  const level = world.level;
  const ts = level.tileSize || TILE_SIZE;
  const isPlayer = Boolean(opts.isPlayer);
  const dropThrough = Boolean(opts.dropThrough);

  ent.onIce = false;
  ent.conveyorVx = 0;

  // --- Horizontal step ---
  ent.x += ent.vx * dt;
  const rTop = Math.floor((ent.y + 4) / ts);
  const rBot = Math.floor((ent.y + ent.h - 4) / ts);

  if (ent.vx > 0) {
    const cRight = Math.floor((ent.x + ent.w) / ts);
    for (let r = rTop; r <= rBot; r++) {
      const t = getTileAt(level, cRight, r);
      if (isPlayer && t === TILES.SECRET) {
        world.revealSecret(cRight, r);
      } else if (isSolidTile(t)) {
        // Allow seamless walking from a connecting SLOPE_UP right onto a SOLID plateau!
        const leftNeighbor = getTileAt(level, cRight - 1, r);
        const footNearTop = (ent.y + ent.h) <= (r * ts + 24);
        if (leftNeighbor === TILES.SLOPE_UP || (r === rBot && footNearTop && getTileAt(level, Math.floor((ent.x + 2) / ts), r) === TILES.SLOPE_UP)) {
          ent.y = Math.min(ent.y, r * ts - ent.h);
          continue;
        }
        ent.x = cRight * ts - ent.w;
        ent.vx = opts.bounceOnWall ? -ent.vx : 0;
        break;
      }
    }
  } else if (ent.vx < 0) {
    const cLeft = Math.floor(ent.x / ts);
    for (let r = rTop; r <= rBot; r++) {
      const t = getTileAt(level, cLeft, r);
      if (isPlayer && t === TILES.SECRET) {
        world.revealSecret(cLeft, r);
      } else if (isSolidTile(t)) {
        // Allow seamless walking from a connecting SLOPE_DOWN left onto a SOLID plateau!
        const rightNeighbor = getTileAt(level, cLeft + 1, r);
        const footNearTop = (ent.y + ent.h) <= (r * ts + 24);
        if (rightNeighbor === TILES.SLOPE_DOWN || (r === rBot && footNearTop && getTileAt(level, Math.floor((ent.x + ent.w - 2) / ts), r) === TILES.SLOPE_DOWN)) {
          ent.y = Math.min(ent.y, r * ts - ent.h);
          continue;
        }
        ent.x = (cLeft + 1) * ts;
        ent.vx = opts.bounceOnWall ? -ent.vx : 0;
        break;
      }
    }
  }

  // Clamp inside arena walls if boss fight locked
  if (isPlayer && world.bossLockLeft !== null) {
    if (ent.x < world.bossLockLeft) { ent.x = world.bossLockLeft; ent.vx = Math.max(0, ent.vx); }
    if (ent.x + ent.w > world.bossLockRight) { ent.x = world.bossLockRight - ent.w; ent.vx = Math.min(0, ent.vx); }
  }

  // --- Vertical step ---
  const prevBottom = ent.y + ent.h;
  ent.y += ent.vy * dt;
  ent.isGrounded = false;

  const cStart = Math.floor((ent.x + 3) / ts);
  const cEnd = Math.floor((ent.x + ent.w - 3) / ts);

  if (ent.vy >= 0) {
    const rFoot = Math.floor((ent.y + ent.h) / ts);
    for (let c = cStart; c <= cEnd; c++) {
      const t = getTileAt(level, c, rFoot);
      if (isPlayer && t === TILES.SECRET) {
        world.revealSecret(c, rFoot);
        continue;
      }
      if (isSolidTile(t)) {
        ent.y = rFoot * ts - ent.h;
        if (isPlayer && ent.isStomping && t === TILES.CRATE) {
          world.breakCrate(c, rFoot, ent);
          ent.vy = -420;
          ent.isStomping = false;
        } else {
          ent.vy = 0;
          ent.isGrounded = true;
          if (t === TILES.CONVEYOR_R) ent.conveyorVx = 135;
          if (t === TILES.CONVEYOR_L) ent.conveyorVx = -135;
          if (t === TILES.ICE) ent.onIce = true;
        }
        break;
      }
      if (isOneWayTile(t) && !dropThrough && prevBottom <= rFoot * ts + 10) {
        ent.y = rFoot * ts - ent.h;
        ent.vy = 0;
        ent.isGrounded = true;
        break;
      }
    }

    // Slope riding (sample leading foot edge for smooth ascent/descent!)
    const footSamples = [
      ent.x + ent.w - 3,
      ent.x + ent.w * 0.5,
      ent.x + 3,
    ];
    for (const sampleX of footSamples) {
      const sc = Math.floor(sampleX / ts);
      const sr = Math.floor((ent.y + ent.h) / ts);
      const st = getTileAt(level, sc, sr);
      if (isSlopeTile(st)) {
        const localX = sampleX - sc * ts;
        const sy = getSlopeSurfaceY(st, localX, sr * ts, ts);
        if (ent.y + ent.h >= sy - 10) {
          ent.y = sy - ent.h;
          ent.vy = 0;
          ent.isGrounded = true;
          break;
        }
      }
      const srBelow = Math.floor((ent.y + ent.h + 10) / ts);
      const stBelow = getTileAt(level, sc, srBelow);
      if (!ent.isGrounded && ent.vy < 260 && isSlopeTile(stBelow)) {
        const localX = sampleX - sc * ts;
        const sy = getSlopeSurfaceY(stBelow, localX, srBelow * ts, ts);
        if (prevBottom <= sy + 14 && ent.y + ent.h >= sy - 12) {
          ent.y = sy - ent.h;
          ent.vy = 0;
          ent.isGrounded = true;
          break;
        }
      }
    }

    // Moving platforms (one-way top)
    if (isPlayer && !dropThrough && world.movingPlatforms) {
      for (const mp of world.movingPlatforms) {
        const horiz = ent.x + ent.w > mp.x + 2 && ent.x < mp.x + mp.w - 2;
        if (horiz && prevBottom <= mp.y + 10 && ent.y + ent.h >= mp.y) {
          ent.y = mp.y - ent.h;
          ent.vy = 0;
          ent.isGrounded = true;
          ent.x += mp.vx * dt;
        }
      }
    }

    // Climbable frozen enemy ice blocks!
    if (isPlayer && !dropThrough && world.enemies) {
      for (const e of world.enemies) {
        if (!e.alive || e.isBoss || e.frozenTimer <= 0) continue;
        const horiz = ent.x + ent.w > e.x + 2 && ent.x < e.x + e.w - 2;
        if (horiz && prevBottom <= e.y + 10 && ent.y + ent.h >= e.y) {
          ent.y = e.y - ent.h;
          ent.vy = 0;
          ent.isGrounded = true;
        }
      }
    }
  } else {
    // Rising head bump check
    const rHead = Math.floor(ent.y / ts);
    for (let c = cStart; c <= cEnd; c++) {
      const t = getTileAt(level, c, rHead);
      if (isPlayer && t === TILES.SECRET) {
        world.revealSecret(c, rHead);
      } else if (isSolidTile(t)) {
        if (isPlayer && t === TILES.CRATE && ent.vy < -400) {
          world.breakCrate(c, rHead, ent);
        }
        ent.y = (rHead + 1) * ts;
        ent.vy = 0;
        break;
      }
    }
  }

  // --- Player special tile interactions (springs, speed pad, hazard, checkpoint, exit) ---
  if (isPlayer) {
    const cx = Math.floor((ent.x + ent.w * 0.5) / ts);
    const cy = Math.floor((ent.y + ent.h * 0.65) / ts);
    const cyFoot = Math.floor((ent.y + ent.h - 2) / ts);
    for (const checkRow of [cy, cyFoot]) {
      const t = getTileAt(level, cx, checkRow);
      if (t === TILES.SPRING_UP) {
        ent.vy = ent.shield === 'water' ? -980 : -880;
        ent.isGrounded = false;
        ent.isStomping = false;
        world.onSpring(ent);
      } else if (t === TILES.SPRING_DIAG) {
        ent.vy = -780;
        ent.vx = 560; // Always launch forward across the hazard gap!
        ent.facing = 1;
        ent.isGrounded = false;
        ent.isStomping = false;
        world.onSpring(ent);
      } else if (t === TILES.SPEED_PAD && ent.isGrounded) {
        ent.vx = (ent.facing >= 0 ? 1 : -1) * Math.max(Math.abs(ent.vx), 600);
        ent.turboTimer = Math.max(ent.turboTimer || 0, 0.9);
      } else if (t === TILES.HAZARD) {
        if (ent.shield !== 'fire') world.damagePlayer(ent, 1);
      } else if (t === TILES.CHECKPOINT) {
        world.activateCheckpoint(cx, checkRow);
      } else if (t === TILES.EXIT) {
        world.reachExit(ent);
      } else if (t === TILES.SECRET) {
        world.revealSecret(cx, checkRow);
      }
    }
  }
}
