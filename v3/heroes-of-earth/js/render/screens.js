// Title & Scenario Setup screens with live Canvas faction crests and hero portraits.

import { t } from '../i18n.js';
import { FACTIONS, PLAYER_COLORS, getFaction } from '../data/factions.js';
import { SCENARIOS, getScenarioDef } from '../data/maps.js';
import { DIFFICULTY_IDS } from '../data/resources.js';
import { CAMPAIGN_MISSIONS } from '../engine/campaign.js';
import { renderMiniCrestCanvas, renderMiniPortraitCanvas } from './portraits.js';

export function renderTitleScreen(container, { hasAuto, hasAnySave, campaignCompletedCount = 0, onPickMode, onContinueAuto, onOpenLoad }) {
  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="screen-card">
      <div class="hero-banner">
        <div class="title-badge">${t('badgeSub')}</div>
        <h1>${t('gameTitle')}</h1>
        <p class="subtitle">${t('titleSubtitle')}</p>
        <div class="crest-parade">
          ${FACTIONS.map(f => `
            <div class="crest-token">
              <canvas width="72" height="72" data-crest-id="${f.id}"></canvas>
              <span>${t(`fac_${f.id}`)}</span>
            </div>
          `).join('')}
        </div>
      </div>

      ${(hasAuto || hasAnySave) ? `
        <div class="save-resume-bar">
          ${hasAuto ? `<button type="button" class="panel-btn btn-green" id="btnContinueAuto">▶ ${t('continueAutoSave')}</button>` : ''}
          <button type="button" class="panel-btn btn-blue" id="btnOpenLoad">💾 ${t('loadSavedGame')}</button>
        </div>
      ` : ''}

      <div class="mode-grid">
        <button type="button" class="mode-card" data-mode="skirmish">
          <div class="mode-icon">⚔️</div>
          <div class="mode-title">${t('modeSkirmish')}</div>
          <div class="mode-desc">${t('modeSkirmishDesc')}</div>
          <span class="mode-tag">${t('tagPlayable')}</span>
        </button>

        <button type="button" class="mode-card" data-mode="hotseat">
          <div class="mode-icon">🤝</div>
          <div class="mode-title">${t('modeHotseat')}</div>
          <div class="mode-desc">${t('modeHotseatDesc')}</div>
          <span class="mode-tag">${t('tagPlayable')}</span>
        </button>

        <button type="button" class="mode-card" data-mode="campaign">
          <div class="mode-icon">🌺</div>
          <div class="mode-title">${t('modeCampaign')}</div>
          <div class="mode-desc">${t('modeCampaignDesc')}</div>
          <span class="mode-tag">${t('campaignProgressTag', { cur: campaignCompletedCount, total: 6 })}</span>
        </button>
      </div>
    </div>
  `;

  container.querySelectorAll('canvas[data-crest-id]').forEach(c => {
    renderMiniCrestCanvas(c, c.dataset.crestId);
  });

  container.querySelector('#btnContinueAuto')?.addEventListener('click', () => onContinueAuto?.());
  container.querySelector('#btnOpenLoad')?.addEventListener('click', () => onOpenLoad?.());

  container.querySelectorAll('.mode-card[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => onPickMode(btn.dataset.mode));
  });
}

function bonusLabel(bonus) {
  if (bonus.kind === 'gold') return `🪙 +${bonus.amount} ${t('res_gold')}`;
  if (bonus.kind === 'artifact') return `✨ ${t(`art_${bonus.artifactId}`)}`;
  if (bonus.kind === 'unit') return `🛡️ +${bonus.qty}× ${t(`unit_${bonus.unitId}`)}`;
  if (bonus.kind === 'building') return `🏰 ${t(`bld_${bonus.buildingId}`)}`;
  if (bonus.kind === 'resources') {
    return Object.entries(bonus.resources).map(([k, v]) => `+${v} ${t(`res_${k}`)}`).join(', ');
  }
  return bonus.id;
}

export function renderCampaignSelectScreen(container, progress, selectedMissionIdx, selectedBonusIdx, { onSelectMission, onSelectBonus, onStartMission, onBack }) {
  container.classList.remove('hidden');
  const mission = CAMPAIGN_MISSIONS[selectedMissionIdx] || CAMPAIGN_MISSIONS[0];
  const unlocked = progress.unlocked || [true, false, false, false, false, false];
  const completed = progress.completed || [];

  container.innerHTML = `
    <div class="screen-card">
      <div class="setup-panel">
        <div class="setup-heading">
          <span>🌺 ${t('campaignTitle')}</span>
          <span class="info-tag">${t('campaignProgressTag', { cur: completed.filter(Boolean).length, total: 6 })}</span>
        </div>
        <div class="scenario-grid">
          ${CAMPAIGN_MISSIONS.map((m, idx) => {
            const isOpen = Boolean(unlocked[idx]);
            const isDone = Boolean(completed[idx]);
            return `
              <button type="button" class="choice-card ${idx === selectedMissionIdx ? 'selected' : ''} ${!isOpen ? 'locked' : ''}" data-mission-idx="${idx}" ${!isOpen ? 'disabled' : ''}>
                <strong>${isDone ? '✅ ' : (!isOpen ? '🔒 ' : '')}M${idx + 1}: ${t(`campTitle_${m.id}`)}</strong>
                <small>${t(`campObj_${m.objective}`, { n: m.targetPods || m.targetDays || 3 })}</small>
                <small>${t(`fac_${m.playerFaction}`)} · ${m.width}×${m.height}</small>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div class="setup-panel">
        <div class="setup-heading">M${mission.index + 1}: ${t(`campTitle_${mission.id}`)}</div>
        <p style="font-size:13.5px;color:#ead9b8;line-height:1.45">${t(`campStory_${mission.id}`)}</p>
        <div class="section-label">${t('pickStartBonus')}</div>
        <div class="pill-row">
          ${mission.bonuses.map((b, bi) => `
            <button type="button" class="pill-btn ${bi === selectedBonusIdx ? 'selected' : ''}" data-bonus-idx="${bi}">
              ${bonusLabel(b)}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="setup-footer">
        <button type="button" class="panel-btn btn-gray" id="campBackBtn">${t('back')}</button>
        <button type="button" class="panel-btn btn-green" id="campStartBtn">${t('beginMission')} →</button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-mission-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      onSelectMission(Number(btn.dataset.missionIdx));
    });
  });
  container.querySelectorAll('[data-bonus-idx]').forEach(btn => {
    btn.addEventListener('click', () => onSelectBonus(Number(btn.dataset.bonusIdx)));
  });
  container.querySelector('#campBackBtn')?.addEventListener('click', onBack);
  container.querySelector('#campStartBtn')?.addEventListener('click', onStartMission);
}

