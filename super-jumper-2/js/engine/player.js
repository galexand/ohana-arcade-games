// Player physics: coyote time, jump buffering, double-jump, brick head-bonking,
// spring bounce, moving platform carry, Plasma Pistol & Rideable Spacecraft flight.

import { HEROES } from '../data/characters.js';
import { TILES, TILE_SIZE } from '../data/worlds.js';

export function createPlayer(id, heroId, x, y, index = 0) {
  const def = HEROES[heroId] || HEROES.stitch;
  return {
    id,
    heroId: def.id,
    def,
    index,
    x,
    y,
    w: 32,
    h: 38,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    coyoteT: 0,
    jumpBufT: 0,
    jumpsLeft: 2,
    wasJumpHeld: false,
    hearts: 4,
    maxHearts: 4,
    invulnT: 0,
    shield: false,
    pistolAmmo: 0,
    fireCd: 0,
    shipT: 0, // Rideable Galactic Spacecraft fuel seconds!
    friends: [],
    speedBuff: false,
    jumpBuff: false,
    magnetBuff: false,
    // Experiment debuffs (fun & fair!)
    confusedT: 0,
    hyperT: 0,
    halfPowerT: 0,
    napT: 0,
    // Animation
    animT: 0,
    squashX: 1,
    squashY: 1,
    alive: true,
    respawnX: x,
    respawnY: y,
  };
}

export function isSolidTile(t) {
  return t === TILES.GROUND || t === TILES.BRICK || t === TILES.QBLOCK || t === TILES.MBLOCK || t === TILES.USED;
}

export function hurtPlayer(player, dmg = 1, callbacks = {}) {
  if (player.invulnT > 0 || player.shipT > 0) return 'immune';
  if (player.shield) {
    player.shield = false;
    player.invulnT = 1.1;
    callbacks.onShieldBreak?.(player);
    return 'shielded';
  }
  player.hearts = Math.max(0, player.hearts - dmg);
  player.invulnT = 1.25;
  player.vy = -260;
  callbacks.onHurt?.(player);
  if (player.hearts <= 0) {
    player.alive = false;
  }
  return 'hurt';
}

