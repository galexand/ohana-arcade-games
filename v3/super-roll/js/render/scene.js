import { drawConfettiOverlay, halton } from '../../../shared/engine.js';
import { getSkin } from '../data/levels.js';
import { BALL_R } from '../engine/physics.js';
import { t } from '../i18n.js';

const THEME_STYLES = {
  hawaii: { sky: ['#0c4a6e', '#38bdf8', '#fde68a'], top: '#22c55e', side: '#78350f', hill: 'rgba(21, 128, 61, 0.32)' },
  beach:  { sky: ['#0284c7', '#7dd3fc', '#fef3c7'], top: '#facc15', side: '#b45309', hill: 'rgba(14, 116, 144, 0.28)' },
  alien:  { sky: ['#170d38', '#4c1d95', '#7e22ce'], top: '#a855f7', side: '#3b0764', hill: 'rgba(88, 28, 135, 0.38)' },
  sunset: { sky: ['#4c1d95', '#ea580c', '#fde047'], top: '#fb923c', side: '#7c2d12', hill: 'rgba(124, 45, 18, 0.38)' },
  space:  { sky: ['#030712', '#0f172a', '#1e293b'], top: '#38bdf8', side: '#1e3a8a', hill: 'rgba(30, 58, 138, 0.3)' },
};

const STARS = Array.from({ length: 84 }, (_, i) => ({
  x: halton(i + 1, 2),
  y: halton(i + 1, 3) * 0.72,
  r: 1.1 + (i % 3) * 0.7,
  phase: i * 0.63,
}));

