import { RECIPES } from '../data/recipes.js';
import { getLang, setLang, t } from '../i18n.js';
import { getMeta, getStars, getUnlocked } from '../storage.js';

export function createMenusController(callbacks) {
  const titleOverlay = document.getElementById('titleOverlay');
  const titleMain = document.getElementById('titleMain');
  const titleSub = document.getElementById('titleSub');
  const hubLink = document.getElementById('hubLink');
  const btnLangEn = document.getElementById('btnLangEn');
  const btnLangRo = document.getElementById('btnLangRo');
  const btnModeStory = document.getElementById('btnModeStory');
  const btnModeRush = document.getElementById('btnModeRush');
  const recipeBlock = document.getElementById('recipeBlock');
  const recipeLabel = document.getElementById('recipeLabel');
  const recipeGrid = document.getElementById('recipeGrid');
  const rushBlock = document.getElementById('rushBlock');
  const rushBestText = document.getElementById('rushBestText');
  const btnStartRush = document.getElementById('btnStartRush');

  const pauseModal = document.getElementById('pauseModal');
  const pauseTitle = document.getElementById('pauseTitle');
  const pauseSub = document.getElementById('pauseSub');
  const btnResume = document.getElementById('btnResume');
  const btnRestartPause = document.getElementById('btnRestartPause');
  const btnMenuPause = document.getElementById('btnMenuPause');

  const resultModal = document.getElementById('resultModal');
  const resStars = document.getElementById('resStars');
  const resTitle = document.getElementById('resTitle');
  const resSub = document.getElementById('resSub');
  const resStats = document.getElementById('resStats');
  const btnNextRecipe = document.getElementById('btnNextRecipe');
  const btnReplay = document.getElementById('btnReplay');
  const btnResMenu = document.getElementById('btnResMenu');

  let viewMode = 'story';

  function render() {
    const lang = getLang();
    btnLangEn.classList.toggle('active', lang === 'en');
    btnLangRo.classList.toggle('active', lang === 'ro');
    titleMain.textContent = `🍳 ${t('gameTitle')}`;
    titleSub.textContent = t('subtitle');
    hubLink.textContent = `← ${t('backToHub')}`;
    btnModeStory.textContent = t('modeStory');
    btnModeRush.textContent = t('modeRush');
    btnModeStory.classList.toggle('active', viewMode === 'story');
    btnModeRush.classList.toggle('active', viewMode === 'rush');
    recipeBlock.hidden = viewMode !== 'story';
    rushBlock.hidden = viewMode !== 'rush';

    recipeLabel.textContent = t('pickRecipe');
    const unlocked = getUnlocked();
    recipeGrid.innerHTML = '';
    for (const r of RECIPES) {
      const open = r.idx < unlocked || r.bonus;
      const stars = getStars(r.idx);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `rec-card${open ? '' : ' locked'}${r.bonus ? ' bonus' : ''}`;
      const starStr = open ? ('⭐'.repeat(stars) + '☆'.repeat(3 - stars)) : '🔒';
      b.innerHTML = `
        ${r.bonus ? `<span class="bonus-tag">${t('bonusTag')}</span>` : ''}
        <span class="rc-num">${r.idx + 1}</span>
        <span class="rc-name">${t(`rec_${r.idx}`)}</span>
        <span class="rc-stars">${starStr}</span>
      `;
      b.addEventListener('click', () => {
        if (open) callbacks.onStartStory?.(r.idx);
        else callbacks.onLocked?.();
      });
      recipeGrid.appendChild(b);
    }

    const meta = getMeta();
    rushBestText.textContent = `${t('rushBestLabel')}: ${meta.rushBest}`;
    btnStartRush.textContent = `🔥 ${t('startRush')}`;
  }

  function showTitle(v) { titleOverlay.hidden = !v; if (v) render(); }
  function showPause(v) {
    pauseModal.hidden = !v;
    if (v) {
      pauseTitle.textContent = t('pausedTitle');
      pauseSub.textContent = t('pausedSub');
      btnResume.textContent = `▶ ${t('resume')}`;
      btnRestartPause.textContent = `🔄 ${t('restart')}`;
      btnMenuPause.textContent = `🏠 ${t('mainMenu')}`;
    }
  }
  function showResult(info) {
    resultModal.hidden = !info;
    if (!info) return;
    if (info.isRush) {
      resStars.textContent = '🔥';
      resTitle.textContent = t('rushOver');
      resSub.textContent = `${t('dishesLabel')}: ${info.dishes}`;
      resStats.textContent = `${t('scoreLabel')}: ${info.score}`;
      btnNextRecipe.hidden = true;
    } else {
      resStars.textContent = '⭐'.repeat(info.stars) + '☆'.repeat(3 - info.stars);
      resTitle.textContent = info.masterChef ? t('masterTitle') : t('dishComplete');
      resSub.textContent = info.masterChef ? t('masterSub') : (info.unlockedNext ? t('unlockedNext') : t(`rec_${info.recipeIdx}`));
      resStats.textContent = `${t('scoreLabel')}: ${info.score}`;
      btnNextRecipe.hidden = info.recipeIdx >= RECIPES.length - 1;
      btnNextRecipe.textContent = t('nextRecipe');
    }
    btnReplay.textContent = `🔄 ${t('restart')}`;
    btnResMenu.textContent = `🏠 ${t('mainMenu')}`;
  }

  btnLangEn?.addEventListener('click', () => { setLang('en'); render(); callbacks.onLangChange?.(); });
  btnLangRo?.addEventListener('click', () => { setLang('ro'); render(); callbacks.onLangChange?.(); });
  btnModeStory?.addEventListener('click', () => { viewMode = 'story'; render(); });
  btnModeRush?.addEventListener('click', () => { viewMode = 'rush'; render(); });
  btnStartRush?.addEventListener('click', () => callbacks.onStartRush?.());
  btnResume?.addEventListener('click', () => callbacks.onResume?.());
  btnRestartPause?.addEventListener('click', () => callbacks.onReplay?.());
  btnMenuPause?.addEventListener('click', () => callbacks.onMainMenu?.());
  btnNextRecipe?.addEventListener('click', () => callbacks.onNextRecipe?.());
  btnReplay?.addEventListener('click', () => callbacks.onReplay?.());
  btnResMenu?.addEventListener('click', () => callbacks.onMainMenu?.());

  render();
  return { showTitle, showPause, showResult, render };
}
