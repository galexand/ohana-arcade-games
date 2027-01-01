import { halton, hash01 } from '../../../shared/engine.js';
import { ARENA_W, ARENA_H } from '../engine/snake.js';
import { getArena } from '../data/arenas.js';

// Low-discrepancy Halton ambient decor points in world space (zero collinear banding!)
const DECOR_POINTS = Array.from({ length: 145 }, (_, i) => ({
  x: halton(i + 1, 2) * ARENA_W,
  y: halton(i + 1, 3) * ARENA_H,
  phase: hash01(i * 17 + 5) * Math.PI * 2,
  size: 2 + hash01(i * 31 + 11) * 3.8,
}));

export function worldToScreen(wx, wy, cam, vp, zoom) {
  return {
    x: vp.x + vp.w / 2 + (wx - cam.x) * zoom,
    y: vp.y + vp.h / 2 + (wy - cam.y) * zoom,
  };
}

function drawBiomeFeatures(ctx, world, cam, vp, zoom) {
  if (!world.biomeFeatures || !world.biomeFeatures.length) return;
  const t = world.runTime;

  for (const feat of world.biomeFeatures) {
    const p = worldToScreen(feat.x, feat.y, cam, vp, zoom);
    const sr = feat.r * zoom;
    if (p.x < vp.x - sr - 40 || p.x > vp.x + vp.w + sr + 40 || p.y < vp.y - sr - 40 || p.y > vp.y + vp.h + sr + 40) {
      continue;
    }

    ctx.save();
    if (feat.kind === 'grove') {
      const pulse = 1 + Math.sin(t * 2.2 + feat.x * 0.01) * 0.035;
      ctx.fillStyle = 'rgba(74, 222, 128, 0.09)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(250, 204, 21, 0.34)';
      ctx.lineWidth = Math.max(1.5, 2.4 * zoom);
      ctx.setLineDash([10 * zoom, 8 * zoom]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr * 0.92 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Blossom core emblem
      ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
      for (let k = 0; k < 5; k++) {
        const a = t * 0.4 + (k * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * 14 * zoom, p.y + Math.sin(a) * 14 * zoom, 8 * zoom, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (feat.kind === 'current') {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.08)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
      ctx.fill();

      // Swirling turbine arcs
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.lineWidth = Math.max(2, 3 * zoom);
      for (let k = 0; k < 3; k++) {
        const a0 = feat.spin + (k * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sr * 0.78, a0, a0 + 1.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x, p.y, sr * 0.46, -a0, -a0 + 1.05);
        ctx.stroke();
      }
    } else if (feat.kind === 'wormhole') {
      // Outer glow halo (zero shadowBlur!)
      ctx.fillStyle = feat.color;
      ctx.globalAlpha = 0.18;
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr * 1.48, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.92;
      ctx.fillStyle = '#050816';
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr * 0.88, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = feat.color;
      ctx.lineWidth = Math.max(2, 3.2 * zoom);
      for (let k = 0; k < 3; k++) {
        const a0 = t * 3.1 + (k * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sr, a0, a0 + 1.35);
        ctx.stroke();
      }
    } else if (feat.kind === 'vent') {
      const charge = Math.max(0, Math.min(1, feat.phase / feat.cycle));
      const imminent = feat.phase >= feat.cycle - 1.25;

      // Basalt crater base
      ctx.fillStyle = 'rgba(24, 10, 8, 0.82)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
      ctx.fill();

      // Charging magma core
      ctx.fillStyle = imminent ? 'rgba(250, 204, 21, 0.46)' : 'rgba(249, 115, 22, 0.24)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr * (0.28 + charge * 0.68), 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = imminent ? '#facc15' : 'rgba(249, 115, 22, 0.65)';
      ctx.lineWidth = Math.max(2, (imminent ? 4 : 2.4) * zoom);
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawStormZone(ctx, world, cam, vp, zoom) {
  if (!world.stormActive || !world.stormCenter) return;
  const c = worldToScreen(world.stormCenter.x, world.stormCenter.y, cam, vp, zoom);
  const r = Math.max(10, world.stormRadius * zoom);

  ctx.save();
  // Even-odd fill shades everything OUTSIDE the safe storm circle!
  ctx.fillStyle = 'rgba(225, 29, 72, 0.22)';
  ctx.beginPath();
  ctx.rect(vp.x, vp.y, vp.w, vp.h);
  ctx.moveTo(c.x + r, c.y);
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2, true);
  ctx.fill('evenodd');

  // Outer soft glow ring + inner bright plasma ring (zero shadowBlur!)
  ctx.strokeStyle = 'rgba(251, 113, 133, 0.34)';
  ctx.lineWidth = Math.max(8, 16 * zoom);
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = Math.max(2.5, 4.5 * zoom);
  ctx.setLineDash([16 * zoom, 10 * zoom]);
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawArenaBackground(ctx, world, cam, vp, zoom) {
  const arena = getArena(world.arenaId);
  const cx = vp.x + vp.w / 2;
  const cy = vp.y + vp.h / 2;

  const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(vp.w, vp.h) * 0.78);
  grad.addColorStop(0, arena.bgCenter);
  grad.addColorStop(1, arena.bgEdge);
  ctx.fillStyle = grad;
  ctx.fillRect(vp.x, vp.y, vp.w, vp.h);

  // Subtle scrolling square grid
  const gridWorld = 80;
  const startWX = Math.floor((cam.x - vp.w / (2 * zoom)) / gridWorld) * gridWorld;
  const endWX = cam.x + vp.w / (2 * zoom) + gridWorld;
  const startWY = Math.floor((cam.y - vp.h / (2 * zoom)) / gridWorld) * gridWorld;
  const endWY = cam.y + vp.h / (2 * zoom) + gridWorld;

  ctx.save();
  ctx.strokeStyle = arena.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let wx = startWX; wx <= endWX; wx += gridWorld) {
    if (wx < 0 || wx > ARENA_W) continue;
    const sx = cx + (wx - cam.x) * zoom;
    ctx.moveTo(sx, Math.max(vp.y, cy + (0 - cam.y) * zoom));
    ctx.lineTo(sx, Math.min(vp.y + vp.h, cy + (ARENA_H - cam.y) * zoom));
  }
  for (let wy = startWY; wy <= endWY; wy += gridWorld) {
    if (wy < 0 || wy > ARENA_H) continue;
    const sy = cy + (wy - cam.y) * zoom;
    ctx.moveTo(Math.max(vp.x, cx + (0 - cam.x) * zoom), sy);
    ctx.lineTo(Math.min(vp.x + vp.w, cx + (ARENA_W - cam.x) * zoom), sy);
  }
  ctx.stroke();

  // Grid intersection dots
  ctx.fillStyle = arena.dot;
  const dotStep = 160;
  const dStartX = Math.floor((cam.x - vp.w / (2 * zoom)) / dotStep) * dotStep;
  const dStartY = Math.floor((cam.y - vp.h / (2 * zoom)) / dotStep) * dotStep;
  ctx.beginPath();
  for (let wx = dStartX; wx <= endWX; wx += dotStep) {
    if (wx < 0 || wx > ARENA_W) continue;
    const sx = cx + (wx - cam.x) * zoom;
    for (let wy = dStartY; wy <= endWY; wy += dotStep) {
      if (wy < 0 || wy > ARENA_H) continue;
      const sy = cy + (wy - cam.y) * zoom;
      ctx.moveTo(sx + 2.4 * zoom, sy);
      ctx.arc(sx, sy, 2.4 * zoom, 0, Math.PI * 2);
    }
  }
  ctx.fill();

  // Interactive Biome Features (Groves / Currents / Wormholes / Vents)
  drawBiomeFeatures(ctx, world, cam, vp, zoom);

  // Ambient biome decor (fireflies / bubbles / stars / embers)
  const t = world.runTime;
  for (let i = 0; i < DECOR_POINTS.length; i++) {
    const d = DECOR_POINTS[i];
    const driftX = arena.decor === 'stars' ? 0 : Math.sin(t * 0.7 + d.phase) * 18;
    const driftY = arena.decor === 'bubbles' || arena.decor === 'embers'
      ? -((t * 18 + d.phase * 19) % 120) + 60
      : Math.cos(t * 0.55 + d.phase) * 14;
    const p = worldToScreen(d.x + driftX, d.y + driftY, cam, vp, zoom);
    if (p.x < vp.x - 20 || p.x > vp.x + vp.w + 20 || p.y < vp.y - 20 || p.y > vp.y + vp.h + 20) continue;

    const pulse = 0.45 + 0.55 * Math.sin(t * 2.2 + d.phase);
    ctx.globalAlpha = pulse * 0.75;
    if (arena.decor === 'bubbles') {
      ctx.strokeStyle = arena.decorColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, d.size * zoom * 1.3, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = arena.decorColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, d.size * zoom * (arena.decor === 'stars' ? 0.65 : 0.9), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Battle Royale shrinking Plasma Storm overlay
  drawStormZone(ctx, world, cam, vp, zoom);

  // Arena walls
  const tl = worldToScreen(0, 0, cam, vp, zoom);
  const br = worldToScreen(ARENA_W, ARENA_H, cam, vp, zoom);
  const aw = br.x - tl.x;
  const ah = br.y - tl.y;

  // Dim outside-wall void
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  if (tl.x > vp.x) ctx.fillRect(vp.x, vp.y, tl.x - vp.x, vp.h);
  if (br.x < vp.x + vp.w) ctx.fillRect(br.x, vp.y, vp.x + vp.w - br.x, vp.h);
  if (tl.y > vp.y) ctx.fillRect(Math.max(vp.x, tl.x), vp.y, Math.min(vp.x + vp.w, br.x) - Math.max(vp.x, tl.x), tl.y - vp.y);
  if (br.y < vp.y + vp.h) ctx.fillRect(Math.max(vp.x, tl.x), br.y, Math.min(vp.x + vp.w, br.x) - Math.max(vp.x, tl.x), vp.y + vp.h - br.y);

  // Dashed inner warning line
  ctx.strokeStyle = arena.hazard;
  ctx.lineWidth = Math.max(2, 3 * zoom);
  ctx.setLineDash([14 * zoom, 10 * zoom]);
  const inset = 14 * zoom;
  ctx.strokeRect(tl.x + inset, tl.y + inset, aw - inset * 2, ah - inset * 2);
  ctx.setLineDash([]);

  // Outer neon boundary wall (layered glow stroke instead of shadowBlur!)
  ctx.strokeStyle = arena.wallGlow;
  ctx.lineWidth = Math.max(10, 20 * zoom);
  ctx.strokeRect(tl.x, tl.y, aw, ah);

  ctx.strokeStyle = arena.wall;
  ctx.lineWidth = Math.max(4, 8 * zoom);
  ctx.strokeRect(tl.x, tl.y, aw, ah);

  ctx.restore();
}
