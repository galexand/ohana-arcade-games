import { el, setHidden, setText } from '../../../shared/engine.js';
import { LEVELS } from '../data/levels.js';
import { SHOPPERS } from '../data/products.js';
import { getLang, localizedStoreName, setLang, t } from '../i18n.js';
import { loadLeaderboard, loadProgress, saveScore, setSelectedShopper } from '../storage.js';

export function createMenusController(callbacks) {
  const titleOverlay = document.getElementById('titleOverlay');
  const titleMain = document.getElementById('titleMain');
  const titleSub = document.getElementById('titleSub');
  const titleTagline = document.getElementById('titleTagline');
  const modeTabs = document.getElementById('modeTabs');
  const sweepInfo = document.getElementById('sweepInfo');
  const shopperLabel = document.getElementById('shopperLabel');
  const shopperGrid = document.getElementById('shopperGrid');
  const levelBlock = document.getElementById('levelBlock');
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

  let gameMode = 'campaign'; // 'campaign' | 'sweep'
  let selectedLevel = 1;
  let lastWinScore = 0;
  let lastWinLevel = 1;
  let lastOverScore = 0;
  let lastOverLevel = 1;

  function renderModeTabs() {
    if (!modeTabs) return;
    modeTabs.textContent = '';
    for (const [m, key] of [['campaign', 'modeCampaign'], ['sweep', 'modeSweep']]) {
      const b = el('button', `mode-tab${gameMode === m ? ' active' : ''}`, t(key));
      b.type = 'button';
      b.addEventListener('click', () => {
        gameMode = m;
        renderTitle();
      });
      modeTabs.appendChild(b);
    }
  }

  function renderShoppers(prog) {
    shopperGrid.textContent = '';
    for (const sh of SHOPPERS) {
      const btn = el('button', `shopper-card${prog.shopper === sh.id ? ' selected' : ''}`);
      btn.type = 'button';
      btn.style.setProperty('--accent', sh.accent);
      btn.append(
        el('span', 'sh-icon', sh.icon),
        el('span', 'sh-name', t(sh.nameKey)),
        el('span', 'sh-desc', t(sh.descKey)),
      );
      btn.addEventListener('click', () => {
        setSelectedShopper(sh.id);
        callbacks.onSelectShopper?.(sh.id);
        renderTitle();
      });
      shopperGrid.appendChild(btn);
    }
  }

  function renderLevels(prog) {
    levelGrid.textContent = '';
    for (const lvl of LEVELS) {
      const stars = Number(prog.bestStars[lvl.level] || 0);
      const isSelected = selectedLevel === lvl.level;
      const btn = el('button', `lvl-card theme-${lvl.theme}${isSelected ? ' selected' : ''}`);
      btn.type = 'button';
      const starStr = '⭐'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars));
      btn.append(
        el('span', 'lvl-num', String(lvl.level)),
        el('span', 'lvl-theme', lvl.theme === 'lidl' ? 'LIDL' : 'KAUF'),
        el('span', 'lvl-stars', starStr),
      );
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
    setText(titleMain, t('gameTitle'));
    setText(titleSub, t('subtitle'));
    setText(titleTagline, t('tagline'));
    setText(shopperLabel, t('chooseShopper'));
    setText(levelLabel, t('chooseLevel'));
    setText(
      btnPlay,
      gameMode === 'sweep'
        ? `⚡ ${t('startSweepBtn')}`
        : `▶ ${t('continueLevel', { n: selectedLevel })}`,
    );
    setText(btnLeaderboard, `🏆 ${t('leaderboard')}`);
    setText(hubLink, `← ${t('backToHub')}`);
    setText(controlsTip, t('controlsLine'));

    renderModeTabs();
    renderShoppers(prog);
    setHidden(levelBlock, gameMode === 'sweep');
    setHidden(sweepInfo, gameMode !== 'sweep');
    if (gameMode === 'sweep' && sweepInfo) {
      setText(
        sweepInfo,
        t('sweepBanner', { wave: prog.bestSweepWave || 0, score: prog.bestSweepScore || 0 }),
      );
    } else {
      renderLevels(prog);
    }
  }

  function renderLeaderboard() {
    setText(lbTitle, `🏆 ${t('leaderboard')}`);
    setText(btnLbClose, t('close'));
    const board = loadLeaderboard();
    lbBody.textContent = '';
    if (board.length === 0) {
      lbBody.appendChild(el('p', 'lb-empty', t('emptyLeaderboard')));
      return;
    }
    const table = el('table', 'lb-table');
    const thead = el('thead');
    const htr = el('tr');
    htr.append(
      el('th', '', t('rank')),
      el('th', '', t('playerName')),
      el('th', '', 'LVL'),
      el('th', 'num', t('score')),
    );
    thead.appendChild(htr);

    const tbody = el('tbody');
    board.forEach((entry, idx) => {
      const tr = el('tr');
      const lvlNum = Number(entry.level || 1);
      const lvlTag = lvlNum >= 50
        ? t('waveShort', { n: lvlNum - 50 })
        : t('levelShort', { n: lvlNum });
      tr.append(
        el('td', '', String(idx + 1)),
        el('td', '', String(entry.name || 'Shopper')),
        el('td', '', lvlTag),
        el('td', 'num', String(entry.score)),
      );
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    lbBody.appendChild(table);
  }

  function makeStatRow(label, value, isTotal = false) {
    const row = el('div', isTotal ? 'stat-row total' : 'stat-row');
    row.append(el('span', '', label), el('strong', '', value));
    return row;
  }

  function showMode(mode, extra = null) {
    setHidden(titleOverlay, mode !== 'title');
    setHidden(pauseModal, mode !== 'paused');
    setHidden(winModal, mode !== 'levelComplete');
    setHidden(overModal, mode !== 'gameOver');

    if (mode === 'title') {
      renderTitle();
    } else if (mode === 'paused') {
      setText(pauseTitle, t('pausedTitle'));
      setText(pauseSub, t('pausedSub'));
      setText(btnResume, `▶ ${t('resume')}`);
      setText(btnRestartPause, `🔄 ${t('restart')}`);
      setText(btnMenuPause, `🏠 ${t('mainMenu')}`);
    } else if (mode === 'levelComplete' && extra) {
      const lvl = LEVELS[extra.level - 1] || LEVELS[0];
      lastWinScore = extra.totalScore;
      lastWinLevel = extra.level;
      setText(winTitle, t('winTitle'));
      setText(
        winSub,
        extra.level >= 10
          ? t('allCompleteMsg')
          : t('winSub', { store: localizedStoreName(lvl), n: extra.level }),
      );
      setText(winStars, '⭐'.repeat(extra.stars) + '☆'.repeat(3 - extra.stars));
      winBreakdown.textContent = '';
      const cleanVal = extra.cleanBonus >= 0 ? `+${extra.cleanBonus}` : String(extra.cleanBonus);
      winBreakdown.append(
        makeStatRow(t('receiptLabel'), `${extra.receiptLei.toFixed(2)} LEI`),
        makeStatRow(t('itemsScoreLabel'), `+${extra.itemsScore}`),
        makeStatRow(t('promoBonusLabel'), `+${extra.promoBonus}`),
        makeStatRow(t('streakBonusLabel'), `+${extra.streakBonus}`),
        makeStatRow(t('cleanBonusLabel'), cleanVal),
        makeStatRow(t('timeBonusLabel'), `+${extra.timeBonus}`),
        makeStatRow(t('totalScoreLabel'), String(extra.totalScore), true),
      );
      setHidden(winSaveForm, false);
      btnWinSave.disabled = false;
      setText(btnWinSave, t('submit'));
      winNameInput.placeholder = t('enterNamePlaceholder');
      setHidden(btnNextLevel, extra.level >= 10);
      setText(btnNextLevel, `${t('nextLevel')} →`);
      setText(btnWinReplay, `🔄 ${t('restart')}`);
      setText(btnWinMenu, `🏠 ${t('mainMenu')}`);
    } else if (mode === 'gameOver' && extra) {
      const lvl = LEVELS[(extra.level || 1) - 1] || LEVELS[0];
      lastOverScore = extra.score;
      lastOverLevel = extra.isSweep ? 50 + (extra.wavesCleared || 0) : (extra.level || 1);
      if (extra.isSweep) {
        setText(overTitle, t('sweepOverTitle'));
        setText(overSub, t('sweepOverSub', { waves: extra.wavesCleared || 0 }));
      } else {
        setText(overTitle, t('gameOverTitle'));
        setText(overSub, t('gameOverSub', { store: localizedStoreName(lvl), n: extra.level }));
      }
      setText(overScore, `${t('score')}: ${extra.score}`);
      btnOverSave.disabled = false;
      setText(btnOverSave, t('submit'));
      overNameInput.placeholder = t('enterNamePlaceholder');
      setText(btnTryAgain, `🔄 ${t('tryAgain')}`);
      setText(btnOverMenu, `🏠 ${t('mainMenu')}`);
    }
  }

  btnLangEn?.addEventListener('click', () => { setLang('en'); renderTitle(); callbacks.onLangChange?.('en'); });
  btnLangRo?.addEventListener('click', () => { setLang('ro'); renderTitle(); callbacks.onLangChange?.('ro'); });
  btnPlay?.addEventListener('click', () => callbacks.onStartGame?.({ gameMode, level: selectedLevel }));
  btnLeaderboard?.addEventListener('click', () => { renderLeaderboard(); setHidden(lbModal, false); });
  btnLbClose?.addEventListener('click', () => { setHidden(lbModal, true); });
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
    setText(btnWinSave, `✓ ${t('saved')}`);
    btnWinSave.disabled = true;
  });
  btnOverSave?.addEventListener('click', () => {
    saveScore(overNameInput.value || 'Coco', lastOverScore, lastOverLevel);
    setText(btnOverSave, `✓ ${t('saved')}`);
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
      setHidden(lbModal, true);
    },
  };
}
