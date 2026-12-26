// Race HUD overlay for 1P full-screen and 2P stacked split-screen viewports.

import { tr, formatPlace } from '../i18n.js';
import { getItem, ITEMS } from '../data/items.js';
import { TOTAL_LAPS } from '../data/tracks.js';
import { formatTime } from '../storage.js';

function renderSingleHud(racer, isSplit, onTapItem) {
  const placeText = formatPlace(racer.place);
  const lapDisplay = Math.min(TOTAL_LAPS, Math.max(1, racer.lap));
  const kmh = Math.round(racer.speed * 0.045);
  const driftPct = Math.min(100, Math.round((racer.driftTime / 2.3) * 100));
  const driftColor = racer.driftTier === 3 ? '#f472b6' : racer.driftTier === 2 ? '#fb923c' : '#38bdf8';

  let itemIcon = '';
  let itemClass = '';
  if (racer.itemSpinT > 0) {
    const spinIdx = Math.floor(racer.itemSpinT * 18) % ITEMS.length;
    itemIcon = ITEMS[spinIdx].icon;
    itemClass = 'spinning';
  } else if (racer.item) {
    itemIcon = getItem(racer.item).icon;
    itemClass = 'ready';
  }

  return `
    <div class="vp-hud ${isSplit ? 'split' : ''}" data-vp-player="${racer.playerIndex}">
      <div class="vp-top-left">
        <div class="place-badge place-${racer.place}">
          <span class="place-num">${placeText}</span>
          <span class="place-of">/6</span>
        </div>
        ${isSplit ? `<span class="player-tag">${racer.playerIndex === 0 ? tr('p1Tag') : tr('p2Tag')}</span>` : ''}
        <div class="lap-pill">${tr('lapLabel')} <strong>${lapDisplay}/${TOTAL_LAPS}</strong></div>
        <div class="coin-pill" title="${tr('coinLabel')}">🪙 <strong>${racer.coins || 0}</strong></div>
      </div>

      ${racer.incomingWarn ? `<div class="incoming-alert">⚠️ ${tr('incomingWarn')}</div>` : ''}

      <button type="button" class="item-slot ${itemClass}" data-use-item="${racer.playerIndex}" title="${racer.item ? tr(`item_${racer.item}`) : ''}">
        <span class="item-emoji">${itemIcon || '·'}</span>
      </button>

      <div class="vp-bottom-right">
        ${racer.offRoad ? `<span class="offroad-tag">${tr('wrongWay')}</span>` : ''}
        <div class="speed-card">
          <div class="speed-num">${kmh} <small>km/h</small></div>
          <div class="drift-track">
            <div class="drift-fill" style="width:${racer.driftActive ? driftPct : 0}%;background:${driftColor}"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderHud(container, world, onTapItem) {
  if (!world) {
    container.classList.add('hidden');
    container.innerHTML = '';
    return;
  }
  const humans = world.getHumanRacers();
  const isSplit = humans.length === 2;
  container.classList.remove('hidden');
  container.classList.toggle('split-mode', isSplit);

  let html = humans.map(h => renderSingleHud(h, isSplit, onTapItem)).join('');

  // Shared top timer chip
  html += `<div class="race-timer-chip">${formatTime(world.raceTime)}</div>`;

  // Center countdown / GO banner
  if (world.phase === 'countdown') {
    const n = Math.max(1, Math.ceil(world.countdownTimer));
    html += `<div class="center-banner countdown-pop c-${n}">${n}</div>`;
  } else if (world.goBannerT > 0) {
    html += `<div class="center-banner go-pop">${tr('goBanner')}</div>`;
  }

  container.innerHTML = html;

  container.querySelectorAll('[data-use-item]').forEach(btn => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onTapItem?.(Number(btn.dataset.useItem));
    });
  });
}

export function showBanner(layer, text, styleClass = '') {
  const el = document.createElement('div');
  el.className = `toast-banner ${styleClass}`.trim();
  el.textContent = text;
  layer.appendChild(el);
  while (layer.children.length > 2) layer.removeChild(layer.firstChild);
  setTimeout(() => { if (el.parentNode === layer) el.remove(); }, 1800);
}
