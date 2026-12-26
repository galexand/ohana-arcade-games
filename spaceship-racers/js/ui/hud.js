// Sci-fi race HUD for 1P full-screen and 2P top/bottom split-screen.

import { tr, formatPlace } from '../i18n.js';
import { formatTime } from '../storage.js';

function singleHud(ship, world, isSplit) {
  const pct = Math.min(100, Math.round(ship.progress * 100));
  const shieldPct = Math.max(0, Math.round((ship.shield / ship.maxShield) * 100));
  const rollReady = ship.rollCd <= 0;
  const speedMach = (ship.speed / 3800).toFixed(1);

  return `
    <div class="vp-hud ${isSplit ? 'split' : ''}">
      <div class="vp-top-left">
        <div class="place-badge"><span class="place-num">${formatPlace(ship.place)}</span><span class="place-of">/${world.racers.length}</span></div>
        ${isSplit ? `<span class="p-tag">${ship.playerIndex === 0 ? tr('p1Tag') : tr('p2Tag')}</span>` : ''}
        <div class="shield-box">
          <small>${tr('shieldLabel')}</small>
          <div class="shield-track"><i style="width:${shieldPct}%;background:${shieldPct < 30 ? '#ef4444' : '#38bdf8'}"></i></div>
        </div>
      </div>
      <div class="vp-top-right">
        <div class="ammo-pill">✦ ${ship.ammo}</div>
        <div class="roll-pill ${rollReady ? 'ready' : ''}">🌀 ${rollReady ? tr('rollReady') : ship.rollCd.toFixed(1) + 's'}</div>
      </div>
      ${world.leroy.active ? `<div class="leroy-warn">${tr('leroyAlert')}</div>` : ''}
      <div class="vp-bottom-right">
        <div class="mach-card"><strong>M ${speedMach}</strong><small>${pct}%</small></div>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width:${pct}%"></div>
      </div>
    </div>
  `;
}

export function renderHud(container, world) {
  if (!world) { container.classList.add('hidden'); return; }
  const humans = world.getHumanRacers();
  const isSplit = humans.length === 2;
  container.classList.remove('hidden');
  container.classList.toggle('split-mode', isSplit);

  let html = humans.map(h => singleHud(h, world, isSplit)).join('');
  html += `<div class="timer-chip">${formatTime(world.raceTime)} · ⭐ ${world.score}</div>`;
  if (world.phase === 'countdown') {
    const n = Math.max(1, Math.ceil(world.countdownTimer));
    html += `<div class="center-banner">${n}</div>`;
  } else if (world.goBannerT > 0) {
    html += `<div class="center-banner go">${tr('goBanner')}</div>`;
  }
  container.innerHTML = html;
}

export function showBanner(layer, text) {
  const el = document.createElement('div');
  el.className = 'toast-banner';
  el.textContent = text;
  layer.appendChild(el);
  while (layer.children.length > 2) layer.removeChild(layer.firstChild);
  setTimeout(() => { if (el.parentNode === layer) el.remove(); }, 1800);
}
