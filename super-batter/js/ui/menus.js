import { t } from '../i18n.js';
import { LEVEL_COUNT, getLevelConfig } from '../engine/levels.js';
import { getUnlocked, getStars, getTotalStars } from '../storage.js';
import { POWER_CHARGE_MAX, POWER_DURATION } from '../engine/world.js';

const THEME_ACCENTS = {
  beach: '#38bdf8',
  hills: '#4ade80',
  alien: '#c084fc',
  sunset: '#fb923c',
};

const THEME_KEYS = {
  beach: 'themeBeach',
  hills: 'themeHills',
  alien: 'themeAlien',
  sunset: 'themeSunset',
};

export function bindMenus({
  onStartCampaign,
  onStartDerby,
  onOpenLevels,
  onResume,
  onRestart,
  onNextLevel,
  onBackMenu,
  onToggleLang,
  onToggleMute,
  onPause,
  onSwingBtn,
}) {
  const els = {
    hud: document.getElementById('hud'),
    swingBar: document.getElementById('swingBar'),
    hudHearts: document.getElementById('hudHearts'),
    hudPrimaryLabel: document.getElementById('hudPrimaryLabel'),
    hudPrimaryVal: document.getElementById('hudPrimaryVal'),
    hudSecondaryLabel: document.getElementById('hudSecondaryLabel'),
    hudSecondaryVal: document.getElementById('hudSecondaryVal'),
    hudComboWrap: document.getElementById('hudComboWrap'),
    hudCombo: document.getElementById('hudCombo'),
    powerFill: document.getElementById('powerFill'),
    powerText: document.getElementById('powerText'),
    muteBtn: document.getElementById('muteBtn'),
    langBtnHud: document.getElementById('langBtnHud'),
    pauseBtn: document.getElementById('pauseBtn'),
    titleOverlay: document.getElementById('titleOverlay'),
    levelsOverlay: document.getElementById('levelsOverlay'),
    pauseOverlay: document.getElementById('pauseOverlay'),
    overOverlay: document.getElementById('overOverlay'),
    bestDerbyBadge: document.getElementById('bestDerbyBadge'),
    bestDistBadge: document.getElementById('bestDistBadge'),
    totalStarsBadge: document.getElementById('totalStarsBadge'),
    langBtnTitle: document.getElementById('langBtnTitle'),
    modeCampaignBtn: document.getElementById('modeCampaignBtn'),
    modeDerbyBtn: document.getElementById('modeDerbyBtn'),
    playBtn: document.getElementById('playBtn'),
    levelsBtn: document.getElementById('levelsBtn'),
    levelsBackBtn: document.getElementById('levelsBackBtn'),
    levelsGrid: document.getElementById('levelsGrid'),
    levelsTotalStars: document.getElementById('levelsTotalStars'),
    resumeBtn: document.getElementById('resumeBtn'),
    restartPauseBtn: document.getElementById('restartPauseBtn'),
    levelsPauseBtn: document.getElementById('levelsPauseBtn'),
    menuPauseBtn: document.getElementById('menuPauseBtn'),
    overTitle: document.getElementById('overTitle'),
    overSub: document.getElementById('overSub'),
    overStars: document.getElementById('overStars'),
    overBadges: document.getElementById('overBadges'),
    overStats: document.getElementById('overStats'),
    overPrimaryBtn: document.getElementById('overPrimaryBtn'),
    overLevelsBtn: document.getElementById('overLevelsBtn'),
    overMenuBtn: document.getElementById('overMenuBtn'),
  };

  let selectedMode = 'campaign';
  let overAction = 'retry';

  function setMode(mode) {
    selectedMode = mode === 'derby' ? 'derby' : 'campaign';
    els.modeCampaignBtn?.classList.toggle('active', selectedMode === 'campaign');
    els.modeDerbyBtn?.classList.toggle('active', selectedMode === 'derby');
  }

  els.modeCampaignBtn?.addEventListener('click', () => setMode('campaign'));
  els.modeDerbyBtn?.addEventListener('click', () => setMode('derby'));
  els.playBtn?.addEventListener('click', () => {
    if (selectedMode === 'derby') onStartDerby();
    else onOpenLevels();
  });
  els.levelsBtn?.addEventListener('click', () => onOpenLevels());
  els.levelsBackBtn?.addEventListener('click', () => onBackMenu());
  els.resumeBtn?.addEventListener('click', () => onResume());
  els.restartPauseBtn?.addEventListener('click', () => onRestart());
  els.levelsPauseBtn?.addEventListener('click', () => onOpenLevels());
  els.menuPauseBtn?.addEventListener('click', () => onBackMenu());
  els.overLevelsBtn?.addEventListener('click', () => onOpenLevels());
  els.overMenuBtn?.addEventListener('click', () => onBackMenu());
  els.overPrimaryBtn?.addEventListener('click', () => {
    if (overAction === 'next') onNextLevel();
    else onRestart();
  });
  els.pauseBtn?.addEventListener('click', () => onPause());
  els.muteBtn?.addEventListener('click', () => onToggleMute());
  els.langBtnHud?.addEventListener('click', () => onToggleLang());
  els.langBtnTitle?.addEventListener('click', () => onToggleLang());
  els.swingBar?.addEventListener('touchstart', (e) => {
    e.preventDefault();
    onSwingBtn?.();
  }, { passive: false });
  els.swingBar?.addEventListener('mousedown', (e) => {
    e.preventDefault();
    onSwingBtn?.();
  });

  function applyLang(lang, meta) {
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.getAttribute('data-i18n');
      if (key) node.textContent = t(lang, key);
    });
    if (els.bestDerbyBadge) els.bestDerbyBadge.textContent = `${t(lang, 'bestScore')}: ${meta.derbyBest}`;
    if (els.bestDistBadge) els.bestDistBadge.textContent = `${t(lang, 'bestDist')}: ${meta.bestDistance}m`;
    if (els.totalStarsBadge) els.totalStarsBadge.textContent = `★ ${getTotalStars()}/${LEVEL_COUNT * 3}`;
    if (els.muteBtn) {
      els.muteBtn.textContent = meta.muted ? '🔇' : '🔊';
      els.muteBtn.title = t(lang, meta.muted ? 'soundOff' : 'soundOn');
    }
    if (els.langBtnHud) els.langBtnHud.textContent = t(lang, 'langBtn');
    if (els.langBtnTitle) els.langBtnTitle.textContent = t(lang, 'langBtn');
  }

  function renderLevels(lang) {
    const unlocked = getUnlocked();
    els.levelsTotalStars.textContent = `★ ${getTotalStars()} / ${LEVEL_COUNT * 3}`;
    els.levelsGrid.innerHTML = '';

    for (let i = 0; i < LEVEL_COUNT; i++) {
      const cfg = getLevelConfig(i + 1);
      const isUnlocked = i < unlocked;
      const stars = getStars(i);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lvl-card${isUnlocked ? '' : ' locked'}`;
      btn.style.setProperty('--lvl-accent', THEME_ACCENTS[cfg.theme] || '#38bdf8');
      btn.innerHTML = isUnlocked
        ? `<span class="lvl-num">${cfg.n}</span>
           <span class="lvl-theme">${t(lang, THEME_KEYS[cfg.theme])}</span>
           <span class="lvl-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>`
        : `<span class="lvl-num">🔒</span>
           <span class="lvl-theme">${cfg.n} · ${t(lang, THEME_KEYS[cfg.theme])}</span>
           <span class="lvl-stars">☆☆☆</span>`;
      btn.addEventListener('click', () => {
        if (isUnlocked) onStartCampaign(cfg.n);
      });
      els.levelsGrid.appendChild(btn);
    }
  }

  function showScreen(screen) {
    els.titleOverlay.hidden = screen !== 'title';
    els.levelsOverlay.hidden = screen !== 'levels';
    els.pauseOverlay.hidden = screen !== 'paused';
    els.overOverlay.hidden = screen !== 'over';
    els.hud.hidden = screen !== 'play' && screen !== 'paused';
    els.swingBar.hidden = screen !== 'play';
  }

  function updateHud(world, lang) {
    if (!world) return;
    els.hudHearts.textContent = '♥'.repeat(world.hearts) + '♡'.repeat(Math.max(0, world.maxHearts - world.hearts));
    els.hudHearts.classList.toggle('urgent', world.hearts <= 1);

    if (world.mode === 'derby') {
      els.hudPrimaryLabel.textContent = t(lang, 'scoreLabel');
      els.hudPrimaryVal.textContent = String(world.score);
      els.hudSecondaryLabel.textContent = t(lang, 'distLabel');
      els.hudSecondaryVal.textContent = `${world.longestDist}m`;
    } else {
      els.hudPrimaryLabel.textContent = `${t(lang, 'levelLabel')} ${world.level}`;
      els.hudPrimaryVal.textContent = `${world.hits}/${world.cfg.target}`;
      els.hudSecondaryLabel.textContent = t(lang, 'scoreLabel');
      els.hudSecondaryVal.textContent = String(world.score);
    }

    if (world.combo >= 2) {
      els.hudComboWrap.hidden = false;
      els.hudCombo.textContent = `${world.combo}×`;
    } else {
      els.hudComboWrap.hidden = true;
    }

    if (world.powerActive) {
      els.powerFill.style.width = `${Math.min(100, (world.powerTimer / POWER_DURATION) * 100)}%`;
      els.powerFill.classList.add('active');
      els.powerText.textContent = `${t(lang, 'powerActive')} ${world.powerTimer.toFixed(1)}s`;
    } else {
      els.powerFill.style.width = `${Math.min(100, (world.powerCharge / POWER_CHARGE_MAX) * 100)}%`;
      els.powerFill.classList.remove('active');
      els.powerText.textContent = t(lang, 'powerLabel');
    }
  }

  function renderEndScreen(world, lang, { newRecord = false } = {}) {
    els.overBadges.innerHTML = '';
    els.overStars.innerHTML = '';

    if (world.phase === 'complete') {
      els.overTitle.textContent = `${t(lang, 'completeTitle')} · ${t(lang, 'levelLabel')} ${world.level}`;
      els.overSub.textContent = world.justUnlocked ? `🔓 ${t(lang, 'unlockedNext')}` : '';
      els.overStars.textContent = '★'.repeat(world.finalStars) + '☆'.repeat(3 - world.finalStars);
      els.overPrimaryBtn.textContent = t(lang, 'nextLevel');
      overAction = 'next';
    } else if (world.phase === 'champion') {
      els.overTitle.textContent = `🏆 ${t(lang, 'champTitle')}`;
      els.overSub.textContent = t(lang, 'champSub');
      els.overStars.textContent = '★★★';
      els.overPrimaryBtn.textContent = t(lang, 'retry');
      overAction = 'retry';
    } else if (world.phase === 'derbyOver') {
      els.overTitle.textContent = t(lang, 'derbyOverTitle');
      els.overSub.textContent = '';
      els.overPrimaryBtn.textContent = t(lang, 'retry');
      overAction = 'retry';
    } else {
      els.overTitle.textContent = t(lang, 'failedTitle');
      els.overSub.textContent = t(lang, 'failedSub');
      els.overPrimaryBtn.textContent = t(lang, 'retry');
      overAction = 'retry';
    }

    if (newRecord) {
      const b = document.createElement('span');
      b.className = 'over-badge gold';
      b.textContent = `🏆 ${t(lang, 'newRecord')}`;
      els.overBadges.appendChild(b);
    }

    const rows = [
      [t(lang, 'statScore'), String(world.score)],
      [t(lang, 'statHits'), String(world.hits)],
      [t(lang, 'statHR'), String(world.homeRuns)],
      [t(lang, 'statMaxDist'), `${world.longestDist}m`],
      [t(lang, 'statCombo'), `${world.maxCombo}×`],
      [t(lang, 'statMisses'), String(world.misses)],
    ];
    els.overStats.innerHTML = rows
      .map(([k, v]) => `<div class="stat-cell"><span>${k}</span><strong>${v}</strong></div>`)
      .join('');
  }

  return {
    setMode,
    applyLang,
    renderLevels,
    showScreen,
    updateHud,
    renderEndScreen,
  };
}
