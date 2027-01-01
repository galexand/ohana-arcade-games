import { drawConfettiOverlay } from '../../../shared/engine.js';
import { STORE_THEMES } from '../data/levels.js';
import { getLang, t } from '../i18n.js';

export function chromeMetrics(H) {
  const compact = H < 480;
  return { topBar: compact ? 38 : 50, hudH: compact ? 32 : 42 };
}

export function drawTurnCues(ctx, world, W, H) {
  const jL = world.getActiveJunction('L');
  const jR = world.getActiveJunction('R');
  if (!jL && !jR) return;
  const pulse = 0.65 + 0.35 * Math.sin(world.elapsed * 9);
  ctx.save();
  ctx.font = '900 40px -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = pulse;
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(10, 20, 38, 0.88)';
  if (jL) {
    const hasGoal = world.corridorHasObjective ? world.corridorHasObjective(jL.to) : false;
    ctx.fillStyle = hasGoal ? '#facc15' : '#4ade80';
    ctx.strokeText('↰', W * 0.25, H * 0.50);
    ctx.fillText('↰', W * 0.25, H * 0.50);
  }
  if (jR) {
    const hasGoal = world.corridorHasObjective ? world.corridorHasObjective(jR.to) : false;
    ctx.fillStyle = hasGoal ? '#facc15' : '#4ade80';
    ctx.strokeText('↱', W * 0.75, H * 0.50);
    ctx.fillText('↱', W * 0.75, H * 0.50);
  }
  ctx.restore();
}

