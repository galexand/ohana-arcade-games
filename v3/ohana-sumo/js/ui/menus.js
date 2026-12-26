import { ARENA_LIST } from '../data/arenas.js';
import { FIGHTER_LIST } from '../data/fighters.js';
import { getLang, setLang, t } from '../i18n.js';
import { getFighterRecord, loadProgress, setPrefs } from '../storage.js';

export function createMenusController(callbacks) {
  const titleOverlay = document.getElementById('titleOverlay');
  const titleMain = document.getElementById('titleMain');
  const titleSub = document.getElementById('titleSub');
  const careerBanner = document.getElementById('careerBanner');
  const hubLink = document.getElementById('hubLink');
  const btnLangEn = document.getElementById('btnLangEn');
  const btnLangRo = document.getElementById('btnLangRo');
  const modeTabs = document.getElementById('modeTabs');
  const fighterLabel = document.getElementById('fighterLabel');
  const fighterGrid = document.getElementById('fighterGrid');
  const p2Block = document.getElementById('p2Block');
  const p2Label = document.getElementById('p2Label');
  const p2Grid = document.getElementById('p2Grid');
  const arenaBlock = document.getElementById('arenaBlock');
  const arenaLabel = document.getElementById('arenaLabel');
  const arenaGrid = document.getElementById('arenaGrid');
  const diffBlock = document.getElementById('diffBlock');
  const diffLabel = document.getElementById('diffLabel');
  const diffGrid = document.getElementById('diffGrid');
  const btnFight = document.getElementById('btnFight');
  const titleControls = document.getElementById('titleControls');

  const pauseModal = document.getElementById('pauseModal');
  const pauseTitle = document.getElementById('pauseTitle');
  const pauseSub = document.getElementById('pauseSub');
  const btnResume = document.getElementById('btnResume');
  const btnRestartPause = document.getElementById('btnRestartPause');
  const btnMenuPause = document.getElementById('btnMenuPause');

  const endModal = document.getElementById('endModal');
  const endTitle = document.getElementById('endTitle');
  const endScore = document.getElementById('endScore');
  const endKimarite = document.getElementById('endKimarite');
  const btnNextBout = document.getElementById('btnNextBout');
  const btnRematch = document.getElementById('btnRematch');
  const btnEndMenu = document.getElementById('btnEndMenu');

  const prefs = loadProgress();
  let mode = 'duel';
  let p1Id = 'stitch';
  let p2Id = prefs.p2Id || 'reuben';
  let arenaId = prefs.arena || 'beach';
  let difficulty = prefs.difficulty || 'normal';

  function render() {
    const lang = getLang();
    const prog = loadProgress();
    btnLangEn.classList.toggle('active', lang === 'en');
    btnLangRo.classList.toggle('active', lang === 'ro');
    titleMain.textContent = t('gameTitle');
    titleSub.textContent = t('subtitle');
    hubLink.textContent = `← ${t('backToHub')}`;
    fighterLabel.textContent = t('chooseFighter');
    if (p2Label) {
      p2Label.textContent = mode === 'versus' ? t('chooseP2Fighter') : t('chooseOpponent');
    }
    arenaLabel.textContent = t('chooseArena');
    diffLabel.textContent = t('chooseDiff');
    btnFight.textContent = `🌺 ${t('fightBtn')}`;
    titleControls.textContent = mode === 'versus' ? t('controls2p') : t('controls1p');

    if (careerBanner) {
      const showCareer = prog.tournamentWins > 0 || prog.bestStreak > 0;
      careerBanner.hidden = !showCareer;
      if (showCareer) {
        careerBanner.textContent = t('careerBanner', {
          crowns: prog.tournamentWins,
          streak: prog.bestStreak,
        });
      }
    }

    modeTabs.innerHTML = '';
    for (const [m, key] of [['duel', 'modeDuel'], ['tournament', 'modeTournament'], ['versus', 'modeVersus']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `tab-btn${mode === m ? ' active' : ''}`;
      b.textContent = t(key);
      b.addEventListener('click', () => { mode = m; render(); });
      modeTabs.appendChild(b);
    }

    fighterGrid.innerHTML = '';
    for (const f of FIGHTER_LIST) {
      const rec = getFighterRecord(f.id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `fighter-card${p1Id === f.id ? ' selected' : ''}`;
      b.style.setProperty('--accent', f.accent);

      const iconSpan = document.createElement('span');
      iconSpan.className = 'fc-icon';
      iconSpan.textContent = f.icon;

      const nameSpan = document.createElement('span');
      nameSpan.className = 'fc-name';
      nameSpan.textContent = t(f.nameKey);

      const tagSpan = document.createElement('span');
      tagSpan.className = 'fc-tag';
      tagSpan.textContent = t(f.tagKey);

      const recSpan = document.createElement('span');
      recSpan.className = 'fc-rec';
      recSpan.textContent = t('wlRecord', rec);

      b.append(iconSpan, nameSpan, tagSpan, recSpan);
      b.addEventListener('click', () => {
        p1Id = f.id;
        callbacks.onPreviewChange?.({ p1Id, p2Id, arenaId });
        render();
      });
      fighterGrid.appendChild(b);
    }

    if (p2Block && p2Grid) {
      p2Block.hidden = mode === 'tournament';
      p2Grid.innerHTML = '';
      for (const f of FIGHTER_LIST) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `arena-pill p2-pill${p2Id === f.id ? ' selected' : ''}`;
        b.textContent = `${f.icon} ${t(f.nameKey)}`;
        b.addEventListener('click', () => {
          p2Id = f.id;
          setPrefs({ p2Id });
          callbacks.onPreviewChange?.({ p1Id, p2Id, arenaId });
          render();
        });
        p2Grid.appendChild(b);
      }
    }

    arenaBlock.hidden = mode === 'tournament';
    arenaGrid.innerHTML = '';
    for (const a of ARENA_LIST) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `arena-pill${arenaId === a.id ? ' selected' : ''}`;
      b.textContent = `${a.icon} ${t(a.nameKey)}`;
      b.addEventListener('click', () => {
        arenaId = a.id;
        setPrefs({ arena: arenaId });
        callbacks.onPreviewChange?.({ p1Id, p2Id, arenaId });
        render();
      });
      arenaGrid.appendChild(b);
    }

    diffBlock.hidden = mode !== 'duel';
    diffGrid.innerHTML = '';
    for (const [d, key] of [['easy', 'diffEasy'], ['normal', 'diffNormal'], ['grandmaster', 'diffGrandmaster']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `diff-pill${difficulty === d ? ' selected' : ''}`;
      b.textContent = t(key);
      b.addEventListener('click', () => {
        difficulty = d;
        setPrefs({ difficulty });
        render();
      });
      diffGrid.appendChild(b);
    }
  }

  function showTitle(visible) {
    titleOverlay.hidden = !visible;
    if (visible) render();
  }
  function showPause(visible) {
    pauseModal.hidden = !visible;
    if (visible) {
      pauseTitle.textContent = t('pausedTitle');
      pauseSub.textContent = t('pausedSub');
      btnResume.textContent = `▶ ${t('resume')}`;
      btnRestartPause.textContent = `🔄 ${t('restart')}`;
      btnMenuPause.textContent = `🏠 ${t('mainMenu')}`;
    }
  }
  function showMatchEnd(info) {
    endModal.hidden = !info;
    if (!info) return;
    const winName = t(`fighter_${info.winnerId}_name`);
    if (info.isTourneyChamp) endTitle.textContent = t('tourneyWinTitle');
    else if (info.isTourneyLoss) endTitle.textContent = t('tourneyLostTitle');
    else endTitle.textContent = t('matchWinTitle', { name: winName });
    endScore.textContent = t('finalScore', { a: info.wins.p1, b: info.wins.p2 });
    if (endKimarite) {
      endKimarite.hidden = !info.kimarite;
      if (info.kimarite) {
        endKimarite.textContent = t(`kimarite_${info.kimarite}`);
      }
    }
    btnNextBout.hidden = !info.canAdvance;
    btnNextBout.textContent = t('nextBout');
    btnRematch.textContent = `🔄 ${t('restart')}`;
    btnEndMenu.textContent = `🏠 ${t('mainMenu')}`;
  }

  btnLangEn?.addEventListener('click', () => { setLang('en'); render(); callbacks.onLangChange?.(); });
  btnLangRo?.addEventListener('click', () => { setLang('ro'); render(); callbacks.onLangChange?.(); });
  btnFight?.addEventListener('click', () => callbacks.onStart?.({ mode, p1Id, p2Id, arenaId, difficulty }));
  btnResume?.addEventListener('click', () => callbacks.onResume?.());
  btnRestartPause?.addEventListener('click', () => callbacks.onRematch?.());
  btnMenuPause?.addEventListener('click', () => callbacks.onMainMenu?.());
  btnNextBout?.addEventListener('click', () => callbacks.onNextBout?.());
  btnRematch?.addEventListener('click', () => callbacks.onRematch?.());
  btnEndMenu?.addEventListener('click', () => callbacks.onMainMenu?.());

  render();

  return { showTitle, showPause, showMatchEnd, render };
}
