import { ARENA_W, ARENA_H } from '../engine/snake.js';
import { getArena } from '../data/arenas.js';

// Deterministic ambient decor particles in world space
const DECOR_POINTS = Array.from({ length: 140 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898) * 43758.5453;
  const s2 = Math.sin(i * 78.233) * 43758.5453;
  const s3 = Math.sin(i * 39.425) * 43758.5453;
  return {
    x: (s1 - Math.floor(s1)) * ARENA_W,
    y: (s2 - Math.floor(s2)) * ARENA_H,
    phase: (s3 - Math.floor(s3)) * Math.PI * 2,
    size: 2 + ((i * 7) % 5),
  };
});

export function worldToScreen(wx, wy, cam, vp, zoom) {
  return {
    x: vp.x + vp.w / 2 + (wx - cam.x) * zoom,
    y: vp.y + vp.h / 2 + (wy - cam.y) * zoom,
  };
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
  for (let wx = dStartX; wx <= endWX; wx += dotStep) {
    if (wx < 0 || wx > ARENA_W) continue;
    const sx = cx + (wx - cam.x) * zoom;
    for (let wy = dStartY; wy <= endWY; wy += dotStep) {
      if (wy < 0 || wy > ARENA_H) continue;
      const sy = cy + (wy - cam.y) * zoom;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5 * zoom, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ambient biome decor (fireflies / bubbles / stars / embers)
  const t = world.runTime;
  for (let i = 0; i < DECOR_POINTS.length; i++) {
    const d = DECOR_POINTS[i];
    const driftX = arena.decor === 'stars' ? 0 : Math.sin(t * 0.7 + d.phase) * 18;
    const driftY = arena.decor === 'bubbles' || arena.decor === 'embers'
      ? -((t * 18 + i * 23) % 120) + 60
      : Math.cos(t * 0.55 + d.phase) * 14;
    const p = worldToScreen(d.x + driftX, d.y + driftY, cam, vp, zoom);
    if (p.x < vp.x - 20 || p.x > vp.x + vp.w + 20 || p.y < vp.y - 20 || p.y > vp.y + vp.h + 20) continue;

    const pulse = 0.45 + 0.55 * Math.sin(t * 2.2 + d.phase);
    ctx.globalAlpha = pulse * 0.75;
    if (arena.decor === 'bubbles') {
      ctx.strokeStyle = arena.decorColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, d.size * zoom * 1.35, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = arena.decorColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, d.size * zoom * (arena.decor === 'stars' ? 0.65 : 0.9), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Arena walls
  const tl = worldToScreen(0, 0, cam, vp, zoom);
  const br = worldToScreen(ARENA_W, ARENA_H, cam, vp, zoom);
  const aw = br.x - tl.x;
  const ah = br.y - tl.y;

  // Dim outside-wall void
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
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

  // Outer neon boundary wall
  ctx.strokeStyle = arena.wall;
  ctx.lineWidth = Math.max(4, 9 * zoom);
  ctx.shadowColor = arena.wallGlow;
  ctx.shadowBlur = 18;
  ctx.strokeRect(tl.x, tl.y, aw, ah);
  ctx.shadowBlur = 0;

  ctx.restore();
}
