import { drawSkin, getSkinDef, lighten } from '../data/skins.js';
import { BALL_R } from '../engine/levels.js';
import { projWorld, clipPlatformNear } from '../engine/camera.js';

const PLATFORM_THICK = 46;

function drawPlatformRail(ctx, p, cam, theme, W, H, focal) {
  if (!p.moving) return;
  const m = p.moving;
  const a = m.axis === 'x'
    ? projWorld(m.baseX - m.amp, p.h - 14, p.z, cam, W, H, focal)
    : projWorld(p.x, p.h - 14, m.baseZ - m.amp, cam, W, H, focal);
  const b = m.axis === 'x'
    ? projWorld(m.baseX + m.amp, p.h - 14, p.z, cam, W, H, focal)
    : projWorld(p.x, p.h - 14, m.baseZ + m.amp, cam, W, H, focal);
  ctx.save();
  ctx.strokeStyle = theme.accent;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = Math.max(1.5, 4 * Math.min(a.scale, b.scale));
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.restore();
}

function drawPlatform(ctx, world, p, W, H, focal) {
  if (p.crumble && p.crumble.state === 'gone' && p.crumble.dropY >= 240) return;
  const cam = world.camera;
  const theme = world.theme;
  const drop = p.crumble ? p.crumble.dropY : 0;
  const shx = p.shakeX || 0;
  const pMod = drop || shx ? { ...p, x: p.x + shx, h: p.h - drop } : p;
  const c = clipPlatformNear(pMod, cam);
  if (!c || c.nearZ - cam.z > 2800) return;

  drawPlatformRail(ctx, pMod, cam, theme, W, H, focal);

  const tl = projWorld(c.xL, c.topNL, c.nearZ, cam, W, H, focal);
  const tr = projWorld(c.xR, c.topNR, c.nearZ, cam, W, H, focal);
  const tlF = projWorld(c.xL, c.topFL, c.farZ, cam, W, H, focal);
  const trF = projWorld(c.xR, c.topFR, c.farZ, cam, W, H, focal);
  const bl = projWorld(c.xL, c.topNL - PLATFORM_THICK, c.nearZ, cam, W, H, focal);
  const br = projWorld(c.xR, c.topNR - PLATFORM_THICK, c.nearZ, cam, W, H, focal);
  const blF = projWorld(c.xL, c.topFL - PLATFORM_THICK, c.farZ, cam, W, H, focal);
  const brF = projWorld(c.xR, c.topFR - PLATFORM_THICK, c.farZ, cam, W, H, focal);

  let topFill = theme.platformTop;
  let frontFill = theme.platformFront;
  let sideFill = theme.platformSide;
  let edge = theme.line;

  if (p.kind === 'launch') {
    topFill = '#f59e0b'; frontFill = '#b45309'; sideFill = '#92400e'; edge = '#fef08a';
  } else if (p.kind === 'bounce') {
    topFill = '#ec4899'; frontFill = '#be185d'; sideFill = '#9d174d'; edge = '#fbcfe8';
  } else if (p.kind === 'speed') {
    topFill = '#06b6d4'; frontFill = '#0e7490'; sideFill = '#155e75'; edge = '#a5f3fc';
  } else if (p.kind === 'crumble') {
    topFill = p.crumble && p.crumble.state === 'shaking' ? '#fca5a5' : '#94a3b8';
    frontFill = '#475569'; sideFill = '#334155'; edge = '#e2e8f0';
  } else if (p.kind === 'ramp') {
    topFill = lighten(theme.platformTop, 0.14);
  }

  ctx.save();
  if (cam.x < c.xL) {
    ctx.fillStyle = sideFill;
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y); ctx.lineTo(tlF.x, tlF.y); ctx.lineTo(blF.x, blF.y); ctx.lineTo(bl.x, bl.y);
    ctx.closePath();
    ctx.fill();
  } else if (cam.x > c.xR) {
    ctx.fillStyle = sideFill;
    ctx.beginPath();
    ctx.moveTo(tr.x, tr.y); ctx.lineTo(trF.x, trF.y); ctx.lineTo(brF.x, brF.y); ctx.lineTo(br.x, br.y);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = frontFill;
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y); ctx.lineTo(br.x, br.y); ctx.lineTo(bl.x, bl.y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = topFill;
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y); ctx.lineTo(trF.x, trF.y); ctx.lineTo(tlF.x, tlF.y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = Math.max(0.8, 1.3 * tl.scale);
  const mx = (c.xL + c.xR) / 2;
  const mn = projWorld(mx, (c.topNL + c.topNR) / 2, c.nearZ, cam, W, H, focal);
  const mf = projWorld(mx, (c.topFL + c.topFR) / 2, c.farZ, cam, W, H, focal);
  ctx.beginPath();
  ctx.moveTo(mn.x, mn.y);
  ctx.lineTo(mf.x, mf.y);
  ctx.stroke();

  ctx.strokeStyle = edge;
  ctx.globalAlpha = p.kind === 'standard' ? 0.55 : 0.92;
  ctx.lineWidth = Math.max(1.2, 2.6 * tl.scale);
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y); ctx.lineTo(trF.x, trF.y); ctx.lineTo(tlF.x, tlF.y);
  ctx.closePath();
  ctx.stroke();
  ctx.globalAlpha = 1;

  if (p.kind === 'launch' || p.kind === 'speed' || p.kind === 'bounce') {
    const cw = projWorld(pMod.x, pMod.h + 2, pMod.z, cam, W, H, focal);
    if (cw.scale > 0.05) {
      ctx.save();
      ctx.translate(cw.x, cw.y);
      ctx.scale(1, 0.45);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, 4 * cw.scale);
      ctx.lineCap = 'round';
      const anim = (world.timeSec * 3.2) % 1;
      for (let k = -1; k <= 1; k++) {
        const yy = (k - anim * 0.5) * 26 * cw.scale;
        ctx.beginPath();
        ctx.moveTo(-22 * cw.scale, yy + 10 * cw.scale);
        ctx.lineTo(0, yy - 10 * cw.scale);
        ctx.lineTo(22 * cw.scale, yy + 10 * cw.scale);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawCheckpoint(ctx, world, c, W, H, focal) {
  const p = projWorld(c.x, c.h + 2, c.z, world.camera, W, H, focal);
  if (p.d < -60 || p.d > 2600 || p.scale < 0.03) return;
  const s = c.size * p.scale;
  const col = c.hit ? '#4ade80' : '#2dd4bf';
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1, 0.42);
  ctx.fillStyle = c.hit ? 'rgba(74, 222, 128, 0.44)' : 'rgba(45, 212, 191, 0.30)';
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(2, s * 0.14);
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.roundRect(-s * 0.56, -s * 0.56, s * 1.12, s * 1.12, s * 0.16);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(1.5, s * 0.08);
  ctx.beginPath();
  ctx.roundRect(-s / 2, -s / 2, s, s, s * 0.14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawRing(ctx, world, r, W, H, focal) {
  const p = projWorld(r.x, r.y, r.z, world.camera, W, H, focal);
  if (p.d < -100 || p.d > 2800) return;
  const rr = r.r * p.scale;
  if (rr < 1.5) return;
  const color = r.passed ? '#4ade80' : (r.gold ? '#facc15' : world.theme.accent);
  const spinW = r.gold ? 0.5 + 0.5 * Math.abs(Math.cos(world.timeSec * 2.5)) : 1;
  const rx = rr * Math.max(0.28, spinW);
  const ry = rr * 0.92;

  ctx.save();
  // Crisp outer neon halo stroke instead of slow ctx.shadowBlur
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = Math.max(5, rr * (r.gold ? 0.42 : 0.34));
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(2, rr * (r.gold ? 0.2 : 0.16));
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (r.gold && !r.passed) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, rr * 0.06);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rr * Math.max(0.24, spinW * 0.8), rr * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOrb(ctx, world, o, W, H, focal) {
  if (o.collected) return;
  const bob = Math.sin(world.timeSec * 3.8 + o.id * 1.3) * 7;
  const p = projWorld(o.x, o.y + bob, o.z, world.camera, W, H, focal);
  if (p.d < -80 || p.d > 2600) return;
  const rr = o.r * p.scale;
  if (rr < 2) return;

  const isWing = o.kind === 'wing';
  const mainCol = isWing ? '#38bdf8' : '#c084fc';
  const coreCol = isWing ? '#e0f2fe' : '#fae8ff';

  ctx.save();
  // Outer aura disc
  const aura = ctx.createRadialGradient(p.x, p.y, rr * 0.2, p.x, p.y, rr * 1.85);
  aura.addColorStop(0, isWing ? 'rgba(56, 189, 248, 0.52)' : 'rgba(192, 132, 252, 0.52)');
  aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(p.x, p.y, rr * 1.85, 0, Math.PI * 2);
  ctx.fill();

  // Orbiting ring
  ctx.strokeStyle = mainCol;
  ctx.lineWidth = Math.max(1.4, rr * 0.14);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(world.timeSec * (isWing ? 2.2 : -2.6));
  ctx.beginPath();
  ctx.ellipse(0, 0, rr * 1.35, rr * 0.52, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Core sphere
  ctx.fillStyle = mainCol;
  ctx.beginPath();
  ctx.arc(p.x, p.y, rr * 0.82, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = coreCol;
  ctx.beginPath();
  ctx.arc(p.x - rr * 0.22, p.y - rr * 0.22, rr * 0.34, 0, Math.PI * 2);
  ctx.fill();

  if (rr >= 8) {
    ctx.font = `${Math.max(10, Math.round(rr * 0.95))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isWing ? '🪽' : '🧲', p.x, p.y + 1);
  }
  ctx.restore();
}

function drawGoal(ctx, world, W, H, focal) {
  const g = world.level.goal;
  if (!g) return;
  const p = projWorld(g.x, g.h + 108, g.z, world.camera, W, H, focal);
  if (p.d < -100 || p.d > 3400) return;
  const rr = 128 * p.scale;
  if (rr < 2) return;

  const bp = projWorld(g.x, g.h + 520, g.z, world.camera, W, H, focal);
  ctx.save();
  const pg = ctx.createLinearGradient(p.x, bp.y, p.x, p.y);
  pg.addColorStop(0, 'rgba(250, 204, 21, 0)');
  pg.addColorStop(1, 'rgba(250, 204, 21, 0.28)');
  ctx.fillStyle = pg;
  ctx.fillRect(p.x - rr * 0.45, bp.y, rr * 0.9, p.y - bp.y);

  const pulse = 1 + Math.sin(world.timeSec * 4) * 0.07;
  const grad = ctx.createRadialGradient(p.x, p.y, rr * 0.15, p.x, p.y, rr * 1.25 * pulse);
  grad.addColorStop(0, 'rgba(254, 249, 195, 0.85)');
  grad.addColorStop(0.5, 'rgba(250, 204, 21, 0.42)');
  grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, rr * 1.25 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = Math.max(2, rr * 0.1);
  ctx.beginPath();
  ctx.arc(p.x, p.y, rr * 0.85, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(ctx, world, skinId, W, H, focal) {
  const pl = world.player;
  const cam = world.camera;
  const skinDef = getSkinDef(skinId);

  const surfH = world.findShadowSurface(pl.x, pl.y, pl.z);
  if (surfH !== null) {
    const sp = projWorld(pl.x, surfH + 1, pl.z, cam, W, H, focal);
    const heightAbove = Math.max(0, pl.y - BALL_R - surfH);
    const sr = Math.max(6, 30 * sp.scale * (1 - Math.min(0.52, heightAbove * 0.0022)));
    ctx.save();
    ctx.globalAlpha = Math.max(0.14, 0.52 - heightAbove * 0.0018);
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, sr * 1.15, sr * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!pl.grounded) {
      ctx.globalAlpha = 0.72;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = Math.max(1.5, 2.5 * sp.scale);
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, sr * 1.25, sr * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Ribbon trail (gold-white comet streak during Sonic Air-Dash!)
  if (world.trail.length > 1) {
    ctx.save();
    for (let i = 1; i < world.trail.length; i++) {
      const t0 = world.trail[i - 1];
      const t1 = world.trail[i];
      const p0 = projWorld(t0.x, t0.y, t0.z, cam, W, H, focal);
      const p1 = projWorld(t1.x, t1.y, t1.z, cam, W, H, focal);
      const frac = i / world.trail.length;
      ctx.strokeStyle = t1.dash ? '#fde047' : world.theme.accent;
      ctx.globalAlpha = frac * (t1.dash ? 0.72 : 0.45);
      ctx.lineWidth = Math.max(2, (t1.dash ? 28 : 22) * p1.scale * frac);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  const bp = projWorld(pl.x, pl.y, pl.z, cam, W, H, focal);
  const r = 34 * bp.scale * (1 - pl.squash * 0.28);
  const rY = r * (1 + pl.squash * 0.32);

  // Active Ring Magnet orbital aura
  if (pl.magnetTimer > 0 || (skinDef.magnetR || 0) >= 30) {
    ctx.save();
    const pulse = 1 + 0.08 * Math.sin(world.timeSec * 7);
    ctx.strokeStyle = pl.magnetTimer > 0 ? 'rgba(192, 132, 252, 0.7)' : 'rgba(253, 224, 71, 0.42)';
    ctx.lineWidth = Math.max(1.6, r * 0.1);
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, r * 1.42 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Sonic Air-Dash halo
  if (pl.dashHangT > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath();
    ctx.ellipse(bp.x, bp.y, r * 1.32, r * 0.92, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(bp.x, bp.y);
  ctx.scale(1, rY / Math.max(0.1, r));
  ctx.rotate(pl.tumble);
  if (pl.invuln > 0 && Math.floor(pl.invuln / 5) % 2 === 0) ctx.globalAlpha = 0.55;
  drawSkin(ctx, skinId, Math.max(1, r), pl.spin);
  ctx.restore();
}

export function drawWorldScene(ctx, world, skinId, W, H, focal) {
  const pl = world.player;
  const drawables = [];
  if (world.level.goal) {
    drawables.push({ z: world.level.goal.z, fn: () => drawGoal(ctx, world, W, H, focal) });
  }
  for (const p of world.level.platforms) {
    // Platforms strictly underneath or near-behind the ball sort before the ball so they never occlude it
    const ballOver = pl.y >= p.h && pl.z >= p.z - p.hz - 12 && pl.z <= p.z + p.hz + 12;
    const sortZ = ballOver ? Math.max(p.z, pl.z + 24) : p.z;
    drawables.push({ z: sortZ, fn: () => drawPlatform(ctx, world, p, W, H, focal) });
  }
  if (!world.level.endless) {
    for (const c of world.level.checkpoints) {
      drawables.push({ z: c.z + 4, fn: () => drawCheckpoint(ctx, world, c, W, H, focal) });
    }
  }
  if (world.level.orbs) {
    for (const o of world.level.orbs) {
      if (!o.collected) {
        drawables.push({ z: o.z, fn: () => drawOrb(ctx, world, o, W, H, focal) });
      }
    }
  }
  for (const r of world.level.rings) {
    drawables.push({ z: r.z, fn: () => drawRing(ctx, world, r, W, H, focal) });
  }
  drawables.push({ z: pl.z, fn: () => drawPlayer(ctx, world, skinId, W, H, focal) });
  drawables.sort((a, b) => b.z - a.z);
  for (const d of drawables) d.fn();

  ctx.save();
  for (const sw of world.shockwaves) {
    const p = projWorld(sw.x, sw.y, sw.z, world.camera, W, H, focal);
    const a = Math.max(0, sw.life / sw.maxLife);
    ctx.globalAlpha = a * 0.85;
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = Math.max(2, 5 * p.scale * a);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, sw.r * p.scale, sw.r * p.scale * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (const pt of world.particles) {
    const p = projWorld(pt.x, pt.y, pt.z, world.camera, W, H, focal);
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.5, 5 * p.scale * a), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  for (const pop of world.popups) {
    const p = projWorld(pop.x, pop.y, pop.z, world.camera, W, H, focal);
    const a = Math.max(0, Math.min(1, (pop.life / pop.maxLife) * 1.4));
    ctx.globalAlpha = a;
    ctx.font = `900 ${Math.max(14, Math.round(28 * p.scale))}px -apple-system, sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.68)';
    ctx.fillStyle = pop.color;
    ctx.strokeText(pop.text, p.x, p.y);
    ctx.fillText(pop.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
