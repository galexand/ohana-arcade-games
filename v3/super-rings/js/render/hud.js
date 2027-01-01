import { drawConfettiOverlay } from '../../../shared/engine.js';
import { t } from '../i18n.js';

export function drawHUD(ctx, world, input, W, H, topBar, bestTimeSec = 0) {
  const pad = 12;
  const y = topBar + 10;
  const p = world.player;
  const maxH = Math.max(3, world.maxHearts || 3);

  ctx.save();
  // Top-left: Hearts + Air-Jump pips + Sonic Air-Dash pip (+ active Magnet timer)
  const hasMag = p.magnetTimer > 0;
  const leftW = 92 + maxH * 24 + (hasMag ? 48 : 0);
  ctx.fillStyle = 'rgba(7, 12, 28, 0.76)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(pad, y, leftW, 34, 999);
  ctx.fill();
  ctx.stroke();

  ctx.font = '17px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < maxH; i++) {
    ctx.fillText(i < p.hearts ? '❤️' : '🖤', pad + 10 + i * 24, y + 17.5);
  }

  const pipX = pad + 14 + maxH * 24;
  ctx.font = '900 12px -apple-system, sans-serif';
  const airPips = (p.maxAirJumps || 1) >= 2 ? '⬆⬆⬆' : '⬆⬆';
  ctx.fillStyle = p.doubleJumpReady ? '#38bdf8' : 'rgba(148,163,184,0.42)';
  ctx.fillText(airPips, pipX, y + 17.5);

  const dashX = pipX + ((p.maxAirJumps || 1) >= 2 ? 36 : 28);
  const dashReady = (p.dashCd || 0) <= 0;
  ctx.fillStyle = dashReady ? '#fde047' : 'rgba(148,163,184,0.42)';
  ctx.fillText('⚡', dashX, y + 17.5);
  if (!dashReady && p.dashMaxCd > 0) {
    const frac = 1 - p.dashCd / p.dashMaxCd;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(dashX - 2, y + 26, 18, 3);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(dashX - 2, y + 26, 18 * frac, 3);
  }

  if (hasMag) {
    ctx.fillStyle = '#e879f9';
    ctx.fillText(`🧲${Math.ceil(p.magnetTimer / 60)}s`, dashX + 20, y + 17.5);
  }

  // Top-right: Rings + Score + Combo
  const comboStr = world.ringCombo >= 2 ? `  🔥x${world.ringCombo}` : '';
  const ringStr = world.level.endless
    ? `💍 ${world.ringsPassed}`
    : `💍 ${world.ringsPassed}/${world.level.ringCount}`;
  const rightText = `${ringStr}  ⭐ ${world.score}${comboStr}`;
  ctx.font = '900 13px -apple-system, sans-serif';
  const rw = Math.max(146, Math.ceil(ctx.measureText(rightText).width) + 26);

  ctx.fillStyle = 'rgba(7, 12, 28, 0.76)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.roundRect(W - rw - pad, y, rw, 34, 999);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#fde047';
  ctx.fillText(rightText, W - pad - 12, y + 17.5);

  // Center pill: Level Progress + PB Split (Campaign) OR Endless Skyway Distance
  if (W >= 540) {
    if (world.level.endless) {
      const cw = 186;
      const cx = W / 2 - cw / 2;
      ctx.fillStyle = 'rgba(7, 12, 28, 0.76)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.beginPath();
      ctx.roundRect(cx, y + 2, cw, 30, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.font = '900 12.5px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`♾️ ${t('endlessHud', { d: world.distanceM })}`, W / 2, y + 17.5);
    } else if (world.level.goal) {
      const progress = Math.max(0, Math.min(1, p.z / Math.max(1, world.level.goal.z)));
      const hasPb = bestTimeSec > 0;
      const pw = Math.min(hasPb ? 310 : 260, W * 0.44);
      const px = W / 2 - pw / 2;
      ctx.fillStyle = 'rgba(7, 12, 28, 0.72)';
      ctx.beginPath();
      ctx.roundRect(px, y + 4, pw, 26, 999);
      ctx.fill();

      const barLeft = px + 68;
      const barRightPad = hasPb ? 82 : 28;
      const barW = Math.max(48, pw - 68 - barRightPad);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.roundRect(barLeft, y + 12, barW, 10, 999);
      ctx.fill();
      ctx.fillStyle = world.theme.accent;
      ctx.beginPath();
      ctx.roundRect(barLeft, y + 12, barW * progress, 10, 999);
      ctx.fill();

      ctx.fillStyle = '#fff';
      ctx.font = '900 11px -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(t('level', { n: world.level.n }), px + 10, y + 17.5);
      ctx.textAlign = 'right';
      if (hasPb) {
        ctx.fillStyle = world.timeSec <= bestTimeSec ? '#86efac' : '#cbd5e1';
        ctx.fillText(`${t('bestTimeLabel', { t: bestTimeSec.toFixed(1) })} 🏁`, px + pw - 9, y + 17.5);
      } else {
        ctx.fillText('🏁', px + pw - 9, y + 17.5);
      }
    }
  }

  // Milestone toast message
  if (world.msgT > 0 && world.msg) {
    ctx.globalAlpha = Math.min(1, world.msgT / 18);
    ctx.font = '900 22px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(0,0,0,0.68)';
    ctx.fillStyle = '#fde047';
    ctx.strokeText(world.msg, W / 2, y + 72);
    ctx.fillText(world.msg, W / 2, y + 72);
    ctx.globalAlpha = 1;
  }

  // Floating pointer joystick indicator while dragging
  if (input && input.drag && input.drag.active) {
    const d = input.drag;
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(d.startX, d.startY, 44, 0, Math.PI * 2);
    ctx.stroke();
    const ang = Math.atan2(d.dy, d.dx);
    const dist = Math.min(40, Math.hypot(d.dx, d.dy));
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(d.startX + Math.cos(ang) * dist, d.startY + Math.sin(ang) * dist, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

export function drawCelebration(ctx, W, H, timeSec) {
  drawConfettiOverlay(ctx, W, H, timeSec, 48);
}
