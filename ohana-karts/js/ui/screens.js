// Full-screen Title, Driver/Cup/Track Select, Pause & Podium Ceremony overlays.

import { tr, formatPlace } from '../i18n.js';
import { RACERS, getRacer } from '../data/racers.js';
import { CUPS, TRACK_LIST, buildTrack } from '../data/tracks.js';
import { getBestTime, getCupTrophy, formatTime } from '../storage.js';
import { drawDriverPortrait, drawPodiumCeremony } from '../render/sprites.js';
import { drawTrackThumbnail } from '../render/minimap.js';

const thumbCache = {};
function getTrackPreview(id) {
  if (!thumbCache[id]) thumbCache[id] = buildTrack(id);
  return thumbCache[id];
}

export function renderTitleOverlay(container, callbacks) {
  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="screen-card title-card">
      <span class="badge-pill">${tr('badgeSub')}</span>
      <h1>🏎️ ${tr('gameTitle')}</h1>
      <p class="title-sub">${tr('titleSub')}</p>
      <div class="mode-grid">
        <button type="button" class="mode-card accent-gp" data-mode="gp">
          <span class="mode-emoji">🏆</span>
          <strong>${tr('modeGp')}</strong>
          <small>${tr('modeGpDesc')}</small>
        </button>
        <button type="button" class="mode-card accent-quick" data-mode="quick">
          <span class="mode-emoji">🌴</span>
          <strong>${tr('modeQuick')}</strong>
          <small>${tr('modeQuickDesc')}</small>
        </button>
        <button type="button" class="mode-card accent-2p" data-mode="2p">
          <span class="mode-emoji">👥</span>
          <strong>${tr('mode2p')}</strong>
          <small>${tr('mode2pDesc')}</small>
        </button>
      </div>
      <div class="controls-note">${tr('controlsHelp')}</div>
    </div>
  `;
  container.querySelectorAll('[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => callbacks.onPickMode(btn.dataset.mode));
  });
}

export function renderSelectOverlay(container, cfg, callbacks) {
  container.classList.remove('hidden');
  const isGp = cfg.mode === 'gp';
  const is2p = cfg.mode === '2p';

  const driverStrip = (selectedId, disabledId, attr) => RACERS.map(r => {
    const isTaken = is2p && r.id === disabledId;
    return `
      <button type="button" class="driver-chip ${r.id === selectedId ? 'active' : ''} ${isTaken ? 'taken' : ''}" ${attr}="${r.id}" ${isTaken ? 'disabled' : ''}>
        <canvas width="76" height="76" data-portrait="${r.id}"></canvas>
        <strong>${tr(`racer_${r.id}`)}</strong>
      </button>
    `;
  }).join('');

  const p1Def = getRacer(cfg.p1Char);
  const p2Def = getRacer(cfg.p2Char);
  const statBlock = (def) => `
    <div class="stat-bars">
      <div class="stat-item"><span>${tr('statSpeed')}</span><div><i style="width:${def.topSpeed}%"></i></div></div>
      <div class="stat-item"><span>${tr('statAccel')}</span><div><i style="width:${def.accel}%"></i></div></div>
      <div class="stat-item"><span>${tr('statHandle')}</span><div><i style="width:${def.handling}%"></i></div></div>
      <div class="stat-item"><span>${tr('statWeight')}</span><div><i style="width:${def.weight}%"></i></div></div>
    </div>
    <div class="perk-pill">✨ <strong>${tr('perkLabel')}:</strong> ${tr(`perk_${def.perkId}`)}</div>
  `;

  container.innerHTML = `
    <div class="screen-card select-card">
      <div class="select-head">
        <button type="button" class="ghost-btn" id="selBackBtn">← ${tr('backBtn')}</button>
        <h2>${tr('selectTitle')}</h2>
        <button type="button" class="ghost-btn ${cfg.autoAccel ? 'toggle-on' : ''}" id="autoAccelBtn">
          ${cfg.autoAccel ? '✅' : '⬜'} ${tr('autoAccelLabel')}
        </button>
      </div>

      <div class="sel-section">
        <div class="sel-label">${tr('selectClassLabel')}</div>
        <div class="cc-row">
          ${[50, 100, 150].map(cc => `
            <button type="button" class="cc-pill ${cfg.cc === cc ? 'active' : ''}" data-cc="${cc}">${cc}cc</button>
          `).join('')}
        </div>
      </div>

      ${isGp ? `
        <div class="sel-section">
          <div class="sel-label">${tr('selectCupLabel')}</div>
          <div class="cup-grid">
            ${CUPS.map(cup => {
              const medal = getCupTrophy(cup.id, cfg.cc);
              const medalIcon = medal === 'gold' ? '🏅' : medal === 'silver' ? '🥈' : medal === 'bronze' ? '🥉' : '';
              return `
                <button type="button" class="cup-card ${cfg.cupId === cup.id ? 'active' : ''}" data-cup="${cup.id}">
                  <div class="cup-title">${tr(`cup_${cup.id}`)} ${medalIcon}</div>
                  <div class="cup-tracks">${cup.tracks.map(tid => tr(`track_${tid}`)).join(' · ')}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      ` : `
        <div class="sel-section">
          <div class="sel-label">${tr('selectTrackLabel')}</div>
          <div class="track-grid">
            ${TRACK_LIST.map(tid => {
              const best = getBestTime(tid, cfg.cc);
              return `
                <button type="button" class="track-card ${cfg.trackId === tid ? 'active' : ''}" data-track="${tid}">
                  <canvas width="140" height="84" data-thumb="${tid}"></canvas>
                  <strong>${tr(`track_${tid}`)}</strong>
                  <small>${best ? `${tr('bestTimeLabel')}: ${formatTime(best.total)}` : tr('noRecord')}</small>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `}

      <div class="sel-section">
        <div class="sel-label">${is2p ? `${tr('selectP1Label')} — ${tr('racer_' + cfg.p1Char)}` : tr('racer_' + cfg.p1Char)}</div>
        <div class="driver-row">${driverStrip(cfg.p1Char, is2p ? cfg.p2Char : null, 'data-p1')}</div>
        ${statBlock(p1Def)}
      </div>

      ${is2p ? `
        <div class="sel-section">
          <div class="sel-label">${tr('selectP2Label')} — ${tr('racer_' + cfg.p2Char)}</div>
          <div class="driver-row">${driverStrip(cfg.p2Char, cfg.p1Char, 'data-p2')}</div>
          ${statBlock(p2Def)}
        </div>
      ` : ''}

      <div class="select-foot">
        <button type="button" class="primary-btn" id="selStartBtn">🏁 ${tr('startRaceBtn')}</button>
      </div>
    </div>
  `;

  container.querySelectorAll('canvas[data-portrait]').forEach(cv => {
    drawDriverPortrait(cv, cv.dataset.portrait);
  });
  container.querySelectorAll('canvas[data-thumb]').forEach(cv => {
    drawTrackThumbnail(cv, getTrackPreview(cv.dataset.thumb));
  });

  container.querySelector('#selBackBtn')?.addEventListener('click', callbacks.onBack);
  container.querySelector('#autoAccelBtn')?.addEventListener('click', callbacks.onToggleAutoAccel);
  container.querySelector('#selStartBtn')?.addEventListener('click', callbacks.onStart);
  container.querySelectorAll('[data-cc]').forEach(b => b.addEventListener('click', () => callbacks.onPickCc(Number(b.dataset.cc))));
  container.querySelectorAll('[data-cup]').forEach(b => b.addEventListener('click', () => callbacks.onPickCup(b.dataset.cup)));
  container.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => callbacks.onPickTrack(b.dataset.track)));
  container.querySelectorAll('[data-p1]').forEach(b => b.addEventListener('click', () => callbacks.onPickP1(b.dataset.p1)));
  container.querySelectorAll('[data-p2]').forEach(b => b.addEventListener('click', () => callbacks.onPickP2(b.dataset.p2)));
}

export function renderPauseModal(container, callbacks) {
  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="modal-card">
      <h2>⏸ ${tr('pausedTitle')}</h2>
      <div class="modal-btns">
        <button type="button" class="primary-btn" id="pauseResume">▶ ${tr('resumeBtn')}</button>
        <button type="button" class="ghost-btn" id="pauseRestart">🔄 ${tr('restartBtn')}</button>
        <button type="button" class="ghost-btn" id="pauseMenu">🏠 ${tr('menuBtn')}</button>
      </div>
    </div>
  `;
  container.querySelector('#pauseResume')?.addEventListener('click', callbacks.onResume);
  container.querySelector('#pauseRestart')?.addEventListener('click', callbacks.onRestart);
  container.querySelector('#pauseMenu')?.addEventListener('click', callbacks.onMenu);
}

export function renderResultsModal(container, info, callbacks) {
  container.classList.remove('hidden');
  const { results, isCupFinal, medal, isNewBest, nextRaceAvailable } = info;
  const heading = isCupFinal ? tr('cupResultsTitle') : tr('podiumTitle');
  const medalBanner = medal === 'gold' ? `🏅 ${tr('goldMedal')}`
    : medal === 'silver' ? `🥈 ${tr('silverMedal')}`
    : medal === 'bronze' ? `🥉 ${tr('bronzeMedal')}`
    : '';

  container.innerHTML = `
    <div class="modal-card results-card">
      <h2>${heading}</h2>
      ${medalBanner ? `<div class="medal-pill ${medal}">${medalBanner}</div>` : ''}
      ${isNewBest ? `<div class="new-best-pill">🎉 ${tr('newBestBadge')}</div>` : ''}
      <canvas id="podiumCanvas" width="560" height="210" class="podium-cv"></canvas>
      ${isCupFinal ? `<p class="ceremony-line">${medal === 'gold' ? tr('councilwomanLine') : tr('tryAgainLine')}</p>` : ''}
      <div class="results-list">
        ${results.map((r, i) => `
          <div class="res-row ${r.isHuman ? 'human' : ''}">
            <span class="res-place">${formatPlace(i + 1)}</span>
            <span class="res-name">${tr(`racer_${r.id}`)}${r.isHuman ? ` (${r.playerIndex === 0 ? tr('p1Tag') : tr('p2Tag')})` : ''}</span>
            <span class="res-val">${isCupFinal ? `${r.totalPoints} ${tr('pointsLabel')}` : `${formatTime(r.finishTime)}${r.bestLap ? ` · ${tr('bestLapLabel')} ${formatTime(r.bestLap)}` : ''}`}</span>
          </div>
        `).join('')}
      </div>
      <div class="modal-btns">
        ${nextRaceAvailable ? `<button type="button" class="primary-btn" id="resNextBtn">▶ ${tr('nextRaceBtn')}</button>` : ''}
        <button type="button" class="ghost-btn" id="resRestartBtn">🔄 ${tr('restartBtn')}</button>
        <button type="button" class="ghost-btn" id="resMenuBtn">🏠 ${tr('menuBtn')}</button>
      </div>
    </div>
  `;

  const cv = container.querySelector('#podiumCanvas');
  let podiumRaf = 0;
  const animatePodium = (ts) => {
    if (!cv || !document.body.contains(cv)) return;
    drawPodiumCeremony(cv, results, medal === 'gold', ts);
    podiumRaf = requestAnimationFrame(animatePodium);
  };
  podiumRaf = requestAnimationFrame(animatePodium);
  const stopPod = () => cancelAnimationFrame(podiumRaf);

  container.querySelector('#resNextBtn')?.addEventListener('click', () => { stopPod(); callbacks.onNext(); });
  container.querySelector('#resRestartBtn')?.addEventListener('click', () => { stopPod(); callbacks.onRestart(); });
  container.querySelector('#resMenuBtn')?.addEventListener('click', () => { stopPod(); callbacks.onMenu(); });
}
