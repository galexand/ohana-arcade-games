// Contextual tile/object inspection tooltip popover with Monster Threat Rating & Visited badges.

import { t } from '../i18n.js';
import { TERRAINS } from '../data/maps.js';
import { getObjectAt, getHeroAt, getHeroById } from '../engine/state.js';
import { isTileExplored, isTileVisible, computeArmyPower } from '../engine/adventure.js';

export function getThreatRating(hero, monsterObj) {
  if (!monsterObj || !monsterObj.qty) return 'fair';
  const heroPow = hero
    ? computeArmyPower(hero.army) * (1 + (hero.attack || 0) * 0.08 + (hero.defense || 0) * 0.05)
    : 100;
  const monPow = computeArmyPower([{ unitId: monsterObj.unitId, qty: monsterObj.qty, upgraded: Boolean(monsterObj.upgraded) }]);
  if (monPow <= 0) return 'trivial';
  const ratio = heroPow / monPow;
  if (ratio >= 1.8) return 'trivial';
  if (ratio >= 1.15) return 'fair';
  if (ratio >= 0.72) return 'challenging';
  return 'deadly';
}

export function showTileTooltip(popover, state, tx, ty, screenX, screenY) {
  if (!popover || !state) return;
  const { width: w, height: h, tiles } = state.map;
  if (tx < 0 || ty < 0 || tx >= w || ty >= h) {
    hideTooltip(popover);
    return;
  }
  const pid = state.activePlayerIndex;
  if (!isTileExplored(state, pid, tx, ty)) {
    hideTooltip(popover);
    return;
  }

  const terr = TERRAINS[tiles[ty][tx]];
  const lines = [];
  const obj = getObjectAt(state, tx, ty);
  const hero = getHeroAt(state, tx, ty);
  const selHero = getHeroById(state, state.selectedHeroId);

  let title = t(`terrain_${tiles[ty][tx]}`);
  if (hero && (hero.owner === pid || isTileVisible(state, pid, tx, ty))) {
    title = `${t(`hero_${hero.defId}`)} (Lv.${hero.level})`;
    lines.push(`${t(`fac_${hero.factionId}`)} · ${t(`terrain_${tiles[ty][tx]}`)}`);
    lines.push(`⚔️ ${hero.attack} · 🛡 ${hero.defense} · 🔮 ${hero.spellPower} · 📚 ${hero.knowledge}`);
  } else if (obj && (obj.type !== 'monster' || isTileVisible(state, pid, tx, ty))) {
    if (obj.type === 'castle') title = t(obj.nameKey);
    else if (obj.type === 'mine') title = t('obj_mine', { res: t(`res_${obj.resource}`) });
    else if (obj.type === 'resource') title = `${obj.amount} ${t(`res_${obj.resource}`)}`;
    else if (obj.type === 'monster') {
      title = `${obj.qty}× ${t(`unit_${obj.unitId}`)}`;
      const rating = getThreatRating(selHero, obj);
      const colors = { trivial: '#4ade80', fair: '#fde047', challenging: '#fb923c', deadly: '#f87171' };
      lines.push(`<span style="color:${colors[rating]};font-weight:800">${t('threatLabel', { rating: t(`threat_${rating}`) })}</span>`);
    } else if (obj.type === 'artifact') title = t(`art_${obj.artifactId}`);
    else title = t(`obj_${obj.type}`);

    // Structure visited / available indicators
    if (obj.type === 'windmill') {
      lines.push(obj.visitedWeek === state.totalWeeks ? t('statusVisited') : t('statusAvailable'));
    } else if (obj.type === 'shrine' && selHero) {
      lines.push((obj.visitedHeroIds || []).includes(selHero.id) ? t('statusVisited') : t('statusAvailable'));
    } else if (obj.type === 'obelisk') {
      lines.push((obj.visitedPlayers || []).includes(pid) ? t('statusVisited') : t('statusAvailable'));
    } else if (obj.type === 'stables' && selHero) {
      lines.push(selHero.stablesWeek === state.totalWeeks ? t('statusVisited') : t('statusAvailable'));
    } else if (obj.type === 'dwelling') {
      lines.push((obj.available || 0) > 0 ? `${t('statusAvailable')} (${obj.available})` : t('statusVisited'));
    }

    lines.push(t(`terrain_${tiles[ty][tx]}`));
  }

  lines.push(terr.passable ? t('terrainCost', { n: terr.cost }) : t('terrainImpassable'));

  popover.innerHTML = `<strong>${title}</strong><div>${lines.join('<br>')}</div>`;
  popover.classList.remove('hidden');

  const pad = 12;
  const maxX = window.innerWidth - 270;
  const maxY = window.innerHeight - 130;
  popover.style.left = `${Math.max(pad, Math.min(maxX, screenX + 12))}px`;
  popover.style.top = `${Math.max(60, Math.min(maxY, screenY - 12))}px`;
}

export function hideTooltip(popover) {
  if (!popover) return;
  popover.classList.add('hidden');
}
