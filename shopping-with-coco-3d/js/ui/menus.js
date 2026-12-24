import { LEVELS, SHOPPERS } from '../data/levels.js';
import { getProduct } from '../data/products.js';
import { getLang, setLang, t } from '../i18n.js';
import { loadProgress, loadLeaderboard, addLeaderboardEntry } from '../storage.js';

export class ShopMenus {
  constructor({ onPrefsChange, onStartLevel, onResume, onRestart, onMainMenu, onToggleMute, onTogglePause, onClickSfx }) {
    this.onPrefsChange = onPrefsChange;
    this.onStartLevel = onStartLevel;
    this.onResume = onResume;
    this.onRestart = onRestart;
    this.onMainMenu = onMainMenu;
    this.onToggleMute = onToggleMute;
    this.onTogglePause = onTogglePause;
    this.onClickSfx = onClickSfx || (() => {});

    this.progress = loadProgress();
    this.selectedLevelIdx = Math.min(9, Math.max(0, this.progress.unlocked - 1));
    this.paperCollapsed = false;
    this.scoreSaved = false;
    this.lastVictoryScore = 0;

    this.el = {
      homeLink: document.getElementById('homeLink'),
      pauseBtn: document.getElementById('pauseBtn'),
      muteBtn: document.getElementById('muteBtn'),
      titleLbBtn: document.getElementById('titleLbBtn'),
      langToggle: document.getElementById('langToggle'),

      paperPanel: document.getElementById('paperShoppingList'),
      paperHeader: document.getElementById('paperHeader'),
      paperTitle: document.getElementById('paperTitle'),
      paperProgress: document.getElementById('paperProgress'),
      paperChevron: document.getElementById('paperChevron'),
      paperItems: document.getElementById('paperItems'),

      touchDPad: document.getElementById('touchDPad'),
      touchActions: document.getElementById('touchActions'),
      btnLeft: document.getElementById('btnLeft'),
      btnRight: document.getElementById('btnRight'),

      titleOverlay: document.getElementById('titleOverlay'),
      titleBadge: document.getElementById('titleBadge'),
      titleMain: document.getElementById('titleMain'),
      titleSub: document.getElementById('titleSub'),
      shopperLabel: document.getElementById('shopperLabel'),
      shopperRow: document.getElementById('shopperRow'),
      levelGridLabel: document.getElementById('levelGridLabel'),
      levelGrid: document.getElementById('levelGrid'),
      playBtn: document.getElementById('playBtn'),
      titleBestPill: document.getElementById('titleBestPill'),
      controlsHint: document.getElementById('controlsHint'),

      pauseModal: document.getElementById('pauseModal'),
      pauseTitle: document.getElementById('pauseTitle'),
      pauseHint: document.getElementById('pauseHint'),
      resumeBtn: document.getElementById('resumeBtn'),
      restartBtn: document.getElementById('restartBtn'),
      mainMenuBtn: document.getElementById('mainMenuBtn'),

      clearModal: document.getElementById('levelClearModal'),
      clearTitle: document.getElementById('clearTitle'),
      clearStars: document.getElementById('clearStars'),
      clearStats: document.getElementById('clearStats'),
      nextLevelBtn: document.getElementById('nextLevelBtn'),
      clearReplayBtn: document.getElementById('clearReplayBtn'),
      clearMenuBtn: document.getElementById('clearMenuBtn'),

      gameOverModal: document.getElementById('gameOverModal'),
      gameOverTitle: document.getElementById('gameOverTitle'),
      gameOverSub: document.getElementById('gameOverSub'),
      retryBtn: document.getElementById('retryBtn'),
      goMenuBtn: document.getElementById('goMenuBtn'),

      victoryModal: document.getElementById('victoryModal'),
      victoryTitle: document.getElementById('victoryTitle'),
      victoryStars: document.getElementById('victoryStars'),
      victoryStats: document.getElementById('victoryStats'),
      saveScoreBox: document.getElementById('saveScoreBox'),
      nameInput: document.getElementById('nameInput'),
      saveScoreBtn: document.getElementById('saveScoreBtn'),
      victoryLbBtn: document.getElementById('victoryLbBtn'),
      victoryMenuBtn: document.getElementById('victoryMenuBtn'),

      lbModal: document.getElementById('leaderboardModal'),
      lbTitle: document.getElementById('lbTitle'),
      lbList: document.getElementById('lbList'),
      lbCloseBtn: document.getElementById('lbCloseBtn'),
    };

    this._bind();
    this.renderShoppers();
    this.renderLevels();
    this.applyLanguage();
    this.updateMuteIcon(this.progress.muted);
    this.setScreen('title');
  }