export function renderSetupScreen(container, setup, { onUpdate, onStart, onBack }) {
  container.classList.remove('hidden');
  const scen = getScenarioDef(setup.scenarioId);

  container.innerHTML = `
    <div class="screen-card">
      <div class="setup-panel">
        <div class="setup-heading">
          <span>${t('setupTitle')} — ${setup.mode === 'hotseat' ? t('modeHotseat') : t('modeSkirmish')}</span>
        </div>
        <div class="section-label">${t('scenarioLabel')}</div>
        <div class="scenario-grid">
          ${SCENARIOS.map(s => `
            <button type="button" class="choice-card ${s.id === setup.scenarioId ? 'selected' : ''}" data-scen="${s.id}">
              <strong>${t(`scen_${s.id}`)}</strong>
              <small>${t('mapSize', { w: s.width, h: s.height })} · ${t('maxPlayers', { n: s.maxPlayers })}</small>
              <small>${t(`scen_${s.id}_desc`)}</small>
            </button>
          `).join('')}
        </div>

        <div class="section-label">${t('difficultyLabel')}</div>
        <div class="pill-row">
          ${DIFFICULTY_IDS.map(d => `
            <button type="button" class="pill-btn ${d === setup.difficulty ? 'selected' : ''}" data-diff="${d}">
              ${t(`diff_${d}`)}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="setup-panel">
        <div class="setup-heading">${t('playersLabel')}</div>
        <div class="player-slot-list">
          ${setup.players.slice(0, scen.defaultPlayers).map((p, idx) => {
            const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
            const fac = getFaction(p.factionId);
            return `
              <div class="player-slot" style="border-color:${color.hex}66">
                <div class="player-slot-header">
                  <span style="color:${color.light}">● ${t('playerSlot', { n: idx + 1 })}</span>
                  <span class="info-tag">${p.isAI ? t('aiBadge') : t('humanBadge')}</span>
                </div>
                <div class="faction-row">
                  ${FACTIONS.map(f => `
                    <button type="button" class="faction-chip ${f.id === p.factionId ? 'selected' : ''}" data-pidx="${idx}" data-fac="${f.id}">
                      <canvas width="48" height="48" data-crest-id="${f.id}"></canvas>
                      <span>${t(`fac_${f.id}`)}</span>
                    </button>
                  `).join('')}
                </div>
                <div class="hero-picker-row">
                  ${fac.heroes.map(h => `
                    <button type="button" class="hero-chip ${h.id === p.heroId ? 'selected' : ''}" data-pidx="${idx}" data-hero="${h.id}">
                      <canvas width="56" height="56" data-portrait-id="${h.portrait}"></canvas>
                      <div class="hero-chip-info">
                        <div class="hero-chip-name">${t(`hero_${h.id}`)}</div>
                        <div class="hero-chip-stats">${h.attack}/${h.defense}/${h.spellPower}/${h.knowledge}</div>
                      </div>
                    </button>
                  `).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="setup-footer">
        <button type="button" class="panel-btn btn-gray" id="setupBackBtn">${t('back')}</button>
        <button type="button" class="panel-btn btn-green" id="setupStartBtn">${t('startBattle')} →</button>
      </div>
    </div>
  `;

  container.querySelectorAll('canvas[data-crest-id]').forEach(c => renderMiniCrestCanvas(c, c.dataset.crestId));
  container.querySelectorAll('canvas[data-portrait-id]').forEach(c => renderMiniPortraitCanvas(c, c.dataset.portraitId));

  container.querySelectorAll('[data-scen]').forEach(btn => {
    btn.addEventListener('click', () => onUpdate({ scenarioId: btn.dataset.scen }));
  });
  container.querySelectorAll('[data-diff]').forEach(btn => {
    btn.addEventListener('click', () => onUpdate({ difficulty: btn.dataset.diff }));
  });
  container.querySelectorAll('[data-fac]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.pidx);
      const facId = btn.dataset.fac;
      onUpdate({ playerFaction: { idx, factionId: facId } });
    });
  });
  container.querySelectorAll('[data-hero]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.pidx);
      onUpdate({ playerHero: { idx, heroId: btn.dataset.hero } });
    });
  });
  container.querySelector('#setupBackBtn').addEventListener('click', onBack);
  container.querySelector('#setupStartBtn').addEventListener('click', onStart);
}
