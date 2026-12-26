// OutRun / Mario-Kart pseudo-3D road projection renderer.
// Supports arbitrary viewport rects so 1P fills the screen and 2P splits top/bottom!

import { getSegmentAt } from '../data/tracks.js';
import {
  drawRacerKart, drawItemBox, drawWorldHazard, drawTrackProp,
  drawCoin, drawTurnSign, drawTrackObstacle,
} from './sprites.js';

const ROAD_WIDTH = 2000;
const DRAW_DISTANCE = 110;
const CAMERA_HEIGHT = 820;
const CAMERA_BACK = 800; // Calibrated so wz = 800 projects right at focusY (~0.895 * h)!
const LATERAL_SCALE = 0.94; // Matches physics curb boundary |x| = 1.05 visually!

export function projectWorldPoint(vp, wx, wy, wz, camY, cameraDepth = 0.85, pitchShift = 0, shakeX = 0, shakeY = 0) {
  const scale = cameraDepth / Math.max(45, wz);
  return {
    x: vp.x + vp.w * 0.5 + shakeX + scale * wx * vp.w * 0.5,
    y: vp.y + vp.h * 0.46 + pitchShift + shakeY - scale * (wy - camY) * vp.h * 0.5,
    w: scale * ROAD_WIDTH * vp.w * 0.5,
    scale,
  };
}

function drawBackdrop(ctx, track, vp, camHeadingShift, pitchShift, timeMs) {
  const { x, y, w, h } = vp;
  const horizonY = Math.max(y + 18, Math.min(y + h * 0.7, y + h * 0.46 + pitchShift));

  // Sky gradient
  const sg = ctx.createLinearGradient(0, y, 0, horizonY);
  sg.addColorStop(0, track.skyTop);
  sg.addColorStop(0.55, track.skyMid);
  sg.addColorStop(1, track.skyHorizon);
  ctx.fillStyle = sg;
  ctx.fillRect(x, y, w, horizonY - y + 6);

  const shift = ((camHeadingShift * 80) % w + w) % w;

  if (track.horizonType === 'beach' || track.horizonType === 'island') {
    // Ocean strip
    ctx.fillStyle = track.horizonType === 'beach' ? '#0284c7' : '#047857';
    ctx.fillRect(x, horizonY - h * 0.06, w, h * 0.12);
    // Distant volcanic Kauaʻi peaks scrolling with curve
    ctx.fillStyle = track.horizonType === 'beach' ? '#0f766e' : '#064e3b';
    ctx.beginPath();
    ctx.moveTo(x, horizonY);
    for (let i = -1; i <= 6; i++) {
      const px = x + i * (w / 4) - (shift % (w / 4));
      const peakH = (i % 2 === 0 ? 0.14 : 0.09) * h;
      ctx.quadraticCurveTo(px + w / 8, horizonY - peakH, px + w / 4, horizonY - h * 0.01);
    }
    ctx.lineTo(x + w, horizonY + 12);
    ctx.lineTo(x, horizonY + 12);
    ctx.closePath();
    ctx.fill();
  } else if (track.horizonType === 'house') {
    // Warm sunlit wall + framed windows
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(x, y + h * 0.06, w, horizonY - y);
    ctx.fillStyle = '#38bdf8';
    for (let i = 0; i < 4; i++) {
      const wx = x + ((i * w * 0.32 - shift * 0.5) % (w * 1.28) + w * 1.28) % (w * 1.28) - w * 0.14;
      ctx.fillRect(wx, y + h * 0.14, w * 0.14, h * 0.18);
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 5;
      ctx.strokeRect(wx, y + h * 0.14, w * 0.14, h * 0.18);
    }
  } else {
    // Stars + ringed alien planet for Planet / Space / Rainbow (hash-scattered to avoid diagonal lines)
    for (let i = 0; i < 42; i++) {
      const rx = Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;
      const ry = Math.abs(Math.sin(i * 269.5 + 183.3) * 43758.5453) % 1;
      const sx = x + (((rx * w + shift * 0.4) % w) + w) % w;
      const sy = y + ry * Math.max(10, horizonY - y - 4);
      const sz = i % 5 === 0 ? 2.8 : 1.8;
      ctx.fillStyle = `rgba(255,255,255,${0.32 + 0.58 * Math.abs(Math.sin(timeMs * 0.002 + i * 1.7))})`;
      ctx.fillRect(sx, sy, sz, sz);
    }
    const px = x + w * 0.72 - ((shift * 0.18) % (w * 0.5));
    const py = y + h * 0.22;
    const pr = Math.min(w, h) * 0.11;
    const pg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, 4, px, py, pr);
    pg.addColorStop(0, '#fde047'); pg.addColorStop(0.55, '#ec4899'); pg.addColorStop(1, '#581c87');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(px, py, pr * 1.65, pr * 0.32, -0.25, 0, Math.PI * 2); ctx.stroke();
  }

  // Lower ground fill beneath horizon (for non-rainbow tracks)
  if (!track.rainbowRoad) {
    ctx.fillStyle = track.offDark;
    ctx.fillRect(x, horizonY, w, y + h - horizonY);
  } else {
    // Deep cosmic void beneath Rainbow Road
    const vg = ctx.createLinearGradient(0, horizonY, 0, y + h);
    vg.addColorStop(0, '#1e1b4b'); vg.addColorStop(1, '#020617');
    ctx.fillStyle = vg;
    ctx.fillRect(x, horizonY, w, y + h - horizonY);
  }
}

