import { RING_R } from '../data/arenas.js';
import { t } from '../i18n.js';
import { drawFighter } from './fighters.js';

function drawBeachDecor(ctx, viewW, viewH, time, crowdJump) {
  // Sky + ocean + beach sand backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, '#2b82c9');
  grad.addColorStop(0.24, '#7dd3fc');
  grad.addColorStop(0.32, '#f5d796');
  grad.addColorStop(1, '#e7c076');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Glowing sunset sun
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(viewW * 0.86, viewH * 0.12, 34, 0, Math.PI * 2);
  ctx.fill();

  // Ocean waves strip
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, viewH * 0.19, viewW, viewH * 0.11);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const wy = viewH * 0.21 + i * 16;
    ctx.beginPath();
    for (let x = 0; x <= viewW; x += 28) {
      const y = wy + Math.sin(x * 0.02 + time * 2.5 + i) * 3;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Cheering Ohana silhouettes along beach sides (clear of bottom controls pill)
  const colors = ['#3b82f6', '#ec4899', '#eab308', '#22c55e', '#a855f7'];
  const spots = [0.06, 0.12, 0.18, 0.24, 0.76, 0.82, 0.88, 0.94];
  for (let i = 0; i < spots.length; i++) {
    const x = viewW * spots[i];
    const bounce = crowdJump > 0 ? Math.abs(Math.sin(time * 16 + i)) * 16 : Math.abs(Math.sin(time * 3 + i)) * 3;
    const y = viewH - 18 - bounce;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.ellipse(x, y, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 12, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVolcanoDecor(ctx, viewW, viewH, time) {
  const grad = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, 60, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.72);
  grad.addColorStop(0, '#9a3412');
  grad.addColorStop(0.55, '#431407');
  grad.addColorStop(1, '#1c0905');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Subtle glowing magma veins
  ctx.strokeStyle = `rgba(251, 146, 60, ${0.22 + Math.sin(time * 2.5) * 0.08})`;
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(viewW * 0.5 + Math.cos(ang) * 180, viewH * 0.5 + Math.sin(ang) * 180);
    ctx.quadraticCurveTo(
      viewW * 0.5 + Math.cos(ang + 0.2) * 320,
      viewH * 0.5 + Math.sin(ang + 0.2) * 280,
      viewW * 0.5 + Math.cos(ang - 0.1) * 680,
      viewH * 0.5 + Math.sin(ang - 0.1) * 520,
    );
    ctx.stroke();
  }
}

function drawIceDecor(ctx, viewW, viewH, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, '#0c4a6e');
  grad.addColorStop(0.5, '#0369a1');
  grad.addColorStop(1, '#7dd3fc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Drifting snow specks
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (let i = 0; i < 28; i++) {
    const x = ((i * 97 + time * (18 + (i % 5) * 6)) % (viewW + 40)) - 20;
    const y = ((i * 61 + time * (26 + (i % 4) * 8)) % (viewH + 40)) - 20;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGalacticDecor(ctx, viewW, viewH, time) {
  const grad = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, 40, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.75);
  grad.addColorStop(0, '#1e1b4b');
  grad.addColorStop(0.6, '#0f0a2b');
  grad.addColorStop(1, '#04040f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Twinkling stars
  for (let i = 0; i < 42; i++) {
    const sx = (i * 193) % viewW;
    const sy = (i * 137) % viewH;
    const a = 0.35 + Math.abs(Math.sin(time * 2 + i)) * 0.65;
    ctx.fillStyle = `rgba(224, 242, 254, ${a})`;
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3 === 0) ? 2.2 : 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderScene(ctx, state, viewW, viewH) {
  const arena = state.arena;

  if (arena.id === 'volcano') drawVolcanoDecor(ctx, viewW, viewH, state.time);
  else if (arena.id === 'ice') drawIceDecor(ctx, viewW, viewH, state.time);
  else if (arena.id === 'galactic') drawGalacticDecor(ctx, viewW, viewH, state.time);
  else drawBeachDecor(ctx, viewW, viewH, state.time, state.crowdJumpT);

  const cx = viewW * 0.5;
  const cy = viewH * 0.53;
  const scale = Math.min(viewW, viewH) / 620;
  const sx = state.shakeT > 0 ? (Math.random() - 0.5) * state.shakeMag * 2 : 0;
  const sy = state.shakeT > 0 ? (Math.random() - 0.5) * state.shakeMag * 2 : 0;

  ctx.save();
  ctx.translate(cx + sx, cy + sy);
  ctx.scale(scale, scale);

  // Outer ring base shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.arc(0, 12, RING_R + 14, 0, Math.PI * 2);
  ctx.fill();

  // Full dohyo floor
  ctx.fillStyle = arena.ringFill;
  ctx.beginPath();
  ctx.arc(0, 0, RING_R, 0, Math.PI * 2);
  ctx.fill();

  // Surface texture rings / cracks
  ctx.strokeStyle = arena.id === 'ice'
    ? 'rgba(2, 132, 199, 0.25)'
    : arena.id === 'galactic'
      ? 'rgba(34, 211, 238, 0.22)'
      : 'rgba(138, 90, 52, 0.22)';
  ctx.lineWidth = 2.5;
  for (let r = 46; r < RING_R; r += 44) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Starting lines (shikiri-sen)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-42, -32);
  ctx.lineTo(-42, 32);
  ctx.moveTo(42, -32);
  ctx.lineTo(42, 32);
  ctx.stroke();

  // Volcano lava vents / Galactic pulse core
  if (arena.hazardType === 'vents') {
    for (const v of arena.ventPositions) {
      const warn = state.hazardTelegraph > 0;
      const pulse = 0.65 + Math.sin(state.time * 14) * 0.35;
      ctx.fillStyle = warn ? `rgba(251, 146, 60, ${0.45 + pulse * 0.4})` : 'rgba(234, 88, 12, 0.25)';
      ctx.beginPath();
      ctx.arc(v.x, v.y, warn ? v.r * (0.85 + pulse * 0.25) : v.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = warn ? '#fef08a' : '#ea580c';
      ctx.lineWidth = warn ? 4 : 2.5;
      ctx.stroke();
    }
  } else if (arena.hazardType === 'pulse') {
    const warn = state.hazardTelegraph > 0;
    const pr = warn ? 52 + Math.sin(state.time * 18) * 10 : 34;
    ctx.fillStyle = warn ? 'rgba(34, 211, 238, 0.42)' : 'rgba(34, 211, 238, 0.14)';
    ctx.beginPath();
    ctx.arc(0, 0, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = warn ? '#a5f3fc' : 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = warn ? 4 : 2;
    ctx.stroke();
  }

  // Shrinking outer tide / magma / ice band
  if (state.shrinking && state.effR < RING_R) {
    ctx.fillStyle = arena.tideColor;
    ctx.beginPath();
    ctx.arc(0, 0, RING_R, 0, Math.PI * 2);
    ctx.arc(0, 0, state.effR, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
  }

  // Braided rope border (tawara) at effR
  ctx.strokeStyle = arena.ringStroke;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(0, 0, state.effR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = arena.ropeLight;
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, state.effR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Corner torches / energy pylons
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.cos(a) * (RING_R + 28);
    const py = Math.sin(a) * (RING_R + 28);
    const glowColor = arena.id === 'galactic' ? '#22d3ee' : arena.id === 'ice' ? '#bae6fd' : '#fb923c';
    ctx.fillStyle = glowColor;
    ctx.globalAlpha = 0.25 + Math.sin(state.time * 7 + i) * 0.1;
    ctx.beginPath();
    ctx.arc(px, py, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Power-up orb
  if (state.powerup) {
    const pu = state.powerup;
    const bob = Math.sin(state.time * 6) * 4;
    const ringColor = pu.kind === 'mega' ? '#facc15' : pu.kind === 'turbo' ? '#38bdf8' : '#4ade80';
    const icon = pu.kind === 'mega' ? '🌺' : pu.kind === 'turbo' ? '⚡' : '🥪';
    ctx.save();
    ctx.translate(pu.x, pu.y + bob);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, pu.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '20px "Apple Color Emoji","Segoe UI Emoji",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, 0, 1);
    ctx.restore();
  }

  // Shockwaves
  for (const sw of state.shockwaves) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = 6 * (sw.life / sw.maxLife) + 2;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Fighters sorted by Y
  const ordered = [state.p1, state.p2].sort((a, b) => a.y - b.y);
  for (const f of ordered) {
    drawFighter(ctx, f, state.effR, state.time);
  }

  // Particles
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Callouts
  for (const c of state.callouts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (c.life / c.maxLife) * 1.4));
    ctx.font = '900 22px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(15,23,42,0.88)';
    ctx.lineWidth = 5;
    ctx.strokeText(c.text, c.x, c.y);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
    ctx.restore();
  }

  ctx.restore();

  // Countdown / HAJIME / Round End Banner
  if (state.phase === 'count') {
    const stage = Math.floor(state.countT / 0.65);
    const txt = stage < 3 ? String(3 - stage) : t('hajime');
    ctx.save();
    ctx.font = `900 ${Math.min(108, viewW * 0.18)}px system-ui,sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(15,23,42,0.82)';
    ctx.lineWidth = 10;
    ctx.strokeText(txt, viewW * 0.5, viewH * 0.44);
    ctx.fillStyle = stage < 3 ? '#fff' : '#facc15';
    ctx.fillText(txt, viewW * 0.5, viewH * 0.44);
    ctx.restore();
  } else if (state.phase === 'roundEnd') {
    const label = state.isDraw
      ? t('drawText')
      : t('roundWinText', { name: state.roundWinner === 'p1' ? t(`fighter_${state.p1.id}_name`) : t(`fighter_${state.p2.id}_name`) });
    ctx.save();
    ctx.font = `900 ${Math.min(44, viewW * 0.08)}px system-ui,sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(15,23,42,0.85)';
    ctx.lineWidth = 8;
    ctx.strokeText(label, viewW * 0.5, viewH * 0.46);
    ctx.fillStyle = '#fde047';
    ctx.fillText(label, viewW * 0.5, viewH * 0.46);
    ctx.restore();
  }
}
