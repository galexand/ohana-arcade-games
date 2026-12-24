// Contextual tile/object inspection tooltip popover.

import { t } from '../i18n.js';
import { TERRAINS } from '../data/maps.js';
import { getObjectAt, getHeroAt } from '../engine/state.js';
import { isTileExplored, isTileVisible } from '../engine/adventure.js';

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

  let title = t(`terrain_${tiles[ty][tx]}`);
  if (hero && (hero.owner === pid || isTileVisible(state, pid, tx, ty))) {
    title = `${t(`hero_${hero.defId}`)} (Lv.${hero.level})`;
    lines.push(`${t(`fac_${hero.factionId}`)} · ${t(`terrain_${tiles[ty][tx]}`)}`);
  } else if (obj && (obj.type !== 'monster' || isTileVisible(state, pid, tx, ty))) {
    if (obj.type === 'castle') title = t(obj.nameKey);
    else if (obj.type === 'mine') title = t('obj_mine', { res: t(`res_${obj.resource}`) });
    else if (obj.type === 'resource') title = `${obj.amount} ${t(`res_${obj.resource}`)}`;
    else if (obj.type === 'monster') title = `${obj.qty}× ${t(`unit_${obj.unitId}`)}`;
    else if (obj.type === 'artifact') title = t(`art_${obj.artifactId}`);
    else title = t(`obj_${obj.type}`);
    lines.push(t(`terrain_${tiles[ty][tx]}`));
  }

  lines.push(terr.passable ? t('terrainCost', { n: terr.cost }) : t('terrainImpassable'));

  popover.innerHTML = `<strong>${title}</strong><div>${lines.join('<br>')}</div>`;
  popover.classList.remove('hidden');

  const pad = 12;
  const maxX = window.innerWidth - 270;
  const maxY = window.innerHeight - 120;
  popover.style.left = `${Math.max(pad, Math.min(maxX, screenX + 12))}px`;
  popover.style.top = `${Math.max(60, Math.min(maxY, screenY - 12))}px`;
}

export function hideTooltip(popover) {
  if (!popover) return;
  popover.classList.add('hidden');
}
