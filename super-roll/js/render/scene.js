import { getSkin } from '../data/levels.js';
import { BALL_R } from '../engine/physics.js';
import { t } from '../i18n.js';

const THEME_STYLES = {
  hawaii: { sky: ['#2b82c9', '#87ceeb', '#fde68a'], top: '#22c55e', side: '#78350f' },
  beach:  { sky: ['#0ea5e9', '#bae6fd', '#fef3c7'], top: '#facc15', side: '#b45309' },
  alien:  { sky: ['#1e1b4b', '#4c1d95', '#7e22ce'], top: '#a855f7', side: '#3b0764' },
  sunset: { sky: ['#7c2d12', '#ea580c', '#fde047'], top: '#fb923c', side: '#7c2d12' },
  space:  { sky: ['#030712', '#0f172a', '#1e1b4b'], top: '#38bdf8', side: '#1e3a8a' },
};

function drawBackdrop(ctx, state, viewW, viewH) {
  const th = THEME_STYLES[state.level.theme] || THEME_STYLES.hawaii;
  const g = ctx.createLinearGradient(0, 0, 0, viewH);
  g.addColorStop(0, th.sky[0]); g.addColorStop(0.6, th.sky[1]); g.addColorStop(1, th.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, viewW, viewH);

  const px = state.cam.x * 0.25;
  if (state.level.theme === 'alien' || state.level.theme === 'space') {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 65; i++) {
      const sx = (((i * 151 - px * 0.6) % viewW) + viewW) % viewW;
      const sy = (i * 83) % (viewH * 0.72);
      ctx.globalAlpha = 0.35 + Math.abs(Math.sin(state.time * 2 + i)) * 0.65;
      ctx.fillRect(sx, sy, (i % 3 === 0) ? 2.5 : 1.5, (i % 3 === 0) ? 2.5 : 1.5);
    }
    ctx.globalAlpha = 1;
    if (state.level.theme === 'alien') {
      ctx.fillStyle = 'rgba(216, 180, 254, 0.45)';
      ctx.beginPath(); ctx.arc(viewW * 0.78 - px * 0.08, viewH * 0.2, 46, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.fillStyle = state.level.theme === 'sunset' ? 'rgba(254, 240, 138, 0.85)' : '#fde047';
    ctx.beginPath(); ctx.arc(viewW * 0.82, viewH * 0.16, state.level.theme === 'sunset' ? 56 : 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = state.level.theme === 'sunset' ? 'rgba(124, 45, 18, 0.36)' : 'rgba(22, 101, 52, 0.28)';
    for (let i = -1; i < 7; i++) {
      const hx = i * 280 - (px % 280);
      ctx.beginPath();
      ctx.moveTo(hx, viewH);
      ctx.quadraticCurveTo(hx + 140, viewH * 0.56, hx + 280, viewH);
      ctx.fill();
    }
  }
}

function drawPlatform(ctx, p, th, cam, viewW) {
  if (p.kind === 'crumble' && p.crumbleState === 'gone') return;
  const sx = p.x - cam.x;
  const sy = p.y - cam.y + (p.crumbleState === 'shaking' ? Math.sin(Date.now() * 0.09) * 3 : 0);
  if (sx + p.w < -60 || sx > viewW + 60) return;

  ctx.save();
  if (p.kind === 'moving') {
    // Laser rail track showing moving range
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    if (p.moveAxis === 'x') {
      ctx.moveTo(p.baseX - p.moveAmp - cam.x + p.w * 0.5, p.baseY - cam.y + 14);
      ctx.lineTo(p.baseX + p.moveAmp - cam.x + p.w * 0.5, p.baseY - cam.y + 14);
    } else {
      ctx.moveTo(sx + p.w * 0.5, p.baseY - p.moveAmp - cam.y + 14);
      ctx.lineTo(sx + p.w * 0.5, p.baseY + p.moveAmp - cam.y + 14);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (p.kind === 'slope' && p.slopeDy) {
    ctx.fillStyle = th.side;
    ctx.beginPath();
    ctx.moveTo(sx, sy); ctx.lineTo(sx + p.w, sy + p.slopeDy);
    ctx.lineTo(sx + p.w, sy + p.slopeDy + p.h + 14); ctx.lineTo(sx, sy + p.h + 14);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = th.top; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(sx, sy + 2); ctx.lineTo(sx + p.w, sy + p.slopeDy + 2); ctx.stroke();
  } else {
    ctx.fillStyle = p.kind === 'crumble' ? '#67e8f9' : th.side;
    ctx.beginPath(); ctx.roundRect(sx, sy, p.w, p.h + 12, 8); ctx.fill();
    ctx.fillStyle = p.kind === 'boost' ? '#0ea5e9'
      : p.kind === 'bounce' ? '#ef4444'
      : p.kind === 'crumble' ? '#cffafe'
      : p.kind === 'moving' ? '#f59e0b'
      : th.top;
    ctx.beginPath(); ctx.roundRect(sx, sy, p.w, 16, [8, 8, 2, 2]); ctx.fill();

    if (p.kind === 'boost') {
      ctx.fillStyle = '#fde047';
      ctx.font = '900 13px system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('>>>', sx + p.w * 0.5, sy + 12);
    } else if (p.kind === 'bounce') {
      ctx.fillStyle = '#fff';
      ctx.font = '900 13px system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▲▲', sx + p.w * 0.5, sy + 12);
    }
  }
  ctx.restore();
}

function drawRing(ctx, r, cam, half) {
  const sx = r.x - cam.x;
  const sy = r.y - cam.y;
  ctx.save();
  ctx.strokeStyle = r.passed ? 'rgba(255, 255, 255, 0.25)' : (r.gold ? '#facc15' : '#38bdf8');
  ctx.lineWidth = r.gold ? 11 : 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (half === 'back') ctx.arc(sx, sy, r.r, Math.PI, Math.PI * 2);
  else if (half === 'front') ctx.arc(sx, sy, r.r, 0, Math.PI);
  else ctx.arc(sx, sy, r.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBall(ctx, state) {
  const b = state.ball;
  const sk = getSkin(state.skin);

  // Dash / Turbo afterimages
  for (const ai of b.afterimages) {
    ctx.save();
    ctx.globalAlpha = (ai.life / ai.maxLife) * 0.32;
    ctx.fillStyle = sk.stripe;
    ctx.beginPath(); ctx.arc(ai.x - state.cam.x, ai.y - state.cam.y, BALL_R, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  const sx = b.x - state.cam.x;
  const sy = b.y - state.cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(1 + b.squash, 1 - b.squash);
  ctx.rotate(b.angle);

  // Ears spin around ball
  ctx.fillStyle = sk.dark;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(s * BALL_R * 0.7, -BALL_R * 0.56, BALL_R * 0.32, BALL_R * 0.48, s * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sk.ear;
    ctx.beginPath(); ctx.ellipse(s * BALL_R * 0.7, -BALL_R * 0.56, BALL_R * 0.14, BALL_R * 0.26, s * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sk.dark;
  }

  const grad = ctx.createRadialGradient(-BALL_R * 0.3, -BALL_R * 0.3, 4, 0, 0, BALL_R);
  grad.addColorStop(0, sk.stripe);
  grad.addColorStop(1, sk.color);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, 0, BALL_R, 0, Math.PI * 2); ctx.fill();

  // Rolling spin seams
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.lineWidth = 3;
  for (const ang of [-0.55, 0, 0.55]) {
    ctx.beginPath(); ctx.ellipse(0, 0, BALL_R * 0.9, BALL_R * 0.26, ang, 0, Math.PI * 2); ctx.stroke();
  }

  // Cute face counter-rotated slightly for readability
  ctx.save();
  ctx.rotate(-b.angle * 0.4);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.ellipse(-7, -2, 4.2, 5.2, 0, 0, Math.PI * 2); ctx.ellipse(7, -2, 4.2, 5.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-8.2, -3.5, 1.4, 0, Math.PI * 2); ctx.arc(5.8, -3.5, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sk.dark;
  ctx.beginPath(); ctx.ellipse(0, 4, 3.6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.restore();
}

export function renderScene(ctx, state, viewW, viewH) {
  const th = THEME_STYLES[state.level.theme] || THEME_STYLES.hawaii;
  drawBackdrop(ctx, state, viewW, viewH);

  // Platforms
  for (const p of state.level.platforms) drawPlatform(ctx, p, th, state.cam, viewW);

  // Checkpoints
  for (const cp of state.level.checkpoints) {
    const active = cp === state.ball.checkpoint;
    const sx = cp.x - state.cam.x;
    const sy = cp.y - state.cam.y - 8;
    ctx.save();
    ctx.fillStyle = active ? 'rgba(74, 222, 128, 0.65)' : 'rgba(255, 255, 255, 0.28)';
    ctx.strokeStyle = active ? '#4ade80' : '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(sx - 26, sy - 6, 52, 12, 6); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Goal House Portal
  const gx = state.level.goal.x - state.cam.x;
  const gy = state.level.goal.y - state.cam.y + Math.sin(state.time * 4) * 5;
  ctx.save();
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(gx, gy, 62 + Math.sin(state.time * 6) * 4, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fef3c7'; ctx.fillRect(gx - 34, gy - 16, 68, 48);
  ctx.fillStyle = '#e11d48';
  ctx.beginPath(); ctx.moveTo(gx - 42, gy - 16); ctx.lineTo(gx, gy - 54); ctx.lineTo(gx + 42, gy - 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#38bdf8'; ctx.fillRect(gx - 10, gy + 10, 20, 22);
  ctx.restore();

  // Back halves of rings
  for (const r of state.level.rings) drawRing(ctx, r, state.cam, 'back');

  // Ball & shockwaves
  for (const sw of state.shockwaves) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
    ctx.strokeStyle = sw.color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(sw.x - state.cam.x, sw.y - state.cam.y, sw.r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  drawBall(ctx, state);

  // Front halves of rings so ball threads cleanly THROUGH!
  for (const r of state.level.rings) drawRing(ctx, r, state.cam, 'front');

  // Particles & callouts
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x - state.cam.x, p.y - state.cam.y, p.size, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const c of state.callouts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (c.life / c.maxLife) * 1.4));
    ctx.font = '900 20px system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.strokeStyle = 'rgba(15,23,42,0.88)'; ctx.lineWidth = 5;
    const txt = t(c.key, c.vars);
    ctx.strokeText(txt, c.x - state.cam.x, c.y - state.cam.y);
    ctx.fillStyle = c.color;
    ctx.fillText(txt, c.x - state.cam.x, c.y - state.cam.y);
    ctx.restore();
  }

  if (state.respawnFade > 0) {
    ctx.fillStyle = `rgba(15,23,42,${Math.min(0.65, state.respawnFade)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}