function drawBackdrop(ctx, state, viewW, viewH) {
  const themeId = state.level.theme;
  const th = THEME_STYLES[themeId] || THEME_STYLES.hawaii;
  const g = ctx.createLinearGradient(0, 0, 0, viewH);
  g.addColorStop(0, th.sky[0]);
  g.addColorStop(0.58, th.sky[1]);
  g.addColorStop(1, th.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, viewW, viewH);

  const px = state.cam.x * 0.22;
  if (themeId === 'alien' || themeId === 'space') {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    for (const s of STARS) {
      const sx = (((s.x * viewW - px * 0.5) % viewW) + viewW) % viewW;
      const sy = s.y * viewH;
      ctx.globalAlpha = 0.35 + Math.abs(Math.sin(state.time * 2.1 + s.phase)) * 0.65;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Ringed planet / twin alien moon
    const mx = viewW * 0.78 - (px * 0.06) % 140;
    const my = viewH * 0.2;
    ctx.fillStyle = themeId === 'alien' ? 'rgba(216, 180, 254, 0.45)' : 'rgba(56, 189, 248, 0.34)';
    ctx.beginPath();
    ctx.arc(mx, my, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = themeId === 'alien' ? 'rgba(244, 114, 182, 0.45)' : 'rgba(125, 211, 252, 0.42)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(mx, my, 78, 18, -0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else {
    // Sun with crisp radial halo
    const sunX = viewW * 0.82;
    const sunY = viewH * 0.17;
    const sunR = themeId === 'sunset' ? 54 : 38;
    const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.6, sunX, sunY, sunR * 1.9);
    halo.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    halo.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = themeId === 'sunset' ? '#fef08a' : '#fde047';
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // Soft drifting clouds (clean moveTo subpaths)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    for (let i = 0; i < 4; i++) {
      const cx = (((i * 340 - px * 0.4 + state.time * 10) % (viewW + 220)) + (viewW + 220)) % (viewW + 220) - 110;
      const cy = viewH * (0.14 + (i % 3) * 0.08);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 54, 16, 0, 0, Math.PI * 2);
      ctx.moveTo(cx + 30 + 38, cy - 7);
      ctx.ellipse(cx + 30, cy - 7, 38, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Far parallax hills / craters
  ctx.fillStyle = th.hill;
  for (let i = -1; i < 8; i++) {
    const hx = i * 280 - (((px % 280) + 280) % 280);
    ctx.beginPath();
    ctx.moveTo(hx, viewH);
    ctx.quadraticCurveTo(hx + 140, viewH * 0.57, hx + 280, viewH);
    ctx.fill();
  }
}

function drawPlatform(ctx, state, p, th, cam, viewW) {
  if (p.kind === 'crumble' && p.crumbleState === 'gone') return;
  const sx = p.x - cam.x;
  const shake = p.crumbleState === 'shaking' ? Math.sin(state.time * 54) * 3.2 : 0;
  const sy = p.y - cam.y + shake;
  if (sx + p.w < -80 || sx > viewW + 80) return;

  ctx.save();
  if (p.kind === 'moving') {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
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
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + p.w, sy + p.slopeDy);
    ctx.lineTo(sx + p.w, sy + p.slopeDy + p.h + 14);
    ctx.lineTo(sx, sy + p.h + 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = th.top;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy + 2);
    ctx.lineTo(sx + p.w, sy + p.slopeDy + 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = p.kind === 'crumble' ? '#0891b2' : th.side;
    ctx.beginPath();
    ctx.roundRect(sx, sy, p.w, p.h + 12, 8);
    ctx.fill();

    ctx.fillStyle = p.kind === 'boost' ? '#0ea5e9'
      : p.kind === 'bounce' ? '#f43f5e'
      : p.kind === 'crumble' ? (p.crumbleState === 'shaking' ? '#fda4af' : '#a5f3fc')
      : p.kind === 'moving' ? '#f59e0b'
      : th.top;
    ctx.beginPath();
    ctx.roundRect(sx, sy, p.w, 16, [8, 8, 2, 2]);
    ctx.fill();

    if (p.kind === 'boost') {
      ctx.fillStyle = '#fde047';
      ctx.font = '900 13px system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('>>>', sx + p.w * 0.5, sy + 12.5);
    } else if (p.kind === 'bounce') {
      ctx.fillStyle = '#fff';
      ctx.font = '900 13px system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▲▲', sx + p.w * 0.5, sy + 12.5);
    }
  }
  ctx.restore();
}

function drawOrb(ctx, state, o, cam, viewW) {
  if (o.collected) return;
  const sx = o.x - cam.x;
  if (sx < -60 || sx > viewW + 60) return;
  const bob = Math.sin(state.time * 3.8 + o.id * 1.4) * 6;
  const sy = o.y - cam.y + bob;
  const isWing = o.kind === 'wing';
  const mainCol = isWing ? '#38bdf8' : '#c084fc';

  ctx.save();
  const aura = ctx.createRadialGradient(sx, sy, 4, sx, sy, o.r * 1.85);
  aura.addColorStop(0, isWing ? 'rgba(56, 189, 248, 0.52)' : 'rgba(192, 132, 252, 0.52)');
  aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(sx, sy, o.r * 1.85, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = mainCol;
  ctx.lineWidth = 2.4;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(state.time * (isWing ? 2.2 : -2.5));
  ctx.beginPath();
  ctx.ellipse(0, 0, o.r * 1.3, o.r * 0.52, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = mainCol;
  ctx.beginPath();
  ctx.arc(sx, sy, o.r * 0.78, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isWing ? '🪽' : '🧲', sx, sy + 1);
  ctx.restore();
}

function drawBumper(ctx, state, bm, cam, viewW) {
  const sx = bm.x - cam.x;
  if (sx < -70 || sx > viewW + 70) return;
  const sy = bm.y - cam.y;
  const scale = 1 + (bm.hitFlash || 0) * 0.25;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(scale, scale);

  // Outer neon bumper ring
  ctx.fillStyle = bm.hitFlash > 0.1 ? '#fef08a' : '#db2777';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, bm.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner star/pinball core
  ctx.fillStyle = '#fdf2f8';
  ctx.beginPath();
  ctx.arc(0, 0, bm.r * 0.54, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#9d174d';
  ctx.font = '900 13px system-ui,sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 0, 1);
  ctx.restore();
}

function drawRing(ctx, r, cam, half, viewW) {
  const sx = r.x - cam.x;
  if (sx < -80 || sx > viewW + 80) return;
  const sy = r.y - cam.y;
  const mainCol = r.passed ? 'rgba(255, 255, 255, 0.25)' : (r.gold ? '#facc15' : '#38bdf8');
  ctx.save();
  if (!r.passed) {
    ctx.strokeStyle = mainCol;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = r.gold ? 18 : 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (half === 'back') ctx.arc(sx, sy, r.r, Math.PI, Math.PI * 2);
    else if (half === 'front') ctx.arc(sx, sy, r.r, 0, Math.PI);
    else ctx.arc(sx, sy, r.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = mainCol;
  ctx.lineWidth = r.gold ? 11 : 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (half === 'back') ctx.arc(sx, sy, r.r, Math.PI, Math.PI * 2);
  else if (half === 'front') ctx.arc(sx, sy, r.r, 0, Math.PI);
  else ctx.arc(sx, sy, r.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Shared hero ball renderer used both in-game and in the Title Hero Picker!
 */
export function drawHeroBallSprite(ctx, skinId, radius = BALL_R, angle = 0) {
  const sk = getSkin(skinId);
  ctx.save();
  ctx.rotate(angle);

  // Character-specific ears & crests
  for (const s of [-1, 1]) {
    ctx.fillStyle = sk.dark;
    ctx.beginPath();
    ctx.ellipse(s * radius * 0.72, -radius * 0.56, radius * 0.32, radius * 0.48, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sk.ear;
    ctx.beginPath();
    ctx.ellipse(s * radius * 0.72, -radius * 0.56, radius * 0.14, radius * 0.27, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (skinId === 'angel') {
    // Angel's twin flowing siren antennae
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = Math.max(2, radius * 0.12);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * radius * 0.22, -radius * 0.85);
      ctx.quadraticCurveTo(s * radius * 0.65, -radius * 1.38, s * radius * 0.92, -radius * 1.05);
      ctx.stroke();
    }
  } else if (skinId === 'reuben') {
    // Reuben 625's cute sandwich crest
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-radius * 0.34, -radius * 1.18, radius * 0.68, radius * 0.26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-radius * 0.3, -radius * 1.06, radius * 0.6, 3);
  } else if (skinId === 'leroy') {
    // Leroy's spiky red antennae
    ctx.fillStyle = '#991b1b';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * radius * 0.18, -radius * 0.88);
      ctx.lineTo(s * radius * 0.38, -radius * 1.3);
      ctx.lineTo(s * radius * 0.04, -radius * 0.96);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Stitch's head tuft
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.moveTo(-radius * 0.16, -radius * 0.92);
    ctx.lineTo(0, -radius * 1.24);
    ctx.lineTo(radius * 0.16, -radius * 0.92);
    ctx.closePath();
    ctx.fill();
  }

  // Main glossy sphere
  const grad = ctx.createRadialGradient(-radius * 0.3, -radius * 0.32, radius * 0.14, 0, 0, radius);
  grad.addColorStop(0, sk.stripe);
  grad.addColorStop(1, sk.color);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Rolling spin seams
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.3)';
  ctx.lineWidth = Math.max(1.8, radius * 0.1);
  for (const ang of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.9, radius * 0.25, ang, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Face counter-rotated slightly for expressive readability
  ctx.save();
  ctx.rotate(-angle * 0.4);
  const scaleF = radius / 26;
  ctx.scale(scaleF, scaleF);

  if (skinId === 'stitch') {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.beginPath();
    ctx.ellipse(-7, -2, 6, 7, -0.2, 0, Math.PI * 2);
    ctx.moveTo(13, -2);
    ctx.ellipse(7, -2, 6, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(-7, -2, 4.2, 5.2, 0, 0, Math.PI * 2);
  ctx.moveTo(11.2, -2);
  ctx.ellipse(7, -2, 4.2, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (skinId === 'leroy') {
    // Fierce Leroy brow
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-11, -7); ctx.lineTo(-3, -4.5);
    ctx.moveTo(11, -7); ctx.lineTo(3, -4.5);
    ctx.stroke();
  }

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-8.2, -3.5, 1.4, 0, Math.PI * 2);
  ctx.moveTo(7.2, -3.5);
  ctx.arc(5.8, -3.5, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = sk.dark;
  ctx.beginPath();
  ctx.ellipse(0, 4, 3.8, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawBall(ctx, state) {
  const b = state.ball;
  const sk = getSkin(state.skin);

  for (const ai of b.afterimages) {
    ctx.save();
    ctx.globalAlpha = (ai.life / ai.maxLife) * 0.35;
    ctx.fillStyle = ai.slam ? '#fb923c' : sk.stripe;
    ctx.beginPath();
    ctx.arc(ai.x - state.cam.x, ai.y - state.cam.y, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const sx = b.x - state.cam.x;
  const sy = b.y - state.cam.y;

  // Active Ring Magnet orbital ring
  if (b.magnetTimer > 0 || (sk.ringMagnetR || 0) > 0) {
    ctx.save();
    ctx.strokeStyle = b.magnetTimer > 0 ? 'rgba(192, 132, 252, 0.72)' : 'rgba(244, 114, 182, 0.42)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(sx, sy, BALL_R + 11 + Math.sin(state.time * 7) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Meteor Slam fiery comet streak OR Aero-Curl sleek speed ring
  if (b.slamming) {
    ctx.save();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy + 4, BALL_R + 6, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  } else if (b.aeroCurl) {
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 3, BALL_R + 7, BALL_R * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(sx, sy);
  const curlSquash = b.aeroCurl ? 0.16 : 0;
  ctx.scale(1 + b.squash + curlSquash, 1 - b.squash - curlSquash * 0.8);
  drawHeroBallSprite(ctx, state.skin, BALL_R, b.angle);
  ctx.restore();
}

export function renderScene(ctx, state, viewW, viewH) {
  const th = THEME_STYLES[state.level.theme] || THEME_STYLES.hawaii;
  drawBackdrop(ctx, state, viewW, viewH);

  // Platforms
  for (const p of state.level.platforms) drawPlatform(ctx, state, p, th, state.cam, viewW);

  // Checkpoints (Campaign)
  if (!state.endless) {
    for (const cp of state.level.checkpoints) {
      const active = cp === state.ball.checkpoint;
      const sx = cp.x - state.cam.x;
      if (sx < -60 || sx > viewW + 60) continue;
      const sy = cp.y - state.cam.y - 8;
      ctx.save();
      ctx.fillStyle = active ? 'rgba(74, 222, 128, 0.65)' : 'rgba(255, 255, 255, 0.28)';
      ctx.strokeStyle = active ? '#4ade80' : '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(sx - 26, sy - 6, 52, 12, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Goal House Portal (Campaign)
  if (state.level.goal) {
    const gx = state.level.goal.x - state.cam.x;
    const gy = state.level.goal.y - state.cam.y + Math.sin(state.time * 4) * 5;
    if (gx > -120 && gx < viewW + 120) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(gx, gy, 62 + Math.sin(state.time * 6) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(gx - 34, gy - 16, 68, 48);
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(gx - 42, gy - 16);
      ctx.lineTo(gx, gy - 54);
      ctx.lineTo(gx + 42, gy - 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(gx - 10, gy + 10, 20, 22);
      ctx.restore();
    }
  }

  // Orbs & Pinball Bumpers
  if (state.level.orbs) {
    for (const o of state.level.orbs) drawOrb(ctx, state, o, state.cam, viewW);
  }
  if (state.level.bumpers) {
    for (const bm of state.level.bumpers) drawBumper(ctx, state, bm, state.cam, viewW);
  }

  // Back halves of rings
  for (const r of state.level.rings) drawRing(ctx, r, state.cam, 'back', viewW);

  // Shockwaves & Ball
  for (const sw of state.shockwaves) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sw.x - state.cam.x, sw.y - state.cam.y, sw.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  drawBall(ctx, state);

  // Front halves of rings so ball threads cleanly THROUGH!
  for (const r of state.level.rings) drawRing(ctx, r, state.cam, 'front', viewW);

  // Particles & Callouts
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - state.cam.x, p.y - state.cam.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const c of state.callouts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (c.life / c.maxLife) * 1.4));
    ctx.font = '900 20px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(15,23,42,0.88)';
    ctx.lineWidth = 5;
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

  if (state.mode === 'complete' || state.mode === 'champion') {
    drawConfettiOverlay(ctx, viewW, viewH, state.time, 48);
  }
}
