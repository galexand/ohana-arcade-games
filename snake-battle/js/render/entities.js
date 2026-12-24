import { getSkin, ANIMAL_PALETTES } from '../data/skins.js';
import { POWERUPS } from '../data/arenas.js';
import { MIN_LEN_TO_BOOST, lengthSegs, segRadius } from '../engine/snake.js';
import { worldToScreen } from './background.js';

export function drawCandies(ctx, world, cam, vp, zoom) {
  ctx.save();
  for (let i = 0; i < world.candies.length; i++) {
    const c = world.candies[i];
    const p = worldToScreen(c.x, c.y, cam, vp, zoom);
    if (p.x < vp.x - 24 || p.x > vp.x + vp.w + 24 || p.y < vp.y - 24 || p.y > vp.y + vp.h + 24) continue;
    const bob = Math.sin(c.wob) * 2.2 * zoom;
    const r = c.r * zoom * (c.val >= 3 ? 1.25 : 1);

    ctx.shadowColor = c.color;
    ctx.shadowBlur = c.val >= 2 ? 12 : 7;
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, r, 0, Math.PI * 2);
    ctx.fill();

    if (c.val >= 2) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = c.val >= 3 ? '#ffffff' : 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y + bob, r + 2.5 * zoom, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.beginPath();
    ctx.arc(p.x - r * 0.28, p.y + bob - r * 0.28, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPowerups(ctx, world, cam, vp, zoom) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < world.powerups.length; i++) {
    const pu = world.powerups[i];
    const def = POWERUPS[pu.type];
    if (!def) continue;
    const p = worldToScreen(pu.x, pu.y, cam, vp, zoom);
    if (p.x < vp.x - 40 || p.x > vp.x + vp.w + 40 || p.y < vp.y - 40 || p.y > vp.y + vp.h + 40) continue;

    const pulse = 1 + Math.sin(pu.pulse) * 0.1;
    const r = pu.r * zoom * pulse;
    const fade = pu.life < 4 ? (0.35 + 0.65 * Math.abs(Math.sin(pu.life * 8))) : 1;

    ctx.globalAlpha = fade;
    // Outer halo ring
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2.2 * zoom;
    ctx.globalAlpha = fade * 0.45;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 1.45, 0, Math.PI * 2);
    ctx.stroke();

    // Spinning hexagon
    ctx.globalAlpha = fade;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(world.runTime * 0.8 + i);
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(10, 18, 30, 0.86)';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2.6 * zoom;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const hx = Math.cos(a) * r;
      const hy = Math.sin(a) * r;
      if (k === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();

    ctx.font = `${Math.max(12, Math.round(18 * zoom * pulse))}px sans-serif`;
    ctx.fillText(def.icon, p.x, p.y + 1);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawSnakeHeadDecor(ctx, s, skin, r, zoom) {
  if (s.kind !== 'player') return;
  if (skin.headStyle === 'ears') {
    // Stitch-inspired big glowing ears
    ctx.fillStyle = skin.body;
    ctx.beginPath();
    ctx.ellipse(-r * 0.45, -r * 1.15, r * 0.62, r * 0.36, -0.55, 0, Math.PI * 2);
    ctx.ellipse(-r * 0.45, r * 1.15, r * 0.62, r * 0.36, 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin.accent;
    ctx.beginPath();
    ctx.ellipse(-r * 0.45, -r * 1.15, r * 0.34, r * 0.18, -0.55, 0, Math.PI * 2);
    ctx.ellipse(-r * 0.45, r * 1.15, r * 0.34, r * 0.18, 0.55, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin.headStyle === 'hibiscus') {
    ctx.fillStyle = '#facc15';
    for (let k = 0; k < 5; k++) {
      const a = (k * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(-r * 0.35 + Math.cos(a) * r * 0.36, -r * 0.65 + Math.sin(a) * r * 0.36, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (skin.headStyle === 'horns') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, -r * 0.72);
    ctx.lineTo(-r * 1.15, -r * 1.32);
    ctx.lineTo(-r * 0.72, -r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, r * 0.72);
    ctx.lineTo(-r * 1.15, r * 1.32);
    ctx.lineTo(-r * 0.72, r * 0.35);
    ctx.closePath();
    ctx.fill();
  } else if (skin.headStyle === 'crest') {
    ctx.fillStyle = skin.accent;
    ctx.beginPath();
    ctx.moveTo(r * 0.1, -r * 0.25);
    ctx.lineTo(-r * 1.05, 0);
    ctx.lineTo(r * 0.1, r * 0.25);
    ctx.closePath();
    ctx.fill();
  } else if (skin.headStyle === 'visor') {
    ctx.fillStyle = '#22d3ee';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 10 * zoom;
    ctx.beginPath();
    ctx.roundRect(r * 0.1, -r * 0.78, r * 0.56, r * 1.56, r * 0.28);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

function drawSnake(ctx, world, s, cam, vp, zoom) {
  const pts = s.path;
  if (pts.length < 2) return;
  const r = segRadius(s) * zoom;
  const dead = !s.alive;
  const alpha = dead ? Math.max(0, 1 - s.deathT * 1.45) : 1;
  if (alpha <= 0) return;

  const isPlayer = s.kind === 'player';
  const skin = isPlayer ? getSkin(s.skinId) : null;
  const pal = isPlayer ? skin : ANIMAL_PALETTES[s.colorIdx % ANIMAL_PALETTES.length];
  const pulse = s.pulse > 0 ? 1 + Math.sin(s.pulse * Math.PI) * 0.14 : 1;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Player subtle ground glow
  if (isPlayer && !dead) {
    const h0 = worldToScreen(pts[0].x, pts[0].y, cam, vp, zoom);
    ctx.save();
    ctx.globalAlpha = alpha * 0.34;
    ctx.shadowColor = skin.glow;
    ctx.shadowBlur = 24;
    ctx.fillStyle = skin.glow;
    ctx.beginPath();
    ctx.arc(h0.x, h0.y, r * 1.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Magnet field ring
  if (s.alive && s.effects.magnet > 0) {
    const h0 = worldToScreen(pts[0].x, pts[0].y, cam, vp, zoom);
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
    ctx.lineWidth = 2 * zoom;
    ctx.setLineDash([8 * zoom, 6 * zoom]);
    ctx.beginPath();
    ctx.arc(h0.x, h0.y, (180 + Math.sin(world.runTime * 6) * 20) * zoom, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Boost trail behind head
  if (s.alive && (s.boosting || s.effects.turbo > 0) && (s.effects.turbo > 0 || lengthSegs(s) > MIN_LEN_TO_BOOST)) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.45;
    ctx.fillStyle = s.effects.turbo > 0 ? '#facc15' : '#fde68a';
    for (let i = 0; i < Math.min(7, pts.length); i += 2) {
      const p = worldToScreen(pts[i].x, pts[i].y, cam, vp, zoom);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 1.15 * (1 - i * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Body segments (tail to head)
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = worldToScreen(pts[i].x, pts[i].y, cam, vp, zoom);
    if (p.x < vp.x - 42 || p.x > vp.x + vp.w + 42 || p.y < vp.y - 42 || p.y > vp.y + vp.h + 42) continue;
    const taper = 1 - (i / pts.length) * (s.isBoss ? 0.16 : 0.22);
    const sr = r * taper * pulse;

    if (s.isBoss) {
      ctx.fillStyle = i % 5 < 2 ? '#1e293b' : '#475569';
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
      ctx.fill();
      if (i % 3 === 0) {
        ctx.strokeStyle = i % 6 === 0 ? '#fb7185' : '#facc15';
        ctx.lineWidth = 2 * zoom;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sr * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (s.kind === 'robot') {
      ctx.fillStyle = i % 5 < 2 ? '#475569' : '#7c8ea0';
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
      ctx.fill();
      if (i % 4 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.4, 2 * zoom), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (skin && skin.rainbow) {
      const hue = (world.runTime * 110 + i * 16) % 360;
      ctx.fillStyle = `hsl(${hue}, 88%, 62%)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = i % 7 < 3 ? pal.pattern : pal.body;
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Glossy belly highlights for non-metal snakes
  if (s.kind !== 'robot' && !s.isBoss) {
    ctx.fillStyle = pal.belly;
    ctx.globalAlpha = alpha * 0.55;
    for (let i = 1; i < pts.length; i += 3) {
      const p = worldToScreen(pts[i].x, pts[i].y, cam, vp, zoom);
      if (p.x < vp.x - 30 || p.x > vp.x + vp.w + 30 || p.y < vp.y - 30 || p.y > vp.y + vp.h + 30) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
  }

  // Head
  const h = worldToScreen(pts[0].x, pts[0].y, cam, vp, zoom);
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(s.angle);

  if (s.isBoss) {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.6 * zoom;
    ctx.beginPath();
    ctx.roundRect(-r * 1.15, -r * 1.1, r * 2.5, r * 2.2, r * 0.55);
    ctx.fill();
    ctx.stroke();

    // Glowing dual red boss eyes
    ctx.shadowColor = '#ff2a55';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ff2a55';
    ctx.beginPath();
    ctx.arc(r * 0.65, -r * 0.45, r * 0.28, 0, Math.PI * 2);
    ctx.arc(r * 0.65, r * 0.45, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Gold boss spikes
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 1.05);
    ctx.lineTo(-r * 1.05, -r * 1.55);
    ctx.lineTo(-r * 0.75, -r * 0.75);
    ctx.closePath();
    ctx.moveTo(-r * 0.3, r * 1.05);
    ctx.lineTo(-r * 1.05, r * 1.55);
    ctx.lineTo(-r * 0.75, r * 0.75);
    ctx.closePath();
    ctx.fill();
  } else if (s.kind === 'robot') {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6 * zoom;
    ctx.beginPath();
    ctx.roundRect(-r * 1.05, -r * 1.05, r * 2.3, r * 2.1, r * 0.5);
    ctx.fill();
    ctx.stroke();
    // Antenna
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2 * zoom;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.05);
    ctx.lineTo(0, -r * 1.85);
    ctx.stroke();
    ctx.fillStyle = Math.sin(world.runTime * 10 + s.id) > 0 ? '#fb7185' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(0, -r * 1.85, Math.max(2, 2.8 * zoom), 0, Math.PI * 2);
    ctx.fill();
    // Single red cyclops LED
    ctx.shadowColor = '#ff3b3b';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ff3b3b';
    ctx.beginPath();
    ctx.arc(r * 0.65, 0, r * 0.33, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    drawSnakeHeadDecor(ctx, s, skin, r, zoom);

    ctx.fillStyle = skin && skin.rainbow
      ? `hsl(${(world.runTime * 110) % 360}, 90%, 62%)`
      : pal.body;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    if (!(skin && skin.headStyle === 'visor')) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(r * 0.38, -r * 0.46, r * 0.34, 0, Math.PI * 2);
      ctx.arc(r * 0.38, r * 0.46, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(r * 0.54, -r * 0.46, r * 0.17, 0, Math.PI * 2);
      ctx.arc(r * 0.54, r * 0.46, r * 0.17, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flicking forked tongue
    if (Math.sin(world.runTime * 5.8 + s.id) > 0.82) {
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = Math.max(1.2, 1.8 * zoom);
      ctx.beginPath();
      ctx.moveTo(r * 1.0, 0);
      ctx.lineTo(r * 1.65, 0);
      ctx.lineTo(r * 1.98, -r * 0.28);
      ctx.moveTo(r * 1.65, 0);
      ctx.lineTo(r * 1.98, r * 0.28);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Active Plasma Shield or Spawn Grace bubble
  if (s.alive && (s.effects.shield > 0 || s.shieldGraceT > 0 || (isPlayer && s.spawnGraceT > 0))) {
    const shieldColor = s.effects.shield > 0 ? '#38bdf8' : '#86efac';
    const pulseS = 1 + Math.sin(world.runTime * 9) * 0.1;
    ctx.save();
    ctx.strokeStyle = shieldColor;
    ctx.lineWidth = Math.max(2, 3 * zoom);
    ctx.shadowColor = shieldColor;
    ctx.shadowBlur = 14;
    ctx.globalAlpha = 0.65 + Math.sin(world.runTime * 9) * 0.25;
    ctx.beginPath();
    ctx.arc(h.x, h.y, r * 1.95 * pulseS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Name tag & #1 Crown
  if (s.alive && h.x > vp.x - 40 && h.x < vp.x + vp.w + 40 && h.y > vp.y - 40 && h.y < vp.y + vp.h + 40) {
    ctx.save();
    ctx.textAlign = 'center';
    const tagY = h.y - r * 1.65 - 6;
    if (s.id === world.leaderId || s.isBoss) {
      ctx.font = `${Math.max(13, Math.round(16 * zoom))}px sans-serif`;
      ctx.fillText('👑', h.x, tagY - (s.isBoss ? 14 : 11) * zoom);
    }
    ctx.font = `800 ${Math.max(10, Math.round(11 * zoom))}px -apple-system, sans-serif`;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.72)';
    ctx.fillStyle = s.isBoss ? '#fda4af' : (isPlayer ? '#fde047' : '#e2e8f0');
    ctx.strokeText(s.name, h.x, tagY);
    ctx.fillText(s.name, h.x, tagY);
    ctx.restore();
  }

  ctx.restore();
}

export function drawSnakes(ctx, world, cam, vp, zoom) {
  // Dead fading snakes first, then bots, bosses, and players on top
  const ordered = [
    ...world.snakes.filter((s) => !s.alive),
    ...world.snakes.filter((s) => s.alive && s.kind !== 'player' && !s.isBoss),
    ...world.snakes.filter((s) => s.alive && s.isBoss),
    ...world.snakes.filter((s) => s.alive && s.kind === 'player'),
  ];
  for (const s of ordered) {
    drawSnake(ctx, world, s, cam, vp, zoom);
  }
}

export function drawEffects(ctx, world, cam, vp, zoom) {
  ctx.save();
  // Shockwave rings
  for (const sw of world.shockwaves) {
    const p = worldToScreen(sw.x, sw.y, cam, vp, zoom);
    const a = Math.max(0, 1 - sw.t / sw.life);
    ctx.globalAlpha = a * 0.85;
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = Math.max(2, 4 * zoom * a);
    ctx.beginPath();
    ctx.arc(p.x, p.y, sw.r * zoom, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Particles
  for (const pt of world.particles) {
    const p = worldToScreen(pt.x, pt.y, cam, vp, zoom);
    const a = Math.max(0, 1 - pt.t / pt.life);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1, pt.r * zoom * a), 0, Math.PI * 2);
    ctx.fill();
  }

  // Floating popups
  ctx.textAlign = 'center';
  for (const pop of world.popups) {
    const p = worldToScreen(pop.x, pop.y, cam, vp, zoom);
    const progress = pop.t / pop.life;
    const a = Math.max(0, Math.min(1, (1 - progress) * 1.4));
    ctx.globalAlpha = a;
    ctx.font = `900 ${Math.round((pop.big ? 20 : 14) * Math.max(0.85, zoom))}px -apple-system, sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.fillStyle = pop.color;
    const py = p.y - progress * 34;
    ctx.strokeText(pop.text, p.x, py);
    ctx.fillText(pop.text, p.x, py);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
