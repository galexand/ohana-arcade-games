import { SKINS, drawSkin } from '../data/skins.js';
import { themeForLevel } from '../data/themes.js';
import { getLang, setLang, t } from '../i18n.js';
import { getUnlocked, getStars, getEquippedSkin, setEquippedSkin, syncSkinUnlocks, loadPrefs } from '../storage.js';

export class RingsMenus {
  constructor({ onStartLevel, onResume, onRestart, onMainMenu, onToggleMute, onTogglePause, onSkinChange, onClickSfx }) {
    this.onStartLevel = onStartLevel;
    this.onResume = onResume;
    this.onRestart = onRestart;
    this.onMainMenu = onMainMenu;
    this.onToggleMute = onToggleMute;
    this.onTogglePause = onTogglePause;
    this.onSkinChange = onSkinChange;
    this.onClickSfx = onClickSfx || (() => {});

    this.currentLevelNum = 1;
    this.unlockedSkins = syncSkinUnlocks(SKINS);

    this.el = {
      homeLink: document.getElementById('homeLink'),
      pauseBtn: document.getElementById('pauseBtn'),
      restartTopBtn: document.getElementById('restartTopBtn'),
      muteBtn: document.getElementById('muteBtn'),
      titleSkinsBtn: document.getElementById('titleSkinsBtn'),
      langToggle: document.getElementById('langToggle'),
      jumpBtn: document.getElementById('jumpBtn'),

      titleOverlay: document.getElementById('titleOverlay'),
      titleBadge: document.getElementById('titleBadge'),
      titleSub: document.getElementById('titleSub'),
      titleBallCanvas: document.getElementById('titleBallCanvas'),
      playBtn: document.getElementById('playBtn'),
      levelsBtn: document.getElementById('levelsBtn'),
      skinsBtn: document.getElementById('skinsBtn'),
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

      championModal: document.getElementById('championModal'),
      championTitle: document.getElementById('championTitle'),
      championSub: document.getElementById('championSub'),
      champLevelsBtn: document.getElementById('champLevelsBtn'),
      champMenuBtn: document.getElementById('champMenuBtn'),
    };

    this._bind();
    this.applyLanguage();
    this.updateMuteIcon(loadPrefs().muted);
    this.setScreen('title');
  }

