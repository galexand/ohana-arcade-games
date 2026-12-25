import { t } from '../i18n.js';

export function bindMenus({
  onStart,
  onResume,
  onRestart,
  onBackMenu,
  onToggleLang,
  onToggleMute,
  onPause,
}) {
  const els = {
    hud: document.getElementById('hud'),
    hudScore: document.getElementById('hudScore'),
    hudTimeLabel: document.getElementById('hudTimeLabel'),
    hudTimeVal: document.getElementById('hudTimeVal'),
    hudComboWrap: document.getElementById('hudComboWrap'),
    hudCombo: document.getElementById('hudCombo'),
    hudStatusPill: document.getElementById('hudStatusPill'),
    feverFill: document.getElementById('feverFill'),
    pauseBtn: document.getElementById('pauseBtn'),
    muteBtn: document.getElementById('muteBtn'),
    langBtnHud: document.getElementById('langBtnHud'),
    titleOverlay: document.getElementById('titleOverlay'),
    pauseOverlay: document.getElementById('pauseOverlay'),
    overOverlay: document.getElementById('overOverlay'),
    bestBadge: document.getElementById('bestBadge'),
    endlessBadge: document.getElementById('endlessBadge'),
    modeClassicBtn: document.getElementById('modeClassicBtn'),
    modeSurvivalBtn: document.getElementById('modeSurvivalBtn'),
    playBtn: document.getElementById('playBtn'),
    langBtnTitle: document.getElementById('langBtnTitle'),
    resumeBtn: document.getElementById('resumeBtn'),
    restartPauseBtn: document.getElementById('restartPauseBtn'),
    menuPauseBtn: document.getElementById('menuPauseBtn'),
    playAgainBtn: document.getElementById('playAgainBtn'),
    menuOverBtn: document.getElementById('menuOverBtn'),
    overTitle: document.getElementById('overTitle'),
    overBadges: document.getElementById('overBadges'),
    overStats: document.getElementById('overStats'),
  };

  let selectedMode = 'classic';

  function setMode(mode) {
    selectedMode = mode === 'survival' ? 'survival' : 'classic';
    els.modeClassicBtn?.classList.toggle('active', selectedMode === 'classic');
    els.modeSurvivalBtn?.classList.toggle('active', selectedMode === 'survival');
  }

  els.modeClassicBtn?.addEventListener('click', () => setMode('classic'));
  els.modeSurvivalBtn?.addEventListener('click', () => setMode('survival'));
  els.playBtn?.addEventListener('click', () => onStart(selectedMode));
  els.playAgainBtn?.addEventListener('click', () => onRestart());
  els.resumeBtn?.addEventListener('click', () => onResume());
  els.restartPauseBtn?.addEventListener('click', () => onRestart());
  els.menuPauseBtn?.addEventListener('click', () => onBackMenu());
  els.menuOverBtn?.addEventListener('click', () => onBackMenu());
  els.pauseBtn?.addEventListener('click', () => onPause());
  els.muteBtn?.addEventListener('click', () => onToggleMute());
  els.langBtnHud?.addEventListener('click', () => onToggleLang());
  els.langBtnTitle?.addEventListener('click', () => onToggleLang());

  function applyLang(lang, bestScore, endlessBest, muted) {
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.getAttribute('data-i18n');
      if (key) node.textContent = t(lang, key);
    });
    if (els.bestBadge) {
      els.bestBadge.textContent = `${t(lang, 'bestLabel')}: ${bestScore}`;
    }
    if (els.endlessBadge) {
      els.endlessBadge.textContent = `${t(lang, 'endlessBestLabel')}: ${endlessBest}`;
    }
    if (els.muteBtn) {
      els.muteBtn.textContent = muted ? '🔇' : '🔊';
      els.muteBtn.title = t(lang, muted ? 'soundOff' : 'soundOn');
    }
    if (els.langBtnHud) els.langBtnHud.textContent = t(lang, 'langBtn');
    if (els.langBtnTitle) els.langBtnTitle.textContent = t(lang, 'langBtn');
  }

  function showScreen(screen) {
    els.titleOverlay.hidden = screen !== 'title';
    els.pauseOverlay.hidden = screen !== 'paused';
    els.overOverlay.hidden = screen !== 'over';
    els.hud.hidden = screen === 'title';
  }

  function updateHud(world, lang) {
    if (!world) return;
    els.hudScore.textContent = String(world.score);

    if (world.mode === 'classic') {
      els.hudTimeLabel.textContent = t(lang, 'time');
      els.hudTimeVal.textContent = `${Math.ceil(world.timeLeft)}s`;
      els.hudTimeVal.classList.toggle('urgent', world.timeLeft <= 10 && world.freezeTimer <= 0);
    } else {
      els.hudTimeLabel.textContent = t(lang, 'waveLabel', { n: world.wave });
      const hearts = '♥'.repeat(world.hearts) + '♡'.repeat(Math.max(0, world.maxHearts - world.hearts));
      els.hudTimeVal.textContent = hearts;
      els.hudTimeVal.classList.toggle('urgent', world.hearts <= 1);
    }

    if (world.combo >= 2) {
      els.hudComboWrap.hidden = false;
      els.hudCombo.textContent = `${world.combo}×`;
    } else {
      els.hudComboWrap.hidden = true;
    }

    if (world.feverActive) {
      els.hudStatusPill.hidden = false;
      els.hudStatusPill.textContent = `${t(lang, 'fever')} ${world.feverTimer.toFixed(1)}s`;
      els.hudStatusPill.className = 'status-pill fever';
      els.feverFill.style.width = `${Math.min(100, (world.feverTimer / 6.0) * 100)}%`;
      els.feverFill.classList.add('active');
    } else if (world.freezeTimer > 0) {
      els.hudStatusPill.hidden = false;
      els.hudStatusPill.textContent = `❄ ${t(lang, 'frozen')} ${world.freezeTimer.toFixed(1)}s`;
      els.hudStatusPill.className = 'status-pill freeze';
      els.feverFill.style.width = `${Math.min(100, (world.feverCharge / 10) * 100)}%`;
      els.feverFill.classList.remove('active');
    } else {
      els.hudStatusPill.hidden = true;
      els.feverFill.style.width = `${Math.min(100, (world.feverCharge / 10) * 100)}%`;
      els.feverFill.classList.remove('active');
    }
  }

  function renderGameOver(world, lang) {
    els.overTitle.textContent = world.mode === 'classic'
      ? t(lang, 'gameOverClassic')
      : t(lang, 'gameOverSurvival');

    els.overBadges.innerHTML = '';
    if (world.newRecord) {
      const b = document.createElement('span');
      b.className = 'over-badge gold';
      b.textContent = `🏆 ${t(lang, 'newRecord')}`;
      els.overBadges.appendChild(b);
    }
    if (world.ohanaBonusAwarded) {
      const b = document.createElement('span');
      b.className = 'over-badge teal';
      b.textContent = `🌺 ${t(lang, 'ohanaBonus')}`;
      els.overBadges.appendChild(b);
    }

    const accuracy = world.taps > 0
      ? `${Math.round(((world.taps - world.missedTaps - world.friendsHit) / world.taps) * 100)}%`
      : '—';

    const rows = [
      [t(lang, 'statScore'), String(world.score)],
      [t(lang, 'statBonked'), String(world.bonked)],
      [t(lang, 'statMaxCombo'), `${world.maxCombo}×`],
      [t(lang, 'statFriends'), String(world.friendsHit)],
      [t(lang, 'statAccuracy'), accuracy],
      world.mode === 'classic'
        ? [t(lang, 'statOhana'), world.ohanaBonusAwarded ? t(lang, 'statYes') : t(lang, 'statNo')]
        : [t(lang, 'statWave'), String(world.wave)],
    ];

    els.overStats.innerHTML = rows
      .map(([k, v]) => `<div class="stat-cell"><span>${k}</span><strong>${v}</strong></div>`)
      .join('');
  }

  return {
    getSelectedMode: () => selectedMode,
    setMode,
    applyLang,
    showScreen,
    updateHud,
    renderGameOver,
  };
}
