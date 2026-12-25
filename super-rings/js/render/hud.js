import { t } from '../i18n.js';

export function drawHUD(ctx, world, input, W, H, topBar) {
  const pad = 12;
  const y = topBar + 10;

  ctx.save();
  // Top-left: Hearts + Double-Jump pip
  ctx.fillStyle = 'rgba(7, 12, 28, 0.72)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(pad, y, 134, 34, 999);
  ctx.fill();
  ctx.stroke();

  ctx.font = '18px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 3; i++) {
    ctx.fillText(i < world.player.hearts ? '❤️' : '🖤', pad + 10 + i * 26, y + 17.5);
  }
  ctx.font = '900 12px -apple-system, sans-serif';
  ctx.fillStyle = world.player.doubleJumpReady ? '#38bdf8' : 'rgba(148,163,184,0.45)';
  ctx.fillText('⬆⬆', pad + 94, y + 17.5);

  // Top-right: Rings + Score + Combo
  const rw = world.ringCombo >= 2 ? 196 : 148;
  ctx.fillStyle = 'rgba(7, 12, 28, 0.72)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.roundRect(W - rw - pad, y, rw, 34, 999);
  ctx.fill();
  ctx.stroke();

  ctx.font = '900 13px -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fde047';
  const comboStr = world.ringCombo >= 2 ? `  🔥x${world.ringCombo}` : '';
  ctx.fillText(`💍 ${world.ringsPassed}/${world.level.ringCount}  ⭐ ${world.score}${comboStr}`, W - pad - 12, y + 17.5);

  // Level progress bar centered below top bar
  const progress = Math.max(0, Math.min(1, world.player.z / Math.max(1, world.level.goal.z)));
  const pw = Math.min(260, W * 0.42);
  if (W >= 540) {
    const px = W / 2 - pw / 2;
    ctx.fillStyle = 'rgba(7, 12, 28, 0.7)';
    ctx.beginPath();
    ctx.roundRect(px, y + 4, pw, 26, 999);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(px + 68, y + 12, pw - 96, 10, 999);
    ctx.fill();
    ctx.fillStyle = world.theme.accent;
    ctx.beginPath();
    ctx.roundRect(px + 68, y + 12, (pw - 96) * progress, 10, 999);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '900 11px -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(t('level', { n: world.level.n }), px + 10, y + 17.5);
    ctx.textAlign = 'right';
    ctx.fillText('🏁', px + pw - 9, y + 17.5);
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

  // Floating touch joystick indicator while dragging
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
