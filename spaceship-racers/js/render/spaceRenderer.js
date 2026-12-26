// Silky 60fps pseudo-3D synthwave starfighter renderer.
// Supports 1P full-screen and 2P top/bottom Split-Screen viewports.

import { getSegmentAt } from '../data/levels.js';
import {
  drawStarfighter, drawLeroyInterceptor, drawSpaceEnemy,
  drawWarpRing, drawAmmoPickup,
} from './sprites.js';

const ROAD_WIDTH = 1850;
const DRAW_DISTANCE = 108;
const CAMERA_HEIGHT = 1020;
const CAMERA_BACK = 520;

function drawQuad(ctx, color, x1, y1, w1, x2, y2, w2) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1 - w1, y1); ctx.lineTo(x2 - w2, y2);
  ctx.lineTo(x2 + w2, y2); ctx.lineTo(x1 + w1, y1);
  ctx.closePath(); ctx.fill();
}

function drawSynthSky(ctx, level, vp, shift, timeMs) {
  const { x, y, w, h } = vp;
  const horizonY = y + h * 0.45;
  const sg = ctx.createLinearGradient(0, y, 0, horizonY);
  sg.addColorStop(0, level.skyTop);
  sg.addColorStop(0.58, level.skyMid);
  sg.addColorStop(1, level.skyHorizon);
  ctx.fillStyle = sg; ctx.fillRect(x, y, w, horizonY - y + 6);

  // Stars on space/planet/launch levels
  if (level.theme !== 'beach') {
    for (let i = 0; i < 38; i++) {
      const sx = x + (((i * 97 - shift * 0.5) % w) + w) % w;
      const sy = y + ((i * 53) % Math.max(12, Math.floor(horizonY - y)));
      ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.55 * Math.abs(Math.sin(timeMs * 0.002 + i))})`;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  // Giant glowing synthwave sun on horizon
  const sunX = x + w * 0.5;
  const sunY = horizonY - Math.min(w, h) * 0.08;
  const sunR = Math.min(w, h) * 0.19;
  const sg2 = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
  sg2.addColorStop(0, '#fef08a'); sg2.addColorStop(0.55, '#fb7185'); sg2.addColorStop(1, '#a855f7');
  ctx.fillStyle = sg2;
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();

  // Horizon stripe cuts (classic synthwave look)
  ctx.fillStyle = level.skyMid;
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(sunX - sunR, sunY + sunR * (0.1 + i * 0.22), sunR * 2, 3 + i * 1.5);
  }

  // Ground fill beneath horizon
  ctx.fillStyle = level.groundB;
  ctx.fillRect(x, horizonY, w, y + h - horizonY);
}

export function renderSpaceViewport(ctx, world, focusShip, vp, timeMs) {
  const level = world.level;
  const segs = level.segments;
  const n = segs.length;
  const segLen = level.segmentLength;

  ctx.save();
  ctx.beginPath(); ctx.rect(vp.x, vp.y, vp.w, vp.h); ctx.clip();

  const camDepth = 0.85 - (focusShip.fovKick || 0);
  const shake = (focusShip.shakeT || 0) > 0 ? focusShip.shakeT * 26 : 0;
  const shX = shake ? Math.sin(timeMs * 0.1) * shake : 0;
  const shY = shake ? Math.cos(timeMs * 0.12) * shake * 0.7 : 0;

  const camZ = Math.max(0, focusShip.z - CAMERA_BACK);
  const baseSeg = getSegmentAt(level, camZ);
  const baseIdx = baseSeg.index;
  const nextSeg = segs[Math.min(n - 1, baseIdx + 1)];
  const basePct = (camZ % segLen) / segLen;
  const camY = baseSeg.y + (nextSeg.y - baseSeg.y) * basePct + CAMERA_HEIGHT;
  const camX = focusShip.x * ROAD_WIDTH * 0.72;

  drawSynthSky(ctx, level, vp, focusShip.z * 0.02, timeMs);

  const project = (wx, wy, wz) => {
    const scale = camDepth / Math.max(10, wz);
    return {
      x: vp.x + vp.w * 0.5 + shX + scale * wx * vp.w * 0.5,
      y: vp.y + vp.h * 0.45 + shY - scale * (wy - camY) * vp.h * 0.5,
      w: scale * ROAD_WIDTH * vp.w * 0.5,
      scale,
    };
  };

  const projected = [];
  let maxY = vp.y + vp.h;
  let curveOff = 0, dCurve = -(baseSeg.curve * basePct);

  for (let i = 0; i < DRAW_DISTANCE; i++) {
    const segIdx = baseIdx + i;
    if (segIdx >= n - 1) break;
    const seg = segs[segIdx];
    const zNear = seg.z - camZ;
    const zFar = zNear + segLen;
    curveOff += dCurve;
    dCurve += seg.curve * 1.15;
    if (zFar <= camDepth * 10) continue;

    const p1 = project(-camX + curveOff * 18, seg.y, Math.max(20, zNear));
    const p2 = project(-camX + (curveOff + dCurve) * 18, segs[segIdx + 1].y, zFar);
    if (p2.y >= p1.y || p2.y >= maxY) continue;

    projected.push({ segIdx, seg, p1, p2, clipY: maxY });
    maxY = p2.y;
  }

  for (let i = projected.length - 1; i >= 0; i--) {
    const { segIdx, seg, p1, p2, clipY } = projected[i];
    const alt = Math.floor(segIdx / 2) % 2 === 0;
    ctx.save();
    ctx.beginPath(); ctx.rect(vp.x, vp.y, vp.w, clipY - vp.y); ctx.clip();

    // Ground shoulder strip
    ctx.fillStyle = alt ? level.groundA : level.groundB;
    ctx.fillRect(vp.x, p2.y, vp.w, p1.y - p2.y + 1);

    // Glowing neon guardrails
    drawQuad(ctx, alt ? level.railA : level.railB, p1.x, p1.y, p1.w * 1.13, p2.x, p2.y, p2.w * 1.13);
    // Track surface
    drawQuad(ctx, alt ? level.roadLight : level.roadDark, p1.x, p1.y, p1.w, p2.x, p2.y, p2.w);

    // Center warp dashes
    if (alt) {
      drawQuad(ctx, 'rgba(255,255,255,0.65)', p1.x, p1.y, p1.w * 0.025, p2.x, p2.y, p2.w * 0.025);
    }

    // Shield Recharge glowing cyan strip
    if (seg.hasRecharge) {
      const rx1 = p1.x + seg.rechargeLane * p1.w * 0.72;
      const rx2 = p2.x + seg.rechargeLane * p2.w * 0.72;
      drawQuad(ctx, '#22d3ee', rx1, p1.y, p1.w * 0.22, rx2, p2.y, p2.w * 0.22);
      drawQuad(ctx, '#e0f2fe', rx1, p1.y, p1.w * 0.1, rx2, p2.y, p2.w * 0.1);
    }

    // Finish line checkered banner near finishDist
    if (segIdx === Math.floor(level.finishDist / segLen)) {
      for (let c = 0; c < 8; c++) {
        const f0 = -1 + (c / 8) * 2 + 1 / 8;
        drawQuad(ctx, c % 2 === 0 ? '#fff' : '#0f172a', p1.x + f0 * p1.w, p1.y, p1.w / 8, p2.x + f0 * p2.w, p2.y, p2.w / 8);
      }
    }

    const spBase = Math.min(vp.w, vp.h * 1.8) * 1.18;
    const interp = (ez, ex) => {
      const f = Math.max(0, Math.min(1, (ez % segLen) / segLen));
      return {
        sx: p1.x + (p2.x - p1.x) * f + ex * (p1.w + (p2.w - p1.w) * f) * 0.72,
        sy: p1.y + (p2.y - p1.y) * f,
        sc: (p1.scale + (p2.scale - p1.scale) * f) * spBase,
      };
    };

    // Warp Boost Ring
    if (seg.warpRingLane !== null) {
      drawWarpRing(ctx, p1.x + seg.warpRingLane * p1.w * 0.72, p1.y, p1.scale * spBase * 1.15, timeMs);
    }

    // Ammo pickups
    for (const pk of level.pickups) {
      if (!pk.collected && pk.segIndex === segIdx) {
        drawAmmoPickup(ctx, p1.x + pk.x * p1.w * 0.72, p1.y, p1.scale * spBase * 1.15, timeMs);
      }
    }

    // Villain drones/pods/asteroids
    for (const en of level.enemies) {
      if (en.alive && en.segIndex === segIdx) {
        drawSpaceEnemy(ctx, en, p1.x + en.x * p1.w * 0.72, p1.y, p1.scale * spBase * 1.15, timeMs);
      }
    }

    // Leroy Boss Interceptor
    if (world.leroy.active && Math.floor(world.leroy.z / segLen) === segIdx) {
      const p = interp(world.leroy.z, world.leroy.x);
      drawLeroyInterceptor(ctx, world.leroy, p.sx, p.sy, p.sc * 1.15, timeMs);
    }

    // Lasers (player cyan, Leroy red)
    for (const sh of world.playerShots) {
      if (Math.floor(sh.z / segLen) === segIdx) {
        const p = interp(sh.z, sh.x);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.ellipse(p.sx, p.sy - 20 * p.sc, 6 * p.sc, 20 * p.sc, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const es of world.enemyShots) {
      if (Math.floor(es.z / segLen) === segIdx) {
        const p = interp(es.z, es.x);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(p.sx, p.sy - 20 * p.sc, Math.max(4, 16 * p.sc), 0, Math.PI * 2); ctx.fill();
      }
    }

    // Particles
    for (const pt of world.particles) {
      if (Math.floor(pt.z / segLen) === segIdx) {
        const p = interp(pt.z, pt.x);
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(p.sx, p.sy - pt.y * p.sc * 0.8, Math.max(2, p.sc * 8), 0, Math.PI * 2); ctx.fill();
      }
    }

    // Other starfighters
    for (const r of world.racers) {
      if (r.uid === focusShip.uid) continue;
      if (Math.floor(r.z / segLen) === segIdx) {
        const p = interp(r.z, r.x);
        drawStarfighter(ctx, r, p.sx, p.sy, p.sc * 1.05, timeMs);
      }
    }
    ctx.restore();
  }

  // Focus player starfighter
  const fScale = Math.min(1.55, Math.max(0.88, vp.h / 420));
  drawStarfighter(ctx, focusShip, vp.x + vp.w * 0.5 + shX * 0.35 + focusShip.bankAngle * vp.w * 0.08, vp.y + vp.h * 0.88 + shY * 0.35, fScale, timeMs);

  // Hyperspace warp speedlines
  if (focusShip.warpT > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.sin(timeMs * 0.02 + i) * 0.08;
      ctx.beginPath();
      ctx.moveTo(vp.x + vp.w * 0.5 + Math.cos(a) * Math.min(vp.w, vp.h) * 0.34, vp.y + vp.h * 0.5 + Math.sin(a) * Math.min(vp.w, vp.h) * 0.34);
      ctx.lineTo(vp.x + vp.w * 0.5 + Math.cos(a) * Math.max(vp.w, vp.h) * 0.65, vp.y + vp.h * 0.5 + Math.sin(a) * Math.max(vp.w, vp.h) * 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}
