import { el, isCoarsePointer } from '../../../shared/engine.js';
import { SKINS, drawSkin, getSkinDef } from '../data/skins.js';
import { themeForLevel } from '../data/themes.js';
import { getLang, setLang, t } from '../i18n.js';
import {
  addLeaderboardEntry,
  getBestTime,
  getEquippedSkin,
  getStars,
  getUnlocked,
  loadLeaderboard,
  loadPrefs,
  setEquippedSkin,
  syncSkinUnlocks,
} from '../storage.js';

export class RingsMenus {
  constructor({
    onStartLevel,
    onStartEndless,
    onResume,
    onRestart,
    onMainMenu,
    onToggleMute,
    onToggleMusic,
    onTogglePause,
    onSkinChange,
    onClickSfx,
  }) {
    this.onStartLevel = onStartLevel;
    this.onStartEndless = onStartEndless;
    this.onResume = onResume;
    this.onRestart = onRestart;
    this.onMainMenu = onMainMenu;
    this.onToggleMute = onToggleMute;
    this.onToggleMusic = onToggleMusic;
    this.onTogglePause = onTogglePause;
    this.onSkinChange = onSkinChange;
    this.onClickSfx = onClickSfx || (() => {});

    this.currentLevelNum = 1;
    this.lastEndlessScore = 0;
    this.lastEndlessDist = 0;
    this.unlockedSkins = syncSkinUnlocks(SKINS);

    this.el = {
      homeLink: document.getElementById('homeLink'),
      pauseBtn: document.getElementById('pauseBtn'),
      restartTopBtn: document.getElementById('restartTopBtn'),
      musicBtn: document.getElementById('musicBtn'),
      muteBtn: document.getElementById('muteBtn'),
      topLbBtn: document.getElementById('topLbBtn'),
      titleSkinsBtn: document.getElementById('titleSkinsBtn'),
      langToggle: document.getElementById('langToggle'),
      jumpBtn: document.getElementById('jumpBtn'),
      dashBtn: document.getElementById('dashBtn'),

      titleOverlay: document.getElementById('titleOverlay'),
      titleBadge: document.getElementById('titleBadge'),
      titleSub: document.getElementById('titleSub'),
      endlessBestPill: document.getElementById('endlessBestPill'),
      titleBallCanvas: document.getElementById('titleBallCanvas'),
      titlePerkPill: document.getElementById('titlePerkPill'),
      playBtn: document.getElementById('playBtn'),
      endlessBtn: document.getElementById('endlessBtn'),
      levelsBtn: document.getElementById('levelsBtn'),
      skinsBtn: document.getElementById('skinsBtn'),
      lbBtn: document.getElementById('lbBtn'),
      controlsHint: document.getElementById('controlsHint'),

      levelSelectModal: document.getElementById('levelSelectModal'),
      levelsTitle: document.getElementById('levelsTitle'),
      levelGrid: document.getElementById('levelGrid'),
      levelsCloseBtn: document.getElementById('levelsCloseBtn'),
      levelsSkinsBtn: document.getElementById('levelsSkinsBtn'),
      levelsBackBtn: document.getElementById('levelsBackBtn'),

      skinsModal: document.getElementById('skinsModal'),
      skinsTitle: document.getElementById('skinsTitle'),
      skinsGrid: document.getElementById('skinsGrid'),
      skinsCloseBtn: document.getElementById('skinsCloseBtn'),
      skinsDoneBtn: document.getElementById('skinsDoneBtn'),

      lbModal: document.getElementById('lbModal'),
      lbTitle: document.getElementById('lbTitle'),
      lbCloseBtn: document.getElementById('lbCloseBtn'),
      lbList: document.getElementById('lbList'),
      lbDoneBtn: document.getElementById('lbDoneBtn'),

      pauseModal: document.getElementById('pauseModal'),
      pauseTitle: document.getElementById('pauseTitle'),
      resumeBtn: document.getElementById('resumeBtn'),
      restartBtn: document.getElementById('restartBtn'),
      pauseLevelsBtn: document.getElementById('pauseLevelsBtn'),
      mainMenuBtn: document.getElementById('mainMenuBtn'),

      clearModal: document.getElementById('levelCompleteModal'),
      clearTitle: document.getElementById('clearTitle'),
      clearStars: document.getElementById('clearStars'),
      unlockBanner: document.getElementById('unlockBanner'),
      clearStats: document.getElementById('clearStats'),
      nextLevelBtn: document.getElementById('nextLevelBtn'),
      clearReplayBtn: document.getElementById('clearReplayBtn'),
      clearLevelsBtn: document.getElementById('clearLevelsBtn'),

      endlessModal: document.getElementById('endlessOverModal'),
      endlessOverTitle: document.getElementById('endlessOverTitle'),
      endlessNewBest: document.getElementById('endlessNewBest'),
      endlessStats: document.getElementById('endlessStats'),
      endlessNameInput: document.getElementById('endlessNameInput'),
      endlessSaveBtn: document.getElementById('endlessSaveBtn'),
      endlessReplayBtn: document.getElementById('endlessReplayBtn'),
      endlessLbBtn: document.getElementById('endlessLbBtn'),
      endlessMenuBtn: document.getElementById('endlessMenuBtn'),

      championModal: document.getElementById('championModal'),
      championTitle: document.getElementById('championTitle'),
      championSub: document.getElementById('championSub'),
      champEndlessBtn: document.getElementById('champEndlessBtn'),
      champLevelsBtn: document.getElementById('champLevelsBtn'),
      champMenuBtn: document.getElementById('champMenuBtn'),
    };

    const prefs = loadPrefs();
    this._bind();
    this.applyLanguage();
    this.updateMuteIcon(prefs.muted);
    this.updateMusicIcon(prefs.musicMuted);
    this.refreshTitleMeta();
    this.setScreen('title');
  }

