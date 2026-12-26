import { getHero, getLevelConfig, HEROES, LEVEL_COUNT } from '../data/levels.js';
import { getLang, setLang, t } from '../i18n.js';
import { getMeta, getStars, getUnlocked, loadLeaderboard, saveScore, setHeroPref } from '../storage.js';
import { drawTrophyCeremony } from '../render/stadium.js';

export function createMenusController(callbacks) {
  const titleOverlay = document.getElementById('titleOverlay');
  const titleMain = document.getElementById('titleMain');
  const titleSub = document.getElementById('titleSub');
  const hubLink = document.getElementById('hubLink');
  const btnLangEn = document.getElementById('btnLangEn');
  const btnLangRo = document.getElementById('btnLangRo');
  const heroLabel = document.getElementById('heroLabel');
  const heroGrid = document.getElementById('heroGrid');
  const heroPerkText = document.getElementById('heroPerkText');

  const btnModeCamp = document.getElementById('btnModeCamp');
  const btnModeCup = document.getElementById('btnModeCup');
  const btnMode2p = document.getElementById('btnMode2p');
  const btnModeEnd = document.getElementById('btnModeEnd');
  const levelBlock = document.getElementById('levelBlock');
  const levelLabel = document.getElementById('levelLabel');
  const levelGrid = document.getElementById('levelGrid');
  const cupBlock = document.getElementById('cupBlock');
  const cupDescText = document.getElementById('cupDescText');
  const cupsWonText = document.getElementById('cupsWonText');
  const btnStartCup = document.getElementById('btnStartCup');
  const duelBlock = document.getElementById('duelBlock');
  const duelDescText = document.getElementById('duelDescText');
  const btnStart2p = document.getElementById('btnStart2p');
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
  const resCanvas = document.getElementById('resCanvas');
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
  let selectedHeroId = getMeta().heroId || 'stitch';
  let trophyRaf = 0;

  function stopTrophyAnim() {
    if (trophyRaf) {
      cancelAnimationFrame(trophyRaf);
      trophyRaf = 0;
    }
  }

  function render() {
    const lang = getLang();
    btnLangEn.classList.toggle('active', lang === 'en');
    btnLangRo.classList.toggle('active', lang === 'ro');
    titleMain.innerHTML = `<span class="title-emoji">⚽</span> ${t('gameTitle')}`;
    titleSub.textContent = t('subtitle');
    hubLink.textContent = `← ${t('backToHub')}`;

    if (heroLabel) heroLabel.textContent = t('pickHero');
    if (heroGrid) {
      heroGrid.innerHTML = '';
      for (const h of HEROES) {
        const hb = document.createElement('button');
        hb.type = 'button';
        hb.className = `hero-chip${h.id === selectedHeroId ? ' active' : ''}`;
        hb.style.borderColor = h.id === selectedHeroId ? h.accent : '';
        const badge = document.createElement('span');
        badge.className = 'hc-num';
        badge.style.background = h.color;
        badge.textContent = `#${h.num}`;
        const nm = document.createElement('strong');
        nm.textContent = t(`hero_${h.id}`);
        hb.append(badge, nm);
        hb.addEventListener('click', () => {
          selectedHeroId = h.id;
          setHeroPref(h.id);
          callbacks.onPickHero?.(h.id);
          render();
        });
        heroGrid.appendChild(hb);
      }
    }
    if (heroPerkText) heroPerkText.textContent = `✨ ${t(`perk_${selectedHeroId}`)}`;

    btnModeCamp.textContent = t('modeCampaign');
    if (btnModeCup) btnModeCup.textContent = t('modeCup');
    if (btnMode2p) btnMode2p.textContent = t('mode2p');
    btnModeEnd.textContent = t('modeEndless');

    btnModeCamp.classList.toggle('active', viewMode === 'campaign');
    btnModeCup?.classList.toggle('active', viewMode === 'cup');
    btnMode2p?.classList.toggle('active', viewMode === '2p');
    btnModeEnd.classList.toggle('active', viewMode === 'endless');

    levelBlock.hidden = viewMode !== 'campaign';
    if (cupBlock) cupBlock.hidden = viewMode !== 'cup';
    if (duelBlock) duelBlock.hidden = viewMode !== '2p';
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
        if (open) callbacks.onStartLevel?.(n, selectedHeroId);
        else callbacks.onLocked?.();
      });
      levelGrid.appendChild(b);
    }

    const meta = getMeta();
    if (cupDescText) cupDescText.textContent = t('cupDesc');
    if (cupsWonText) cupsWonText.textContent = `🥇 ${t('cupsWonLabel')}: ${meta.cupsWon || 0}`;
    if (btnStartCup) btnStartCup.textContent = `🥇 ${t('startCup')}`;
    if (duelDescText) duelDescText.textContent = t('duelDesc');
    if (btnStart2p) btnStart2p.textContent = `👥 ${t('start2p')}`;
    endlessBestText.textContent = `${t('endlessBestLabel')}: ${meta.endlessBest}`;
    btnStartEnd.textContent = `🔥 ${t('startEndless')}`;
  }

  function openLb() {
    lbTitle.textContent = `🏆 ${t('leaderboard')}`;
    btnLbClose.textContent = t('close');
    const board = loadLeaderboard();
    lbBody.textContent = '';
    if (!board.length) {
      const p = document.createElement('p');
      p.className = 'lb-empty';
      p.textContent = t('emptyLb');
      lbBody.appendChild(p);
    } else {
      const tbl = document.createElement('table');
      tbl.className = 'lb-table';
      board.forEach((e, i) => {
        const trEl = document.createElement('tr');
        const tdRank = document.createElement('td');
        tdRank.textContent = String(i + 1);
        const tdName = document.createElement('td');
        tdName.textContent = String(e.name || 'Lilo');
        const tdScore = document.createElement('td');
        tdScore.className = 'num';
        tdScore.textContent = String(e.score);
        trEl.append(tdRank, tdName, tdScore);
        tbl.appendChild(trEl);
      });
      lbBody.appendChild(tbl);
    }
    lbModal.hidden = false;
  }

  function closeLb() {
    if (!lbModal.hidden) {
      lbModal.hidden = true;
      return true;
    }
    return false;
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
    stopTrophyAnim();
    resModal.hidden = !info;
    if (!info) return;
    lastSaveScore = info.score || 0;
    const allowSave = info.type !== 'complete' && info.type !== 'cupAdvance' && info.type !== 'duelOver' && lastSaveScore > 0;
    resSaveRow.hidden = !allowSave;
    btnResSave.disabled = false;
    btnResSave.textContent = t('saveScore');
    resNameInput.placeholder = t('namePlaceholder');

    const showTrophy = info.type === 'champion' || info.type === 'cupChampion';
    if (resCanvas) resCanvas.hidden = !showTrophy;
    resStars.hidden = showTrophy;
    if (showTrophy && resCanvas) {
      const hc = getHero(selectedHeroId).color;
      const anim = (ts) => {
        if (resModal.hidden) return;
        drawTrophyCeremony(resCanvas, hc, ts);
        trophyRaf = requestAnimationFrame(anim);
      };
      trophyRaf = requestAnimationFrame(anim);
    }

    if (info.type === 'complete') {
      resStars.textContent = '⭐'.repeat(info.stars) + '☆'.repeat(3 - info.stars);
      resTitle.textContent = t('levelClearTitle');
      resSub.textContent = t('levelLabel', { n: info.levelNum });
      btnNextLvl.hidden = false;
      btnNextLvl.textContent = t('nextLevel');
    } else if (info.type === 'cupAdvance') {
      resStars.textContent = '⚽🥇';
      resTitle.textContent = t('cupAdvanceTitle');
      resSub.textContent = `${info.goalsA} - ${info.goalsB}`;
      btnNextLvl.hidden = false;
      btnNextLvl.textContent = t('nextRound');
    } else if (info.type === 'cupChampion') {
      resTitle.textContent = t('cupChampTitle');
      resSub.textContent = `${t('cupChampSub')} (${info.goalsA} - ${info.goalsB})`;
      btnNextLvl.hidden = true;
    } else if (info.type === 'duelOver') {
      resStars.textContent = '🏆';
      resTitle.textContent = t('duelWinTitle', { n: info.winner });
      resSub.textContent = `${info.goalsA} - ${info.goalsB}`;
      btnNextLvl.hidden = true;
    } else if (info.type === 'champion') {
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
      resTitle.textContent = info.cupEliminated ? t('cupElimTitle') : t('failedTitle');
      resSub.textContent = info.cupEliminated ? `${info.goalsA} - ${info.goalsB}` : t('failedSub');
      btnNextLvl.hidden = true;
    }
    resScore.textContent = info.type === 'duelOver' ? `⚽ ${info.goalsA} : ${info.goalsB}` : `${t('scoreLabel')}: ${lastSaveScore}`;
    btnResRetry.textContent = `🔄 ${t('restart')}`;
    btnResMenu.textContent = `🏠 ${t('mainMenu')}`;
  }

  btnLangEn?.addEventListener('click', () => { setLang('en'); render(); callbacks.onLangChange?.(); });
  btnLangRo?.addEventListener('click', () => { setLang('ro'); render(); callbacks.onLangChange?.(); });
  btnModeCamp?.addEventListener('click', () => { viewMode = 'campaign'; render(); });
  btnModeCup?.addEventListener('click', () => { viewMode = 'cup'; render(); });
  btnMode2p?.addEventListener('click', () => { viewMode = '2p'; render(); });
  btnModeEnd?.addEventListener('click', () => { viewMode = 'endless'; render(); });
  btnStartCup?.addEventListener('click', () => callbacks.onStartCup?.(selectedHeroId));
  btnStart2p?.addEventListener('click', () => callbacks.onStart2p?.(selectedHeroId));
  btnStartEnd?.addEventListener('click', () => callbacks.onStartEndless?.(selectedHeroId));
  btnLb?.addEventListener('click', openLb);
  btnLbClose?.addEventListener('click', closeLb);
  btnResume?.addEventListener('click', () => callbacks.onResume?.());
  btnPauseRetry?.addEventListener('click', () => callbacks.onRetry?.());
  btnPauseMenu?.addEventListener('click', () => callbacks.onMainMenu?.());
  btnNextLvl?.addEventListener('click', () => { stopTrophyAnim(); callbacks.onNextLevel?.(); });
  btnResRetry?.addEventListener('click', () => { stopTrophyAnim(); callbacks.onRetry?.(); });
  btnResMenu?.addEventListener('click', () => { stopTrophyAnim(); callbacks.onMainMenu?.(); });
  btnResSave?.addEventListener('click', () => {
    saveScore(resNameInput.value || 'Lilo', lastSaveScore);
    btnResSave.textContent = `✓ ${t('saved')}`;
    btnResSave.disabled = true;
  });

  render();
  return { showTitle, showPause, showResult, closeLb, getSelectedHero: () => selectedHeroId, render };
}
