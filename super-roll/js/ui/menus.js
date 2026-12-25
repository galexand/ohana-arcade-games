import { LEVELS, SKINS } from '../data/levels.js';
import { getLang, setLang, t } from '../i18n.js';
import { getBestTime, getMeta, getStars, getUnlocked, setPrefs } from '../storage.js';

export function createMenusController(callbacks) {
  const titleOverlay = document.getElementById('titleOverlay');
  const titleMain = document.getElementById('titleMain');
  const titleSub = document.getElementById('titleSub');
  const hubLink = document.getElementById('hubLink');
  const btnLangEn = document.getElementById('btnLangEn');
  const btnLangRo = document.getElementById('btnLangRo');
  const skinLabel = document.getElementById('skinLabel');
  const skinGrid = document.getElementById('skinGrid');
  const levelLabel = document.getElementById('levelLabel');
  const levelGrid = document.getElementById('levelGrid');
  const titleControls = document.getElementById('titleControls');

  const pauseModal = document.getElementById('pauseModal');
  const pauseTitle = document.getElementById('pauseTitle');
  const pauseSub = document.getElementById('pauseSub');
  const btnResume = document.getElementById('btnResume');
  const btnPauseRestart = document.getElementById('btnPauseRestart');
  const btnPauseMenu = document.getElementById('btnPauseMenu');

  const resModal = document.getElementById('resModal');
  const resStars = document.getElementById('resStars');
  const resTitle = document.getElementById('resTitle');
  const resSub = document.getElementById('resSub');
  const btnNextLvl = document.getElementById('btnNextLvl');
  const btnResReplay = document.getElementById('btnResReplay');
  const btnResMenu = document.getElementById('btnResMenu');

  function render() {
    const lang = getLang();
    const meta = getMeta();
    btnLangEn.classList.toggle('active', lang === 'en');
    btnLangRo.classList.toggle('active', lang === 'ro');
    titleMain.innerHTML = `<span class="title-emoji">🌀</span> ${t('gameTitle')}`;
    titleSub.textContent = t('subtitle');
    hubLink.textContent = `← ${t('backToHub')}`;
    skinLabel.textContent = t('chooseSkin');
    levelLabel.textContent = t('chooseLevel');
    titleControls.textContent = t('controlsTip');

    skinGrid.innerHTML = '';
    for (const sk of SKINS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `skin-pill${meta.skin === sk.id ? ' selected' : ''}`;
      b.innerHTML = `<span class="dot" style="background:${sk.color}"></span> ${t(`skin_${sk.id}`)}`;
      b.addEventListener('click', () => {
        setPrefs({ skin: sk.id });
        callbacks.onSkin?.(sk.id);
        render();
      });
      skinGrid.appendChild(b);
    }

    const unl = getUnlocked();
    levelGrid.innerHTML = '';
    for (const lvl of LEVELS) {
      const open = lvl.n <= unl;
      const stars = getStars(lvl.n);
      const best = getBestTime(lvl.n);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `lvl-card theme-${lvl.theme}${open ? '' : ' locked'}`;
      b.innerHTML = `
        <span class="lc-num">${lvl.n}</span>
        <span class="lc-stars">${open ? ('⭐'.repeat(stars) + '☆'.repeat(3 - stars)) : '🔒'}</span>
        ${open && best !== null ? `<span class="lc-best">${best.toFixed(1)}s</span>` : ''}
      `;
      b.addEventListener('click', () => {
        if (open) callbacks.onStart?.(lvl.n - 1);
        else callbacks.onLocked?.();
      });
      levelGrid.appendChild(b);
    }
  }

  function showTitle(v) { titleOverlay.hidden = !v; if (v) render(); }
  function showPause(v) {
    pauseModal.hidden = !v;
    if (v) {
      pauseTitle.textContent = t('pausedTitle');
      pauseSub.textContent = t('pausedSub');
      btnResume.textContent = `▶ ${t('resume')}`;
      btnPauseRestart.textContent = `🔄 ${t('restart')}`;
      btnPauseMenu.textContent = `🏠 ${t('mainMenu')}`;
    }
  }
  function showResult(info) {
    resModal.hidden = !info;
    if (!info) return;
    const isChamp = info.mode === 'champion';
    resStars.textContent = isChamp ? '🏆' : ('⭐'.repeat(info.stars) + '☆'.repeat(3 - info.stars));
    resTitle.textContent = isChamp ? t('champTitle') : t('levelDoneTitle');
    resSub.textContent = isChamp ? t('champSub') : `${t('timeLabel')}: ${info.time.toFixed(1)}s`;
    btnNextLvl.hidden = isChamp;
    btnNextLvl.textContent = t('nextLevel');
    btnResReplay.textContent = `🔄 ${t('restart')}`;
    btnResMenu.textContent = `🏠 ${t('mainMenu')}`;
  }

  btnLangEn?.addEventListener('click', () => { setLang('en'); render(); });
  btnLangRo?.addEventListener('click', () => { setLang('ro'); render(); });
  btnResume?.addEventListener('click', () => callbacks.onResume?.());
  btnPauseRestart?.addEventListener('click', () => callbacks.onRestart?.());
  btnPauseMenu?.addEventListener('click', () => callbacks.onMainMenu?.());
  btnNextLvl?.addEventListener('click', () => callbacks.onNext?.());
  btnResReplay?.addEventListener('click', () => callbacks.onRestart?.());
  btnResMenu?.addEventListener('click', () => callbacks.onMainMenu?.());

  render();
  return { showTitle, showPause, showResult, render };
}
