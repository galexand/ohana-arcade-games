// Title, Pilot/Circuit Select, Pause & Results / Galactic Champion Ceremony screens.

import { tr, formatPlace } from '../i18n.js';
import { SHIPS, getShip } from '../data/ships.js';
import { LEVEL_DEFS } from '../data/levels.js';
import { getBestTime, isLevelCleared, formatTime } from '../storage.js';
import { drawShipPortrait, drawChampionCeremony } from '../render/sprites.js';

export function renderTitleScreen(container, callbacks) {
  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="screen-card title-card">
      <span class="badge-pill">${tr('badgeSub')}</span>
      <h1>🚀 ${tr('gameTitle')}</h1>
      <p class="title-sub">${tr('titleSub')}</p>
      <div class="mode-grid mode-grid-3">
        <button type="button" class="mode-card m1" data-mode="cup">
          <span class="mode-emoji">🏆</span>
          <strong>${tr('modeCup')}</strong>
          <small>${tr('mode1pDesc')}</small>
        </button>
        <button type="button" class="mode-card m1" data-mode="1p">
          <span class="mode-emoji">🛸</span>
          <strong>${tr('modeQuick')}</strong>
          <small>${tr('tracksLabel')}</small>
        </button>
        <button type="button" class="mode-card m2" data-mode="2p">
          <span class="mode-emoji">👥</span>
          <strong>${tr('mode2p')}</strong>
          <small>${tr('mode2pDesc')}</small>
        </button>
      </div>
      <div class="controls-note">${tr('controlsHelp')}</div>
    </div>
  `;
  container.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => callbacks.onPickMode(b.dataset.mode)));
}

export function renderSelectScreen(container, cfg, callbacks) {
  container.classList.remove('hidden');
  const is2p = cfg.mode === '2p';
  const shipStrip = (selId, attr) => SHIPS.map(s => `
    <button type="button" class="ship-chip ${s.id === selId ? 'active' : ''}" ${attr}="${s.id}">
      <canvas width="92" height="72" data-ship="${s.id}"></canvas>
      <strong>${tr(`ship_${s.id}`)}</strong>
    </button>
  `).join('');
  const d = getShip(cfg.p1Ship);
  const d2 = getShip(cfg.p2Ship);
  const isCup = cfg.mode === 'cup';
  const statsOf = (def) => `
    <div class="stat-bars">
      <div><span>${tr('statSpeed')}</span><i><b style="width:${def.speed}%"></b></i></div>
      <div><span>${tr('statHandle')}</span><i><b style="width:${def.handling}%"></b></i></div>
      <div><span>${tr('statShield')}</span><i><b style="width:${Math.min(100, Math.round(def.maxShield / 1.3))}%"></b></i></div>
    </div>
    <div class="perk-pill">✨ ${tr(`perk_${def.perkId}`)}</div>
  `;

  container.innerHTML = `
    <div class="screen-card select-card">
      <div class="sel-head">
        <button type="button" class="ghost-btn" id="selBack">← ${tr('backBtn')}</button>
        <h2>${isCup ? tr('modeCup') : tr('selectTitle')}</h2>
        <span></span>
      </div>
      ${isCup ? '' : `
      <div class="sel-label">${tr('tracksLabel')}</div>
      <div class="track-grid">
        ${LEVEL_DEFS.map(lv => {
          const best = getBestTime(lv.idx);
          const clr = isLevelCleared(lv.idx);
          return `
            <button type="button" class="track-card ${cfg.levelIdx === lv.idx ? 'active' : ''}" data-lvl="${lv.idx}"
              style="background:linear-gradient(180deg, ${lv.skyTop}, ${lv.skyMid}, ${lv.skyHorizon})">
              <strong>${lv.idx + 1}. ${tr(`lvl_${lv.idx}`)} ${clr ? '🏆' : ''}</strong>
              <small>${best ? `${tr('bestTimeLabel')}: ${formatTime(best)}` : tr('noRecord')}</small>
            </button>
          `;
        }).join('')}
      </div>`}
      <div class="sel-label">${is2p ? `${tr('p1Label')} — ${tr(`ship_${cfg.p1Ship}`)}` : tr(`ship_${cfg.p1Ship}`)}</div>
      <div class="ship-row">${shipStrip(cfg.p1Ship, 'data-p1')}</div>
      ${statsOf(d)}
      ${is2p ? `<div class="sel-label" style="margin-top:10px">${tr('p2Label')} — ${tr(`ship_${cfg.p2Ship}`)}</div><div class="ship-row">${shipStrip(cfg.p2Ship, 'data-p2')}</div>${statsOf(d2)}` : ''}
      <div class="sel-foot"><button type="button" class="primary-btn" id="selLaunch">🚀 ${tr('startRaceBtn')}</button></div>
    </div>
  `;

  container.querySelectorAll('canvas[data-ship]').forEach(cv => drawShipPortrait(cv, cv.dataset.ship));
  container.querySelector('#selBack')?.addEventListener('click', callbacks.onBack);
  container.querySelector('#selLaunch')?.addEventListener('click', callbacks.onStart);
  container.querySelectorAll('[data-lvl]').forEach(b => b.addEventListener('click', () => callbacks.onPickLevel(Number(b.dataset.lvl))));
  container.querySelectorAll('[data-p1]').forEach(b => b.addEventListener('click', () => callbacks.onPickP1(b.dataset.p1)));
  container.querySelectorAll('[data-p2]').forEach(b => b.addEventListener('click', () => callbacks.onPickP2(b.dataset.p2)));
}

export function renderPauseModal(container, callbacks) {
  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="modal-card">
      <h2>⏸ ${tr('pausedTitle')}</h2>
      <div class="modal-btns">
        <button type="button" class="primary-btn" id="pRes">▶ ${tr('resumeBtn')}</button>
        <button type="button" class="ghost-btn" id="pRestart">🔄 ${tr('restartBtn')}</button>
        <button type="button" class="ghost-btn" id="pMenu">🏠 ${tr('menuBtn')}</button>
      </div>
    </div>
  `;
  container.querySelector('#pRes')?.addEventListener('click', callbacks.onResume);
  container.querySelector('#pRestart')?.addEventListener('click', callbacks.onRestart);
  container.querySelector('#pMenu')?.addEventListener('click', callbacks.onMenu);
}

