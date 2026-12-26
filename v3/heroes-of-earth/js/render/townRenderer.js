// Interactive Canvas 2D Town Panorama renderer for all 4 factions.
// Every built structure visibly appears on the skyline and supports click/hover hit-testing.

import { getFaction } from '../data/factions.js';
import { getCastleFortLevel, getCastleMageLevel } from '../engine/castle.js';
import { t } from '../i18n.js';

// Normalized [0..1] hotspot rects matching the rendered skyline coordinates
export const TOWN_HOTSPOTS = [
  { id: 'fort',        tab: 'build',   x: 0.34, y: 0.25, w: 0.32, h: 0.42 },
  { id: 'hall',        tab: 'build',   x: 0.06, y: 0.46, w: 0.21, h: 0.30 },
  { id: 'mageGuild',   tab: 'market',  x: 0.74, y: 0.20, w: 0.16, h: 0.48 },
  { id: 'tavern',      tab: 'tavern',  x: 0.22, y: 0.56, w: 0.16, h: 0.22 },
  { id: 'marketplace', tab: 'market',  x: 0.61, y: 0.56, w: 0.16, h: 0.22 },
  { id: 'well',        tab: 'recruit', x: 0.45, y: 0.67, w: 0.10, h: 0.18 },
  { id: 'dwelling1',   tab: 'recruit', x: 0.04, y: 0.74, w: 0.14, h: 0.20 },
  { id: 'dwelling2',   tab: 'recruit', x: 0.19, y: 0.76, w: 0.14, h: 0.18 },
  { id: 'dwelling3',   tab: 'recruit', x: 0.34, y: 0.78, w: 0.14, h: 0.17 },
  { id: 'dwelling4',   tab: 'recruit', x: 0.52, y: 0.78, w: 0.14, h: 0.17 },
  { id: 'dwelling5',   tab: 'recruit', x: 0.67, y: 0.76, w: 0.14, h: 0.18 },
  { id: 'dwelling6',   tab: 'recruit', x: 0.82, y: 0.74, w: 0.14, h: 0.20 },
];

function isHotspotBuilt(castle, id) {
  const b = castle.buildings || [];
  if (id === 'hall') return b.includes('townHall') || b.includes('cityHall') || b.includes('capitol');
  if (id === 'fort') return b.includes('fort') || b.includes('citadel') || b.includes('castle');
  if (id === 'mageGuild') return getCastleMageLevel(castle) > 0;
  return b.includes(id);
}

function getHotspotLabel(castle, id) {
  const b = castle.buildings || [];
  if (id === 'hall') {
    if (b.includes('capitol')) return t('bld_capitol');
    if (b.includes('cityHall')) return t('bld_cityHall');
    return t('bld_townHall');
  }
  if (id === 'fort') {
    if (b.includes('castle')) return t('bld_castle');
    if (b.includes('citadel')) return t('bld_citadel');
    return t('bld_fort');
  }
  if (id === 'mageGuild') return t(`bld_mageGuild${getCastleMageLevel(castle)}`);
  if (id.startsWith('dwelling')) {
    const tier = Number(id.replace('dwelling', ''));
    return t(`bld_${id}${b.includes(`${id}up`) ? 'up' : ''}`, { tier });
  }
  return t(`bld_${id}`);
}

export function getTownHotspotAt(nx, ny, castle) {
  // Reverse order so foreground dwellings win over background fort
  for (let i = TOWN_HOTSPOTS.length - 1; i >= 0; i--) {
    const hs = TOWN_HOTSPOTS[i];
    if (!isHotspotBuilt(castle, hs.id)) continue;
    if (nx >= hs.x && nx <= hs.x + hs.w && ny >= hs.y && ny <= hs.y + hs.h) {
      return hs;
    }
  }
  return null;
}

