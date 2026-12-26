// Frustum-culled world renderer: beveled tiles, slopes, animated springs/conveyors,
// speed pads, secret shimmer, moving platforms, projectiles, particles & popups.

import { TILES, TILE_SIZE } from '../data/levels.js';
import { drawWorldBackground } from './backgrounds.js';
import { drawRabbitSprite, drawEnemySprite, drawBossSprite, drawPickupSprite, drawPrincessEvaSprite } from './sprites.js';

export function renderWorld(ctx, world, viewW, viewH, cam, timeMs = 0) {
  const timeSec = timeMs * 0.001;
  const level = world.level;
  const ts = level.tileSize || TILE_SIZE;
  const meta = level.meta;

  const shakeX = world.screenShake > 0 ? (Math.random() - 0.5) * world.screenShake : 0;
  const shakeY = world.screenShake > 0 ? (Math.random() - 0.5) * world.screenShake : 0;

  // Background parallax in screen space
  drawWorldBackground(ctx, meta, cam.x, viewW, viewH, timeSec);

  ctx.save();
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x + shakeX, -cam.y + shakeY);

  const c0 = Math.max(0, Math.floor(cam.x / ts) - 1);
  const c1 = Math.min(level.cols - 1, Math.ceil((cam.x + viewW / cam.zoom) / ts) + 1);
  const r0 = Math.max(0, Math.floor(cam.y / ts) - 1);
  const r1 = Math.min(level.rows - 1, Math.ceil((cam.y + viewH / cam.zoom) / ts) + 1);

  // 1. Tiles
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const t = level.grid[r][c];
      if (t === TILES.EMPTY) continue;
      const x = c * ts;
      const y = r * ts;

      if (t === TILES.SOLID || t === TILES.SECRET) {
        ctx.fillStyle = meta.groundColor;
        ctx.fillRect(x, y, ts + 0.5, ts + 0.5);
        if (r === 0 || level.grid[r - 1][c] === TILES.EMPTY || t === TILES.SECRET) {
          ctx.fillStyle = meta.topColor;
          ctx.fillRect(x, y, ts + 0.5, 9);
          // Subtle biome surface accent dots / blades
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          if ((c + r) % 2 === 0) ctx.fillRect(x + 6, y + 12, 8, 3);
          if (level.worldIdx === 1 && (c % 3 === 0)) {
            ctx.fillStyle = 'rgba(56,189,248,0.28)';
            ctx.fillRect(x + 18, y + 16, 4, 14);
          } else if (level.worldIdx === 5 && (c % 2 === 0)) {
            ctx.fillStyle = 'rgba(250,204,21,0.22)';
            ctx.fillRect(x + 2, y + 14, 12, 4);
          }
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, ts, ts);
        if (t === TILES.SECRET) {
          const glow = 0.14 + Math.sin(timeSec * 4 + c) * 0.1;
          ctx.fillStyle = `rgba(192, 132, 252, ${glow.toFixed(2)})`;
          ctx.fillRect(x, y, ts, ts);
        }
      } else if (t === TILES.ONEWAY) {
        ctx.fillStyle = meta.topColor;
        ctx.fillRect(x, y, ts + 0.5, 11);
        ctx.fillStyle = meta.groundColor;
        ctx.fillRect(x, y + 11, ts + 0.5, 6);
      } else if (t === TILES.CRATE) {
        ctx.fillStyle = '#92400e';
        ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(x + 3, y + 3, ts - 6, ts - 6);
        ctx.beginPath(); ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + ts - 4, y + ts - 4); ctx.stroke();
      } else if (t === TILES.SPRING_UP || t === TILES.SPRING_DIAG) {
        const bounce = Math.sin(timeSec * 8) * 2;
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + 8, y + ts - 4); ctx.lineTo(x + ts - 8, y + ts * 0.5 + bounce); ctx.lineTo(x + 8, y + ts * 0.25 + bounce); ctx.stroke();
        ctx.fillStyle = t === TILES.SPRING_DIAG ? '#38bdf8' : '#ef4444';
        ctx.fillRect(x + 4, y + 4 + bounce, ts - 8, 12);
      } else if (t === TILES.CONVEYOR_R || t === TILES.CONVEYOR_L) {
        ctx.fillStyle = '#1e293b'; ctx.fillRect(x, y, ts + 0.5, ts + 0.5);
        const dir = t === TILES.CONVEYOR_R ? 1 : -1;
        const off = ((timeSec * 60 * dir) % 18 + 18) % 18;
        ctx.fillStyle = '#facc15';
        for (let k = -18; k < ts + 18; k += 18) {
          ctx.fillRect(x + k + off, y + 10, 8, 6);
        }
      } else if (t === TILES.ICE) {
        ctx.fillStyle = '#7dd3fc'; ctx.fillRect(x, y, ts + 0.5, ts + 0.5);
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x + 4, y + 4, ts - 12, 8);
      } else if (t === TILES.SPEED_PAD) {
        ctx.fillStyle = '#0f172a'; ctx.fillRect(x, y + ts - 16, ts, 16);
        const glow = 0.65 + Math.sin(timeSec * 12) * 0.35;
        ctx.fillStyle = `rgba(34, 211, 238, ${glow.toFixed(2)})`;
        ctx.fillRect(x + 4, y + ts - 12, ts - 8, 8);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('»', x + ts * 0.5, y + ts - 4.5);
      } else if (t === TILES.HAZARD) {
        ctx.fillStyle = '#ef4444';
        for (let s = 0; s < 3; s++) {
          ctx.beginPath();
          ctx.moveTo(x + s * (ts / 3), y + ts);
          ctx.lineTo(x + (s + 0.5) * (ts / 3), y + 10);
          ctx.lineTo(x + (s + 1) * (ts / 3), y + ts);
          ctx.closePath(); ctx.fill();
        }
      } else if (t === TILES.CHECKPOINT) {
        const hit = world.activatedCheckpoints.has(`${c},${r}`);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(x + ts * 0.45, y - 10, 6, ts + 10);
        ctx.fillStyle = hit ? '#22c55e' : '#f59e0b';
        ctx.beginPath(); ctx.moveTo(x + ts * 0.45 + 6, y - 10); ctx.lineTo(x + ts - 2, y + 4); ctx.lineTo(x + ts * 0.45 + 6, y + 18); ctx.closePath(); ctx.fill();
      } else if (t === TILES.EXIT) {
        ctx.fillStyle = '#fde047'; ctx.fillRect(x + ts * 0.45, y - 24, 6, ts + 24);
        ctx.fillStyle = (world.boss && world.boss.alive) ? '#64748b' : '#22c55e';
        ctx.fillRect(x + 6, y - 22, ts - 8, 22);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText((world.boss && world.boss.alive) ? '🔒' : 'EXIT', x + ts * 0.5, y - 8);
        // Princess Eva rescue setpiece right beside World 6's Exit!
        if (level.worldIdx === 5) {
          drawPrincessEvaSprite(ctx, x - ts * 0.85, y + ts * 0.42, 48, {
            caged: Boolean(world.boss && world.boss.alive),
            timeSec,
          });
        }
      } else if (t === TILES.SLOPE_UP) {
        ctx.fillStyle = meta.groundColor;
        ctx.beginPath(); ctx.moveTo(x, y + ts); ctx.lineTo(x + ts, y); ctx.lineTo(x + ts, y + ts); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = meta.topColor; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(x, y + ts); ctx.lineTo(x + ts, y); ctx.stroke();
      } else if (t === TILES.SLOPE_DOWN) {
        ctx.fillStyle = meta.groundColor;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + ts, y + ts); ctx.lineTo(x, y + ts); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = meta.topColor; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + ts, y + ts); ctx.stroke();
      }
    }
  }

  // 2. Moving platforms
  for (const mp of world.movingPlatforms) {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(mp.x, mp.y, mp.w, mp.h);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(mp.x, mp.y, mp.w, 5);
  }

  // 3. Pickups
  for (const pk of world.pickups) {
    if (pk.alive) drawPickupSprite(ctx, pk, timeSec);
  }

  // 4. Enemies & Boss (with hit-flash & windup glow telegraph!)
  for (const e of world.enemies) {
    if (!e.alive) continue;
    drawEnemySprite(ctx, e, timeSec);
    if (e.hitFlashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.restore();
    }
  }
  if (world.boss && world.boss.alive) {
    const b = world.boss;
    if (b.windupTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.6 + Math.sin(timeSec * 30) * 0.35;
      ctx.beginPath();
      ctx.arc(b.x + b.w * 0.5, b.y + b.h * 0.5, Math.max(b.w, b.h) * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawBossSprite(ctx, b, timeSec);
    if (b.hitFlashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.restore();
    }
  }

  // 5. Players & Turbo afterimages
  for (const p of world.players) {
    if (!p.alive) continue;
    for (const ghost of p.afterimages) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ghost.life * 2);
      drawRabbitSprite(ctx, p.charId, ghost.x + p.w * 0.5, ghost.y + p.h * 0.5, 44, {
        facing: p.facing, animTime: p.animTime, weaponId: p.weaponId,
      });
      ctx.restore();
    }
    if (p.invulnTimer > 0 && Math.floor(timeSec * 14) % 2 === 0) continue;
    const isHeli = p.char.airSpecial === 'helicopter' && !p.isGrounded && p.vy > 100 && p.prevJumpHeld;
    drawRabbitSprite(ctx, p.charId, p.x + p.w * 0.5, p.y + p.h * 0.52, 44, {
      facing: p.facing,
      animTime: p.animTime,
      isMoving: Math.abs(p.vx) > 25,
      isAir: !p.isGrounded,
      isStomping: p.isStomping,
      isDucking: p.isDucking,
      isSpecial: p.specialTimer > 0,
      isSugar: p.sugarTimer > 0,
      isHelicopter: isHeli,
      weaponId: p.weaponId,
      shield: p.shield,
      frozen: p.frozenTimer > 0,
    });
  }

  // 6. Projectiles with trails
  for (const pr of world.projectiles) {
    if (pr.trail.length > 1) {
      ctx.strokeStyle = pr.color;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = pr.r;
      ctx.beginPath();
      pr.trail.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = pr.color;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); ctx.fill();
  }

  // 7. Particles & popups
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  ctx.font = '900 15px sans-serif';
  ctx.textAlign = 'center';
  for (const pop of world.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / 0.9);
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}
