// 11x9 pointed-top hex battlefield Canvas 2D renderer with biome backdrops,
// siege fortifications, AoE spell previews, creature sprites & transient VFX.

import { HEX_COLS, HEX_ROWS, hexKey, hexToPixel, getHexArea } from '../engine/hex.js';
import { getActiveStack, getStackReachable, canStackShoot, getStackAtHex, estimateAttackPreview } from '../engine/combat.js';
import { drawCreatureSprite } from './creatures.js';
import { t } from '../i18n.js';

const SQRT3 = Math.sqrt(3);

export function computeCombatLayout(cssWidth, cssHeight) {
  const padX = 22;
  const padY = 20;
  const maxRByW = (cssWidth - padX * 2) / ((HEX_COLS + 0.5) * SQRT3);
  const maxRByH = (cssHeight - padY * 2) / ((HEX_ROWS - 1) * 1.5 + 2);
  const radius = Math.max(12, Math.min(44, Math.min(maxRByW, maxRByH)));
  const gridW = (HEX_COLS + 0.5) * SQRT3 * radius;
  const gridH = ((HEX_ROWS - 1) * 1.5 + 2) * radius;
  const originX = (cssWidth - gridW) * 0.5 + radius * SQRT3 * 0.5;
  const originY = (cssHeight - gridH) * 0.5 + radius;
  return { radius, originX, originY, cssWidth, cssHeight };
}