  _bind() {
    this.el.langToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-lang]');
      if (!btn) return;
      this.onClickSfx();
      setLang(btn.dataset.lang);
      this.applyLanguage();
      if (!this.el.levelSelectModal.hidden) this.renderLevels();
      if (!this.el.skinsModal.hidden) this.renderSkins();
    });

    this.el.muteBtn.addEventListener('click', () => {
      this.updateMuteIcon(this.onToggleMute());
    });
    this.el.pauseBtn.addEventListener('click', () => { this.onClickSfx(); this.onTogglePause(); });
    this.el.restartTopBtn.addEventListener('click', () => { this.onClickSfx(); this.onRestart(); });

    this.el.playBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.onStartLevel(getUnlocked());
    });
    this.el.levelsBtn.addEventListener('click', () => { this.onClickSfx(); this.openLevels(); });
    this.el.skinsBtn.addEventListener('click', () => { this.onClickSfx(); this.openSkins(); });
    this.el.titleSkinsBtn.addEventListener('click', () => { this.onClickSfx(); this.openSkins(); });

    this.el.levelsCloseBtn.addEventListener('click', () => { this.onClickSfx(); this.el.levelSelectModal.hidden = true; });
    this.el.levelsBackBtn.addEventListener('click', () => { this.onClickSfx(); this.el.levelSelectModal.hidden = true; });
    this.el.levelsSkinsBtn.addEventListener('click', () => { this.onClickSfx(); this.el.levelSelectModal.hidden = true; this.openSkins(); });

    this.el.skinsCloseBtn.addEventListener('click', () => { this.onClickSfx(); this.el.skinsModal.hidden = true; });
    this.el.skinsDoneBtn.addEventListener('click', () => { this.onClickSfx(); this.el.skinsModal.hidden = true; });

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
    this.el.levelsBtn.textContent = `🗺️ ${t('levels')}`;
    this.el.skinsBtn.textContent = `🎨 ${t('skins')}`;
    this.el.controlsHint.textContent = t('controlsHint');

    this.el.levelsTitle.textContent = t('levels');
    this.el.levelsSkinsBtn.textContent = `🎨 ${t('skins')}`;
    this.el.levelsBackBtn.textContent = t('back');

    this.el.skinsTitle.textContent = t('skinPicker');
    this.el.skinsDoneBtn.textContent = t('done');

    this.el.pauseTitle.textContent = t('pause');
    this.el.resumeBtn.textContent = t('resume');
    this.el.restartBtn.textContent = t('restart');
    this.el.pauseLevelsBtn.textContent = t('levels');
    this.el.mainMenuBtn.textContent = t('mainMenu');

    this.el.clearTitle.textContent = t('levelComplete');
    this.el.nextLevelBtn.textContent = t('nextLevel');
    this.el.clearReplayBtn.textContent = t('replay');
    this.el.clearLevelsBtn.textContent = t('levels');

    this.el.championTitle.textContent = t('champion');
    this.el.championSub.textContent = t('conquered');
    this.el.champLevelsBtn.textContent = t('levels');
    this.el.champMenuBtn.textContent = t('mainMenu');
  }

  updateMuteIcon(muted) {
    this.el.muteBtn.textContent = muted ? '🔇' : '🔊';
  }

  renderTitleBall(skinId, timeSec) {
    const cv = this.el.titleBallCanvas;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.save();
    ctx.translate(cv.width / 2, cv.height / 2 + Math.sin(timeSec * 3.2) * 5);
    drawSkin(ctx, skinId, 48, timeSec * 1.6);
    ctx.restore();
  }

  openLevels() {
    this.renderLevels();
    this.el.levelSelectModal.hidden = false;
  }

  renderLevels() {
    const unlocked = getUnlocked();
    this.el.levelGrid.innerHTML = '';
    for (let n = 1; n <= 20; n++) {
      const locked = n > unlocked;
      const stars = getStars(n);
      const th = themeForLevel(n);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lvl-btn${locked ? ' locked' : ''}`;
      btn.disabled = locked;
      btn.innerHTML = `
        <span>${locked ? '🔒' : n}</span>
        <span class="lvl-theme">${t(th.labelKey)}</span>
        <span class="lvl-stars">${'⭐'.repeat(stars)}${'·'.repeat(Math.max(0, 3 - stars))}</span>
      `;
      if (!locked) {
        btn.addEventListener('click', () => {
          this.onClickSfx();
          this.el.levelSelectModal.hidden = true;
          this.onStartLevel(n);
        });
      }
      this.el.levelGrid.appendChild(btn);
    }
  }

  openSkins() {
    this.unlockedSkins = syncSkinUnlocks(SKINS);
    this.renderSkins();
    this.el.skinsModal.hidden = false;
  }

  renderSkins() {
    const equipped = getEquippedSkin();
    this.el.skinsGrid.innerHTML = '';
    for (const s of SKINS) {
      const unlocked = this.unlockedSkins.includes(s.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `skin-card${s.id === equipped ? ' equipped' : ''}${unlocked ? '' : ' locked'}`;
      card.disabled = !unlocked;

      const cv = document.createElement('canvas');
      cv.width = 96;
      cv.height = 96;
      const cctx = cv.getContext('2d');
      cctx.translate(48, 48);
      drawSkin(cctx, s.id, 34, 0.4);
      card.appendChild(cv);

      const nm = document.createElement('div');
      nm.className = 'skin-name';
      nm.textContent = t(s.labelKey);
      card.appendChild(nm);

      const tag = document.createElement('div');
      tag.className = 'skin-tag';
      tag.textContent = !unlocked
        ? `🔒 ${t('unlockAt', { n: s.unlockLevel })}`
        : (s.id === equipped ? t('equipped') : t('tapEquip'));
      card.appendChild(tag);

      if (unlocked) {
        card.addEventListener('click', () => {
          this.onClickSfx();
          setEquippedSkin(s.id);
          if (this.onSkinChange) this.onSkinChange(s.id);
          this.renderSkins();
        });
      }
      this.el.skinsGrid.appendChild(card);
    }
  }

  setScreen(screen) {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.el.titleOverlay.hidden = screen !== 'title';
    this.el.pauseModal.hidden = screen !== 'paused';
    this.el.clearModal.hidden = screen !== 'complete';
    this.el.championModal.hidden = screen !== 'champion';
    this.el.pauseBtn.hidden = screen !== 'play';
    this.el.restartTopBtn.hidden = screen !== 'play';
    this.el.titleSkinsBtn.hidden = screen !== 'title';
    this.el.jumpBtn.hidden = !(screen === 'play' && isTouch);
    if (screen === 'play') {
      this.el.levelSelectModal.hidden = true;
      this.el.skinsModal.hidden = true;
    }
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
    this.el.clearStats.innerHTML = `
      <div class="stat-tile"><div class="stat-lbl">${t('scoreLabel')}</div><div class="stat-val" style="color:#4ade80">${world.score}</div></div>
      <div class="stat-tile"><div class="stat-lbl">${t('ringsLabel')}</div><div class="stat-val" style="color:#facc15">${world.ringsPassed}/${world.level.ringCount}</div></div>
      <div class="stat-tile"><div class="stat-lbl">${t('timeLabel')}</div><div class="stat-val">${world.timeSec.toFixed(1)}s</div></div>
      <div class="stat-tile"><div class="stat-lbl">${t('comboLabel')}</div><div class="stat-val" style="color:#38bdf8">${world.maxCombo}x</div></div>
    `;
    this.setScreen('complete');
  }
}
