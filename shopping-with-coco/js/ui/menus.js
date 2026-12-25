import { LEVELS } from '../data/levels.js';
import { SHOPPERS } from '../data/products.js';
import { getLang, localizedStoreName, setLang, t } from '../i18n.js';
import { loadLeaderboard, loadProgress, saveScore, setSelectedShopper } from '../storage.js';

export function createMenusController(callbacks) {
  const titleOverlay = document.getElementById('titleOverlay');
  const titleMain = document.getElementById('titleMain');
  const titleSub = document.getElementById('titleSub');
  const titleTagline = document.getElementById('titleTagline');
  const shopperLabel = document.getElementById('shopperLabel');
  const shopperGrid = document.getElementById('shopperGrid');
  const levelLabel = document.getElementById('levelLabel');
  const levelGrid = document.getElementById('levelGrid');
  const btnPlay = document.getElementById('btnPlay');
  const btnLeaderboard = document.getElementById('btnLeaderboard');
  const btnLangEn = document.getElementById('btnLangEn');
  const btnLangRo = document.getElementById('btnLangRo');
  const hubLink = document.getElementById('hubLink');
  const controlsTip = document.getElementById('controlsTip');

  const pauseModal = document.getElementById('pauseModal');
  const pauseTitle = document.getElementById('pauseTitle');
  const pauseSub = document.getElementById('pauseSub');
  const btnResume = document.getElementById('btnResume');
  const btnRestartPause = document.getElementById('btnRestartPause');
  const btnMenuPause = document.getElementById('btnMenuPause');

  const winModal = document.getElementById('winModal');
  const winTitle = document.getElementById('winTitle');
  const winSub = document.getElementById('winSub');
  const winStars = document.getElementById('winStars');
  const winBreakdown = document.getElementById('winBreakdown');
  const winSaveForm = document.getElementById('winSaveForm');
  const winNameInput = document.getElementById('winNameInput');
  const btnWinSave = document.getElementById('btnWinSave');
  const btnNextLevel = document.getElementById('btnNextLevel');
  const btnWinReplay = document.getElementById('btnWinReplay');
  const btnWinMenu = document.getElementById('btnWinMenu');

  const overModal = document.getElementById('overModal');
  const overTitle = document.getElementById('overTitle');
  const overSub = document.getElementById('overSub');
  const overScore = document.getElementById('overScore');
  const overNameInput = document.getElementById('overNameInput');
  const btnOverSave = document.getElementById('btnOverSave');
  const btnTryAgain = document.getElementById('btnTryAgain');
  const btnOverMenu = document.getElementById('btnOverMenu');

  const lbModal = document.getElementById('lbModal');
  const lbTitle = document.getElementById('lbTitle');
  const lbBody = document.getElementById('lbBody');
  const btnLbClose = document.getElementById('btnLbClose');

  let selectedLevel = 1;
  let lastWinScore = 0;
  let lastWinLevel = 1;
  let lastOverScore = 0;
  let lastOverLevel = 1;

  function renderShoppers(prog) {
    shopperGrid.innerHTML = '';
    for (const sh of SHOPPERS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `shopper-card${prog.shopper === sh.id ? ' selected' : ''}`;
      btn.style.setProperty('--accent', sh.accent);
      btn.innerHTML = `
        <span class="sh-icon">${sh.icon}</span>
        <span class="sh-name">${t(sh.nameKey)}</span>
        <span class="sh-desc">${t(sh.descKey)}</span>
      `;
      btn.addEventListener('click', () => {
        setSelectedShopper(sh.id);
        callbacks.onSelectShopper?.(sh.id);
        renderTitle();
      });
      shopperGrid.appendChild(btn);
    }
  }

  function renderLevels(prog) {
    levelGrid.innerHTML = '';
    for (const lvl of LEVELS) {
      const stars = Number(prog.bestStars[lvl.level] || 0);
      const isSelected = selectedLevel === lvl.level;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lvl-card theme-${lvl.theme}${isSelected ? ' selected' : ''}`;
      const starStr = '⭐'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars));
      btn.innerHTML = `
        <span class="lvl-num">${lvl.level}</span>
        <span class="lvl-theme">${lvl.theme === 'lidl' ? 'LIDL' : 'KAUF'}</span>
        <span class="lvl-stars">${starStr}</span>
      `;
      btn.addEventListener('click', () => {
        selectedLevel = lvl.level;
        renderTitle();
      });
      levelGrid.appendChild(btn);
    }
  }

  function renderTitle() {
    const prog = loadProgress();
    const lang = getLang();
    btnLangEn.classList.toggle('active', lang === 'en');
    btnLangRo.classList.toggle('active', lang === 'ro');
    titleMain.textContent = t('gameTitle');
    titleSub.textContent = t('subtitle');
    titleTagline.textContent = t('tagline');
    shopperLabel.textContent = t('chooseShopper');
    levelLabel.textContent = t('chooseLevel');
    btnPlay.textContent = `▶ ${t('continueLevel', { n: selectedLevel })}`;
    btnLeaderboard.textContent = `🏆 ${t('leaderboard')}`;
    hubLink.textContent = `← ${t('backToHub')}`;
    controlsTip.textContent = t('controlsLine');
    renderShoppers(prog);
    renderLevels(prog);
  }

  function renderLeaderboard() {
    lbTitle.textContent = `🏆 ${t('leaderboard')}`;
    btnLbClose.textContent = t('close');
    const board = loadLeaderboard();
    if (board.length === 0) {
      lbBody.innerHTML = `<p class="lb-empty">${t('emptyLeaderboard')}</p>`;
      return;
    }
    const rows = board.map((e, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${String(e.name).replace(/[<>&]/g, '')}</td>
        <td>${t('levelShort', { n: e.level || 1 })}</td>
        <td class="num">${e.score}</td>
      </tr>
    `).join('');
    lbBody.innerHTML = `
      <table class="lb-table">
        <thead>
          <tr><th>${t('rank')}</th><th>${t('playerName')}</th><th>LVL</th><th class="num">${t('score')}</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  function showMode(mode, extra = null) {
    titleOverlay.hidden = mode !== 'title';
    pauseModal.hidden = mode !== 'paused';
    winModal.hidden = mode !== 'levelComplete';
    overModal.hidden = mode !== 'gameOver';

    if (mode === 'title') {
      renderTitle();
    } else if (mode === 'paused') {
      pauseTitle.textContent = t('pausedTitle');
      pauseSub.textContent = t('pausedSub');
      btnResume.textContent = `▶ ${t('resume')}`;
      btnRestartPause.textContent = `🔄 ${t('restart')}`;
      btnMenuPause.textContent = `🏠 ${t('mainMenu')}`;
    } else if (mode === 'levelComplete' && extra) {
      const lvl = LEVELS[extra.level - 1] || LEVELS[0];
      lastWinScore = extra.totalScore;
      lastWinLevel = extra.level;
      winTitle.textContent = t('winTitle');
      winSub.textContent = extra.level >= 10
        ? t('allCompleteMsg')
        : t('winSub', { store: localizedStoreName(lvl), n: extra.level });
      winStars.textContent = '⭐'.repeat(extra.stars) + '☆'.repeat(3 - extra.stars);
      winBreakdown.innerHTML = `
        <div class="stat-row"><span>${t('receiptLabel')}</span><strong>${extra.receiptLei.toFixed(2)} LEI</strong></div>
        <div class="stat-row"><span>${t('itemsScoreLabel')}</span><strong>+${extra.itemsScore}</strong></div>
        <div class="stat-row"><span>${t('promoBonusLabel')}</span><strong>+${extra.promoBonus}</strong></div>
        <div class="stat-row"><span>${t('streakBonusLabel')}</span><strong>+${extra.streakBonus}</strong></div>
        <div class="stat-row"><span>${t('timeBonusLabel')}</span><strong>+${extra.timeBonus}</strong></div>
        <div class="stat-row total"><span>${t('totalScoreLabel')}</span><strong>${extra.totalScore}</strong></div>
      `;
      winSaveForm.hidden = false;
      btnWinSave.disabled = false;
      btnWinSave.textContent = t('submit');
      winNameInput.placeholder = t('enterNamePlaceholder');
      btnNextLevel.hidden = extra.level >= 10;
      btnNextLevel.textContent = `${t('nextLevel')} →`;
      btnWinReplay.textContent = `🔄 ${t('restart')}`;
      btnWinMenu.textContent = `🏠 ${t('mainMenu')}`;
    } else if (mode === 'gameOver' && extra) {
      const lvl = LEVELS[extra.level - 1] || LEVELS[0];
      lastOverScore = extra.score;
      lastOverLevel = extra.level;
      overTitle.textContent = t('gameOverTitle');
      overSub.textContent = t('gameOverSub', { store: localizedStoreName(lvl), n: extra.level });
      overScore.textContent = `${t('score')}: ${extra.score}`;
      btnOverSave.disabled = false;
      btnOverSave.textContent = t('submit');
      overNameInput.placeholder = t('enterNamePlaceholder');
      btnTryAgain.textContent = `🔄 ${t('tryAgain')}`;
      btnOverMenu.textContent = `🏠 ${t('mainMenu')}`;
    }
  }

  // Events
  btnLangEn?.addEventListener('click', () => { setLang('en'); renderTitle(); callbacks.onLangChange?.('en'); });
  btnLangRo?.addEventListener('click', () => { setLang('ro'); renderTitle(); callbacks.onLangChange?.('ro'); });
  btnPlay?.addEventListener('click', () => callbacks.onStartLevel?.(selectedLevel));
  btnLeaderboard?.addEventListener('click', () => { renderLeaderboard(); lbModal.hidden = false; });
  btnLbClose?.addEventListener('click', () => { lbModal.hidden = true; });
  btnResume?.addEventListener('click', () => callbacks.onResume?.());
  btnRestartPause?.addEventListener('click', () => callbacks.onRestart?.());
  btnMenuPause?.addEventListener('click', () => callbacks.onMainMenu?.());
  btnNextLevel?.addEventListener('click', () => {
    selectedLevel = Math.min(10, lastWinLevel + 1);
    callbacks.onNextLevel?.(selectedLevel);
  });
  btnWinReplay?.addEventListener('click', () => callbacks.onRestart?.());
  btnWinMenu?.addEventListener('click', () => callbacks.onMainMenu?.());
  btnTryAgain?.addEventListener('click', () => callbacks.onRestart?.());
  btnOverMenu?.addEventListener('click', () => callbacks.onMainMenu?.());

  btnWinSave?.addEventListener('click', () => {
    saveScore(winNameInput.value || 'Coco', lastWinScore, lastWinLevel);
    btnWinSave.textContent = `✓ ${t('saved')}`;
    btnWinSave.disabled = true;
  });
  btnOverSave?.addEventListener('click', () => {
    saveScore(overNameInput.value || 'Coco', lastOverScore, lastOverLevel);
    btnOverSave.textContent = `✓ ${t('saved')}`;
    btnOverSave.disabled = true;
  });

  renderTitle();

  return {
    showMode,
    renderTitle,
    setSelectedLevel(n) {
      selectedLevel = Math.max(1, Math.min(10, Math.round(n)));
      renderTitle();
    },
    isLeaderboardOpen() {
      return lbModal && !lbModal.hidden;
    },
    closeLeaderboard() {
      if (lbModal) lbModal.hidden = true;
    },
  };
}
