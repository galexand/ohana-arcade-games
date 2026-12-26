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

function hash01(i, salt = 0) {
  return Math.abs(Math.sin(i * 127.1 + salt * 311.7) * 43758.5453) % 1;
}

function drawSynthSky(ctx, level, vp, shift, timeMs) {
  const { x, y, w, h } = vp;
  const horizonY = y + h * 0.45;
  const sg = ctx.createLinearGradient(0, y, 0, horizonY);
  sg.addColorStop(0, level.skyTop);
  sg.addColorStop(0.58, level.skyMid);
  sg.addColorStop(1, level.skyHorizon);
  ctx.fillStyle = sg; ctx.fillRect(x, y, w, horizonY - y + 6);

  // Hash-scattered stars (zero diagonal lines!)
  if (level.theme !== 'beach') {
    for (let i = 0; i < 44; i++) {
      const sx = x + (((hash01(i, 1) * w - shift * 0.5) % w) + w) % w;
      const sy = y + hash01(i, 2) * Math.max(12, horizonY - y - 4);
      const sz = i % 6 === 0 ? 2.6 : 1.7;
      ctx.fillStyle = `rgba(255,255,255,${0.32 + 0.58 * Math.abs(Math.sin(timeMs * 0.002 + i * 1.4))})`;
      ctx.fillRect(sx, sy, sz, sz);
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

  // Distinct procedural biome horizons!
  const pShift = ((shift * 1.8) % w + w) % w;
  if (level.theme === 'beach') {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(x, horizonY - h * 0.055, w, h * 0.065);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 6; i++) {
      const wx = x + ((i * w * 0.2 - pShift * 0.5) % w + w) % w;
      ctx.fillRect(wx, horizonY - h * 0.03 + (i % 2) * 4, w * 0.08, 2);
    }
    ctx.fillStyle = '#0f766e';
    ctx.beginPath(); ctx.moveTo(x, horizonY);
    for (let i = -1; i <= 5; i++) {
      const px = x + i * (w / 4) - (pShift % (w / 4));
      ctx.quadraticCurveTo(px + w / 8, horizonY - h * (i % 2 === 0 ? 0.14 : 0.08), px + w / 4, horizonY);
    }
    ctx.lineTo(x + w, horizonY + 8); ctx.closePath(); ctx.fill();
  } else if (level.theme === 'mountain') {
    ctx.fillStyle = '#450a0a';
    ctx.beginPath(); ctx.moveTo(x, horizonY);
    for (let i = 0; i <= 8; i++) {
      const px = x + i * (w / 7) - (pShift % (w / 7));
      ctx.lineTo(px, horizonY - h * (i % 2 === 0 ? 0.18 : 0.07));
    }
    ctx.lineTo(x + w, horizonY + 6); ctx.closePath(); ctx.fill();
  } else if (level.theme === 'launch') {
    ctx.strokeStyle = 'rgba(56,189,248,0.45)';
    ctx.lineWidth = Math.max(2, h * 0.015);
    ctx.beginPath(); ctx.ellipse(sunX, horizonY + h * 0.06, w * 0.65, h * 0.24, 0, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 4; i++) {
      const tx = x + ((i * w * 0.28 - pShift * 0.4) % w + w) % w;
      ctx.fillRect(tx, horizonY - h * 0.16, 10, h * 0.16);
      ctx.fillRect(tx - 6, horizonY - h * 0.12, 22, 4);
    }
  } else if (level.theme === 'planet') {
    // Twin alien moons + glowing crystal spires
    ctx.fillStyle = '#c4b5fd';
    ctx.beginPath(); ctx.arc(x + w * 0.2, y + h * 0.18, Math.min(w, h) * 0.065, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath(); ctx.arc(x + w * 0.82, y + h * 0.15, Math.min(w, h) * 0.042, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#581c87';
    for (let i = 0; i < 7; i++) {
      const cx = x + ((i * w * 0.18 - pShift * 0.5) % w + w) % w;
      ctx.beginPath(); ctx.moveTo(cx - 10, horizonY); ctx.lineTo(cx, horizonY - h * (0.09 + (i % 3) * 0.04)); ctx.lineTo(cx + 10, horizonY); ctx.fill();
    }
  } else {
    // Final Championship cosmic nebula band
    ctx.fillStyle = 'rgba(232, 121, 249, 0.20)';
    ctx.beginPath(); ctx.ellipse(sunX, y + h * 0.22, w * 0.48, h * 0.12, -0.15, 0, Math.PI * 2); ctx.fill();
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

  // Bucket dynamic entities once per viewport (avoids O(Segments x Entities) scans!)
  const pickupMap = new Map();
  const enemyMap = new Map();
  const pShotMap = new Map();
  const eShotMap = new Map();
  const partMap = new Map();
  const racerMap = new Map();
  const addTo = (m, k, v) => {
    let arr = m.get(k);
    if (!arr) { arr = []; m.set(k, arr); }
    arr.push(v);
  };
  for (const pk of level.pickups) if (!pk.collected) addTo(pickupMap, pk.segIndex, pk);
  for (const en of level.enemies) if (en.alive) addTo(enemyMap, en.segIndex, en);
  for (const sh of world.playerShots) addTo(pShotMap, Math.floor(sh.z / segLen), sh);
  for (const es of world.enemyShots) addTo(eShotMap, Math.floor(es.z / segLen), es);
  for (const pt of world.particles) addTo(partMap, Math.floor(pt.z / segLen), pt);
  for (const r of world.racers) if (r.uid !== focusShip.uid) addTo(racerMap, Math.floor(r.z / segLen), r);
  const leroySeg = world.leroy.active ? Math.floor(world.leroy.z / segLen) : -1;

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

    // Ground shoulder strip & track quads (no redundant clip needed back-to-front!)
    ctx.fillStyle = alt ? level.groundA : level.groundB;
    ctx.fillRect(vp.x, p2.y, vp.w, p1.y - p2.y + 1);
    drawQuad(ctx, alt ? level.railA : level.railB, p1.x, p1.y, p1.w * 1.13, p2.x, p2.y, p2.w * 1.13);
    drawQuad(ctx, alt ? level.roadLight : level.roadDark, p1.x, p1.y, p1.w, p2.x, p2.y, p2.w);

    if (alt) {
      drawQuad(ctx, 'rgba(255,255,255,0.65)', p1.x, p1.y, p1.w * 0.025, p2.x, p2.y, p2.w * 0.025);
    }

    if (seg.hasRecharge) {
      const rx1 = p1.x + seg.rechargeLane * p1.w * 0.72;
      const rx2 = p2.x + seg.rechargeLane * p2.w * 0.72;
      drawQuad(ctx, '#22d3ee', rx1, p1.y, p1.w * 0.22, rx2, p2.y, p2.w * 0.22);
      drawQuad(ctx, '#e0f2fe', rx1, p1.y, p1.w * 0.1, rx2, p2.y, p2.w * 0.1);
    }

    if (segIdx === Math.floor(level.finishDist / segLen)) {
      for (let c = 0; c < 8; c++) {
        const f0 = -1 + (c / 8) * 2 + 1 / 8;
        drawQuad(ctx, c % 2 === 0 ? '#fff' : '#0f172a', p1.x + f0 * p1.w, p1.y, p1.w / 8, p2.x + f0 * p2.w, p2.y, p2.w / 8);
      }
    }

    const pks = pickupMap.get(segIdx);
    const ens = enemyMap.get(segIdx);
    const pSh = pShotMap.get(segIdx);
    const eSh = eShotMap.get(segIdx);
    const pts = partMap.get(segIdx);
    const rcs = racerMap.get(segIdx);
    const hasSprites = seg.warpRingLane !== null || leroySeg === segIdx || pks || ens || pSh || eSh || pts || rcs;
    if (!hasSprites) continue;

    ctx.save();
    if (p1.y > clipY - 2) {
      ctx.beginPath(); ctx.rect(vp.x, vp.y, vp.w, clipY - vp.y); ctx.clip();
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

    if (seg.warpRingLane !== null) {
      drawWarpRing(ctx, p1.x + seg.warpRingLane * p1.w * 0.72, p1.y, p1.scale * spBase * 1.15, timeMs);
    }
    if (pks) for (const pk of pks) drawAmmoPickup(ctx, p1.x + pk.x * p1.w * 0.72, p1.y, p1.scale * spBase * 1.15, timeMs);
    if (ens) for (const en of ens) drawSpaceEnemy(ctx, en, p1.x + en.x * p1.w * 0.72, p1.y, p1.scale * spBase * 1.15, timeMs);
    if (leroySeg === segIdx) {
      const p = interp(world.leroy.z, world.leroy.x);
      drawLeroyInterceptor(ctx, world.leroy, p.sx, p.sy, p.sc * 1.15, timeMs);
    }
    if (pSh) for (const sh of pSh) {
      const p = interp(sh.z, sh.x);
      ctx.fillStyle = sh.pierce ? '#fde047' : '#38bdf8';
      ctx.beginPath(); ctx.ellipse(p.sx, p.sy - 20 * p.sc, (sh.pierce ? 9 : 6) * p.sc, 20 * p.sc, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (eSh) for (const es of eSh) {
      const p = interp(es.z, es.x);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(p.sx, p.sy - 20 * p.sc, Math.max(4, 16 * p.sc), 0, Math.PI * 2); ctx.fill();
    }
    if (pts) for (const pt of pts) {
      const p = interp(pt.z, pt.x);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(p.sx, p.sy - pt.y * p.sc * 0.8, Math.max(2, p.sc * 8), 0, Math.PI * 2); ctx.fill();
    }
    if (rcs) for (const r of rcs) {
      const p = interp(r.z, r.x);
      drawStarfighter(ctx, r, p.sx, p.sy, p.sc * 1.05, timeMs);
    }
    ctx.restore();
  }

  // Focus player starfighter
  const fScale = Math.min(1.55, Math.max(0.88, vp.h / 420));
  drawStarfighter(ctx, focusShip, vp.x + vp.w * 0.5 + shX * 0.35 + focusShip.bankAngle * vp.w * 0.08, vp.y + vp.h * 0.88 + shY * 0.35, fScale, timeMs);

  // Hyperspace warp speedlines
  if (focusShip.warpT > 0 || focusShip.boosting) {
    ctx.save();
    ctx.strokeStyle = focusShip.warpT > 0 ? 'rgba(255, 255, 255, 0.42)' : 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = focusShip.warpT > 0 ? 2.5 : 1.5;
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