export function drawMiniMap(ctx, world, W, H) {
  const graph = world.graph;
  if (!graph || !graph.mapLayout) return;
  const { topBar, hudH } = chromeMetrics(H);
  const compact = H < 480;
  const boxW = compact ? 118 : 148;
  const boxH = compact ? 92 : 122;
  const boxX = W - boxW - 12;
  const boxY = topBar + hudH + 6;

  ctx.save();
  ctx.fillStyle = 'rgba(10, 20, 38, 0.86)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  const ids = Object.keys(graph.corridors);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  ids.forEach((id) => {
    const c = graph.corridors[id];
    const L = graph.mapLayout[id];
    if (!L) return;
    const ex = L.origin.x + L.dir.x * c.length;
    const ey = L.origin.y + L.dir.y * c.length;
    minX = Math.min(minX, L.origin.x, ex);
    maxX = Math.max(maxX, L.origin.x, ex);
    minY = Math.min(minY, L.origin.y, ey);
    maxY = Math.max(maxY, L.origin.y, ey);
  });

  const pad = 22;
  const scale = Math.min((boxW - pad * 2) / Math.max(1, maxX - minX), (boxH - pad * 2) / Math.max(1, maxY - minY));
  const toPx = (x, y) => ({
    x: boxX + pad + (x - minX) * scale,
    y: boxY + pad + (y - minY) * scale,
  });

  ids.forEach((id) => {
    const c = graph.corridors[id];
    const L = graph.mapLayout[id];
    if (!L) return;
    const p0 = toPx(L.origin.x, L.origin.y);
    const p1 = toPx(L.origin.x + L.dir.x * c.length, L.origin.y + L.dir.y * c.length);
    const hasRemaining = c.products.some((pr) => world.level.targetItems.includes(pr.id) && !world.player.cart.includes(pr.id));
    ctx.strokeStyle = hasRemaining ? '#facc15' : 'rgba(148, 163, 184, 0.58)';
    ctx.lineWidth = id === world.player.corridorId ? 4.2 : 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();

    if (c.hasCheckout) {
      ctx.fillStyle = world.hasAllItems() ? '#4ade80' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, world.hasAllItems() ? 5.2 : 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const curL = graph.mapLayout[world.player.corridorId];
  if (curL) {
    const pp = toPx(curL.origin.x + curL.dir.x * world.player.z, curL.origin.y + curL.dir.y * world.player.z);
    const ang = Math.atan2(curL.dir.y, curL.dir.x);
    ctx.save();
    ctx.translate(pp.x, pp.y);
    ctx.rotate(ang);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(7.5, 0);
    ctx.lineTo(-4.5, 4.8);
    ctx.lineTo(-4.5, -4.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = '#93c5fd';
  ctx.font = '900 9px -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`🗺 ${t('mapLabel')}`, boxX + 7, boxY + 5);
  ctx.restore();
}

export function drawHUD(ctx, world, W, H) {
  const { topBar, hudH } = chromeMetrics(H);
  const theme = STORE_THEMES[world.level.store] || STORE_THEMES.lidl;
  const lvlName = getLang() === 'ro' ? world.level.nameRo : world.level.name;

  ctx.save();
  ctx.fillStyle = 'rgba(10, 18, 34, 0.92)';
  ctx.fillRect(0, topBar, W, hudH);
  ctx.strokeStyle = theme.stripe;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, topBar + hudH);
  ctx.lineTo(W, topBar + hudH);
  ctx.stroke();

  const cy = topBar + hudH / 2;
  const f = H < 480 ? 11.5 : 13.5;

  ctx.font = `900 ${Math.max(10, f - 2)}px -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const bw = H < 480 ? 64 : 78;
  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.roundRect(10, cy - (hudH - 12) / 2, bw, hudH - 12, 7);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(theme.name, 10 + bw / 2, cy);

  ctx.font = `800 ${f}px -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  const cartTxt = `${world.player.cart.length}/${world.level.targetItems.length}`;
  const timeUrgent = world.maxTimer > 0 && world.levelTimer <= 15;
  const timeTxt = world.maxTimer > 0 ? `  •  ⏱ ${Math.ceil(world.levelTimer)}s` : '';
  const streakTxt = world.streak >= 2 ? `  •  🔥 x${world.streak}` : '';
  const shortTitle = world.gameMode === 'sweep'
    ? t('sweepWaveHud', { n: world.sweepWave })
    : (W < 680 ? `${t('levelLabel')} ${world.level.id}` : `${t('levelLabel')} ${world.level.id}: ${lvlName}`);
  ctx.fillStyle = timeUrgent && Math.floor(world.elapsed * 4) % 2 === 0 ? '#fb7185' : '#4ade80';
  ctx.fillText(`${shortTitle}  •  🛒 ${cartTxt}${timeTxt}${streakTxt}  •  ⭐ ${world.score}`, W / 2 + (W < 680 ? 18 : 26), cy);

  // Stamina / Espresso Turbo bar along bottom of HUD strip
  const stamPct = Math.max(0, Math.min(1, (world.player.stamina ?? 100) / 100));
  const barW = Math.min(180, W * 0.32);
  const barX = W * 0.5 - barW * 0.5;
  const barY = topBar + hudH - 5;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.fillRect(barX, barY, barW, 3.5);
  ctx.fillStyle = (world.player.turboTimer || 0) > 0
    ? '#facc15'
    : (stamPct < 0.25 ? '#fb7185' : '#2dd4bf');
  ctx.fillRect(barX, barY, barW * stamPct, 3.5);

  ctx.restore();

  if (world.feedback.timer > 0 && world.feedback.text) {
    const toastY = topBar + hudH + 10;
    ctx.save();
    ctx.font = '800 13.5px -apple-system, sans-serif';
    const mw = ctx.measureText(world.feedback.text).width;
    ctx.fillStyle = world.feedback.isWarning ? 'rgba(225, 29, 72, 0.94)' : 'rgba(22, 163, 74, 0.94)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(W / 2 - mw / 2 - 14, toastY, mw + 28, 32, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(world.feedback.text, W / 2, toastY + 16);
    ctx.restore();
  }

  drawMiniMap(ctx, world, W, H);

  if (world.status === 'level_clear' || world.status === 'victory') {
    drawConfettiOverlay(ctx, W, H, world.elapsed, 46);
  }
}