function drawBackdrop(ctx, facId, w, h, timeSec) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  if (facId === 'ohana') {
    sky.addColorStop(0, '#0ea5e9');
    sky.addColorStop(0.55, '#7dd3fc');
    sky.addColorStop(1, '#fed7aa');
  } else if (facId === 'experiments') {
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(0.6, '#581c87');
    sky.addColorStop(1, '#ea580c');
  } else if (facId === 'federation') {
    sky.addColorStop(0, '#020617');
    sky.addColorStop(0.55, '#1e3a8a');
    sky.addColorStop(1, '#38bdf8');
  } else {
    sky.addColorStop(0, '#1f0909');
    sky.addColorStop(0.55, '#7f1d1d');
    sky.addColorStop(1, '#f97316');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Celestial body / stars
  if (facId === 'ohana') {
    const sunGrad = ctx.createRadialGradient(w * 0.22, h * 0.24, 4, w * 0.22, h * 0.24, h * 0.24);
    sunGrad.addColorStop(0, 'rgba(255, 251, 200, 0.95)');
    sunGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(w * 0.22, h * 0.24, h * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (facId === 'federation') {
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 97) % 100) * 0.01 * w;
      const sy = ((i * 53) % 48) * 0.01 * h;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(timeSec * 1.5 + i));
      ctx.fillStyle = `rgba(255,255,255,${tw.toFixed(2)})`;
      ctx.fillRect(sx, sy, 2, 2);
    }
    // Planet horizon
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 1.35, h * 0.95, Math.PI * 1.15, Math.PI * 1.85);
    ctx.fill();
  } else if (facId === 'experiments') {
    // Twin glowing moons
    ctx.fillStyle = 'rgba(244, 114, 182, 0.72)';
    ctx.beginPath();
    ctx.arc(w * 0.18, h * 0.2, h * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(251, 146, 60, 0.65)';
    ctx.beginPath();
    ctx.arc(w * 0.3, h * 0.13, h * 0.045, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rising volcanic embers
    for (let i = 0; i < 18; i++) {
      const ex = ((i * 73) % 100) * 0.01 * w;
      const ey = h * 0.78 - ((timeSec * 22 + i * 31) % (h * 0.68));
      ctx.fillStyle = 'rgba(253, 186, 116, 0.75)';
      ctx.beginPath();
      ctx.arc(ex, ey, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft clouds for ohana/experiments
  if (facId === 'ohana' || facId === 'experiments') {
    ctx.fillStyle = facId === 'ohana' ? 'rgba(255,255,255,0.48)' : 'rgba(192,132,252,0.18)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 220 + timeSec * (10 + i * 2)) % (w + 140)) - 70;
      const cy = h * (0.14 + (i % 2) * 0.09);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 42, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 22, cy - 6, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Distant mountains / peaks
  ctx.fillStyle = facId === 'ohana' ? '#1e6f5c' : facId === 'experiments' ? '#3b0764' : facId === 'federation' ? '#1e293b' : '#450a0a';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.7);
  ctx.lineTo(w * 0.14, h * 0.42);
  ctx.lineTo(w * 0.28, h * 0.56);
  ctx.lineTo(w * 0.48, h * 0.34);
  ctx.lineTo(w * 0.66, h * 0.54);
  ctx.lineTo(w * 0.84, h * 0.38);
  ctx.lineTo(w, h * 0.62);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Foreground ocean / lava strip & ground plateau
  if (facId === 'ohana') {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, h * 0.62, w, h * 0.09);
    const waveOff = Math.sin(timeSec * 2) * 6;
    ctx.strokeStyle = 'rgba(224,242,254,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.65);
    ctx.quadraticCurveTo(w * 0.25 + waveOff, h * 0.635, w * 0.5, h * 0.65);
    ctx.quadraticCurveTo(w * 0.75 - waveOff, h * 0.665, w, h * 0.65);
    ctx.stroke();
  } else if (facId === 'hamsterviel') {
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, h * 0.62, w, h * 0.08);
  }

  const ground = ctx.createLinearGradient(0, h * 0.66, 0, h);
  if (facId === 'ohana') {
    ground.addColorStop(0, '#3e8c45');
    ground.addColorStop(1, '#265c2b');
  } else if (facId === 'experiments') {
    ground.addColorStop(0, '#2e4a3d');
    ground.addColorStop(1, '#1a2421');
  } else if (facId === 'federation') {
    ground.addColorStop(0, '#64748b');
    ground.addColorStop(1, '#334155');
  } else {
    ground.addColorStop(0, '#443230');
    ground.addColorStop(1, '#221716');
  }
  ctx.fillStyle = ground;
  ctx.fillRect(0, h * 0.66, w, h * 0.34);

  // Winding courtyard road
  ctx.fillStyle = 'rgba(214, 195, 158, 0.32)';
  ctx.beginPath();
  ctx.moveTo(w * 0.44, h * 0.66);
  ctx.lineTo(w * 0.56, h * 0.66);
  ctx.lineTo(w * 0.74, h);
  ctx.lineTo(w * 0.26, h);
  ctx.closePath();
  ctx.fill();
}

function drawRoof(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 4, y);
  ctx.lineTo(x + w / 2, y - h);
  ctx.lineTo(x + w + 4, y);
  ctx.closePath();
  ctx.fill();
}

export function renderTownPanorama(ctx, castle, state, timeMs = 0, hoveredId = null) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const timeSec = timeMs * 0.001;
  const fac = getFaction(castle.factionId);
  const b = castle.buildings || [];
  const fortLvl = getCastleFortLevel(castle);
  const mageLvl = getCastleMageLevel(castle);

  ctx.save();
  drawBackdrop(ctx, castle.factionId, w, h, timeSec);

  // 1. Fort / Citadel / Castle centerpiece
  if (fortLvl > 0) {
    const fx = w * 0.35;
    const fw = w * 0.30;
    const baseY = h * 0.67;
    const wallH = h * (0.14 + fortLvl * 0.04);

    // Main wall
    ctx.fillStyle = fac.secondary;
    ctx.fillRect(fx, baseY - wallH, fw, wallH);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(fx + fw * 0.5, baseY - wallH, fw * 0.5, wallH);

    // Battlements
    ctx.fillStyle = fac.secondary;
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(fx + i * (fw / 5.5), baseY - wallH - 7, fw / 11, 8);
    }

    // Citadel / Castle inner keep
    if (fortLvl >= 2) {
      ctx.fillStyle = fac.secondary;
      ctx.fillRect(fx + fw * 0.28, baseY - wallH - h * 0.16, fw * 0.44, h * 0.18);
      drawRoof(ctx, fx + fw * 0.26, baseY - wallH - h * 0.16, fw * 0.48, h * 0.11, fac.primary);
    }
    // Flanking turrets for full Castle
    if (fortLvl >= 3) {
      for (const tx of [fx - w * 0.025, fx + fw - w * 0.045]) {
        ctx.fillStyle = fac.secondary;
        ctx.fillRect(tx, baseY - wallH - h * 0.13, w * 0.07, wallH + h * 0.13);
        drawRoof(ctx, tx - 2, baseY - wallH - h * 0.13, w * 0.07 + 4, h * 0.09, fac.primary);
        // Fluttering pennant
        const flutter = Math.sin(timeSec * 4) * 3;
        ctx.fillStyle = fac.accent;
        ctx.beginPath();
        ctx.moveTo(tx + w * 0.035, baseY - wallH - h * 0.22);
        ctx.lineTo(tx + w * 0.035 + 16, baseY - wallH - h * 0.20 + flutter);
        ctx.lineTo(tx + w * 0.035, baseY - wallH - h * 0.18);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Gatehouse arch
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.arc(fx + fw * 0.5, baseY - h * 0.04, w * 0.032, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(fx + fw * 0.5 - w * 0.032, baseY - h * 0.04, w * 0.064, h * 0.04);
  }

  // 2. Town Hall -> City Hall -> Capitol
  const hallLvl = b.includes('capitol') ? 3 : b.includes('cityHall') ? 2 : b.includes('townHall') ? 1 : 0;
  if (hallLvl > 0) {
    const hx = w * 0.08;
    const hw = w * 0.17;
    const baseY = h * 0.72;
    const hh = h * (0.11 + hallLvl * 0.035);
    ctx.fillStyle = '#e7dcc5';
    ctx.fillRect(hx, baseY - hh, hw, hh);
    drawRoof(ctx, hx, baseY - hh, hw, h * (0.055 + hallLvl * 0.015), hallLvl === 3 ? '#f59e0b' : fac.primary);
    // Pillars
    ctx.fillStyle = '#c4b494';
    for (let i = 0; i < 3 + hallLvl; i++) {
      ctx.fillRect(hx + 8 + i * ((hw - 20) / (2 + hallLvl)), baseY - hh + 8, 5, hh - 8);
    }
    if (hallLvl === 3) {
      // Golden capitol dome
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(hx + hw * 0.5, baseY - hh - h * 0.04, hw * 0.24, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Mage Guild Tower (scales with level 1..5)
  if (mageLvl > 0) {
    const mx = w * 0.77;
    const mw = w * 0.095;
    const baseY = h * 0.68;
    const mh = h * (0.14 + mageLvl * 0.042);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(mx, baseY - mh, mw, mh);
    drawRoof(ctx, mx - 3, baseY - mh, mw + 6, h * 0.095, '#6d28d9');
    // Glowing runes per level
    const glow = 0.6 + Math.sin(timeSec * 3.5) * 0.35;
    ctx.fillStyle = `rgba(192, 132, 252, ${glow.toFixed(2)})`;
    for (let i = 0; i < mageLvl; i++) {
      ctx.beginPath();
      ctx.arc(mx + mw * 0.5, baseY - 18 - i * (mh / (mageLvl + 0.5)), 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Floating orb at top
    ctx.fillStyle = `rgba(56, 189, 248, ${glow.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(mx + mw * 0.5, baseY - mh - h * 0.11 + Math.sin(timeSec * 2.8) * 3, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Tavern
  if (b.includes('tavern')) {
    const tx = w * 0.24;
    const tw = w * 0.11;
    const baseY = h * 0.73;
    ctx.fillStyle = '#92400e';
    ctx.fillRect(tx, baseY - h * 0.10, tw, h * 0.10);
    drawRoof(ctx, tx, baseY - h * 0.10, tw, h * 0.055, '#f59e0b');
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(tx + 9, baseY - h * 0.065, 9, 9);
    ctx.fillRect(tx + tw - 18, baseY - h * 0.065, 9, 9);
  }

  // 5. Marketplace
  if (b.includes('marketplace')) {
    const px = w * 0.64;
    const pw = w * 0.115;
    const baseY = h * 0.73;
    ctx.fillStyle = '#78350f';
    ctx.fillRect(px + 4, baseY - h * 0.08, 4, h * 0.08);
    ctx.fillRect(px + pw - 8, baseY - h * 0.08, 4, h * 0.08);
    // Striped awning
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#fff7ed';
      ctx.fillRect(px + i * (pw / 4), baseY - h * 0.10, pw / 4 + 1, h * 0.045);
    }
    ctx.fillStyle = '#facc15';
    ctx.fillRect(px + 9, baseY - h * 0.035, 9, h * 0.035);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(px + pw - 20, baseY - h * 0.035, 9, h * 0.035);
  }

  // 6. Well
  if (b.includes('well')) {
    const wx = w * 0.5;
    const wy = h * 0.73;
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(wx, wy, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(wx, wy - 1, 14, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Dwellings T1..T6 along foreground arc
  const dwPositions = [
    { tier: 1, x: 0.05, y: 0.93 },
    { tier: 2, x: 0.20, y: 0.95 },
    { tier: 3, x: 0.35, y: 0.96 },
    { tier: 4, x: 0.55, y: 0.96 },
    { tier: 5, x: 0.70, y: 0.95 },
    { tier: 6, x: 0.85, y: 0.93 },
  ];
  for (const dp of dwPositions) {
    const key = `dwelling${dp.tier}`;
    if (!b.includes(key)) continue;
    const isUp = b.includes(`${key}up`);
    const dx = w * dp.x;
    const dy = h * dp.y;
    const dw = w * 0.10;
    const dh = h * (0.075 + dp.tier * 0.008);

    if (isUp) {
      ctx.save();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
      ctx.beginPath();
      ctx.arc(dx + dw * 0.5, dy - dh * 0.55, dw * 0.54, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = isUp ? '#fef3c7' : '#d6d3d1';
    ctx.fillRect(dx, dy - dh, dw, dh);
    drawRoof(ctx, dx - 2, dy - dh, dw + 4, dh * 0.52, isUp ? '#f59e0b' : fac.primary);
    ctx.fillStyle = '#1f2937';
    ctx.font = `900 ${Math.max(10, Math.round(h * 0.052))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`T${dp.tier}${isUp ? '★' : ''}`, dx + dw * 0.5, dy - dh * 0.42);
  }

  // Hover highlight & label pill
  if (hoveredId) {
    const hs = TOWN_HOTSPOTS.find(x => x.id === hoveredId);
    if (hs && isHotspotBuilt(castle, hs.id)) {
      const rx = hs.x * w;
      const ry = hs.y * h;
      const rw = hs.w * w;
      const rh = hs.h * h;
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.setLineDash([]);

      const label = getHotspotLabel(castle, hs.id);
      ctx.font = 'bold 12px sans-serif';
      const tw = ctx.measureText(label).width + 16;
      const lx = Math.max(8, Math.min(w - tw - 8, rx + rw / 2 - tw / 2));
      const ly = Math.max(8, ry - 26);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(lx, ly, tw, 22);
      ctx.strokeStyle = '#f5c555';
      ctx.lineWidth = 1;
      ctx.strokeRect(lx, ly, tw, 22);
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, lx + tw / 2, ly + 11);
    }
  }

  // Suppress unused warning on state
  void state;
  ctx.restore();
}