function drawQuad(ctx, color, x1, y1, w1, x2, y2, w2) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1 - w1, y1);
  ctx.lineTo(x2 - w2, y2);
  ctx.lineTo(x2 + w2, y2);
  ctx.lineTo(x1 + w1, y1);
  ctx.closePath();
  ctx.fill();
}

export function renderRaceViewport(ctx, world, focusRacer, vp, timeMs) {
  const track = world.track;
  const segs = track.segments;
  const n = segs.length;
  const segLen = track.segmentLength;

  ctx.save();
  ctx.beginPath();
  ctx.rect(vp.x, vp.y, vp.w, vp.h);
  ctx.clip();

  // Smooth dynamic FOV kick + hit screen shake
  const isBoosting = focusRacer.boostT > 0 || focusRacer.starT > 0;
  const cameraDepth = 0.85 - (focusRacer.camFovKick || 0);
  const shakeAmp = (focusRacer.shakeT || 0) > 0 ? focusRacer.shakeT * 28 : 0;
  const shakeX = shakeAmp > 0 ? Math.sin(timeMs * 0.09) * shakeAmp : 0;
  const shakeY = shakeAmp > 0 ? Math.cos(timeMs * 0.11) * shakeAmp * 0.7 : 0;

  // Camera position slightly behind focus racer with smooth hill interpolation
  const camZ = ((focusRacer.z - CAMERA_BACK) % track.totalLength + track.totalLength) % track.totalLength;
  const baseSeg = getSegmentAt(track, camZ);
  const baseIdx = baseSeg.index;
  const nextBaseSeg = segs[(baseIdx + 1) % n];
  const basePercent = (camZ % segLen) / segLen;
  const interpBaseY = baseSeg.y + (nextBaseSeg.y - baseSeg.y) * basePercent;
  const camY = interpBaseY + CAMERA_HEIGHT + (focusRacer.y || 0) * 0.42;
  const camX = focusRacer.x * ROAD_WIDTH * LATERAL_SCALE;
  const slopePitch = Math.max(-42, Math.min(42, ((nextBaseSeg.y - baseSeg.y) / segLen) * vp.h * 0.32));

  // Background parallax shifted gently by road curvature & hill pitch
  drawBackdrop(ctx, track, vp, (focusRacer.z / track.totalLength) * 8 + baseSeg.curve * 0.2, slopePitch, timeMs);

  // Project segments front-to-back
  const projected = [];
  let maxY = vp.y + vp.h;
  let curveOffset = 0;
  let dCurve = -(baseSeg.curve * basePercent);

  const projectPoint = (wx, wy, wz) =>
    projectWorldPoint(vp, wx, wy, wz, camY, cameraDepth, slopePitch, shakeX, shakeY);

  for (let i = 0; i < DRAW_DISTANCE; i++) {
    const segIdx = (baseIdx + i) % n;
    const seg = segs[segIdx];
    const looped = segIdx < baseIdx ? track.totalLength : 0;
    const zNear = seg.z + looped - camZ;
    const zFar = zNear + segLen;
    curveOffset += dCurve;
    dCurve += seg.curve * 1.15;

    if (zFar <= 60 || zNear < 45) continue;

    const p1 = projectPoint(-camX + curveOffset * 18, seg.y, zNear);
    const p2 = projectPoint(-camX + (curveOffset + dCurve) * 18, segs[(segIdx + 1) % n].y, zFar);

    if (p2.y >= p1.y) continue;
    if (p2.y >= maxY) continue;

    const drawY1 = Math.min(p1.y, maxY);
    const clipY = maxY;
    projected.push({ segIdx, seg, p1, p2, drawY1, clipY });
    maxY = p2.y;
  }

  // Draw road polygons back-to-front (painter's algorithm)
  for (let i = projected.length - 1; i >= 0; i--) {
    const item = projected[i];
    const { segIdx, seg, p1, p2, clipY } = item;
    const alt = Math.floor(segIdx / 2) % 2 === 0;

    ctx.save();
    ctx.beginPath();
    ctx.rect(vp.x, vp.y, vp.w, clipY - vp.y);
    ctx.clip();

    // Off-road shoulder strip (skip on Rainbow Road for floating sky effect!)
    if (!track.rainbowRoad) {
      ctx.fillStyle = alt ? track.offLight : track.offDark;
      ctx.fillRect(vp.x, p2.y, vp.w, p1.y - p2.y + 1);
    }

    // Alternating curbs / rumble strips
    drawQuad(ctx, alt ? track.rumbleLight : track.rumbleDark, p1.x, p1.y, p1.w * 1.14, p2.x, p2.y, p2.w * 1.14);

    // Road surface (Rainbow stripes on Rainbow Ohana!)
    const roadColor = track.rainbowRoad
      ? `hsl(${(segIdx * 16 + timeMs * 0.08) % 360}, 85%, 56%)`
      : (alt ? track.roadLight : track.roadDark);
    drawQuad(ctx, roadColor, p1.x, p1.y, p1.w, p2.x, p2.y, p2.w);

    // Start / Finish checkered line
    if (segIdx === 0 || segIdx === 1) {
      const checks = 8;
      for (let c = 0; c < checks; c++) {
        const f0 = -1 + (c / checks) * 2;
        const f1 = -1 + ((c + 1) / checks) * 2;
        const cx1 = p1.x + ((f0 + f1) / 2) * p1.w;
        const cx2 = p2.x + ((f0 + f1) / 2) * p2.w;
        drawQuad(ctx, (c + segIdx) % 2 === 0 ? '#ffffff' : '#0f172a', cx1, p1.y, p1.w / checks, cx2, p2.y, p2.w / checks);
      }
    }

    // Center lane dashes
    if (alt && segIdx > 1) {
      drawQuad(ctx, track.laneColor, p1.x, p1.y, p1.w * 0.032, p2.x, p2.y, p2.w * 0.032);
    }

    // Glowing boost chevron pad
    if (seg.hasBoostPad) {
      const padX1 = p1.x + seg.boostLane * p1.w * 0.72;
      const padX2 = p2.x + seg.boostLane * p2.w * 0.72;
      const padCol = Math.sin(timeMs * 0.015) > 0 ? '#facc15' : '#38bdf8';
      drawQuad(ctx, padCol, padX1, p1.y, p1.w * 0.2, padX2, p2.y, p2.w * 0.2);
      drawQuad(ctx, '#ffffff', padX1, p1.y, p1.w * 0.08, padX2, p2.y, p2.w * 0.08);
    }

    // Striped jump ramp
    if (seg.hasRamp) {
      drawQuad(ctx, '#fb923c', p1.x, p1.y, p1.w * 0.7, p2.x, p2.y, p2.w * 0.7);
      drawQuad(ctx, '#fef08a', p1.x, p1.y, p1.w * 0.52, p2.x, p2.y, p2.w * 0.52);
    }

    // Start/Finish overhead gantry banner
    if (segIdx === 0) {
      const postW = Math.max(4, p1.w * 0.09);
      const archH = p1.w * 0.65;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(p1.x - p1.w * 1.12, p1.y - archH, postW, archH);
      ctx.fillRect(p1.x + p1.w * 1.12 - postW, p1.y - archH, postW, archH);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(p1.x - p1.w * 1.15, p1.y - archH - postW * 0.8, p1.w * 2.3, postW * 1.2);
      ctx.fillStyle = '#0f172a';
      ctx.font = `900 ${Math.max(8, Math.round(postW * 0.85))}px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('OHANA GRAND PRIX', p1.x, p1.y - archH - postW * 0.2);
    }

    // Sprite perspective scale proportional to viewport width + sub-segment interpolator
    const spBaseScale = Math.min(vp.w, vp.h * 1.8) * 1.18;
    const spScale = p1.scale * spBaseScale;
    const interpPos = (entZ, entX) => {
      const f = Math.max(0, Math.min(1, (((entZ % segLen) + segLen) % segLen) / segLen));
      const ix = p1.x + (p2.x - p1.x) * f;
      const iy = p1.y + (p2.y - p1.y) * f;
      const iw = p1.w + (p2.w - p1.w) * f;
      const is = (p1.scale + (p2.scale - p1.scale) * f) * spBaseScale;
      return { sx: ix + entX * iw * LATERAL_SCALE, sy: iy, sc: is };
    };

    // Draw props belonging to this segment
    for (const pr of seg.props) {
      const px = p1.x + pr.side * pr.offset * p1.w;
      drawTrackProp(ctx, pr.type, px, p1.y, spScale, timeMs);
    }

    // Draw sharp turn warning chevron sign on outer edge of bend
    if (seg.turnSign !== 0) {
      const signSide = -seg.turnSign;
      const sx = p1.x + signSide * 1.32 * p1.w;
      drawTurnSign(ctx, sx, p1.y, spScale, seg.turnSign);
    }

    // Draw collectible golden coins on this segment
    if (Array.isArray(world.coins)) {
      for (const coin of world.coins) {
        if (coin.segIndex === segIdx && coin.cooldown <= 0) {
          const cx = p1.x + coin.x * p1.w * LATERAL_SCALE;
          drawCoin(ctx, cx, p1.y, spScale * 1.2, timeMs);
        }
      }
    }

    // Draw moving track obstacles on this segment
    if (Array.isArray(world.obstacles)) {
      for (const obs of world.obstacles) {
        if (obs.segIndex === segIdx) {
          const ox = p1.x + obs.x * p1.w * LATERAL_SCALE;
          drawTrackObstacle(ctx, obs.type, ox, p1.y, spScale * 1.15, timeMs);
        }
      }
    }

    // Draw item boxes on this segment
    for (const box of world.itemBoxes) {
      if (box.segIndex === segIdx && box.cooldown <= 0) {
        const bx = p1.x + box.x * p1.w * LATERAL_SCALE;
        drawItemBox(ctx, bx, p1.y, spScale * 1.15, timeMs);
      }
    }

    // Draw hazards on this segment (smoothly interpolated!)
    for (const haz of world.hazards) {
      const hSegIdx = Math.floor(haz.z / segLen) % n;
      if (hSegIdx === segIdx) {
        const p = interpPos(haz.z, haz.x);
        drawWorldHazard(ctx, haz, p.sx, p.sy, p.sc * 1.15, timeMs);
      }
    }

    // Draw particles on this segment (smoothly interpolated!)
    for (const pt of world.particles) {
      const pSegIdx = Math.floor(pt.z / segLen) % n;
      if (pSegIdx === segIdx) {
        const p = interpPos(pt.z, pt.x);
        const pty = p.sy - pt.y * p.sc * 0.9;
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(p.sx, pty, Math.max(2, p.sc * 8), 0, Math.PI * 2); ctx.fill();
      }
    }

    // Draw other racers on this segment (silky smooth sub-segment interpolation!)
    for (const r of world.racers) {
      if (r.id === focusRacer.id) continue;
      const rSegIdx = Math.floor(r.z / segLen) % n;
      if (rSegIdx === segIdx) {
        const p = interpPos(r.z, r.x);
        drawRacerKart(ctx, r, p.sx, p.sy, p.sc * 1.05, timeMs, false);
      }
    }

    ctx.restore();
  }

  // Draw focus player kart foreground
  const focusScale = Math.min(1.55, Math.max(0.88, vp.h / 430));
  const focusX = vp.x + vp.w * 0.5 + shakeX * 0.4 + (focusRacer.steerVis || 0) * vp.w * 0.035;
  const focusY = vp.y + vp.h * 0.90 + shakeY * 0.4;

  // Slipstream wind rings while drafting behind a rival
  if ((focusRacer.draftT || 0) > 0.12) {
    ctx.save();
    ctx.strokeStyle = `rgba(224, 242, 254, ${Math.min(0.65, focusRacer.draftT * 0.7)})`;
    ctx.lineWidth = 3;
    const rad = (44 + Math.sin(timeMs * 0.03) * 14) * focusScale;
    ctx.beginPath();
    ctx.ellipse(focusX, focusY - 38 * focusScale, rad, rad * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Boost shockwave expanding ring
  if ((focusRacer.boostShockT || 0) > 0) {
    const p = 1 - focusRacer.boostShockT / 0.42;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - p) * 0.75})`;
    ctx.lineWidth = (1 - p) * 8;
    ctx.beginPath();
    ctx.arc(focusX, focusY - 26 * focusScale, (28 + p * 120) * focusScale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if ((focusRacer.rescueT || 0) > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.fillRect(focusX - 38 * focusScale, vp.y, 76 * focusScale, focusY - vp.y);
    ctx.restore();
  }
  ctx.save();
  if ((focusRacer.stuntSpinT || 0) > 0) {
    ctx.translate(focusX, focusY - 30 * focusScale);
    ctx.rotate((1 - focusRacer.stuntSpinT / 0.55) * Math.PI * 2);
    ctx.translate(-focusX, -(focusY - 30 * focusScale));
  }
  drawRacerKart(ctx, focusRacer, focusX, focusY, focusScale, timeMs, true);
  ctx.restore();

  // Speed lines vignette during Turbo / Star Rush
  if (isBoosting) {
    ctx.save();
    ctx.strokeStyle = focusRacer.starT > 0 ? 'rgba(255,235,120,0.42)' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + Math.sin(timeMs * 0.01 + i) * 0.08;
      const r1 = Math.min(vp.w, vp.h) * 0.36;
      const r2 = Math.max(vp.w, vp.h) * 0.65;
      ctx.beginPath();
      ctx.moveTo(vp.x + vp.w * 0.5 + Math.cos(ang) * r1, vp.y + vp.h * 0.5 + Math.sin(ang) * r1);
      ctx.lineTo(vp.x + vp.w * 0.5 + Math.cos(ang) * r2, vp.y + vp.h * 0.5 + Math.sin(ang) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Gantu Thunder lightning flash overlay
  if (world.lightningFlash > 0) {
    ctx.fillStyle = `rgba(255, 255, 220, ${Math.min(0.65, world.lightningFlash)})`;
    ctx.fillRect(vp.x, vp.y, vp.w, vp.h);
  }

  ctx.restore();
}