  _bind() {
    this.el.langToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-lang]');
      if (!btn) return;
      this.onClickSfx();
      setLang(btn.dataset.lang);
      this.applyLanguage();
      this.refreshTitleMeta();
      if (!this.el.levelSelectModal.hidden) this.renderLevels();
      if (!this.el.skinsModal.hidden) this.renderSkins();
      if (!this.el.lbModal.hidden) this.renderLeaderboard();
    });

    this.el.muteBtn.addEventListener('click', () => {
      this.updateMuteIcon(this.onToggleMute());
    });
    this.el.musicBtn.addEventListener('click', () => {
      this.updateMusicIcon(this.onToggleMusic());
    });
    this.el.topLbBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.openLeaderboard();
    });
    this.el.pauseBtn.addEventListener('click', () => { this.onClickSfx(); this.onTogglePause(); });
    this.el.restartTopBtn.addEventListener('click', () => { this.onClickSfx(); this.onRestart(); });

    this.el.playBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.onStartLevel(getUnlocked());
    });
    this.el.endlessBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.onStartEndless();
    });
    this.el.levelsBtn.addEventListener('click', () => { this.onClickSfx(); this.openLevels(); });
    this.el.skinsBtn.addEventListener('click', () => { this.onClickSfx(); this.openSkins(); });
    this.el.lbBtn.addEventListener('click', () => { this.onClickSfx(); this.openLeaderboard(); });
    this.el.titleSkinsBtn.addEventListener('click', () => { this.onClickSfx(); this.openSkins(); });

    this.el.levelsCloseBtn.addEventListener('click', () => { this.onClickSfx(); this.el.levelSelectModal.hidden = true; });
    this.el.levelsBackBtn.addEventListener('click', () => { this.onClickSfx(); this.el.levelSelectModal.hidden = true; });
    this.el.levelsSkinsBtn.addEventListener('click', () => { this.onClickSfx(); this.el.levelSelectModal.hidden = true; this.openSkins(); });

    this.el.skinsCloseBtn.addEventListener('click', () => { this.onClickSfx(); this.el.skinsModal.hidden = true; });
    this.el.skinsDoneBtn.addEventListener('click', () => { this.onClickSfx(); this.el.skinsModal.hidden = true; });

    this.el.lbCloseBtn.addEventListener('click', () => { this.onClickSfx(); this.el.lbModal.hidden = true; });
    this.el.lbDoneBtn.addEventListener('click', () => { this.onClickSfx(); this.el.lbModal.hidden = true; });

    this.el.resumeBtn.addEventListener('click', () => { this.onClickSfx(); this.onResume(); });
    this.el.restartBtn.addEventListener('click', () => { this.onClickSfx(); this.onRestart(); });
    this.el.pauseLevelsBtn.addEventListener('click', () => { this.onClickSfx(); this.openLevels(); });
    this.el.mainMenuBtn.addEventListener('click', () => { this.onClickSfx(); this.onMainMenu(); });

    this.el.nextLevelBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.onStartLevel(Math.min(20, this.currentLevelNum + 1));
    });
    this.el.clearReplayBtn.addEventListener('click', () => { this.onClickSfx(); this.onRestart(); });
    this.el.clearLevelsBtn.addEventListener('click', () => { this.onClickSfx(); this.openLevels(); });

    this.el.endlessSaveBtn.addEventListener('click', () => {
      if (this.el.endlessSaveBtn.disabled) return;
      this.onClickSfx();
      addLeaderboardEntry({
        name: this.el.endlessNameInput.value,
        score: this.lastEndlessScore,
        dist: this.lastEndlessDist,
        mode: 'endless',
        skin: getEquippedSkin(),
      });
      this.el.endlessSaveBtn.disabled = true;
      this.el.endlessSaveBtn.textContent = t('savedScore');
    });
    this.el.endlessReplayBtn.addEventListener('click', () => { this.onClickSfx(); this.onStartEndless(); });
    this.el.endlessLbBtn.addEventListener('click', () => { this.onClickSfx(); this.openLeaderboard(); });
    this.el.endlessMenuBtn.addEventListener('click', () => { this.onClickSfx(); this.onMainMenu(); });

    this.el.champEndlessBtn.addEventListener('click', () => { this.onClickSfx(); this.onStartEndless(); });
    this.el.champLevelsBtn.addEventListener('click', () => { this.onClickSfx(); this.openLevels(); });
    this.el.champMenuBtn.addEventListener('click', () => { this.onClickSfx(); this.onMainMenu(); });
  }

  applyLanguage() {
    const cur = getLang();
    this.el.langToggle.querySelectorAll('button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === cur);
    });
    this.el.homeLink.textContent = t('backGames');
    this.el.titleSkinsBtn.textContent = `🎨 ${t('skins')}`;
    this.el.titleBadge.textContent = t('badge');
    this.el.titleSub.textContent = t('titleSub');
    this.el.playBtn.textContent = t('play');
    this.el.endlessBtn.textContent = t('endlessBtn');
    this.el.levelsBtn.textContent = `🗺️ ${t('levels')}`;
    this.el.skinsBtn.textContent = `🎨 ${t('skins')}`;
    this.el.lbBtn.textContent = t('lbBtn');
    this.el.controlsHint.textContent = t('controlsHint');

    this.el.levelsTitle.textContent = t('levels');
    this.el.levelsSkinsBtn.textContent = `🎨 ${t('skins')}`;
    this.el.levelsBackBtn.textContent = t('back');

    this.el.skinsTitle.textContent = t('skinPicker');
    this.el.skinsDoneBtn.textContent = t('done');

    this.el.lbTitle.textContent = t('lbTitle');
    this.el.lbDoneBtn.textContent = t('close');

    this.el.pauseTitle.textContent = t('pause');
    this.el.resumeBtn.textContent = t('resume');
    this.el.restartBtn.textContent = t('restart');
    this.el.pauseLevelsBtn.textContent = t('levels');
    this.el.mainMenuBtn.textContent = t('mainMenu');

    this.el.clearTitle.textContent = t('levelComplete');
    this.el.nextLevelBtn.textContent = t('nextLevel');
    this.el.clearReplayBtn.textContent = t('replay');
    this.el.clearLevelsBtn.textContent = t('levels');

    this.el.endlessOverTitle.textContent = t('endlessOver');
    this.el.endlessNameInput.placeholder = t('namePlaceholder');
    if (!this.el.endlessSaveBtn.disabled) this.el.endlessSaveBtn.textContent = t('saveScore');
    this.el.endlessReplayBtn.textContent = t('replay');
    this.el.endlessLbBtn.textContent = t('lbBtn');
    this.el.endlessMenuBtn.textContent = t('mainMenu');

    this.el.championTitle.textContent = t('champion');
    this.el.championSub.textContent = t('conquered');
    this.el.champEndlessBtn.textContent = t('endlessBtn');
    this.el.champLevelsBtn.textContent = t('levels');
    this.el.champMenuBtn.textContent = t('mainMenu');
  }

  refreshTitleMeta() {
    const prefs = loadPrefs();
    if (prefs.endlessBestScore > 0 || prefs.endlessBestDist > 0) {
      this.el.endlessBestPill.textContent = t('endlessBestPill', {
        score: prefs.endlessBestScore,
        dist: prefs.endlessBestDist,
      });
      this.el.endlessBestPill.hidden = false;
    } else {
      this.el.endlessBestPill.hidden = true;
    }
    const skinDef = getSkinDef(getEquippedSkin());
    this.el.titlePerkPill.textContent = `✨ ${t(skinDef.labelKey)}: ${t(skinDef.perkKey)}`;
  }

  updateMuteIcon(muted) {
    this.el.muteBtn.textContent = muted ? '🔇' : '🔊';
    this.el.muteBtn.classList.toggle('muted-btn', Boolean(muted));
  }

  updateMusicIcon(musicMuted) {
    this.el.musicBtn.textContent = musicMuted ? '🎵✕' : '🎵';
    this.el.musicBtn.classList.toggle('muted-btn', Boolean(musicMuted));
  }

  renderTitleBall(skinId, timeSec) {
    const cv = this.el.titleBallCanvas;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.save();
    ctx.translate(cv.width / 2, cv.height / 2 + Math.sin(timeSec * 3.2) * 5);
    drawSkin(ctx, skinId, 46, timeSec * 1.6);
    ctx.restore();
  }

  openLevels() {
    this.renderLevels();
    this.el.levelSelectModal.hidden = false;
  }

  renderLevels() {
    const unlocked = getUnlocked();
    this.el.levelGrid.replaceChildren();
    for (let n = 1; n <= 20; n++) {
      const locked = n > unlocked;
      const stars = getStars(n);
      const pb = getBestTime(n);
      const th = themeForLevel(n);

      const btn = el('button', `lvl-btn${locked ? ' locked' : ''}`);
      btn.type = 'button';
      btn.disabled = locked;

      const numSpan = el('span', '', locked ? '🔒' : String(n));
      const thSpan = el('span', 'lvl-theme', t(th.labelKey));
      const stSpan = el('span', 'lvl-stars', `${'⭐'.repeat(stars)}${'·'.repeat(Math.max(0, 3 - stars))}`);
      btn.append(numSpan, thSpan, stSpan);
      if (!locked && pb > 0) {
        btn.append(el('span', 'lvl-pb', `${pb.toFixed(1)}s`));
      }

      if (!locked) {
        btn.addEventListener('click', () => {
          this.onClickSfx();
          this.el.levelSelectModal.hidden = true;
          this.onStartLevel(n);
        });
      }
      this.el.levelGrid.append(btn);
    }
  }

  openSkins() {
    this.unlockedSkins = syncSkinUnlocks(SKINS);
    this.renderSkins();
    this.el.skinsModal.hidden = false;
  }

  renderSkins() {
    const equipped = getEquippedSkin();
    this.el.skinsGrid.replaceChildren();
    for (const s of SKINS) {
      const unlocked = this.unlockedSkins.includes(s.id);
      const card = el('button', `skin-card${s.id === equipped ? ' equipped' : ''}${unlocked ? '' : ' locked'}`);
      card.type = 'button';
      card.disabled = !unlocked;

      const cv = document.createElement('canvas');
      cv.width = 96;
      cv.height = 96;
      const cctx = cv.getContext('2d');
      cctx.translate(48, 48);
      drawSkin(cctx, s.id, 34, 0.4);

      const nm = el('div', 'skin-name', t(s.labelKey));
      const perk = el('div', 'skin-perk', t(s.perkKey));
      const tag = el(
        'div',
        'skin-tag',
        !unlocked ? `🔒 ${t('unlockAt', { n: s.unlockLevel })}` : (s.id === equipped ? t('equipped') : t('tapEquip')),
      );
      card.append(cv, nm, perk, tag);

      if (unlocked) {
        card.addEventListener('click', () => {
          this.onClickSfx();
          setEquippedSkin(s.id);
          if (this.onSkinChange) this.onSkinChange(s.id);
          this.refreshTitleMeta();
          this.renderSkins();
        });
      }
      this.el.skinsGrid.append(card);
    }
  }

  openLeaderboard() {
    this.renderLeaderboard();
    this.el.lbModal.hidden = false;
  }

  renderLeaderboard() {
    const rows = loadLeaderboard();
    this.el.lbList.replaceChildren();
    if (!rows.length) {
      this.el.lbList.append(el('div', 'lb-empty', t('lbEmpty')));
      return;
    }
    rows.forEach((entry, idx) => {
      const row = el('div', 'lb-row');
      const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${idx + 1}`));
      const dist = entry.dist ? ` • ${entry.dist}m` : '';
      row.append(
        el('span', 'lb-rank', medal),
        el('span', 'lb-name', entry.name),
        el('span', 'lb-score', `⭐ ${entry.score}${dist}`),
      );
      this.el.lbList.append(row);
    });
  }

  setScreen(screen) {
    const touchUi = isCoarsePointer();
    this.el.titleOverlay.hidden = screen !== 'title';
    this.el.pauseModal.hidden = screen !== 'paused';
    this.el.clearModal.hidden = screen !== 'complete';
    this.el.endlessModal.hidden = screen !== 'endlessOver';
    this.el.championModal.hidden = screen !== 'champion';
    this.el.pauseBtn.hidden = screen !== 'play';
    this.el.restartTopBtn.hidden = screen !== 'play';
    this.el.titleSkinsBtn.hidden = screen !== 'title';
    this.el.jumpBtn.hidden = !(screen === 'play' && touchUi);
    this.el.dashBtn.hidden = !(screen === 'play' && touchUi);
    if (screen === 'play') {
      this.el.levelSelectModal.hidden = true;
      this.el.skinsModal.hidden = true;
      this.el.lbModal.hidden = true;
    }
    if (screen === 'title') {
      this.refreshTitleMeta();
    }
  }

  _buildStatTile(label, value, color = '#ffffff') {
    const tile = el('div', 'stat-tile');
    const lbl = el('div', 'stat-lbl', label);
    const val = el('div', 'stat-val', String(value));
    val.style.color = color;
    tile.append(lbl, val);
    return tile;
  }

  showComplete(world, newSkinId) {
    this.currentLevelNum = world.level.n;
    this.el.clearStars.textContent = '⭐'.repeat(world.starsEarned) + '☆'.repeat(3 - world.starsEarned);
    if (newSkinId) {
      this.el.unlockBanner.textContent = t('newSkin', { name: t(`skin_${newSkinId}`) });
      this.el.unlockBanner.hidden = false;
    } else {
      this.el.unlockBanner.hidden = true;
    }
    this.el.clearStats.replaceChildren(
      this._buildStatTile(t('scoreLabel'), world.score, '#4ade80'),
      this._buildStatTile(t('ringsLabel'), `${world.ringsPassed}/${world.level.ringCount}`, '#facc15'),
      this._buildStatTile(t('timeLabel'), `${world.timeSec.toFixed(1)}s`, '#ffffff'),
      this._buildStatTile(t('comboLabel'), `${world.maxCombo}x`, '#38bdf8'),
    );
    this.setScreen('complete');
  }

  showEndlessOver(world, isNewBest) {
    this.lastEndlessScore = world.score;
    this.lastEndlessDist = world.distanceM;
    this.el.endlessNewBest.textContent = t('newBestBanner');
    this.el.endlessNewBest.hidden = !isNewBest;

    this.el.endlessStats.replaceChildren(
      this._buildStatTile(t('scoreLabel'), world.score, '#4ade80'),
      this._buildStatTile(t('distLabel'), `${world.distanceM}m`, '#38bdf8'),
      this._buildStatTile(t('ringsLabel'), world.ringsPassed, '#facc15'),
      this._buildStatTile(t('comboLabel'), `${world.maxCombo}x`, '#c084fc'),
    );

    this.el.endlessSaveBtn.disabled = false;
    this.el.endlessSaveBtn.textContent = t('saveScore');
    this.setScreen('endlessOver');
  }
}
