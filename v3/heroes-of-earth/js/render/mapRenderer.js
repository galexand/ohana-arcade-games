// Frustum-culled Canvas 2D Adventure Map & Minimap renderer.

import { TERRAINS } from '../data/maps.js';
import { RESOURCES } from '../data/resources.js';
import { getFaction, getCreatureDef } from '../data/factions.js';
import { getArtifactDef } from '../data/artifacts.js';
import { getHeroById } from '../engine/state.js';
import { isTileExplored, isTileVisible } from '../engine/adventure.js';
import { BASE_TILE_SIZE } from './canvas.js';
import { drawHeroPortrait } from './portraits.js';

function hash2(x, y) {
  let n = x * 374761393 + y * 668265263;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

function drawTerrainTile(ctx, terrainId, tx, ty, px, py, sz, timeSec) {
  const def = TERRAINS[terrainId] || TERRAINS.grass;
  const h = hash2(tx, ty);
  ctx.fillStyle = (tx + ty) % 2 === 0 ? def.color : def.altColor;
  ctx.fillRect(px, py, sz + 0.6, sz + 0.6);

  if (terrainId === 'water') {
    const wave = Math.sin(timeSec * 2.1 + tx * 0.7 + ty * 0.5) * 2.2;
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px + 6, py + sz * 0.38 + wave);
    ctx.quadraticCurveTo(px + sz * 0.35, py + sz * 0.28 + wave, px + sz * 0.55, py + sz * 0.4 + wave);
    ctx.stroke();
    if (h > 0.55) {
      ctx.beginPath();
      ctx.moveTo(px + sz * 0.45, py + sz * 0.72 - wave);
      ctx.quadraticCurveTo(px + sz * 0.72, py + sz * 0.62 - wave, px + sz - 5, py + sz * 0.72 - wave);
      ctx.stroke();
    }
  } else if (terrainId === 'grass') {
    ctx.fillStyle = 'rgba(134, 239, 172, 0.22)';
    if (h > 0.35) {
      ctx.fillRect(px + h * 34 + 4, py + ((h * 97) % 34) + 4, 3, 6);
      ctx.fillRect(px + h * 34 + 9, py + ((h * 97) % 34) + 6, 3, 4);
    }
    if (h > 0.82) {
      // Tiny tropical flower
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(px + sz * 0.72, py + sz * 0.3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (terrainId === 'sand') {
    ctx.fillStyle = 'rgba(255, 251, 235, 0.28)';
    ctx.beginPath();
    ctx.arc(px + 10 + h * 28, py + 12 + ((h * 53) % 26), 2, 0, Math.PI * 2);
    ctx.fill();
    if (h > 0.65) {
      ctx.strokeStyle = 'rgba(161, 98, 7, 0.22)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(px + sz * 0.5, py + sz * 0.7, 8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (terrainId === 'jungle') {
    // Stylized palm canopy
    const gx = px + sz * (0.28 + h * 0.44);
    const gy = py + sz * 0.54;
    ctx.fillStyle = '#14532d';
    ctx.beginPath();
    ctx.arc(gx, gy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(gx - 4, gy - 4, 7, 0, Math.PI * 2);
    ctx.arc(gx + 5, gy - 2, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (terrainId === 'volcanic') {
    // Glowing lava vein crack on some tiles
    if (h > 0.62) {
      const glow = 0.55 + Math.sin(timeSec * 3.0 + tx + ty) * 0.25;
      ctx.strokeStyle = `rgba(251, 146, 60, ${glow.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 10, py + 14);
      ctx.lineTo(px + sz * 0.5, py + sz * 0.55);
      ctx.lineTo(px + sz - 10, py + sz - 12);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(20, 15, 14, 0.25)';
      ctx.beginPath();
      ctx.arc(px + 16 + h * 18, py + 24, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (terrainId === 'mud') {
    ctx.fillStyle = 'rgba(54, 48, 30, 0.35)';
    ctx.beginPath();
    ctx.ellipse(px + sz * 0.5, py + sz * 0.55, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (terrainId === 'dirtRoad' || terrainId === 'cobbleRoad') {
    ctx.strokeStyle = terrainId === 'cobbleRoad' ? 'rgba(241, 245, 249, 0.35)' : 'rgba(92, 64, 34, 0.28)';
    ctx.lineWidth = 1.4;
    if (terrainId === 'cobbleRoad') {
      for (let i = 0; i < 3; i++) {
        ctx.strokeRect(px + 6 + i * 14, py + 10 + (i % 2) * 14, 11, 10);
      }
    } else {
      ctx.beginPath();
      ctx.arc(px + 14 + h * 24, py + 14 + ((h * 29) % 24), 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (terrainId === 'mountain') {
    // 2.5D stylized peak
    ctx.fillStyle = '#3f3c38';
    ctx.beginPath();
    ctx.moveTo(px + 4, py + sz - 6);
    ctx.lineTo(px + sz * 0.5, py + 6);
    ctx.lineTo(px + sz - 4, py + sz - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#78716c';
    ctx.beginPath();
    ctx.moveTo(px + sz * 0.5, py + 6);
    ctx.lineTo(px + sz * 0.22, py + sz - 6);
    ctx.lineTo(px + sz * 0.5, py + sz - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e7e5e4';
    ctx.beginPath();
    ctx.moveTo(px + sz * 0.5, py + 6);
    ctx.lineTo(px + sz * 0.37, py + sz * 0.38);
    ctx.lineTo(px + sz * 0.5, py + sz * 0.32);
    ctx.lineTo(px + sz * 0.63, py + sz * 0.38);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFlag(ctx, x, y, color) {
  ctx.save();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 16);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - 16);
  ctx.lineTo(x + 12, y - 11);
  ctx.lineTo(x, y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCastle(ctx, obj, px, py, sz, ownerColor) {
  const fac = getFaction(obj.factionId);
  const cx = px + sz * 0.5;
  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, py + sz - 5, sz * 0.44, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Keep body
  ctx.fillStyle = fac.secondary;
  ctx.fillRect(px + 9, py + 18, sz - 18, sz - 24);
  // Roof / towers
  ctx.fillStyle = fac.primary;
  ctx.fillRect(px + 5, py + 12, 12, sz - 18);
  ctx.fillRect(px + sz - 17, py + 12, 12, sz - 18);
  ctx.beginPath();
  ctx.moveTo(px + 3, py + 14);
  ctx.lineTo(px + 11, py + 2);
  ctx.lineTo(px + 19, py + 14);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(px + sz - 19, py + 14);
  ctx.lineTo(px + sz - 11, py + 2);
  ctx.lineTo(px + sz - 3, py + 14);
  ctx.closePath();
  ctx.fill();
  // Gate
  ctx.fillStyle = '#1f160c';
  ctx.beginPath();
  ctx.arc(cx, py + sz - 12, 7, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 7, py + sz - 12, 14, 6);
  // Owner banner
  drawFlag(ctx, cx, py + 18, ownerColor || '#94a3b8');
  ctx.restore();
}

function drawMapObject(ctx, state, obj, px, py, sz, timeSec) {
  const cx = px + sz * 0.5;
  const cy = py + sz * 0.5;
  const ownerColor = (obj.owner !== null && obj.owner !== undefined && state.players[obj.owner])
    ? state.players[obj.owner].color
    : null;

  if (obj.type === 'castle') {
    drawCastle(ctx, obj, px, py, sz, ownerColor);
    return;
  }

  ctx.save();
  // Soft shadow disc
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, py + sz - 8, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (obj.type === 'mine') {
    const res = RESOURCES[obj.resource] || RESOURCES.gold;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 15, Math.PI, Math.PI * 2);
    ctx.lineTo(cx + 15, cy + 16);
    ctx.lineTo(cx - 15, cy + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy + 12, 8, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(res.icon, cx, cy - 2);
    drawFlag(ctx, cx + 10, cy + 4, ownerColor || '#e2e8f0');
  } else if (obj.type === 'resource') {
    const res = RESOURCES[obj.resource] || RESOURCES.gold;
    const bob = Math.sin(timeSec * 3 + obj.x) * 2;
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(res.icon, cx, cy + bob);
  } else if (obj.type === 'chest') {
    const bob = Math.sin(timeSec * 2.5 + obj.y) * 1.5;
    ctx.fillStyle = '#92400e';
    ctx.fillRect(cx - 13, cy - 5 + bob, 26, 17);
    ctx.fillStyle = '#f5c555';
    ctx.fillRect(cx - 13, cy - 7 + bob, 26, 5);
    ctx.fillRect(cx - 3, cy - 2 + bob, 6, 8);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 13, cy - 5 + bob, 26, 17);
  } else if (obj.type === 'artifact') {
    const art = getArtifactDef(obj.artifactId);
    const pulse = 0.45 + Math.sin(timeSec * 4) * 0.25;
    ctx.fillStyle = `rgba(253, 224, 71, ${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(art ? art.icon : '✨', cx, cy);
  } else if (obj.type === 'watchtower') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(cx - 8, cy - 10, 16, 26);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 10);
    ctx.lineTo(cx, cy - 22);
    ctx.lineTo(cx + 12, cy - 10);
    ctx.closePath();
    ctx.fill();
    drawFlag(ctx, cx + 6, cy - 12, ownerColor || '#94a3b8');
  } else if (obj.type === 'windmill') {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(cx - 7, cy - 6, 14, 22);
    ctx.save();
    ctx.translate(cx, cy - 4);
    ctx.rotate(timeSec * 1.4);
    ctx.fillStyle = '#fde68a';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillRect(-2, -16, 4, 14);
    }
    ctx.restore();
  } else if (obj.type === 'shrine') {
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🗿', cx, cy - 1);
  } else if (obj.type === 'fountain') {
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⛲', cx, cy - 3);
  } else if (obj.type === 'stables') {
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏄', cx, cy - 1);
  } else if (obj.type === 'spellShrine') {
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔮', cx, cy - 1);
  } else if (obj.type === 'dwelling') {
    ctx.fillStyle = getFaction(obj.factionId).primary;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy + 12);
    ctx.lineTo(cx, cy - 14);
    ctx.lineTo(cx + 14, cy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (obj.available > 0) {
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx + 12, cy - 10, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(obj.available), cx + 12, cy - 10);
    }
  } else if (obj.type === 'obelisk') {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy + 14);
    ctx.lineTo(cx - 4, cy - 10);
    ctx.lineTo(cx, cy - 18);
    ctx.lineTo(cx + 4, cy - 10);
    ctx.lineTo(cx + 6, cy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (obj.type === 'pod') {
    const bob = Math.sin(timeSec * 3.8 + obj.x) * 3;
    ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy + bob, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.ellipse(cx, cy + bob, 10, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(obj.podNum || '?'), cx, cy + bob);
  } else if (obj.type === 'portal') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(timeSec * 2.2);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.strokeStyle = '#a855f7';
    ctx.beginPath();
    ctx.arc(0, 0, 9, Math.PI * 0.5, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (obj.type === 'monster') {
    const def = getCreatureDef(obj.unitId);
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = def ? def.color : '#f87171';
    ctx.beginPath();
    ctx.arc(cx, cy - 1, 9, 0, Math.PI * 2);
    ctx.fill();
    // Quantity badge
    ctx.fillStyle = '#111827';
    ctx.fillRect(cx - 12, cy + 8, 24, 12);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 9.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(obj.qty), cx, cy + 14);
  }
  ctx.restore();
}

function drawHeroToken(ctx, state, hero, wx, wy, isSelected, timeSec) {
  const player = state.players[hero.owner];
  const color = player ? player.color : '#3b82f6';
  const r = 20;

  ctx.save();
  // Selection pulse halo
  if (isSelected) {
    const pulse = 3 + Math.sin(timeSec * 5) * 2;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(wx, wy, r + pulse, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(wx, wy + r - 2, r * 0.9, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Owner rim
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(wx, wy, r, 0, Math.PI * 2);
  ctx.fill();

  // Circular portrait clip
  ctx.save();
  ctx.beginPath();
  ctx.arc(wx, wy, r - 3, 0, Math.PI * 2);
  ctx.clip();
  drawHeroPortrait(ctx, hero.portrait, wx - (r - 3), wy - (r - 3), (r - 3) * 2);
  ctx.restore();

  // Flag badge showing owner color & level
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(wx + r - 3, wy - r + 5, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 9.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(hero.level), wx + r - 3, wy - r + 5);

  ctx.restore();
}

export function renderAdventureMap(ctx, state, camera, uiState, timeMs) {
  const timeSec = timeMs * 0.001;
  const activePlayerId = state.activePlayerIndex;
  const { width: w, height: h, tiles } = state.map;

  ctx.save();
  ctx.setTransform(camera.dpr, 0, 0, camera.dpr, 0, 0);
  ctx.fillStyle = '#0c2336';
  ctx.fillRect(0, 0, camera.cssWidth, camera.cssHeight);

  // Camera world transform
  ctx.translate(camera.cssWidth * 0.5, camera.cssHeight * 0.5);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  const bounds = camera.getVisibleTileBounds();

  // 1. Terrain tiles + permanent fog cover
  for (let y = bounds.minY; y <= bounds.maxY; y++) {
    for (let x = bounds.minX; x <= bounds.maxX; x++) {
      const px = x * BASE_TILE_SIZE;
      const py = y * BASE_TILE_SIZE;
      if (!isTileExplored(state, activePlayerId, x, y)) {
        ctx.fillStyle = '#0d1520';
        ctx.fillRect(px, py, BASE_TILE_SIZE + 0.6, BASE_TILE_SIZE + 0.6);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.09)';
        ctx.beginPath();
        ctx.arc(px + BASE_TILE_SIZE * 0.5, py + BASE_TILE_SIZE * 0.5, 16 + hash2(x, y) * 8, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      drawTerrainTile(ctx, tiles[y][x], x, y, px, py, BASE_TILE_SIZE, timeSec);
      // 3-state Fog of War shroud: dim explored-but-not-visible tiles!
      if (!isTileVisible(state, activePlayerId, x, y)) {
        ctx.fillStyle = 'rgba(10, 18, 36, 0.34)';
        ctx.fillRect(px, py, BASE_TILE_SIZE + 0.5, BASE_TILE_SIZE + 0.5);
      }
      // Subtle sandy shoreline rim next to water tiles
      if (tiles[y][x] !== 'water') {
        ctx.fillStyle = 'rgba(253, 230, 138, 0.32)';
        if (y + 1 < h && tiles[y + 1][x] === 'water') ctx.fillRect(px, py + BASE_TILE_SIZE - 4, BASE_TILE_SIZE, 4);
        if (y - 1 >= 0 && tiles[y - 1][x] === 'water') ctx.fillRect(px, py, BASE_TILE_SIZE, 4);
        if (x + 1 < w && tiles[y][x + 1] === 'water') ctx.fillRect(px + BASE_TILE_SIZE - 4, py, 4, BASE_TILE_SIZE);
        if (x - 1 >= 0 && tiles[y][x - 1] === 'water') ctx.fillRect(px, py, 4, BASE_TILE_SIZE);
      }
      // Subtle grid line for readability
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, BASE_TILE_SIZE, BASE_TILE_SIZE);
    }
  }

  // 2. Map objects (monsters hidden unless in active Line of Sight)
  const selHeroForBadges = getHeroById(state, state.selectedHeroId);
  for (const obj of state.map.objects) {
    if (obj.x < bounds.minX || obj.x > bounds.maxX || obj.y < bounds.minY || obj.y > bounds.maxY) continue;
    if (!isTileExplored(state, activePlayerId, obj.x, obj.y)) continue;
    if (obj.type === 'monster' && !isTileVisible(state, activePlayerId, obj.x, obj.y)) continue;
    const ox = obj.x * BASE_TILE_SIZE;
    const oy = obj.y * BASE_TILE_SIZE;
    drawMapObject(ctx, state, obj, ox, oy, BASE_TILE_SIZE, timeSec);

    // Twinkling sparkle on uncollected loot / artifacts / pods
    if (obj.type === 'artifact' || obj.type === 'chest' || obj.type === 'resource' || obj.type === 'pod') {
      const sp = 0.5 + 0.5 * Math.sin(timeSec * 4.5 + obj.x * 1.7 + obj.y * 2.3);
      if (sp > 0.65) {
        const sx = ox + BASE_TILE_SIZE * 0.72;
        const sy = oy + BASE_TILE_SIZE * 0.24;
        ctx.save();
        ctx.fillStyle = `rgba(254, 249, 195, ${(sp * 0.9).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2 + sp * 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Visited / Available micro-badge for structures
    let badge = null;
    if (obj.type === 'windmill') badge = obj.visitedWeek === state.totalWeeks ? '✓' : '✨';
    else if (obj.type === 'shrine' && selHeroForBadges) badge = (obj.visitedHeroIds || []).includes(selHeroForBadges.id) ? '✓' : '✨';
    else if (obj.type === 'obelisk') badge = (obj.visitedPlayers || []).includes(activePlayerId) ? '✓' : '✨';
    else if (obj.type === 'stables' && selHeroForBadges) badge = selHeroForBadges.stablesWeek === state.totalWeeks ? '✓' : '✨';
    if (badge) {
      ctx.save();
      ctx.fillStyle = badge === '✓' ? 'rgba(15,23,42,0.75)' : 'rgba(20,83,45,0.82)';
      ctx.beginPath();
      ctx.arc(ox + BASE_TILE_SIZE - 8, oy + 9, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = badge === '✓' ? '#94a3b8' : '#fde047';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge, ox + BASE_TILE_SIZE - 8, oy + 9.5);
      ctx.restore();
    }
  }

  // 3. Two-tap path breadcrumbs for selected hero
  const selHero = getHeroById(state, state.selectedHeroId);
  if (selHero && selHero.owner === activePlayerId && selHero.pendingPath && selHero.pendingPath.length > 0) {
    selHero.pendingPath.forEach((step, idx) => {
      const sx = (step.x + 0.5) * BASE_TILE_SIZE;
      const sy = (step.y + 0.5) * BASE_TILE_SIZE;
      const isLast = idx === selHero.pendingPath.length - 1;
      const isThisTurn = step.turnIndex === 0;
      const col = isThisTurn ? '#4ade80' : '#f87171';

      ctx.save();
      ctx.fillStyle = col;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      if (isLast) {
        ctx.beginPath();
        ctx.arc(sx, sy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(step.turnIndex + 1), sx, sy + 0.5);
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  // 4. Heroes (enemy heroes only shown when in live Line of Sight)
  for (const hero of state.heroes) {
    if (!hero.alive) continue;
    if (hero.owner !== activePlayerId && !isTileVisible(state, activePlayerId, hero.x, hero.y)) continue;
    let drawX = (hero.x + 0.5) * BASE_TILE_SIZE;
    let drawY = (hero.y + 0.5) * BASE_TILE_SIZE;
    if (uiState && uiState.animHero && uiState.animHero.heroId === hero.id) {
      drawX = (uiState.animHero.wx + 0.5) * BASE_TILE_SIZE;
      drawY = (uiState.animHero.wy + 0.5) * BASE_TILE_SIZE;
    }
    drawHeroToken(ctx, state, hero, drawX, drawY, hero.id === state.selectedHeroId, timeSec);
  }

  // 4.5. Golden X marker if player visited all obelisks and Crown still buried
  const ap = state.players[activePlayerId];
  if (
    ap &&
    state.map.totalObelisks > 0 &&
    ap.obelisksVisited >= state.map.totalObelisks &&
    !state.ultimateArtifactFound &&
    state.map.buriedArtifactTile
  ) {
    const bt = state.map.buriedArtifactTile;
    const bx = (bt.x + 0.5) * BASE_TILE_SIZE;
    const by = (bt.y + 0.5) * BASE_TILE_SIZE;
    const pulse = 0.7 + Math.sin(timeSec * 5) * 0.3;
    ctx.save();
    ctx.strokeStyle = `rgba(253, 224, 71, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bx - 12, by - 12); ctx.lineTo(bx + 12, by + 12);
    ctx.moveTo(bx + 12, by - 12); ctx.lineTo(bx - 12, by + 12);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Soft map border frame
  ctx.strokeStyle = 'rgba(212, 168, 79, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, w * BASE_TILE_SIZE, h * BASE_TILE_SIZE);

  ctx.restore();
}

export function renderMinimap(ctx, state, camera) {
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  const { width: mw, height: mh, tiles } = state.map;
  const tw = cw / mw;
  const th = ch / mh;
  const pid = state.activePlayerIndex;

  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = '#090f18';
  ctx.fillRect(0, 0, cw, ch);

  for (let y = 0; y < mh; y++) {
    for (let x = 0; x < mw; x++) {
      if (!isTileExplored(state, pid, x, y)) continue;
      const def = TERRAINS[tiles[y][x]];
      ctx.fillStyle = def ? def.mini : '#4d8b3e';
      ctx.fillRect(x * tw, y * th, Math.ceil(tw), Math.ceil(th));
    }
  }

  // Castles & mines
  for (const obj of state.map.objects) {
    if (!isTileExplored(state, pid, obj.x, obj.y)) continue;
    if (obj.type === 'castle') {
      const col = obj.owner !== null && state.players[obj.owner] ? state.players[obj.owner].color : '#fff';
      ctx.fillStyle = col;
      ctx.fillRect(obj.x * tw - 2, obj.y * th - 2, Math.max(5, tw + 3), Math.max(5, th + 3));
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.strokeRect(obj.x * tw - 2, obj.y * th - 2, Math.max(5, tw + 3), Math.max(5, th + 3));
    } else if (obj.type === 'mine' && obj.owner !== null) {
      ctx.fillStyle = state.players[obj.owner].colorLight;
      ctx.fillRect(obj.x * tw - 1, obj.y * th - 1, Math.max(3, tw + 1), Math.max(3, th + 1));
    }
  }

  // Heroes
  for (const hero of state.heroes) {
    if (!hero.alive) continue;
    if (hero.owner !== pid && !isTileVisible(state, pid, hero.x, hero.y)) continue;
    ctx.fillStyle = state.players[hero.owner].color;
    ctx.beginPath();
    ctx.arc((hero.x + 0.5) * tw, (hero.y + 0.5) * th, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Camera viewport box
  const halfW = (camera.cssWidth * 0.5) / camera.zoom / BASE_TILE_SIZE;
  const halfH = (camera.cssHeight * 0.5) / camera.zoom / BASE_TILE_SIZE;
  const vx = (camera.x / BASE_TILE_SIZE - halfW) * tw;
  const vy = (camera.y / BASE_TILE_SIZE - halfH) * th;
  const vw = halfW * 2 * tw;
  const vh = halfH * 2 * th;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(vx, vy, vw, vh);
}
