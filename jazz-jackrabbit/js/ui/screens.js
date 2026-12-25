// Title, Character & World Select, Pause, World Clear, Victory, Game Over & Leaderboard UI.

import { t } from '../i18n.js';
import { CHARACTERS } from '../data/characters.js';
import { WORLDS } from '../data/levels.js';
import { renderMiniRabbitCanvas, drawPrincessEvaSprite } from '../render/sprites.js';
import { drawWorldBackground } from '../render/backgrounds.js';

export function renderTitleScreen(container, { onPickMode, onLeaderboard }) {
  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="screen-card">
      <div class="hero-header">
        <span class="badge-pill">${t('badgeSub')}</span>
        <h1>${t('gameTitle')}</h1>
        <p>${t('titleSub')}</p>
        <div class="trio-parade">
          ${CHARACTERS.map(c => `
            <div class="rabbit-token">
              <canvas width="90" height="90" data-rab="${c.id}"></canvas>
              <span>${t(`char_${c.id}`)}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="mode-grid">
        <button type="button" class="mode-card" data-mode="1p">
          <div class="mode-icon">🐇</div>
          <div class="mode-title">${t('mode1p')}</div>
          <div class="mode-desc">${t('mode1pDesc')}</div>
        </button>
        <button type="button" class="mode-card" data-mode="2p">
          <div class="mode-icon">🤝</div>
          <div class="mode-title">${t('mode2p')}</div>
          <div class="mode-desc">${t('mode2pDesc')}</div>
        </button>
        <button type="button" class="mode-card" data-mode="rush">
          <div class="mode-icon">💎</div>
          <div class="mode-title">${t('modeRush')}</div>
          <div class="mode-desc">${t('modeRushDesc')}</div>
        </button>
      </div>

      <div class="action-center">
        <button type="button" class="btn btn-gold" id="btnLeaderboard">${t('leaderboardBtn')}</button>
      </div>
      <div class="controls-mini">${t('controlsHelp')}</div>
    </div>
  `;

  container.querySelectorAll('canvas[data-rab]').forEach(c => renderMiniRabbitCanvas(c, c.dataset.rab));
  container.querySelectorAll('canvas[data-wbg]').forEach(c => {
    const w = WORLDS[Number(c.dataset.wbg)];
    if (!w) return;
    const bctx = c.getContext('2d');
    drawWorldBackground(bctx, w, 120, c.width, c.height, 0.5);
  });
  container.querySelectorAll('[data-mode]').forEach(btn => btn.addEventListener('click', () => onPickMode(btn.dataset.mode)));
  container.querySelector('#btnLeaderboard')?.addEventListener('click', onLeaderboard);
}

export function renderSelectScreen(container, sel, unlocked, stars, { onUpdate, onStart, onBack }) {
  container.classList.remove('hidden');
  const is2p = sel.mode === '2p' || sel.mode === 'rush';
  const showWorlds = sel.mode !== 'rush';

  container.innerHTML = `
    <div class="screen-card">
      <div class="panel-box">
        <div class="panel-heading">${t('p1Label')} — ${t('selectTitle')}</div>
        <div class="char-grid">
          ${CHARACTERS.map(c => `
            <button type="button" class="char-card ${sel.p1Char === c.id ? 'selected' : ''}" data-p1="${c.id}">
              <canvas width="76" height="76" data-rab="${c.id}"></canvas>
              <strong>${t(`char_${c.id}`)}</strong>
              <small>${t(`charAbility_${c.id}`)}</small>
            </button>
          `).join('')}
        </div>
      </div>

      ${is2p ? `
        <div class="panel-box">
          <div class="panel-heading">${t('p2Label')}</div>
          <div class="char-grid">
            ${CHARACTERS.map(c => `
              <button type="button" class="char-card ${sel.p2Char === c.id ? 'selected' : ''}" data-p2="${c.id}">
                <canvas width="76" height="76" data-rab="${c.id}"></canvas>
                <strong>${t(`char_${c.id}`)}</strong>
                <small>${t(`charAbility_${c.id}`)}</small>
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${showWorlds ? `
        <div class="panel-box">
          <div class="panel-heading">${t('worldLabel')}</div>
          <div class="world-grid">
            ${WORLDS.map((w, i) => {
              const open = i < unlocked;
              const st = stars[i] || 0;
              return `
                <button type="button" class="world-card ${sel.worldIdx === i ? 'selected' : ''}" data-world="${i}" ${open ? '' : 'disabled'}>
                  <canvas width="180" height="54" data-wbg="${i}" style="width:100%;height:48px;border-radius:8px;display:block;margin-bottom:4px;"></canvas>
                  <strong>${open ? '' : '🔒 '}${i + 1}. ${t(`world_${w.id}`)}</strong>
                  <small>${t(`boss_${w.bossType}`)}</small>
                  <small>${st > 0 ? '⭐'.repeat(st) : (open ? '—' : 'Locked')}</small>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <div class="action-row">
        <button type="button" class="btn btn-gray" id="selBack">${t('backBtn')}</button>
        <button type="button" class="btn btn-green" id="selStart">${t('startBtn')} →</button>
      </div>
    </div>
  `;

  container.querySelectorAll('canvas[data-rab]').forEach(c => renderMiniRabbitCanvas(c, c.dataset.rab));
  container.querySelectorAll('canvas[data-wbg]').forEach(c => {
    const w = WORLDS[Number(c.dataset.wbg)];
    if (!w) return;
    const bctx = c.getContext('2d');
    drawWorldBackground(bctx, w, 120, c.width, c.height, 0.5);
  });
  container.querySelectorAll('[data-p1]').forEach(b => b.addEventListener('click', () => onUpdate({ p1Char: b.dataset.p1 })));
  container.querySelectorAll('[data-p2]').forEach(b => b.addEventListener('click', () => onUpdate({ p2Char: b.dataset.p2 })));
  container.querySelectorAll('[data-world]').forEach(b => b.addEventListener('click', () => {
    if (!b.disabled) onUpdate({ worldIdx: Number(b.dataset.world) });
  }));
  container.querySelector('#selBack')?.addEventListener('click', onBack);
  container.querySelector('#selStart')?.addEventListener('click', onStart);
}

export function showPauseModal(overlay, { onResume, onRestart, onMenu }) {
  overlay.classList.remove('hidden');
  overlay.innerHTML = `
    <div class="modal-card">
      <h2>⏸ ${t('pauseTitle')}</h2>
      <div class="action-center">
        <button type="button" class="btn btn-green" id="mResume">${t('resumeBtn')}</button>
        <button type="button" class="btn btn-blue" id="mRestart">${t('restartBtn')}</button>
        <button type="button" class="btn btn-gray" id="mMenu">${t('menuBtn')}</button>
      </div>
    </div>
  `;
  overlay.querySelector('#mResume').addEventListener('click', () => { overlay.classList.add('hidden'); onResume(); });
  overlay.querySelector('#mRestart').addEventListener('click', () => { overlay.classList.add('hidden'); onRestart(); });
  overlay.querySelector('#mMenu').addEventListener('click', () => { overlay.classList.add('hidden'); onMenu(); });
}

export function showEndModal(overlay, info, { onNext, onRetry, onMenu, onSaveScore }) {
  overlay.classList.remove('hidden');
  overlay.innerHTML = `
    <div class="modal-card">
      <h2>${info.title}</h2>
      ${info.showEva ? `<canvas id="evaVictoryCv" width="90" height="90" style="display:block;margin:0 auto 4px;"></canvas>` : ''}
      <p>${info.subtitle || ''}</p>
      ${info.stars ? `<p style="font-size:24px">${'⭐'.repeat(info.stars)}</p>` : ''}
      <p><strong>${t('scoreLabel')}:</strong> ${info.score} · <strong>${t('gemsLabel')}:</strong> ${info.gems}</p>
      ${info.allowSave ? `
        <input class="name-input" id="lbNameInput" maxlength="20" placeholder="${t('enterNamePlaceholder')}" value="${info.defaultName || ''}">
        <button type="button" class="btn btn-gold" id="mSaveScore">${t('saveBtn')}</button>
      ` : ''}
      <div class="action-center">
        ${info.hasNext ? `<button type="button" class="btn btn-green" id="mNext">${t('nextWorldBtn')} →</button>` : ''}
        <button type="button" class="btn btn-blue" id="mRetry">${t('restartBtn')}</button>
        <button type="button" class="btn btn-gray" id="mMenu">${t('menuBtn')}</button>
      </div>
    </div>
  `;
  const evaCv = overlay.querySelector('#evaVictoryCv');
  if (evaCv) {
    drawPrincessEvaSprite(evaCv.getContext('2d'), 45, 50, 74, { caged: false, timeSec: 0.4 });
  }
  overlay.querySelector('#mSaveScore')?.addEventListener('click', () => {
    const name = overlay.querySelector('#lbNameInput')?.value.trim() || 'Player';
    onSaveScore?.(name);
    overlay.querySelector('#mSaveScore').disabled = true;
    overlay.querySelector('#mSaveScore').textContent = '✓';
  });
  overlay.querySelector('#mNext')?.addEventListener('click', () => { overlay.classList.add('hidden'); onNext(); });
  overlay.querySelector('#mRetry')?.addEventListener('click', () => { overlay.classList.add('hidden'); onRetry(); });
  overlay.querySelector('#mMenu')?.addEventListener('click', () => { overlay.classList.add('hidden'); onMenu(); });
}

export function showLeaderboardModal(overlay, entries, { onClose }) {
  overlay.classList.remove('hidden');
  overlay.innerHTML = `
    <div class="modal-card">
      <h2>${t('leaderboardBtn')}</h2>
      <div class="lb-list">
        ${entries.length ? entries.map((e, i) => `
          <div class="lb-row">
            <span>#${i + 1} ${e.name} <small style="color:#94a3b8">(W${e.world} · ${e.mode})</small></span>
            <span>${e.score}</span>
          </div>
        `).join('') : `<p>${t('noScores')}</p>`}
      </div>
      <div class="action-center">
        <button type="button" class="btn btn-gold" id="lbClose">${t('closeBtn')}</button>
      </div>
    </div>
  `;
  overlay.querySelector('#lbClose').addEventListener('click', () => { overlay.classList.add('hidden'); onClose?.(); });
}