function traceHex(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawBackdrop(ctx, terrainId, w, h) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (terrainId === 'sand') {
    grad.addColorStop(0, '#0ea5e9');
    grad.addColorStop(0.28, '#fde68a');
    grad.addColorStop(1, '#c29b57');
  } else if (terrainId === 'volcanic') {
    grad.addColorStop(0, '#2a0d0d');
    grad.addColorStop(0.35, '#59231f');
    grad.addColorStop(1, '#261816');
  } else if (terrainId === 'jungle') {
    grad.addColorStop(0, '#0f3622');
    grad.addColorStop(0.4, '#1f5434');
    grad.addColorStop(1, '#12301e');
  } else if (terrainId === 'mud') {
    grad.addColorStop(0, '#2b2b20');
    grad.addColorStop(1, '#3b3523');
  } else {
    grad.addColorStop(0, '#1e4620');
    grad.addColorStop(0.35, '#2f6a31');
    grad.addColorStop(1, '#1f4922');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

export function renderCombatScene(ctx, combat, layout, uiState = {}, timeMs = 0) {
  const timeSec = timeMs * 0.001;
  const { radius: r, originX, originY, cssWidth, cssHeight } = layout;

  drawBackdrop(ctx, combat.terrainId, cssWidth, cssHeight);

  const active = getActiveStack(combat);
  const aimingSpell = uiState.aimingSpell || null;
  const hoverHex = uiState.hoverHex || null;
  const reachable = (!aimingSpell && active && combat.status === 'active')
    ? getStackReachable(combat, active)
    : new Map();
  const canShoot = active ? canStackShoot(combat, active) : false;

  // AoE ring preview
  const aoeSet = new Set();
  if (aimingSpell && aimingSpell.target === 'hexRing' && hoverHex) {
    for (const h of getHexArea(hoverHex, 1)) aoeSet.add(hexKey(h.col, h.row));
  }

  // 1. Hex cells
  for (let row = 0; row < HEX_ROWS; row++) {
    for (let col = 0; col < HEX_COLS; col++) {
      const { x, y } = hexToPixel(col, row, r, originX, originY);
      const k = hexKey(col, row);
      traceHex(ctx, x, y, r - 1);

      let fill = ((row + col) % 2 === 0) ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
      let stroke = 'rgba(255,255,255,0.18)';

      // Moat column
      const isMoat = Boolean(combat.siege && combat.siege.moatCol === col);
      if (isMoat) {
        fill = 'rgba(14, 165, 233, 0.44)';
        stroke = 'rgba(125, 211, 252, 0.72)';
      }
      // Reachable movement highlight (keep moat visibly blue!)
      if (reachable.has(k)) {
        fill = isMoat ? 'rgba(20, 184, 166, 0.46)' : 'rgba(34, 197, 94, 0.28)';
        stroke = isMoat ? 'rgba(103, 232, 249, 0.9)' : 'rgba(74, 222, 128, 0.72)';
      }
      // AoE preview highlight
      if (aoeSet.has(k)) {
        fill = 'rgba(249, 115, 22, 0.42)';
        stroke = '#fde047';
      }
      // Hovered hex highlight
      if (hoverHex && hoverHex.col === col && hoverHex.row === row) {
        stroke = '#fde047';
      }

      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = (hoverHex && hoverHex.col === col && hoverHex.row === row) ? 2.4 : 1.1;
      ctx.stroke();
    }
  }

  // 2. Obstacles
  for (const obs of combat.obstacles) {
    const { x, y } = hexToPixel(obs.col, obs.row, r, originX, originY);
    ctx.save();
    if (obs.kind === 'palm') {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x - 3, y - r * 0.2, 6, r * 0.7);
      ctx.fillStyle = '#15803d';
      ctx.beginPath(); ctx.arc(x, y - r * 0.22, r * 0.52, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = obs.kind === 'boulder' ? '#44403c' : '#64748b';
      traceHex(ctx, x, y, r * 0.68);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Siege fortifications (walls, gate, towers, turrets, catapult)
  if (combat.siege) {
    for (const seg of combat.siege.segments) {
      if (seg.hp <= 0) continue;
      const { x, y } = hexToPixel(seg.col, seg.row, r, originX, originY);
      ctx.save();
      traceHex(ctx, x, y, r * 0.92);
      if (seg.type === 'tower') {
        ctx.fillStyle = '#475569';
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
      } else if (seg.type === 'gate') {
        ctx.fillStyle = '#78350f';
        ctx.fill();
        ctx.strokeStyle = '#f5c555';
      } else {
        ctx.fillStyle = '#64748b';
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
      }
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Cracks / HP bar for breachable segments
      if (!seg.indestructible) {
        const pct = Math.max(0, seg.hp / seg.maxHp);
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(x - r * 0.55, y + r * 0.35, r * 1.1, 5);
        ctx.fillStyle = pct > 0.5 ? '#f59e0b' : '#ef4444';
        ctx.fillRect(x - r * 0.55, y + r * 0.35, r * 1.1 * pct, 5);
        ctx.fillStyle = '#fff';
        ctx.font = `bold ${Math.max(8, Math.round(r * 0.28))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(seg.type === 'gate' ? 'GATE' : 'WALL', x, y - 2);
      }
      ctx.restore();
    }

    // Draw turret icons
    for (const tur of combat.siege.turrets) {
      const { x, y } = hexToPixel(tur.col, tur.row, r, originX, originY);
      ctx.fillStyle = '#facc15';
      ctx.font = `${Math.max(11, Math.round(r * 0.48))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🏹', x, y);
    }

    // Catapult icon on attacker side
    if (combat.siege.hasCatapult) {
      const { x, y } = hexToPixel(combat.siege.catapultCol, combat.siege.catapultRow, r, originX, originY);
      ctx.font = `${Math.max(14, Math.round(r * 0.55))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🪨', x - r * 0.68, y);
    }
  }

  // 4. Creature stacks (draw fallen corpse markers first for resurrection targeting)
  for (const st of combat.stacks) {
    if (st.qty > 0 || st.startQty <= 0) continue;
    if (getStackAtHex(combat, st.col, st.row)) continue;
    const { x, y } = hexToPixel(st.col, st.row, r, originX, originY);
    const isResTarget = aimingSpell && aimingSpell.effect === 'resurrect' && active && st.side === active.side;
    ctx.save();
    ctx.globalAlpha = isResTarget ? 0.92 : 0.45;
    traceHex(ctx, x, y, r * 0.72);
    ctx.fillStyle = isResTarget ? 'rgba(250,204,21,0.28)' : 'rgba(15,23,42,0.45)';
    ctx.fill();
    if (isResTarget) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.font = `${Math.max(12, Math.round(r * 0.48))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💀', x, y);
    ctx.restore();
  }

  for (const st of combat.stacks) {
    if (st.qty <= 0) continue;
    const { x, y } = hexToPixel(st.col, st.row, r, originX, originY);
    const isActive = active && active.id === st.id && combat.status === 'active';
    const isEnemy = active && st.side !== active.side;

    // Active glow or valid target ring
    if (isActive) {
      const pulse = 0.72 + Math.sin(timeSec * 6) * 0.25;
      traceHex(ctx, x, y, r - 2);
      ctx.strokeStyle = `rgba(253, 224, 71, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 3.2;
      ctx.stroke();
    } else if (aimingSpell && aimingSpell.target !== 'hexRing') {
      const valid =
        (aimingSpell.target === 'enemy' && isEnemy) ||
        (aimingSpell.target === 'ally' && !isEnemy) ||
        aimingSpell.target === 'any';
      if (valid) {
        traceHex(ctx, x, y, r - 2);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
    } else if (!aimingSpell && isEnemy && canShoot) {
      traceHex(ctx, x, y, r - 3);
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Creature art (with subtle melee lunge offset if activeFx contains a melee strike from this stack)
    let drawX = x;
    let drawY = y - r * 0.06;
    const fxListPre = uiState.activeFx || [];
    for (const fx of fxListPre) {
      if (fx.type === 'melee' && fx.fromCol === st.col && fx.fromRow === st.row) {
        const b = hexToPixel(fx.toCol, fx.toRow, r, originX, originY);
        const swing = Math.sin(Math.min(1, fx.t / fx.dur) * Math.PI);
        drawX += (b.x - x) * 0.34 * swing;
        drawY += (b.y - y) * 0.34 * swing;
      }
    }
    const facing = st.side === 'attacker' ? 1 : -1;
    drawCreatureSprite(ctx, st.def.artKey, st.upgraded, drawX, drawY, r * 1.48, facing, timeSec);

    // Quantity badge & side color
    const badgeW = Math.max(22, r * 0.92);
    const badgeH = Math.max(12, r * 0.42);
    ctx.fillStyle = st.side === 'attacker' ? '#1d4ed8' : '#b91c1c';
    ctx.fillRect(x - badgeW * 0.5, y + r * 0.36, badgeW, badgeH);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - badgeW * 0.5, y + r * 0.36, badgeW, badgeH);
    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.max(9, Math.round(badgeH * 0.78))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(st.qty), x, y + r * 0.36 + badgeH * 0.52);

    // HP micro-bar for top unit
    const hpPct = Math.max(0, Math.min(1, st.hpTop / st.def.hp));
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(x - badgeW * 0.5, y + r * 0.36 - 4, badgeW, 3);
    ctx.fillStyle = hpPct > 0.5 ? '#4ade80' : '#f87171';
    ctx.fillRect(x - badgeW * 0.5, y + r * 0.36 - 4, badgeW * hpPct, 3);

    // Active status dots
    const tags = [];
    if (st.buffs.bless > 0) tags.push('🌟');
    if (st.buffs.curse > 0) tags.push('💢');
    if (st.buffs.haste > 0) tags.push('💨');
    if (st.buffs.slow > 0) tags.push('🐌');
    if (st.buffs.blind > 0) tags.push('🙈');
    if (st.buffs.shield > 0) tags.push('🛡️');
    if (tags.length > 0) {
      ctx.font = `${Math.max(9, Math.round(r * 0.32))}px sans-serif`;
      ctx.fillText(tags.slice(0, 2).join(''), x, y - r * 0.62);
    }
  }

  // 5. Transient VFX (projectiles, bursts, lightning arcs, floating numbers)
  const fxList = uiState.activeFx || [];
  for (const fx of fxList) {
    const p = Math.max(0, Math.min(1, fx.t / fx.dur));
    if (fx.type === 'projectile') {
      const a = hexToPixel(fx.fromCol, fx.fromRow, r, originX, originY);
      const b = hexToPixel(fx.toCol, fx.toRow, r, originX, originY);
      const px = a.x + (b.x - a.x) * p;
      const py = a.y + (b.y - a.y) * p - Math.sin(p * Math.PI) * (fx.kind === 'laser' ? 4 : 28);
      if (fx.kind === 'laser') {
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px - (b.x - a.x) * 0.14, py - (b.y - a.y) * 0.14);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.fillStyle = fx.color || '#38bdf8';
        ctx.beginPath(); ctx.arc(px, py, fx.kind === 'sonic' ? 8 : 6, 0, Math.PI * 2); ctx.fill();
      }
    } else if (fx.type === 'burst') {
      const c = hexToPixel(fx.col, fx.row, r, originX, originY);
      ctx.save();
      ctx.globalAlpha = 1 - p;
      if (fx.kind === 'lightning') {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(c.x - 10, c.y - r * 1.9);
        ctx.lineTo(c.x + 12, c.y - r * 1.1);
        ctx.lineTo(c.x - 8, c.y - r * 0.5);
        ctx.lineTo(c.x, c.y);
        ctx.stroke();
      } else if (fx.kind === 'heal' || fx.kind === 'sonic') {
        ctx.strokeStyle = fx.color || '#4ade80';
        ctx.lineWidth = 4 * (1 - p);
        ctx.beginPath(); ctx.arc(c.x, c.y, r * (0.35 + p * 0.95), 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = fx.color || '#f97316';
        ctx.beginPath(); ctx.arc(c.x, c.y, r * (0.35 + p * 0.85), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (fx.type === 'floatText') {
      const c = hexToPixel(fx.col, fx.row, r, originX, originY);
      ctx.save();
      ctx.globalAlpha = 1 - p * 0.7;
      ctx.font = '900 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      ctx.strokeText(fx.text, c.x, c.y - 12 - p * 28);
      ctx.fillStyle = fx.color || '#fff';
      ctx.fillText(fx.text, c.x, c.y - 12 - p * 28);
      ctx.restore();
    }
  }

  // 6. Floating hover Damage & Retaliation Preview pill!
  if (!aimingSpell && active && combat.status === 'active' && hoverHex) {
    const hoverTarget = getStackAtHex(combat, hoverHex.col, hoverHex.row);
    if (hoverTarget && hoverTarget.side !== active.side) {
      const prev = estimateAttackPreview(combat, active, hoverTarget);
      if (prev) {
        const c = hexToPixel(hoverTarget.col, hoverTarget.row, r, originX, originY);
        const line1 = `${prev.isRanged ? '🏹' : '⚔️'} ${t('previewDmg', { min: prev.minDmg, max: prev.maxDmg })}${prev.rangePenalty ? ` (${t('previewHalfRange')})` : ''}`;
        const line2 = `${t('previewKills', { min: prev.minKills, max: prev.maxKills })} · ${prev.willRetaliate ? t('previewRetal') : t('previewNoRetal')}`;
        const pw = 178;
        const ph = 38;
        const px = Math.max(8, Math.min(cssWidth - pw - 8, c.x - pw * 0.5));
        const py = Math.max(8, c.y - r - ph - 8);
        ctx.save();
        ctx.fillStyle = 'rgba(15,23,42,0.92)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(px, py, pw, ph, 8);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fef08a';
        ctx.font = '800 11px sans-serif';
        ctx.fillText(line1, px + pw * 0.5, py + 12);
        ctx.fillStyle = prev.willRetaliate ? '#fca5a5' : '#86efac';
        ctx.font = '700 10px sans-serif';
        ctx.fillText(line2, px + pw * 0.5, py + 27);
        ctx.restore();
      }
    }
  }
}
