// Title, 12-World Island Map selector, Pause, World Clear, Game Over,
// High Scores Leaderboard & Golden Medal Ceremony screens.

import { tr } from '../i18n.js';
import { WORLD_META } from '../data/worlds.js';
import { FRIEND_BY_CODE } from '../data/characters.js';
import { getWorldStars, getWorldFriends, getScores, saveScore, getLastPlayerName } from '../storage.js';
import { drawCeremonyCanvas } from '../render/sprites.js';

function escHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, ch => (
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
  ));
}

export function renderTitleScreen(container, callbacks) {
  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="screen-card title-card">
      <span class="badge-pill">${tr('badgeSub')}</span>
      <h1>🌺 ${tr('gameTitle')}</h1>
      <p class="title-sub">${tr('titleSub')}</p>
      <div class="mode-grid">
        <button type="button" class="mode-card accent-stitch" data-mode="stitch">
          <span class="mode-emoji">💙</span>
          <strong>${tr('modeStitch')}</strong>
          <small>${tr('modeStitchDesc')}</small>
        </button>
        <button type="button" class="mode-card accent-lilo" data-mode="lilo">
          <span class="mode-emoji">🌺</span>
          <strong>${tr('modeLilo')}</strong>
          <small>${tr('modeLiloDesc')}</small>
        </button>
        <button type="button" class="mode-card accent-2p" data-mode="2p">
          <span class="mode-emoji">👥</span>
          <strong>${tr('mode2p')}</strong>
          <small>${tr('mode2pDesc')}</small>
        </button>
      </div>
      <div class="title-foot">
        <button type="button" class="ghost-btn" id="openBoardBtn">${tr('leaderboardBtn')}</button>
      </div>
      <div class="controls-note">${tr('controlsHelp')}</div>
    </div>
  `;
  container.querySelectorAll('[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => callbacks.onPickMode(btn.dataset.mode));
  });
  container.querySelector('#openBoardBtn')?.addEventListener('click', callbacks.onOpenScores);
}

export function renderWorldMapScreen(container, currentIdx, callbacks) {
  container.classList.remove('hidden');
  const starsMap = getWorldStars();
  const friendsMap = getWorldFriends();
  const totalStars = WORLD_META.reduce((acc, m) => acc + (starsMap[m.idx] || 0), 0);
  container.innerHTML = `
    <div class="screen-card map-card">
      <div class="map-head">
        <button type="button" class="ghost-btn" id="mapBackBtn">← ${tr('backBtn')}</button>
        <h2>🌍 ${tr('selectWorldTitle')}</h2>
        <span class="badge-pill total-stars-pill">⭐ ${totalStars} / 36</span>
      </div>
      <div class="world-grid">
        ${WORLD_META.map(m => {
          const st = starsMap[m.idx] || 0;
          const starsTxt = '⭐'.repeat(st) + '☆'.repeat(3 - st);
          const fCode = friendsMap[m.idx];
          const fIcon = fCode && FRIEND_BY_CODE[fCode] ? FRIEND_BY_CODE[fCode].icon : '';
          return `
            <button type="button" class="world-tile ${m.idx === currentIdx ? 'active' : ''}" data-world="${m.idx}"
              style="background:linear-gradient(180deg, ${m.skyA}, ${m.skyB})">
              <span class="wt-num">${m.idx + 1}</span>
              <strong>${tr(`world_${m.idx}`)}</strong>
              <span class="wt-stars">${starsTxt}</span>
              ${fIcon ? `<span class="wt-friend">${fIcon}</span>` : ''}
              ${m.boss ? '<span class="wt-boss">👑</span>' : ''}
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
  container.querySelector('#mapBackBtn')?.addEventListener('click', callbacks.onBack);
  container.querySelectorAll('[data-world]').forEach(btn => {
    btn.addEventListener('click', () => callbacks.onPickWorld(Number(btn.dataset.world)));
  });
}

export function renderPauseModal(container, callbacks) {
  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="modal-card">
      <h2>⏸ ${tr('pauseTitle')}</h2>
      <div class="modal-btns">
        <button type="button" class="primary-btn" id="pRes">▶ ${tr('resumeBtn')}</button>
        <button type="button" class="ghost-btn" id="pMap">🌍 ${tr('selectWorldTitle')}</button>
        <button type="button" class="ghost-btn" id="pRestart">🔄 ${tr('restartBtn')}</button>
        <button type="button" class="ghost-btn" id="pMenu">🏠 ${tr('menuBtn')}</button>
      </div>
    </div>
  `;
  container.querySelector('#pRes')?.addEventListener('click', callbacks.onResume);
  container.querySelector('#pMap')?.addEventListener('click', callbacks.onWorldMap);
  container.querySelector('#pRestart')?.addEventListener('click', callbacks.onRestart);
  container.querySelector('#pMenu')?.addEventListener('click', callbacks.onMenu);
}

export function renderScoresModal(container, onClose, pending = null) {
  container.classList.remove('hidden');
  const list = getScores();
  container.innerHTML = `
    <div class="modal-card">
      <h2>${tr('leaderboardBtn')}</h2>
      ${pending ? `
        <div class="save-row">
          <input id="scName" maxlength="12" placeholder="${escHtml(tr('enterNamePlaceholder'))}" value="${escHtml(getLastPlayerName())}">
          <button type="button" class="primary-btn" id="scSave">${tr('saveBtn')}</button>
        </div>
      ` : ''}
      <div class="score-list">
        ${list.length === 0 ? `<p class="muted">${tr('noScores')}</p>` : list.map((s, i) => `
          <div class="sc-row">
            <span>#${i + 1}</span>
            <strong>${escHtml(s.name)}</strong>
            <small>W${s.world}</small>
            <span>⭐ ${s.score}</span>
          </div>
        `).join('')}
      </div>
      <div class="modal-btns">
        <button type="button" class="ghost-btn" id="scClose">${tr('closeBtn')}</button>
      </div>
    </div>
  `;
  container.querySelector('#scSave')?.addEventListener('click', () => {
    const name = container.querySelector('#scName')?.value || 'OHANA';
    saveScore(name, pending.score, pending.coins, pending.world);
    renderScoresModal(container, onClose, null);
  });
  container.querySelector('#scClose')?.addEventListener('click', onClose);
}

export function renderOutcomeModal(container, world, callbacks) {
  container.classList.remove('hidden');
  const isVictory = world.status === 'victory';
  const isClear = world.status === 'clear';
  const title = isVictory ? tr('victoryTitle') : isClear ? tr('worldClearTitle') : tr('gameOverTitle');
  const starsTxt = isVictory || isClear ? '⭐'.repeat(world.stars) + '☆'.repeat(3 - world.stars) : '';

  container.innerHTML = `
    <div class="modal-card">
      <h2>${title}</h2>
      ${starsTxt ? `<div class="outcome-stars">${starsTxt}</div>` : ''}
      ${isVictory ? `<canvas id="ceremonyCv" width="520" height="220" class="ceremony-cv"></canvas><p class="muted">${tr('victorySub')}</p>` : ''}
      <div class="outcome-stats">
        <span>⭐ ${tr('scoreLabel')}: <strong>${world.score}</strong></span>
        <span>🪙 ${tr('coinsLabel')}: <strong>${world.coins}</strong></span>
      </div>
      <div class="modal-btns">
        ${isClear ? `<button type="button" class="primary-btn" id="oNext">▶ ${tr('nextWorldBtn')}</button>` : ''}
        <button type="button" class="ghost-btn" id="oSave">${tr('leaderboardBtn')}</button>
        <button type="button" class="ghost-btn" id="oRestart">🔄 ${tr('restartBtn')}</button>
        <button type="button" class="ghost-btn" id="oMenu">🏠 ${tr('menuBtn')}</button>
      </div>
    </div>
  `;
  let cerRaf = 0;
  if (isVictory) {
    const cv = container.querySelector('#ceremonyCv');
    const tick = (ts) => {
      if (!cv || !document.body.contains(cv)) return;
      drawCeremonyCanvas(cv, ts);
      cerRaf = requestAnimationFrame(tick);
    };
    cerRaf = requestAnimationFrame(tick);
  }
  const stopCer = () => cancelAnimationFrame(cerRaf);
  container.querySelector('#oNext')?.addEventListener('click', () => { stopCer(); callbacks.onNext(); });
  container.querySelector('#oSave')?.addEventListener('click', () => { stopCer(); callbacks.onSaveScore(); });
  container.querySelector('#oRestart')?.addEventListener('click', () => { stopCer(); callbacks.onRestart(); });
  container.querySelector('#oMenu')?.addEventListener('click', () => { stopCer(); callbacks.onMenu(); });
}
