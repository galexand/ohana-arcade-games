import { el, setClass, setHidden, setText } from '../../../shared/engine.js';
import { CHEFS, RECIPES } from '../data/recipes.js';
import { getLang, setLang, t } from '../i18n.js';
import {
  addLeaderboardEntry,
  getMeta,
  getStars,
  getUnlocked,
  loadLeaderboard,
} from '../storage.js';

const CHEF_ICONS = {
  capy: '🦫',
  reuben: '🥪',
  pleakley: '👁️',
  stitch: '👽',
};

export function createMenusController(callbacks) {
  const titleOverlay = document.getElementById('titleOverlay');
  const carbonBadge = document.getElementById('carbonBadge');
  const titleMain = document.getElementById('titleMain');
  const titleSub = document.getElementById('titleSub');
  const hubLink = document.getElementById('hubLink');
  const btnLbTitle = document.getElementById('btnLbTitle');
  const btnMusicTitle = document.getElementById('btnMusicTitle');
  const btnMuteTitle = document.getElementById('btnMuteTitle');
  const btnLangEn = document.getElementById('btnLangEn');
  const btnLangRo = document.getElementById('btnLangRo');
  const chefLabel = document.getElementById('chefLabel');
  const chefGrid = document.getElementById('chefGrid');
  const btnModeStory = document.getElementById('btnModeStory');
  const btnModeRush = document.getElementById('btnModeRush');
  const btnModeVip = document.getElementById('btnModeVip');
  const recipeBlock = document.getElementById('recipeBlock');
  const recipeLabel = document.getElementById('recipeLabel');
  const recipeGrid = document.getElementById('recipeGrid');
  const rushBlock = document.getElementById('rushBlock');
  const rushBestText = document.getElementById('rushBestText');
  const btnStartRush = document.getElementById('btnStartRush');
  const vipBlock = document.getElementById('vipBlock');
  const vipDescText = document.getElementById('vipDescText');
  const vipBestText = document.getElementById('vipBestText');
  const btnStartVip = document.getElementById('btnStartVip');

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
  const resGradeBadge = document.getElementById('resGradeBadge');
  const resStats = document.getElementById('resStats');
  const saveScoreBox = document.getElementById('saveScoreBox');
  const nameInput = document.getElementById('nameInput');
  const btnSaveScore = document.getElementById('btnSaveScore');
  const btnNextRecipe = document.getElementById('btnNextRecipe');
  const btnReplay = document.getElementById('btnReplay');
  const btnResLb = document.getElementById('btnResLb');
  const btnResMenu = document.getElementById('btnResMenu');

  const lbModal = document.getElementById('lbModal');
  const lbTitle = document.getElementById('lbTitle');
  const lbList = document.getElementById('lbList');
  const btnLbClose = document.getElementById('btnLbClose');

  let viewMode = 'story';
  let lastRunEntry = null;
  let savedThisRun = false;

  function renderLeaderboard() {
    setText(lbTitle, t('lbTitle'));
    setText(btnLbClose, t('close'));
    const board = loadLeaderboard();
    if (!board.length) {
      lbList.replaceChildren(el('div', 'lb-empty', t('lbEmpty')));
      return;
    }
    lbList.replaceChildren(
      ...board.slice(0, 10).map((entry, idx) => {
        const badge = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
        const row = el('div', 'lb-row');
        const left = el('div', 'lb-left');
        left.append(
          el('span', 'lb-rank', badge),
          el('span', 'lb-name', String(entry.name || 'Chef')),
          el('span', 'lb-meta', `${entry.grade || 'A'} • ${entry.mode || 'story'}`),
        );
        row.append(left, el('span', 'lb-score', String(entry.score || 0)));
        return row;
      }),
    );
  }

  function openLeaderboard() {
    renderLeaderboard();
    setHidden(lbModal, false);
  }

  function render() {
    const lang = getLang();
    const meta = getMeta();
    setClass(btnLangEn, 'active', lang === 'en');
    setClass(btnLangRo, 'active', lang === 'ro');
    setText(carbonBadge, t('carbonBadge'));
    setText(titleMain, `🍳 ${t('gameTitle')}`);
    setText(titleSub, t('subtitle'));
    setText(hubLink, `← ${t('backToHub')}`);
    setText(btnLbTitle, t('lbBtn'));
    setText(btnMusicTitle, meta.musicMuted ? '🔕' : '🎵');
    setClass(btnMusicTitle, 'muted-off', meta.musicMuted);
    setText(btnMuteTitle, meta.muted ? '🔇' : '🔊');
    setClass(btnMuteTitle, 'muted-off', meta.muted);

    setText(chefLabel, t('chefLabel'));
    chefGrid.replaceChildren(
      ...CHEFS.map((c) => {
        const card = el('button', `chef-card${meta.chef === c.id ? ' active' : ''}`);
        card.type = 'button';
        card.append(
          el('span', 'chef-name', `${CHEF_ICONS[c.id] || '👨‍🍳'} ${t(c.nameKey)}`),
          el('span', 'chef-perk', t(c.perkKey)),
        );
        card.addEventListener('click', () => {
          callbacks.onSelectChef?.(c.id);
          render();
        });
        return card;
      }),
    );

    setText(btnModeStory, t('modeStory'));
    setText(btnModeRush, t('modeRush'));
    setText(btnModeVip, t('modeVip'));
    setClass(btnModeStory, 'active', viewMode === 'story');
    setClass(btnModeRush, 'active', viewMode === 'rush');
    setClass(btnModeVip, 'active', viewMode === 'vip');
    setHidden(recipeBlock, viewMode !== 'story');
    setHidden(rushBlock, viewMode !== 'rush');
    setHidden(vipBlock, viewMode !== 'vip');

    setText(recipeLabel, t('pickRecipe'));
    const unlocked = getUnlocked();
    recipeGrid.replaceChildren(
      ...RECIPES.map((r) => {
        const open = r.idx < unlocked || r.bonus;
        const stars = getStars(r.idx);
        const b = el('button', `rec-card${open ? '' : ' locked'}${r.bonus ? ' bonus' : ''}`);
        b.type = 'button';
        const starStr = open ? ('⭐'.repeat(stars) + '☆'.repeat(3 - stars)) : '🔒';
        if (r.bonus) b.appendChild(el('span', 'bonus-tag', t('bonusTag')));
        b.append(
          el('span', 'rc-num', String(r.idx + 1)),
          el('span', 'rc-name', t(`rec_${r.idx}`)),
          el('span', 'rc-stars', starStr),
        );
        b.addEventListener('click', () => {
          if (open) callbacks.onStartStory?.(r.idx);
          else callbacks.onLocked?.();
        });
        return b;
      }),
    );

    setText(rushBestText, `${t('rushBestLabel')}: ${meta.rushBest}`);
    setText(btnStartRush, `🔥 ${t('startRush')}`);

    setText(vipDescText, t('vipDesc'));
    setText(vipBestText, `${t('vipBestLabel')}: ${meta.vipBest}`);
    setText(btnStartVip, `👑 ${t('startVip')}`);
  }

  function showTitle(v) {
    setHidden(titleOverlay, !v);
    if (v) render();
  }

  function showPause(v) {
    setHidden(pauseModal, !v);
    if (v) {
      setText(pauseTitle, t('pausedTitle'));
      setText(pauseSub, t('pausedSub'));
      setText(btnResume, `▶ ${t('resume')}`);
      setText(btnRestartPause, `🔄 ${t('restart')}`);
      setText(btnMenuPause, `🏠 ${t('mainMenu')}`);
    }
  }

  function showResult(info) {
    setHidden(resultModal, !info);
    if (!info) return;
    savedThisRun = false;
    if (btnSaveScore) {
      btnSaveScore.disabled = false;
      setText(btnSaveScore, t('saveScore'));
    }
    if (nameInput) {
      nameInput.disabled = false;
      nameInput.placeholder = t('namePlaceholder');
    }
    const meta = getMeta();
    const grade = info.grade || 'A';
    lastRunEntry = info.score > 0
      ? { score: info.score, mode: info.isVip ? 'vip' : (info.isRush ? 'rush' : 'story'), chef: meta.chef, grade }
      : null;
    setHidden(saveScoreBox, !(info.score > 0));
    setText(resGradeBadge, `${t('gradeLabel')}: ${grade}`);

    if (info.isRush) {
      setText(resStars, '🔥');
      setText(resTitle, t('rushOver'));
      setText(resSub, `${t('dishesLabel')}: ${info.dishes}`);
      setText(resStats, `${t('scoreLabel')}: ${info.score}`);
      setHidden(btnNextRecipe, true);
    } else if (info.isVip) {
      setText(resStars, grade === 'S' ? '👑🌺👑' : '👑⭐👑');
      setText(resTitle, t('vipComplete'));
      setText(resSub, `${t('dishesLabel')}: ${info.courses}/3`);
      setText(resStats, `${t('scoreLabel')}: ${info.score}`);
      setHidden(btnNextRecipe, true);
    } else {
      setText(resStars, '⭐'.repeat(info.stars) + '☆'.repeat(3 - info.stars));
      setText(resTitle, info.masterChef ? t('masterTitle') : t('dishComplete'));
      setText(
        resSub,
        info.masterChef ? t('masterSub') : (info.unlockedNext ? t('unlockedNext') : t(`rec_${info.recipeIdx}`)),
      );
      setText(resStats, `${t('scoreLabel')}: ${info.score}`);
      setHidden(btnNextRecipe, info.recipeIdx >= RECIPES.length - 1);
      setText(btnNextRecipe, t('nextRecipe'));
    }
    setText(btnReplay, `🔄 ${t('restart')}`);
    setText(btnResLb, t('lbBtn'));
    setText(btnResMenu, `🏠 ${t('mainMenu')}`);
  }

  btnLangEn?.addEventListener('click', () => { setLang('en'); render(); callbacks.onLangChange?.(); });
  btnLangRo?.addEventListener('click', () => { setLang('ro'); render(); callbacks.onLangChange?.(); });
  btnModeStory?.addEventListener('click', () => { viewMode = 'story'; render(); });
  btnModeRush?.addEventListener('click', () => { viewMode = 'rush'; render(); });
  btnModeVip?.addEventListener('click', () => { viewMode = 'vip'; render(); });
  btnStartRush?.addEventListener('click', () => callbacks.onStartRush?.());
  btnStartVip?.addEventListener('click', () => callbacks.onStartVip?.());
  btnLbTitle?.addEventListener('click', () => openLeaderboard());
  btnResLb?.addEventListener('click', () => openLeaderboard());
  btnLbClose?.addEventListener('click', () => setHidden(lbModal, true));
  btnMusicTitle?.addEventListener('click', () => { callbacks.onToggleMusic?.(); render(); });
  btnMuteTitle?.addEventListener('click', () => { callbacks.onToggleMute?.(); render(); });
  btnResume?.addEventListener('click', () => callbacks.onResume?.());
  btnRestartPause?.addEventListener('click', () => callbacks.onReplay?.());
  btnMenuPause?.addEventListener('click', () => callbacks.onMainMenu?.());
  btnNextRecipe?.addEventListener('click', () => callbacks.onNextRecipe?.());
  btnReplay?.addEventListener('click', () => callbacks.onReplay?.());
  btnResMenu?.addEventListener('click', () => callbacks.onMainMenu?.());

  btnSaveScore?.addEventListener('click', () => {
    if (savedThisRun || !lastRunEntry) return;
    const name = nameInput?.value?.trim() || 'Chef';
    addLeaderboardEntry({ ...lastRunEntry, name });
    savedThisRun = true;
    setText(btnSaveScore, t('savedScore'));
    btnSaveScore.disabled = true;
    if (nameInput) nameInput.disabled = true;
    openLeaderboard();
  });
  nameInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') btnSaveScore?.click();
  });

  render();
  return { showTitle, showPause, showResult, render };
}
