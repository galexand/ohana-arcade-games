import { getLevelConfig, LEVEL_COUNT } from '../data/levels.js';
import { getLang, setLang, t } from '../i18n.js';
import { getMeta, getStars, getUnlocked, loadLeaderboard, saveScore } from '../storage.js';

export function createMenusController(callbacks) {
  const titleOverlay = document.getElementById('titleOverlay');
  const titleMain = document.getElementById('titleMain');
  const titleSub = document.getElementById('titleSub');
  const hubLink = document.getElementById('hubLink');
  const btnLangEn = document.getElementById('btnLangEn');
  const btnLangRo = document.getElementById('btnLangRo');
  const btnModeCamp = document.getElementById('btnModeCamp');
  const btnModeEnd = document.getElementById('btnModeEnd');
  const levelBlock = document.getElementById('levelBlock');
  const levelLabel = document.getElementById('levelLabel');
  const levelGrid = document.getElementById('levelGrid');
  const endlessBlock = document.getElementById('endlessBlock');
  const endlessBestText = document.getElementById('endlessBestText');
  const btnStartEnd = document.getElementById('btnStartEnd');
  const btnLb = document.getElementById('btnLb');

  const pauseModal = document.getElementById('pauseModal');
  const pauseTitle = document.getElementById('pauseTitle');
  const pauseSub = document.getElementById('pauseSub');
  const btnResume = document.getElementById('btnResume');
  const btnPauseRetry = document.getElementById('btnPauseRetry');
  const btnPauseMenu = document.getElementById('btnPauseMenu');

  const resModal = document.getElementById('resModal');
  const resStars = document.getElementById('resStars');
  const resTitle = document.getElementById('resTitle');
  const resSub = document.getElementById('resSub');
  const resScore = document.getElementById('resScore');
  const resSaveRow = document.getElementById('resSaveRow');
  const resNameInput = document.getElementById('resNameInput');
  const btnResSave = document.getElementById('btnResSave');
  const btnNextLvl = document.getElementById('btnNextLvl');
  const btnResRetry = document.getElementById('btnResRetry');
  const btnResMenu = document.getElementById('btnResMenu');

  const lbModal = document.getElementById('lbModal');
  const lbTitle = document.getElementById('lbTitle');
  const lbBody = document.getElementById('lbBody');
  const btnLbClose = document.getElementById('btnLbClose');

  let viewMode = 'campaign';
  let lastSaveScore = 0;

  function render() {
    const lang = getLang();
    btnLangEn.classList.toggle('active', lang === 'en');
    btnLangRo.classList.toggle('active', lang === 'ro');
    titleMain.innerHTML = `<span class="title-emoji">⚽</span> ${t('gameTitle')}`;
    titleSub.textContent = t('subtitle');
    hubLink.textContent = `← ${t('backToHub')}`;
    btnModeCamp.textContent = t('modeCampaign');
    btnModeEnd.textContent = t('modeEndless');
    btnModeCamp.classList.toggle('active', viewMode === 'campaign');
    btnModeEnd.classList.toggle('active', viewMode === 'endless');
    levelBlock.hidden = viewMode !== 'campaign';
    endlessBlock.hidden = viewMode !== 'endless';
    btnLb.textContent = `🏆 ${t('leaderboard')}`;

    levelLabel.textContent = t('pickStadium');
    const unl = getUnlocked();
    levelGrid.innerHTML = '';
    for (let n = 1; n <= LEVEL_COUNT; n++) {
      const cfg = getLevelConfig(n);
      const open = n <= unl;
      const stars = getStars(n - 1);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `lvl-card theme-${cfg.theme}${open ? '' : ' locked'}`;
      b.innerHTML = `
        <span class="lc-num">${n}</span>
        <span class="lc-theme">${t(`theme_${cfg.theme}`)}</span>
        <span class="lc-stars">${open ? ('⭐'.repeat(stars) + '☆'.repeat(3 - stars)) : '🔒'}</span>
      `;
      b.addEventListener('click', () => {
        if (open) callbacks.onStartLevel?.(n);
        else callbacks.onLocked?.();
      });
      levelGrid.appendChild(b);
    }

    endlessBestText.textContent = `${t('endlessBestLabel')}: ${getMeta().endlessBest}`;
    btnStartEnd.textContent = `🔥 ${t('startEndless')}`;
  }

  function openLb() {
    lbTitle.textContent = `🏆 ${t('leaderboard')}`;
    btnLbClose.textContent = t('close');
    const board = loadLeaderboard();
    if (!board.length) {
      lbBody.innerHTML = `<p class="lb-empty">${t('emptyLb')}</p>`;
    } else {
      lbBody.innerHTML = `<table class="lb-table">${board.map((e, i) => `
        <tr><td>${i + 1}</td><td>${String(e.name).replace(/[<>&]/g, '')}</td><td class="num">${e.score}</td></tr>
      `).join('')}</table>`;
    }
    lbModal.hidden = false;
  }

  function showTitle(v) { titleOverlay.hidden = !v; if (v) render(); }
  function showPause(v) {
    pauseModal.hidden = !v;
    if (v) {
      pauseTitle.textContent = t('pausedTitle');
      pauseSub.textContent = t('pausedSub');
      btnResume.textContent = `▶ ${t('resume')}`;
      btnPauseRetry.textContent = `🔄 ${t('restart')}`;
      btnPauseMenu.textContent = `🏠 ${t('mainMenu')}`;
    }
  }
  function showResult(info) {
    resModal.hidden = !info;
    if (!info) return;
    lastSaveScore = info.score;
    const allowSave = info.type === 'champion' || info.type === 'endlessOver';
    resSaveRow.hidden = !allowSave;
    btnResSave.disabled = false;
    btnResSave.textContent = t('saveScore');
    resNameInput.placeholder = t('namePlaceholder');

    if (info.type === 'complete') {
      resStars.textContent = '⭐'.repeat(info.stars) + '☆'.repeat(3 - info.stars);
      resTitle.textContent = t('levelClearTitle');
      resSub.textContent = t('levelLabel', { n: info.levelNum });
      btnNextLvl.hidden = false;
      btnNextLvl.textContent = t('nextLevel');
    } else if (info.type === 'champion') {
      resStars.textContent = '🏆';
      resTitle.textContent = t('champTitle');
      resSub.textContent = t('champSub');
      btnNextLvl.hidden = true;
    } else if (info.type === 'endlessOver') {
      resStars.textContent = '🔥';
      resTitle.textContent = t('endlessOverTitle');
      resSub.textContent = `${t('goalsLabel')}: ${info.goals}`;
      btnNextLvl.hidden = true;
    } else {
      resStars.textContent = '😅';
      resTitle.textContent = t('failedTitle');
      resSub.textContent = t('failedSub');
      btnNextLvl.hidden = true;
    }
    resScore.textContent = `${t('scoreLabel')}: ${info.score}`;
    btnResRetry.textContent = `🔄 ${t('restart')}`;
    btnResMenu.textContent = `🏠 ${t('mainMenu')}`;
  }

  btnLangEn?.addEventListener('click', () => { setLang('en'); render(); callbacks.onLangChange?.(); });
  btnLangRo?.addEventListener('click', () => { setLang('ro'); render(); callbacks.onLangChange?.(); });
  btnModeCamp?.addEventListener('click', () => { viewMode = 'campaign'; render(); });
  btnModeEnd?.addEventListener('click', () => { viewMode = 'endless'; render(); });
  btnStartEnd?.addEventListener('click', () => callbacks.onStartEndless?.());
  btnLb?.addEventListener('click', openLb);
  btnLbClose?.addEventListener('click', () => { lbModal.hidden = true; });
  btnResume?.addEventListener('click', () => callbacks.onResume?.());
  btnPauseRetry?.addEventListener('click', () => callbacks.onRetry?.());
  btnPauseMenu?.addEventListener('click', () => callbacks.onMainMenu?.());
  btnNextLvl?.addEventListener('click', () => callbacks.onNextLevel?.());
  btnResRetry?.addEventListener('click', () => callbacks.onRetry?.());
  btnResMenu?.addEventListener('click', () => callbacks.onMainMenu?.());
  btnResSave?.addEventListener('click', () => {
    saveScore(resNameInput.value || 'Lilo', lastSaveScore);
    btnResSave.textContent = `✓ ${t('saved')}`;
    btnResSave.disabled = true;
  });

  render();
  return { showTitle, showPause, showResult, render };
}