export function stepPlayer(player, input, world, dt, callbacks = {}) {
  if (!player.alive) return;

  if (player.invulnT > 0) player.invulnT = Math.max(0, player.invulnT - dt);
  if (player.fireCd > 0) player.fireCd = Math.max(0, player.fireCd - dt);
  if (player.shipT > 0) player.shipT = Math.max(0, player.shipT - dt);
  if (player.confusedT > 0) player.confusedT = Math.max(0, player.confusedT - dt);
  if (player.hyperT > 0) player.hyperT = Math.max(0, player.hyperT - dt);
  if (player.halfPowerT > 0) player.halfPowerT = Math.max(0, player.halfPowerT - dt);
  if (player.napT > 0) player.napT = Math.max(0, player.napT - dt);

  player.squashX += (1 - player.squashX) * Math.min(1, dt * 12);
  player.squashY += (1 - player.squashY) * Math.min(1, dt * 12);

  // Move input (inverted briefly if Amnesio hit, frozen briefly if Mertle nap!)
  let move = 0;
  if (player.napT <= 0) {
    if (input.left) move -= 1;
    if (input.right) move += 1;
    if (player.confusedT > 0) move = -move;
  }
  if (move !== 0) player.facing = move > 0 ? 1 : -1;

  // Effective speed & jump multipliers
  let spdMult = 1;
  if (player.speedBuff) spdMult *= 1.22;
  if (player.hyperT > 0) spdMult *= 1.65;
  if (player.halfPowerT > 0) spdMult *= 0.62;
  if (player.shipT > 0) spdMult *= 1.35;

  let jumpMult = 1;
  if (player.jumpBuff) jumpMult *= 1.22;
  if (player.halfPowerT > 0) jumpMult *= 0.78;

  const targetVx = move * player.def.speed * spdMult;
  player.vx += (targetVx - player.vx) * Math.min(1, dt * (player.grounded ? 16 : 9));

  // SPACECRAFT HOVER-FLIGHT MODE!
  if (player.shipT > 0) {
    const hoverVy = input.jump ? -240 : input.down ? 220 : Math.sin(player.animT * 5) * 35;
    player.vy += (hoverVy - player.vy) * Math.min(1, dt * 10);
    player.grounded = false;
  } else {
    // Jump buffer & coyote time
    const jumpPressed = Boolean(input.jump && !player.wasJumpHeld);
    player.wasJumpHeld = Boolean(input.jump);
    if (jumpPressed && player.napT <= 0) player.jumpBufT = 0.13;
    if (player.jumpBufT > 0) player.jumpBufT = Math.max(0, player.jumpBufT - dt);

    if (player.grounded) {
      player.coyoteT = 0.12;
      player.jumpsLeft = 2;
    } else if (player.coyoteT > 0) {
      player.coyoteT = Math.max(0, player.coyoteT - dt);
    }

    if (player.jumpBufT > 0) {
      if (player.coyoteT > 0) {
        player.vy = player.def.jumpVy * jumpMult;
        player.grounded = false;
        player.coyoteT = 0;
        player.jumpBufT = 0;
        player.jumpsLeft = 1;
        player.squashX = 0.8;
        player.squashY = 1.22;
        callbacks.onJump?.(player, false);
      } else if (player.jumpsLeft > 0) {
        player.vy = player.def.jumpVy * 0.92 * jumpMult;
        player.jumpBufT = 0;
        player.jumpsLeft -= 1;
        player.squashX = 0.82;
        player.squashY = 1.2;
        callbacks.onJump?.(player, true);
      }
    }

    // Variable jump height cut when releasing button early
    if (!input.jump && player.vy < -180) {
      player.vy *= Math.pow(0.28, dt * 5);
    }

    player.vy += player.def.gravity * dt;
    if (player.vy > 780) player.vy = 780;
  }

  // Firing Plasma Pistol OR twin Spacecraft lasers
  if (input.fire && player.fireCd <= 0 && (player.pistolAmmo > 0 || player.shipT > 0)) {
    player.fireCd = player.shipT > 0 ? 0.18 : 0.24;
    if (player.shipT <= 0) player.pistolAmmo = Math.max(0, player.pistolAmmo - 1);
    world.spawnPlayerLaser(player);
    callbacks.onFire?.(player);
  }

  // Horizontal move & tile collision
  const grid = world.level.grid;
  const rows = world.level.rows;
  const cols = world.level.cols;
  player.x += player.vx * dt;
  player.x = Math.max(player.w * 0.5, Math.min(world.level.widthPx - player.w * 0.5, player.x));

  const checkTile = (col, row) => {
    if (col < 0 || col >= cols || row < 0 || row >= rows) return TILES.EMPTY;
    return grid[row][col];
  };

  const leftCol = Math.floor((player.x - player.w * 0.5) / TILE_SIZE);
  const rightCol = Math.floor((player.x + player.w * 0.5 - 1) / TILE_SIZE);
  const topRow = Math.floor((player.y - player.h * 0.5) / TILE_SIZE);
  const botRow = Math.floor((player.y + player.h * 0.5 - 1) / TILE_SIZE);

  for (let r = topRow; r <= botRow; r++) {
    if (player.vx > 0 && isSolidTile(checkTile(rightCol, r))) {
      player.x = rightCol * TILE_SIZE - player.w * 0.5;
      player.vx = 0;
    } else if (player.vx < 0 && isSolidTile(checkTile(leftCol, r))) {
      player.x = (leftCol + 1) * TILE_SIZE + player.w * 0.5;
      player.vx = 0;
    }
  }

  // Vertical move & tile collision (incl. head-bonk `?` and `M` blocks!)
  const wasGrounded = player.grounded;
  player.grounded = false;
  player.y += player.vy * dt;

  const lCol2 = Math.floor((player.x - player.w * 0.44) / TILE_SIZE);
  const rCol2 = Math.floor((player.x + player.w * 0.44 - 1) / TILE_SIZE);
  const tRow2 = Math.floor((player.y - player.h * 0.5) / TILE_SIZE);
  const bRow2 = Math.floor((player.y + player.h * 0.5 - 1) / TILE_SIZE);

  if (player.vy >= 0) {
    for (let c = lCol2; c <= rCol2; c++) {
      const tile = checkTile(c, bRow2);
      if (isSolidTile(tile)) {
        player.y = bRow2 * TILE_SIZE - player.h * 0.5;
        player.vy = 0;
        player.grounded = true;
        if (!wasGrounded) { player.squashX = 1.22; player.squashY = 0.8; }
        break;
      }
      if (tile === TILES.SPRING) {
        player.y = bRow2 * TILE_SIZE - player.h * 0.5;
        player.vy = -710;
        player.grounded = false;
        player.jumpsLeft = 1;
        player.squashX = 0.72;
        player.squashY = 1.3;
        callbacks.onSpring?.(player);
        break;
      }
      if (tile === TILES.SPIKE) {
        hurtPlayer(player, 1, callbacks);
        player.vy = -340;
        break;
      }
    }
    // Check moving platforms (one-way top)
    if (!player.grounded) {
      for (const mp of world.movingPlatforms) {
        if (
          player.x + player.w * 0.4 > mp.x &&
          player.x - player.w * 0.4 < mp.x + mp.w &&
          player.y + player.h * 0.5 >= mp.y &&
          player.y + player.h * 0.5 <= mp.y + 18
        ) {
          player.y = mp.y - player.h * 0.5;
          player.vy = 0;
          player.grounded = true;
          player.x += (mp.dx || 0);
          break;
        }
      }
    }
  } else {
    for (let c = lCol2; c <= rCol2; c++) {
      const tile = checkTile(c, tRow2);
      if (isSolidTile(tile)) {
        player.y = (tRow2 + 1) * TILE_SIZE + player.h * 0.5;
        player.vy = 60;
        if (tile === TILES.QBLOCK || tile === TILES.MBLOCK) {
          world.bonkBlock(c, tRow2, tile, player);
        } else {
          callbacks.onBrick?.(c, tRow2);
        }
        break;
      }
    }
  }

  // Pit fall recovery -> respawn at last checkpoint with 1 heart lost
  if (player.y > world.level.heightPx + 80) {
    hurtPlayer(player, 1, callbacks);
    if (player.alive) {
      player.x = player.respawnX;
      player.y = player.respawnY - 40;
      player.vx = 0;
      player.vy = 0;
    }
  }

  player.animT += dt * (Math.abs(player.vx) > 20 ? 10 : 3);
}
