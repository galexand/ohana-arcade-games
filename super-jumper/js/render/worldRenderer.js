// Renders tiles, springs, moving platforms, checkpoints, goal house, entities,
// laser bolts, particles, coin magnet beams & floating popups.

import { TILES, TILE_SIZE } from '../data/worlds.js';
import { drawWorldBackdrop } from './backgrounds.js';
import { drawHeroSprite, drawFriendSprite, drawEnemySprite, drawBossSprite, drawOhanaHouseGoal } from './sprites.js';

export function renderWorldFrame(ctx, world, vpW, vpH, camX, timeMs) {
  ctx.save();
  drawWorldBackdrop(ctx, world.level.meta, camX, vpW, vpH, timeMs);

  // Vertically center the 10-row world cleanly inside the viewport
  const scaleY = Math.min(1.15, Math.max(0.72, vpH / (world.level.heightPx)));
  const offY = (vpH - world.level.heightPx * scaleY) * 0.5;
  const shakeX = world.shakeT > 0 ? Math.sin(timeMs * 0.09) * world.shakeT * 24 : 0;

  ctx.translate(shakeX, offY);
  ctx.scale(scaleY, scaleY);
  ctx.translate(-camX, 0);

  const meta = world.level.meta;
  const grid = world.level.grid;
  const visLeft = Math.max(0, Math.floor(camX / TILE_SIZE) - 2);
  const visRight = Math.min(world.level.cols - 1, Math.ceil((camX + vpW / scaleY) / TILE_SIZE) + 2);

  // Tiles (with bonk bounce offsets & spring squash animation!)
  const bonkOff = (c, r) => {
    const b = world.bonkOffsets?.find(x => x.col === c && x.row === r);
    return b ? -Math.sin((b.t / 0.18) * Math.PI) * 9 : 0;
  };
  const springSq = (c, r) => {
    const sp = world.springAnims?.find(x => x.col === c && x.row === r);
    return sp ? Math.sin((sp.t / 0.24) * Math.PI) * 8 : 0;
  };
  for (let r = 0; r < world.level.rows; r++) {
    for (let c = visLeft; c <= visRight; c++) {
      const t = grid[r][c];
      if (t === TILES.EMPTY) continue;
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE + bonkOff(c, r);
      if (t === TILES.GROUND) {
        ctx.fillStyle = meta.groundBody;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        if (r === 8) {
          ctx.fillStyle = meta.groundTop;
          ctx.fillRect(x, y, TILE_SIZE, 10);
        }
      } else if (t === TILES.BRICK) {
        ctx.fillStyle = '#b45309'; ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        ctx.beginPath(); ctx.moveTo(x + 2, y + TILE_SIZE * 0.5); ctx.lineTo(x + TILE_SIZE - 2, y + TILE_SIZE * 0.5); ctx.stroke();
      } else if (t === TILES.QBLOCK || t === TILES.MBLOCK) {
        ctx.fillStyle = t === TILES.QBLOCK ? '#facc15' : '#f472b6';
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.fillStyle = '#1e1b4b'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(t === TILES.QBLOCK ? '?' : 'M', x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 1);
      } else if (t === TILES.USED) {
        ctx.fillStyle = '#64748b'; ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      } else if (t === TILES.SPRING) {
        const sq = springSq(c, r);
        ctx.fillStyle = '#ec4899';
        ctx.fillRect(x + 6, y + 22 + sq * 0.5, TILE_SIZE - 12, Math.max(6, 14 - sq * 0.5));
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x + 2, y + 14 + sq, TILE_SIZE - 4, 10);
      } else if (t === TILES.SPIKE) {
        ctx.fillStyle = '#e2e8f0';
        for (let k = 0; k < 3; k++) {
          const sx = x + k * 14 + 2;
          ctx.beginPath(); ctx.moveTo(sx, y + TILE_SIZE); ctx.lineTo(sx + 6, y + 14); ctx.lineTo(sx + 12, y + TILE_SIZE); ctx.closePath(); ctx.fill();
        }
      }
    }
  }

  // Moving platforms
  for (const mp of world.movingPlatforms) {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(mp.x, mp.y, mp.w, mp.h);
    ctx.fillStyle = '#fff';
    ctx.fillRect(mp.x + 4, mp.y + 3, mp.w - 8, 4);
  }

  // Checkpoints
  for (const cp of world.checkpoints) {
    ctx.fillStyle = '#78350f'; ctx.fillRect(cp.x - 4, cp.y - 48, 8, 48);
    ctx.fillStyle = cp.lit ? '#4ade80' : '#94a3b8';
    ctx.beginPath(); ctx.arc(cp.x, cp.y - 52, 11, 0, Math.PI * 2); ctx.fill();
  }

  // Goal Ohana House
  drawOhanaHouseGoal(ctx, world.level.goal.x, world.level.goal.y);

  // Coins
  for (const c of world.level.coins) {
    if (c.collected) continue;
    const rx = Math.max(3, Math.abs(Math.cos(timeMs * 0.005 + c.x * 0.02)) * 9);
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.5; ctx.stroke();
  }

  // Pickups (Friends, Plasma Pistol, Rideable Spacecraft)
  for (const pk of world.level.pickups) {
    if (pk.collected) continue;
    if (pk.type === 'friend') {
      drawFriendSprite(ctx, pk.friendCode, pk.x, pk.y, timeMs);
    } else {
      const bob = Math.sin(timeMs * 0.006 + pk.x) * 4;
      ctx.fillStyle = pk.type === 'ship' ? '#ef4444' : '#38bdf8';
      ctx.beginPath(); ctx.arc(pk.x, pk.y + bob, 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pk.type === 'ship' ? '🛸' : '✦', pk.x, pk.y + bob + 1);
    }
  }

  // Block sprouts
  for (const sp of world.sprouts) {
    ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(sp.kind === 'panini' ? '🥪' : '🍦', sp.x, sp.y);
  }

  // Enemies
  for (const en of world.enemies) {
    if (en.alive) drawEnemySprite(ctx, en, en.x, en.y, timeMs);
  }

  // Boss
  if (world.boss && world.boss.alive) {
    drawBossSprite(ctx, world.boss, world.boss.x, world.boss.y, timeMs);
  }

  // Pleakley golden coin magnet aura & tether beams!
  for (const p of world.players) {
    if (!p.alive || !p.magnetBuff) continue;
    ctx.save();
    ctx.strokeStyle = `rgba(250, 204, 21, ${0.28 + 0.14 * Math.sin(timeMs * 0.008)})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(p.x, p.y, 175, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    for (const c of world.level.coins) {
      if (c.collected) continue;
      if (Math.hypot(p.x - c.x, p.y - c.y) < 175) {
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(c.x, c.y); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Players
  for (const p of world.players) {
    if (p.alive) drawHeroSprite(ctx, p, p.x, p.y, timeMs);
  }

  // Player plasma shots
  for (const s of world.playerShots) {
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Enemy shots
  for (const sh of world.enemyShots) {
    ctx.fillStyle = sh.kind === 'sonic' ? '#f472b6' : sh.kind === 'sandwich' ? '#eab308' : '#ef4444';
    ctx.beginPath(); ctx.arc(sh.x, sh.y, sh.kind === 'plasma' ? 8 : 10, 0, Math.PI * 2); ctx.fill();
  }

  // Particles
  for (const pt of world.particles) {
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2); ctx.fill();
  }

  // Floating popups
  for (const pop of world.popups) {
    ctx.globalAlpha = Math.min(1, pop.life * 1.4);
    ctx.font = '900 15px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a'; ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
    ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
