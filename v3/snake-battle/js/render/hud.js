import { drawConfettiOverlay } from '../../../shared/engine.js';
import { ARENA_W, ARENA_H, COMBO_WINDOW, headOf, lengthSegs } from '../engine/snake.js';
import { POWERUPS, POWERUP_TYPES } from '../data/arenas.js';
import { t } from '../i18n.js';

function drawGlassPill(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = 'rgba(6, 15, 24, 0.76)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function drawMinimap(ctx, world, x, y, size) {
  ctx.save();
  drawGlassPill(ctx, x, y, size, size, 12);
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, size - 2, size - 2, 11);
  ctx.clip();
  const sx = size / ARENA_W;
  const sy = size / ARENA_H;

  // Biome feature markers
  if (world.biomeFeatures) {
    for (const feat of world.biomeFeatures) {
      ctx.fillStyle = feat.kind === 'wormhole'
        ? feat.color
        : (feat.kind === 'vent' ? 'rgba(249,115,22,0.55)' : 'rgba(56,189,248,0.32)');
      ctx.beginPath();
      ctx.arc(x + feat.x * sx, y + feat.y * sy, Math.max(2.2, feat.r * sx), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Battle Royale safe-zone circle
  if (world.stormActive && world.stormCenter) {
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(
      x + world.stormCenter.x * sx,
      y + world.stormCenter.y * sy,
      Math.min(size * 0.7, world.stormRadius * sx),
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  }

  // Candy dots (sampled)
  ctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
  for (let i = 0; i < world.candies.length; i += 4) {
    const c = world.candies[i];
    ctx.fillRect(x + c.x * sx, y + c.y * sy, 1.8, 1.8);
  }

  // Powerups
  for (const pu of world.powerups) {
    const def = POWERUPS[pu.type];
    ctx.fillStyle = def ? def.color : '#fff';
    ctx.beginPath();
    ctx.arc(x + pu.x * sx, y + pu.y * sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Snakes
  for (const s of world.snakes) {
    if (!s.alive) continue;
    const h = headOf(s);
    if (s.isBoss) {
      ctx.fillStyle = '#ff2a55';
      const pulse = 4 + Math.sin(world.runTime * 10) * 1.4;
      ctx.beginPath();
      ctx.arc(x + h.x * sx, y + h.y * sy, pulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.kind === 'player') {
      ctx.fillStyle = s.isPlayer2 ? '#fb923c' : '#38bdf8';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x + h.x * sx, y + h.y * sy, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = s.kind === 'robot' ? '#fb7185' : '#4ade80';
      ctx.beginPath();
      ctx.arc(x + h.x * sx, y + h.y * sy, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawActiveEffects(ctx, snake, x, y, alignRight = false) {
  let offsetY = 0;
  ctx.save();
  ctx.font = '800 11px -apple-system, sans-serif';
  ctx.textBaseline = 'middle';

  // Slipstream drafting indicator pill
  if (snake.slipstream > 0.22) {
    const w = 112;
    const bx = alignRight ? x - w : x;
    const by = y + offsetY;
    drawGlassPill(ctx, bx, by, w, 22, 999);
    ctx.fillStyle = '#22d3ee';
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.roundRect(bx + 2, by + 2, (w - 4) * snake.slipstream, 18, 999);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#a5f3fc';
    ctx.textAlign = 'left';
    ctx.fillText(t('slipstreamTag'), bx + 8, by + 11.5);
    offsetY += 27;
  }

  for (const k of POWERUP_TYPES) {
    const rem = snake.effects[k];
    if (rem <= 0) continue;
    const def = POWERUPS[k];
    const maxDur = def.duration * (snake.perk?.powerupDurMult || 1);
    const w = 98;
    const bx = alignRight ? x - w : x;
    const by = y + offsetY;
    drawGlassPill(ctx, bx, by, w, 24, 999);
    const pct = Math.max(0, Math.min(1, rem / maxDur));
    ctx.fillStyle = def.color;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.roundRect(bx + 2, by + 2, (w - 4) * pct, 20, 999);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.fillText(`${def.icon} ${t(def.labelKey)} ${rem.toFixed(0)}s`, bx + 8, by + 12.5);
    offsetY += 29;
  }
  ctx.restore();
}

function drawPlayerCard(ctx, snake, best, x, y, w, subtitle = null) {
  const hasCombo = snake.combo >= 2 && snake.comboT > 0;
  const h = hasCombo ? 84 : 66;
  ctx.save();
  drawGlassPill(ctx, x, y, w, h, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  const px = x + 11;
  ctx.font = '900 11px -apple-system, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(subtitle || `${t('scoreLabel')} / ${t('bestLabel')} ${Math.max(best, snake.score)}`, px, y + 8);

  ctx.font = '900 20px -apple-system, sans-serif';
  ctx.fillStyle = '#4ade80';
  ctx.fillText(String(snake.score), px, y + 23);

  ctx.font = '800 11.5px -apple-system, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`${t('lengthLabel')}: ${lengthSegs(snake)}   ${t('killsLabel')}: ${snake.kills}`, px, y + 48);

  if (hasCombo) {
    const comboWin = COMBO_WINDOW * (snake.perk?.comboWindowMult || 1);
    const pct = Math.max(0, Math.min(1, snake.comboT / comboWin));
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(px, y + 69, w - 22, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(px, y + 69, (w - 22) * pct, 6);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#facc15';
    ctx.font = '900 11px -apple-system, sans-serif';
    ctx.fillText(`${t('comboLabel')} x${snake.combo}`, x + w - 11, y + 24);
  }
  ctx.restore();
  return y + h;
}

export function drawHUD(ctx, world, W, H, topBar, best, celebrateT = 0) {
  const pad = 12;
  const topY = topBar + pad;

  if (celebrateT > 0) {
    drawConfettiOverlay(ctx, W, H, celebrateT, 44);
  }

  if (world.mode === '2p') {
    const p1 = world.getPlayer(0);
    const p2 = world.getPlayer(1);
    const cardW = Math.min(190, Math.max(138, W * 0.36));

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2, topBar);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    ctx.restore();

    if (p1) {
      const yNext = drawPlayerCard(ctx, p1, best, pad, topY, cardW, `P1 • ${t('p1Keys')}`);
      drawActiveEffects(ctx, p1, pad, yNext + 6, false);
    }
    if (p2) {
      const yNext = drawPlayerCard(ctx, p2, best, W - cardW - pad, topY, cardW, `P2 • ${t('p2Keys')}`);
      drawActiveEffects(ctx, p2, W - pad, yNext + 6, true);
    }

    const mmSize = Math.max(82, Math.min(118, Math.min(W, H) * 0.19));
    drawMinimap(ctx, world, W / 2 - mmSize / 2, H - mmSize - 12, mmSize);
    return;
  }

  const p1 = world.getPlayer(0);
  const cardW = Math.min(200, Math.max(152, W * 0.32));
  if (p1) {
    const yNext = drawPlayerCard(ctx, p1, best, pad, topY, cardW);
    drawActiveEffects(ctx, p1, pad, yNext + 6, false);
  }

  // Battle Royale live survivor badge at top-center
  if (world.mode === 'royale') {
    ctx.save();
    const pillW = 148;
    const pillH = 30;
    const px = W / 2 - pillW / 2;
    drawGlassPill(ctx, px, topY, pillW, pillH, 999);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 12px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`👑 ${t('royaleAlive', { n: `${world.royaleAlive}/${world.royaleTotal}` })}`, W / 2, topY + pillH / 2);
    ctx.restore();
  }

  // Top-right Live Leaderboard Top 5
  const top5 = world.getLeaderboardTop5();
  const lbW = Math.min(194, Math.max(148, W * 0.28));
  const rowH = 18;
  const lbH = 26 + top5.length * rowH;
  const lbX = W - lbW - pad;
  ctx.save();
  drawGlassPill(ctx, lbX, topY, lbW, lbH, 12);
  ctx.font = '900 10px -apple-system, sans-serif';
  ctx.fillStyle = '#facc15';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('🏆 ARENA TOP 5', lbX + 10, topY + 7);
  ctx.font = '700 11px -apple-system, sans-serif';
  top5.forEach((entry, idx) => {
    const ry = topY + 24 + idx * rowH;
    const isMe = p1 && entry.id === p1.id;
    ctx.fillStyle = entry.isBoss ? '#fda4af' : (isMe ? '#38bdf8' : '#e2e8f0');
    ctx.textAlign = 'left';
    const shortName = entry.name.length > 12 ? entry.name.slice(0, 12) : entry.name;
    ctx.fillText(`${idx + 1}. ${shortName}`, lbX + 10, ry);
    ctx.textAlign = 'right';
    ctx.fillText(String(entry.length), lbX + lbW - 10, ry);
  });
  ctx.restore();

  const mmSize = Math.max(88, Math.min(132, Math.min(W, H) * 0.21));
  if (H > 540) {
    drawMinimap(ctx, world, W - mmSize - pad, topY + lbH + 10, mmSize);
  } else {
    drawMinimap(ctx, world, pad, H - mmSize - pad, mmSize);
  }

  // Spawn grace message (offset below Royale pill if in Royale mode)
  if (p1 && p1.alive && p1.spawnGraceT > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '900 15px -apple-system, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.fillStyle = '#86efac';
    const msg = t('getReady');
    const gy = world.mode === 'royale' ? topY + 36 : topY + 4;
    ctx.strokeText(msg, W / 2, gy);
    ctx.fillText(msg, W / 2, gy);
    ctx.restore();
  }

  // Boss incoming warning banner
  if (world.bossAlertT > 0) {
    const pulse = 0.72 + 0.28 * Math.sin(world.runTime * 12);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const bw = Math.min(W - 40, 380);
    const bh = 42;
    const bx = W / 2 - bw / 2;
    const by = topY + 44;
    ctx.fillStyle = 'rgba(127, 29, 29, 0.85)';
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe4e6';
    ctx.font = '900 14px -apple-system, sans-serif';
    ctx.fillText(t('bossIncoming'), W / 2, by + bh / 2);
    ctx.restore();
  }
}
