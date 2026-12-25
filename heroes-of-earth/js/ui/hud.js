// Top Resource Bar, Bottom Action Bar, and Toast notifications.

import { t } from '../i18n.js';
import { RESOURCE_KEYS, RESOURCES } from '../data/resources.js';
import { getActivePlayer, getHeroById, getHeroMaxMove, getPlayerDailyIncome, getPlayerHeroes, getPlayerCastles } from '../engine/state.js';
import { getCampaignObjectiveSummary } from '../engine/campaign.js';
import { renderMiniPortraitCanvas } from '../render/portraits.js';

export function renderHud(state, els, callbacks) {
  const player = getActivePlayer(state);
  const income = getPlayerDailyIncome(state, player.id);
  const objText = state.mode === 'campaign' ? getCampaignObjectiveSummary(state, t) : '';

  // Resource bar
  els.resourceBar.classList.remove('hidden');
  els.resourceBar.innerHTML = `
    <span class="res-player-badge" style="background:${player.color}33;border-color:${player.color};color:${player.colorLight}">
      ● ${t('playerSlot', { n: player.id + 1 })}
    </span>
    ${objText ? `<span class="res-obj-pill">🎯 ${objText}</span>` : ''}
    ${RESOURCE_KEYS.map(k => {
      const r = RESOURCES[k];
      const val = player.resources[k] || 0;
      const inc = income[k] || 0;
      return `
        <div class="res-chip" title="${t(`res_${k}`)}${inc ? ` (+${inc}/d)` : ''}">
          <span>${r.icon}</span>
          <span class="res-val">${val}</span>
          ${inc > 0 ? `<span class="res-inc">+${inc}</span>` : ''}
        </div>
      `;
    }).join('')}
    <span class="res-calendar">${t('calendarShort', { m: state.month, w: state.week, d: state.day })}</span>
    <button type="button" class="mini-icon-btn" id="hudMusicBtn" title="${callbacks.isMusicMuted?.() ? t('musicOff') : t('musicOn')}" style="margin-left:4px;font-size:13px;">${callbacks.isMusicMuted?.() ? '🔇' : '🎵'}</button>
    <button type="button" class="mini-icon-btn" id="hudZoomInBtn" title="+" style="font-size:12px;">+</button>
    <button type="button" class="mini-icon-btn" id="hudZoomOutBtn" title="−" style="font-size:12px;">−</button>
  `;

  // Bottom bar
  const hero = getHeroById(state, state.selectedHeroId);
  const hasPath = Boolean(hero && hero.owner === player.id && hero.pendingPath && hero.pendingPath.length > 0);
  const maxMove = hero ? getHeroMaxMove(hero, state.totalWeeks) : 1500;
  const movePct = hero ? Math.max(0, Math.min(100, Math.round((hero.movePoints / maxMove) * 100))) : 0;
  const heroCount = getPlayerHeroes(state, player.id).length;
  const castleCount = getPlayerCastles(state, player.id).length;

  els.bottomBar.classList.remove('hidden');
  els.bottomBar.innerHTML = `
    <div class="bottom-primary-row">
      <div class="active-hero-card" id="hudHeroCard" title="${t('heroSheet')}">
        <canvas width="64" height="64" id="hudHeroPortrait"></canvas>
        <div class="hero-meta">
          <div class="hero-name">${hero ? t(`hero_${hero.defId}`) : t('fac_' + player.factionId)}</div>
          <div class="hero-subline">
            ${hero ? `${t('levelLabel', { n: hero.level })} · ${hero.movePoints}/${maxMove}` : ''}
          </div>
          <div class="move-bar-track">
            <div class="move-bar-fill" style="width:${movePct}%"></div>
          </div>
        </div>
      </div>

      <div class="primary-actions">
        ${hasPath ? `
          <button type="button" class="hud-btn btn-move" id="hudMoveBtn">
            <span>▶</span><span class="btn-label">${t('moveBtn')}</span>
          </button>
        ` : ''}
        <button type="button" class="hud-btn btn-end-turn" id="hudEndTurnBtn">
          <span>⏳</span><span class="btn-label">${t('endTurn')}</span>
        </button>
      </div>
    </div>

    <div class="action-group">
      <button type="button" class="hud-btn" id="hudCycleHeroBtn" title="${t('cycleHero')}" ${heroCount === 0 ? 'disabled' : ''}>
        <span>🧭</span><span class="btn-label">${t('cycleHero')}</span>
      </button>
      <button type="button" class="hud-btn btn-accent" id="hudCastleBtn" title="${t('castleBtn')}" ${castleCount === 0 ? 'disabled' : ''}>
        <span>🏰</span><span class="btn-label">${t('castleBtn')}</span>${castleCount > 1 ? `<span class="btn-badge">${castleCount}</span>` : ''}
      </button>
      <button type="button" class="hud-btn" id="hudHeroSheetBtn" title="${t('heroSheet')}" ${!hero ? 'disabled' : ''}>
        <span>🛡️</span><span class="btn-label">${t('heroSheet')}</span>
      </button>
      ${state.map.totalObelisks > 0 ? `
        <button type="button" class="hud-btn" id="hudDigBtn" title="${t('digBtn')}" ${!hero ? 'disabled' : ''}>
          <span>⛏️</span><span class="btn-label">${t('digBtn')}</span>
        </button>
      ` : ''}
      <button type="button" class="hud-btn" id="hudSaveBtn" title="${t('saveLoadBtn')}">
        <span>💾</span>
      </button>
      <button type="button" class="hud-btn" id="hudMapToggleBtn" title="${t('minimap')}">
        <span>🗺️</span><span class="btn-label">${t('minimap')}</span>
      </button>
    </div>
  `;

  if (hero) {
    renderMiniPortraitCanvas(els.bottomBar.querySelector('#hudHeroPortrait'), hero.portrait);
  }

  els.bottomBar.querySelector('#hudHeroCard')?.addEventListener('click', () => {
    if (hero) callbacks.onOpenHeroSheet(hero);
  });
  els.bottomBar.querySelector('#hudMoveBtn')?.addEventListener('click', callbacks.onExecutePath);
  els.bottomBar.querySelector('#hudCycleHeroBtn')?.addEventListener('click', callbacks.onCycleHero);
  els.bottomBar.querySelector('#hudCastleBtn')?.addEventListener('click', callbacks.onOpenCastle);
  els.bottomBar.querySelector('#hudHeroSheetBtn')?.addEventListener('click', () => {
    if (hero) callbacks.onOpenHeroSheet(hero);
  });
  els.resourceBar.querySelector('#hudMusicBtn')?.addEventListener('click', () => callbacks.onToggleMusic?.());
  els.resourceBar.querySelector('#hudZoomInBtn')?.addEventListener('click', () => callbacks.onZoom?.(1.18));
  els.resourceBar.querySelector('#hudZoomOutBtn')?.addEventListener('click', () => callbacks.onZoom?.(0.85));
  els.bottomBar.querySelector('#hudDigBtn')?.addEventListener('click', () => callbacks.onDig?.());
  els.bottomBar.querySelector('#hudSaveBtn')?.addEventListener('click', () => callbacks.onOpenSaveLoad?.());
  els.bottomBar.querySelector('#hudMapToggleBtn')?.addEventListener('click', callbacks.onToggleMinimap);
  els.bottomBar.querySelector('#hudEndTurnBtn')?.addEventListener('click', callbacks.onEndTurn);
}

export function hideHud(els) {
  els.resourceBar.classList.add('hidden');
  els.bottomBar.classList.add('hidden');
  els.minimapContainer.classList.add('hidden');
}

export function showToast(container, message, extraClass = '') {
  const item = document.createElement('div');
  item.className = `toast-item ${extraClass}`.trim();
  item.textContent = message;
  container.appendChild(item);
  // Limit stack to 3 visible toasts
  while (container.children.length > 3) {
    container.removeChild(container.firstChild);
  }
  setTimeout(() => {
    if (item.parentNode === container) container.removeChild(item);
  }, 3100);
}