export function renderResultsModal(container, info, callbacks) {
  container.classList.remove('hidden');
  const { results, score, isChampion, isNewBest, hasNext, winnerShip, cupStandings } = info;
  container.innerHTML = `
    <div class="modal-card">
      <h2>${isChampion ? tr('championTitle') : tr('resultsTitle')}</h2>
      ${isNewBest ? `<div class="badge-pill">${tr('newBestMsg')}</div>` : ''}
      <canvas id="champCv" width="500" height="190" class="cer-cv"></canvas>
      ${isChampion ? `<p class="sub-line">${tr('championSub')}</p>` : ''}
      <div class="res-stats"><span>⭐ ${tr('scoreLabel')}: <strong>${score}</strong></span></div>
      ${cupStandings ? `<div class="sel-label">${tr('cupStandings')}</div>` : ''}
      <div class="res-list">
        ${results.map((r, i) => {
          const ptsKey = r.isHuman ? (r.playerIndex === 0 ? 'p1' : 'p2') : r.id;
          const cupPts = cupStandings ? ` · ${cupStandings[ptsKey] || 0} pts` : '';
          return `
            <div class="res-row ${r.isHuman ? 'human' : ''}">
              <span>${formatPlace(i + 1)}</span>
              <strong>${tr(`ship_${r.id}`)}${r.isHuman ? ` (${r.playerIndex === 0 ? tr('p1Tag') : tr('p2Tag')})` : ''}</strong>
              <span>${formatTime(r.finishTime)}${cupPts}</span>
            </div>
          `;
        }).join('')}
      </div>
      <div class="modal-btns">
        ${hasNext ? `<button type="button" class="primary-btn" id="rNext">▶ ${tr('nextTrackBtn')}</button>` : ''}
        <button type="button" class="ghost-btn" id="rRestart">🔄 ${tr('restartBtn')}</button>
        <button type="button" class="ghost-btn" id="rMenu">🏠 ${tr('menuBtn')}</button>
      </div>
    </div>
  `;
  const cv = container.querySelector('#champCv');
  let rafId = 0;
  const tick = (ts) => {
    if (!cv || !document.body.contains(cv)) return;
    drawChampionCeremony(cv, winnerShip || 'stitch', ts);
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
  const stop = () => cancelAnimationFrame(rafId);
  container.querySelector('#rNext')?.addEventListener('click', () => { stop(); callbacks.onNext(); });
  container.querySelector('#rRestart')?.addEventListener('click', () => { stop(); callbacks.onRestart(); });
  container.querySelector('#rMenu')?.addEventListener('click', () => { stop(); callbacks.onMenu(); });
}