  _bind() {
    this.el.langToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-lang]');
      if (!btn) return;
      this.onClickSfx();
      setLang(btn.dataset.lang);
      this.applyLanguage();
      this.renderShoppers();
      if (!this.el.lbModal.hidden) this.renderLeaderboard();
    });

    this.el.muteBtn.addEventListener('click', () => {
      const muted = this.onToggleMute();
      this.updateMuteIcon(muted);
    });

    this.el.pauseBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.onTogglePause();
    });

    this.el.titleLbBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.openLeaderboard();
    });

    this.el.paperHeader.addEventListener('click', () => {
      this.paperCollapsed = !this.paperCollapsed;
      this.el.paperPanel.classList.toggle('collapsed', this.paperCollapsed);
      this.el.paperChevron.textContent = this.paperCollapsed ? '▸' : '▾';
    });

    this.el.playBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.onStartLevel(this.selectedLevelIdx, true);
    });

    this.el.resumeBtn.addEventListener('click', () => { this.onClickSfx(); this.onResume(); });
    this.el.restartBtn.addEventListener('click', () => { this.onClickSfx(); this.onRestart(); });
    this.el.mainMenuBtn.addEventListener('click', () => { this.onClickSfx(); this.onMainMenu(); });

    this.el.nextLevelBtn.addEventListener('click', () => {
      this.onClickSfx();
      const next = Math.min(LEVELS.length - 1, this.selectedLevelIdx + 1);
      this.selectedLevelIdx = next;
      this.onStartLevel(next, false);
    });
    this.el.clearReplayBtn.addEventListener('click', () => { this.onClickSfx(); this.onRestart(); });
    this.el.clearMenuBtn.addEventListener('click', () => { this.onClickSfx(); this.onMainMenu(); });

    this.el.retryBtn.addEventListener('click', () => { this.onClickSfx(); this.onRestart(); });
    this.el.goMenuBtn.addEventListener('click', () => { this.onClickSfx(); this.onMainMenu(); });

    this.el.victoryLbBtn.addEventListener('click', () => { this.onClickSfx(); this.openLeaderboard(); });
    this.el.victoryMenuBtn.addEventListener('click', () => { this.onClickSfx(); this.onMainMenu(); });
    this.el.lbCloseBtn.addEventListener('click', () => { this.onClickSfx(); this.el.lbModal.hidden = true; });

    this.el.saveScoreBtn.addEventListener('click', () => {
      if (this.scoreSaved) return;
      this.onClickSfx();
      const name = this.el.nameInput.value.trim() || 'Coco';
      addLeaderboardEntry({ name, score: this.lastVictoryScore, levels: LEVELS.length });
      this.scoreSaved = true;
      this.el.saveScoreBtn.textContent = t('saved');
      this.el.saveScoreBtn.disabled = true;
      this.el.nameInput.disabled = true;
      this.openLeaderboard();
    });
  }

  refreshProgress() {
    this.progress = loadProgress();
    this.renderLevels();
    this.el.titleBestPill.textContent = `🏆 ${this.progress.bestScore}`;
  }

  renderShoppers() {
    this.el.shopperRow.innerHTML = '';
    for (const sh of SHOPPERS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip-btn${this.progress.shopper === sh.id ? ' active' : ''}`;
      btn.textContent = `${sh.icon} ${t(sh.labelKey)}`;
      btn.addEventListener('click', () => {
        this.onClickSfx();
        this.progress.shopper = sh.id;
        this.onPrefsChange({ shopper: sh.id });
        this.renderShoppers();
      });
      this.el.shopperRow.appendChild(btn);
    }
  }

  renderLevels() {
    this.el.levelGrid.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const locked = idx + 1 > this.progress.unlocked;
      const stars = this.progress.stars[idx] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lvl-btn ${lvl.store}${idx === this.selectedLevelIdx ? ' active' : ''}${locked ? ' locked' : ''}`;
      btn.disabled = locked;
      btn.innerHTML = `
        <span>${locked ? '🔒' : lvl.id}</span>
        <span class="lvl-store">${lvl.store === 'lidl' ? 'LIDL' : 'KFL'}</span>
        <span class="lvl-stars">${'⭐'.repeat(stars)}${'·'.repeat(Math.max(0, 3 - stars))}</span>
      `;
      if (!locked) {
        btn.addEventListener('click', () => {
          this.onClickSfx();
          this.selectedLevelIdx = idx;
          this.renderLevels();
        });
      }
      this.el.levelGrid.appendChild(btn);
    });
  }

  applyLanguage() {
    const cur = getLang();
    this.el.langToggle.querySelectorAll('button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === cur);
    });

    this.el.homeLink.textContent = t('backGames');
    this.el.titleLbBtn.textContent = t('topScores');
    this.el.titleBadge.textContent = t('badge');
    this.el.titleSub.textContent = t('titleSub');
    this.el.shopperLabel.textContent = t('shopperLabel');
    this.el.levelGridLabel.textContent = t('levelGridLabel');
    this.el.playBtn.textContent = t('play');
    this.el.controlsHint.textContent = t('controlsHint');
    this.el.titleBestPill.textContent = `🏆 ${this.progress.bestScore}`;
    this.el.paperTitle.textContent = t('paperTitle');

    this.el.pauseTitle.textContent = t('paused');
    this.el.pauseHint.textContent = t('pausedHint');
    this.el.resumeBtn.textContent = t('resume');
    this.el.restartBtn.textContent = t('restart');
    this.el.mainMenuBtn.textContent = t('mainMenu');

    this.el.clearTitle.textContent = t('levelClear');
    this.el.nextLevelBtn.textContent = t('nextLevel');
    this.el.clearReplayBtn.textContent = t('replay');
    this.el.clearMenuBtn.textContent = t('menu');

    this.el.gameOverTitle.textContent = t('gameOver');
    this.el.gameOverSub.textContent = t('gameOverSub');
    this.el.retryBtn.textContent = t('tryAgain');
    this.el.goMenuBtn.textContent = t('menu');

    this.el.victoryTitle.textContent = t('victory');
    this.el.nameInput.placeholder = t('namePlaceholder');
    this.el.saveScoreBtn.textContent = this.scoreSaved ? t('saved') : t('save');
    this.el.victoryLbBtn.textContent = t('top10');
    this.el.victoryMenuBtn.textContent = t('menu');
    this.el.lbTitle.textContent = t('lbTitle');
    this.el.lbCloseBtn.textContent = t('close');
  }

  updateMuteIcon(muted) {
    this.el.muteBtn.textContent = muted ? '🔇' : '🔊';
  }

  updatePaperList(world) {
    if (!world) return;
    const isRo = getLang() === 'ro';
    let done = 0;
    const html = world.level.targetItems.map((id) => {
      const prod = getProduct(id);
      if (!prod) return '';
      const ok = world.player.cart.includes(id);
      if (ok) done++;
      const name = isRo ? prod.nameRo : prod.name;
      return `<div class="paper-item${ok ? ' checked' : ''}"><span class="check-box">${ok ? '☑' : '☐'}</span><span>${prod.icon} ${name}</span></div>`;
    }).join('');
    this.el.paperItems.innerHTML = html;
    this.el.paperProgress.textContent = `${done}/${world.level.targetItems.length}`;
  }

  updateTurnButtons(canL, canR) {
    this.el.btnLeft.classList.toggle('available', Boolean(canL));
    this.el.btnRight.classList.toggle('available', Boolean(canR));
  }

  setScreen(screen) {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.el.titleOverlay.hidden = screen !== 'title';
    this.el.pauseModal.hidden = screen !== 'paused';
    this.el.clearModal.hidden = screen !== 'level_clear';
    this.el.gameOverModal.hidden = screen !== 'game_over';
    this.el.victoryModal.hidden = screen !== 'victory';
    this.el.paperPanel.hidden = screen !== 'play';
    this.el.pauseBtn.hidden = screen !== 'play';
    this.el.titleLbBtn.hidden = screen !== 'title';
    this.el.touchDPad.hidden = !(screen === 'play' && isTouch);
    this.el.touchActions.hidden = !(screen === 'play' && isTouch);
    if (screen === 'title') {
      this.el.lbModal.hidden = true;
      this.refreshProgress();
    }
  }

  showLevelClear(world) {
    this.selectedLevelIdx = world.levelIdx;
    this.el.clearStars.textContent = '⭐'.repeat(world.starsEarned) + '☆'.repeat(3 - world.starsEarned);
    this.el.clearStats.innerHTML = `
      <div class="stat-tile"><div class="stat-lbl">${t('scoreLabel')}</div><div class="stat-val" style="color:#4ade80">${world.score}</div></div>
      <div class="stat-tile"><div class="stat-lbl">${t('timeBonusLabel')}</div><div class="stat-val" style="color:#facc15">+${world.timeBonus}</div></div>
      <div class="stat-tile"><div class="stat-lbl">${t('mistakesLabel')}</div><div class="stat-val">${world.mistakes}</div></div>
      <div class="stat-tile"><div class="stat-lbl">${t('streakLabel')}</div><div class="stat-val" style="color:#38bdf8">${world.maxStreak}x</div></div>
    `;
    this.setScreen('level_clear');
  }

  showVictory(world) {
    this.scoreSaved = false;
    this.lastVictoryScore = world.score;
    this.el.saveScoreBtn.disabled = false;
    this.el.nameInput.disabled = false;
    this.el.saveScoreBtn.textContent = t('save');
    this.el.victoryStars.textContent = '🏆 ' + '⭐'.repeat(world.starsEarned);
    this.el.victoryStats.innerHTML = `
      <div class="stat-tile"><div class="stat-lbl">${t('scoreLabel')}</div><div class="stat-val" style="color:#facc15">${world.score}</div></div>
      <div class="stat-tile"><div class="stat-lbl">${t('streakLabel')}</div><div class="stat-val" style="color:#38bdf8">${world.maxStreak}x</div></div>
    `;
    this.setScreen('victory');
  }

  renderLeaderboard() {
    this.el.lbTitle.textContent = t('lbTitle');
    const board = loadLeaderboard();
    if (!board.length) {
      this.el.lbList.innerHTML = `<div class="lb-empty">${t('noScoresYet')}</div>`;
      return;
    }
    this.el.lbList.innerHTML = board.slice(0, 10).map((e, i) => {
      const badge = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `#${i + 1}`));
      const safe = String(e.name || 'Coco').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return `<div class="lb-row"><span class="lb-rank">${badge}</span><span class="lb-name">${safe}</span><span class="lb-score">${e.score || 0}</span></div>`;
    }).join('');
  }

  openLeaderboard() {
    this.renderLeaderboard();
    this.el.lbModal.hidden = false;
  }
}
