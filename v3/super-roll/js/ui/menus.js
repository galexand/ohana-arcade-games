import { el } from '../../../shared/engine.js';
import { LEVELS, SKINS } from '../data/levels.js';
import { getLang, setLang, t } from '../i18n.js';
import { drawHeroBallSprite } from '../render/scene.js';
import {
  addLeaderboardEntry,
  getBestTime,
  getMeta,
  getStars,
  getUnlocked,
  loadLeaderboard,
  setPrefs,
} from '../storage.js';

export function createMenusController(callbacks) {
  const titleOverlay = document.getElementById('titleOverlay');
  const titleBadge = document.getElementById('titleBadge');
  const titleMain = document.getElementById('titleMain');
  const titleSub = document.getElementById('titleSub');
  const endlessBestPill = document.getElementById('endlessBestPill');
  const hubLink = document.getElementById('hubLink');
  const btnTitleMusic = document.getElementById('btnTitleMusic');
  const btnTitleMute = document.getElementById('btnTitleMute');
  const btnTitleLb = document.getElementById('btnTitleLb');
  const btnLangEn = document.getElementById('btnLangEn');
  const btnLangRo = document.getElementById('btnLangRo');
  const skinLabel = document.getElementById('skinLabel');
  const skinGrid = document.getElementById('skinGrid');
  const btnEndless = document.getElementById('btnEndless');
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
  const resStats = document.getElementById('resStats');
  const btnNextLvl = document.getElementById('btnNextLvl');
  const btnResReplay = document.getElementById('btnResReplay');
  const btnResMenu = document.getElementById('btnResMenu');

  const endlessModal = document.getElementById('endlessModal');
  const endlessTitle = document.getElementById('endlessTitle');
  const endlessNewBest = document.getElementById('endlessNewBest');
  const endlessStats = document.getElementById('endlessStats');
  const endlessNameInput = document.getElementById('endlessNameInput');
  const btnSaveScore = document.getElementById('btnSaveScore');
  const btnEndlessReplay = document.getElementById('btnEndlessReplay');
  const btnEndlessLb = document.getElementById('btnEndlessLb');
  const btnEndlessMenu = document.getElementById('btnEndlessMenu');

  const lbModal = document.getElementById('lbModal');
  const lbTitle = document.getElementById('lbTitle');
  const lbList = document.getElementById('lbList');
  const btnLbClose = document.getElementById('btnLbClose');
  const btnLbDone = document.getElementById('btnLbDone');

  let lastEndlessScore = 0;
  let lastEndlessDist = 0;

  function buildStatTile(label, val, color = '#ffffff') {
    const tile = el('div', 'stat-tile');
    const l = el('div', 'stat-lbl', label);
    const v = el('div', 'stat-val', String(val));
    v.style.color = color;
    tile.append(l, v);
    return tile;
  }

  function syncAudioButtons() {
    const meta = getMeta();
    if (btnTitleMute) {
      btnTitleMute.textContent = meta.muted ? '🔇' : '🔊';
      btnTitleMute.classList.toggle('muted-btn', meta.muted);
    }
    if (btnTitleMusic) {
      btnTitleMusic.textContent = meta.musicMuted ? '🎵✕' : '🎵';
      btnTitleMusic.classList.toggle('muted-btn', meta.musicMuted);
    }
  }

  function renderLeaderboard() {
    const rows = loadLeaderboard();
    lbTitle.textContent = t('lbTitle');
    btnLbDone.textContent = t('close');
    lbList.replaceChildren();
    if (!rows.length) {
      lbList.append(el('div', 'lb-empty', t('lbEmpty')));
      return;
    }
    rows.forEach((entry, idx) => {
      const row = el('div', 'lb-row');
      const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${idx + 1}`));
      const distStr = entry.dist ? ` • ${entry.dist}m` : '';
      row.append(
        el('span', 'lb-rank', medal),
        el('span', 'lb-name', entry.name),
        el('span', 'lb-score', `⭐ ${entry.score}${distStr}`),
      );
      lbList.append(row);
    });
  }

  function openLeaderboard() {
    renderLeaderboard();
    lbModal.hidden = false;
  }

  function render() {
    const lang = getLang();
    const meta = getMeta();
    btnLangEn.classList.toggle('active', lang === 'en');
    btnLangRo.classList.toggle('active', lang === 'ro');
    syncAudioButtons();

    titleBadge.textContent = t('badge');
    titleMain.replaceChildren(el('span', 'title-emoji', '🌀'), ` ${t('gameTitle')}`);
    titleSub.textContent = t('subtitle');
    hubLink.textContent = `← ${t('backToHub')}`;
    btnTitleLb.textContent = t('lbBtn');
    skinLabel.textContent = t('chooseSkin');
    btnEndless.textContent = t('endlessBtn');
    levelLabel.textContent = t('chooseLevel');
    titleControls.textContent = t('controlsTip');

    if (meta.endlessBestScore > 0 || meta.endlessBestDist > 0) {
      endlessBestPill.textContent = t('endlessBestPill', {
        score: meta.endlessBestScore,
        dist: meta.endlessBestDist,
      });
      endlessBestPill.hidden = false;
    } else {
      endlessBestPill.hidden = true;
    }

    skinGrid.replaceChildren();
    for (const sk of SKINS) {
      const b = el('button', `skin-card${meta.skin === sk.id ? ' selected' : ''}`);
      b.type = 'button';

      const cv = document.createElement('canvas');
      cv.width = 56;
      cv.height = 56;
      const cctx = cv.getContext('2d');
      cctx.translate(28, 30);
      drawHeroBallSprite(cctx, sk.id, 17, 0.12);

      const info = el('div', 'skin-info');
      info.append(
        el('div', 'skin-name', t(`skin_${sk.id}`)),
        el('div', 'skin-perk', t(sk.perkKey)),
      );
      b.append(cv, info);
      b.addEventListener('click', () => {
        setPrefs({ skin: sk.id });
        callbacks.onSkin?.(sk.id);
        render();
      });
      skinGrid.append(b);
    }

    const unl = getUnlocked();
    levelGrid.replaceChildren();
    for (const lvl of LEVELS) {
      const open = lvl.n <= unl;
      const stars = getStars(lvl.n);
      const best = getBestTime(lvl.n);
      const b = el('button', `lvl-card theme-${lvl.theme}${open ? '' : ' locked'}`);
      b.type = 'button';
      b.append(
        el('span', 'lc-num', String(lvl.n)),
        el('span', 'lc-stars', open ? ('⭐'.repeat(stars) + '☆'.repeat(3 - stars)) : '🔒'),
      );
      if (open && best !== null) {
        b.append(el('span', 'lc-best', `${best.toFixed(1)}s`));
      }
      b.addEventListener('click', () => {
        if (open) callbacks.onStart?.(lvl.n - 1);
        else callbacks.onLocked?.();
      });
      levelGrid.append(b);
    }
  }

  function showTitle(v) {
    titleOverlay.hidden = !v;
    if (v) render();
  }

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
    resStars.textContent = isChamp ? '🏆⭐⭐⭐🏆' : ('⭐'.repeat(info.stars) + '☆'.repeat(3 - info.stars));
    resTitle.textContent = isChamp ? t('champTitle') : t('levelDoneTitle');
    resSub.textContent = isChamp ? t('champSub') : `${t('world_' + info.theme)} • ${t('lvlLabel', { n: info.levelNum })}`;
    resStats.replaceChildren(
      buildStatTile(t('scoreLabel'), info.score || 0, '#4ade80'),
      buildStatTile(t('ringsLabel'), `${info.ringsHit}/${info.ringTotal}`, '#facc15'),
      buildStatTile(t('timeLabel'), `${info.time.toFixed(1)}s`, '#ffffff'),
      buildStatTile(t('comboMaxLabel'), `×${info.maxCombo || 0}`, '#38bdf8'),
    );
    btnNextLvl.hidden = isChamp;
    btnNextLvl.textContent = t('nextLevel');
    btnResReplay.textContent = `🔄 ${t('restart')}`;
    btnResMenu.textContent = `🏠 ${t('mainMenu')}`;
  }

  function showEndlessResult(info) {
    endlessModal.hidden = !info;
    if (!info) return;
    lastEndlessScore = info.score || 0;
    lastEndlessDist = info.distanceM || 0;
    endlessTitle.textContent = t('endlessOverTitle');
    endlessNewBest.textContent = t('newBestBanner');
    endlessNewBest.hidden = !info.isNewBest;
    endlessStats.replaceChildren(
      buildStatTile(t('scoreLabel'), lastEndlessScore, '#4ade80'),
      buildStatTile(t('distLabel'), `${lastEndlessDist}m`, '#38bdf8'),
      buildStatTile(t('ringsLabel'), info.ringsHit || 0, '#facc15'),
      buildStatTile(t('comboMaxLabel'), `×${info.maxCombo || 0}`, '#c084fc'),
    );
    endlessNameInput.placeholder = t('namePlaceholder');
    btnSaveScore.disabled = false;
    btnSaveScore.textContent = t('saveScore');
    btnEndlessReplay.textContent = `🔄 ${t('restart')}`;
    btnEndlessLb.textContent = t('lbBtn');
    btnEndlessMenu.textContent = `🏠 ${t('mainMenu')}`;
  }

  btnLangEn?.addEventListener('click', () => {
    callbacks.onTap?.();
    setLang('en');
    render();
    if (!lbModal.hidden) renderLeaderboard();
  });
  btnLangRo?.addEventListener('click', () => {
    callbacks.onTap?.();
    setLang('ro');
    render();
    if (!lbModal.hidden) renderLeaderboard();
  });
  btnTitleMute?.addEventListener('click', () => {
    callbacks.onToggleMute?.();
    syncAudioButtons();
  });
  btnTitleMusic?.addEventListener('click', () => {
    callbacks.onToggleMusic?.();
    syncAudioButtons();
  });
  btnTitleLb?.addEventListener('click', () => {
    callbacks.onTap?.();
    openLeaderboard();
  });
  btnEndless?.addEventListener('click', () => callbacks.onStartEndless?.());

  btnResume?.addEventListener('click', () => callbacks.onResume?.());
  btnPauseRestart?.addEventListener('click', () => callbacks.onRestart?.());
  btnPauseMenu?.addEventListener('click', () => callbacks.onMainMenu?.());
  btnNextLvl?.addEventListener('click', () => callbacks.onNext?.());
  btnResReplay?.addEventListener('click', () => callbacks.onRestart?.());
  btnResMenu?.addEventListener('click', () => callbacks.onMainMenu?.());

  btnSaveScore?.addEventListener('click', () => {
    if (btnSaveScore.disabled) return;
    callbacks.onTap?.();
    addLeaderboardEntry({
      name: endlessNameInput.value,
      score: lastEndlessScore,
      dist: lastEndlessDist,
      skin: getMeta().skin,
    });
    btnSaveScore.disabled = true;
    btnSaveScore.textContent = t('savedScore');
  });
  btnEndlessReplay?.addEventListener('click', () => callbacks.onStartEndless?.());
  btnEndlessLb?.addEventListener('click', () => {
    callbacks.onTap?.();
    openLeaderboard();
  });
  btnEndlessMenu?.addEventListener('click', () => callbacks.onMainMenu?.());

  btnLbClose?.addEventListener('click', () => { callbacks.onTap?.(); lbModal.hidden = true; });
  btnLbDone?.addEventListener('click', () => { callbacks.onTap?.(); lbModal.hidden = true; });

  render();
  return { showTitle, showPause, showResult, showEndlessResult, syncAudioButtons, render };
}
