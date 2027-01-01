import { el, isCoarsePointer, setHidden, setText } from '../../../shared/engine.js';
import { LEVELS, SHOPPERS } from '../data/levels.js';
import { getProduct } from '../data/products.js';
import { getLang, setLang, t } from '../i18n.js';
import { loadProgress, loadLeaderboard, addLeaderboardEntry } from '../storage.js';

export class ShopMenus {
  constructor({
    onPrefsChange,
    onStartLevel,
    onPingProduct,
    onResume,
    onRestart,
    onMainMenu,
    onToggleMute,
    onToggleMusic,
    onTogglePause,
    onClickSfx,
  }) {
    this.onPrefsChange = onPrefsChange;
    this.onStartLevel = onStartLevel;
    this.onPingProduct = onPingProduct;
    this.onResume = onResume;
    this.onRestart = onRestart;
    this.onMainMenu = onMainMenu;
    this.onToggleMute = onToggleMute;
    this.onToggleMusic = onToggleMusic;
    this.onTogglePause = onTogglePause;
    this.onClickSfx = onClickSfx || (() => {});

    this.progress = loadProgress();
    this.gameMode = 'campaign';
    this.selectedLevelIdx = Math.min(9, Math.max(0, this.progress.unlocked - 1));
    this.paperCollapsed = false;
    this.scoreSaved = false;
    this.lastVictoryScore = 0;
    this.lastVictoryLevels = 10;

    this.el = {
      homeLink: document.getElementById('homeLink'),
      pauseBtn: document.getElementById('pauseBtn'),
      musicBtn: document.getElementById('musicBtn'),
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
      modeRow: document.getElementById('modeRow'),
      sweepDescBox: document.getElementById('sweepDescBox'),
      shopperLabel: document.getElementById('shopperLabel'),
      shopperRow: document.getElementById('shopperRow'),
      levelGroup: document.getElementById('levelGroup'),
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
    this.renderModeTabs();
    this.renderShoppers();
    this.renderLevels();
    this.applyLanguage();
    this.updateAudioIcons(this.progress.muted, this.progress.musicMuted);
    this.setScreen('title');
  }

  _bind() {
    this.el.langToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-lang]');
      if (!btn) return;
      this.onClickSfx();
      setLang(btn.dataset.lang);
      this.applyLanguage();
      this.renderModeTabs();
      this.renderShoppers();
      if (!this.el.lbModal.hidden) this.renderLeaderboard();
    });

    this.el.musicBtn?.addEventListener('click', () => {
      const st = this.onToggleMusic?.();
      if (st) this.updateAudioIcons(st.muted, st.musicMuted);
    });

    this.el.muteBtn.addEventListener('click', () => {
      const st = this.onToggleMute();
      if (typeof st === 'object') this.updateAudioIcons(st.muted, st.musicMuted);
      else this.updateAudioIcons(st, false);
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
      this.onStartLevel(this.selectedLevelIdx, true, this.gameMode);
    });

    this.el.resumeBtn.addEventListener('click', () => { this.onClickSfx(); this.onResume(); });
    this.el.restartBtn.addEventListener('click', () => { this.onClickSfx(); this.onRestart(); });
    this.el.mainMenuBtn.addEventListener('click', () => { this.onClickSfx(); this.onMainMenu(); });

    this.el.nextLevelBtn.addEventListener('click', () => {
      this.onClickSfx();
      const next = Math.min(LEVELS.length - 1, this.selectedLevelIdx + 1);
      this.selectedLevelIdx = next;
      this.onStartLevel(next, false, 'campaign');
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
      addLeaderboardEntry({ name, score: this.lastVictoryScore, levels: this.lastVictoryLevels });
      this.scoreSaved = true;
      this.el.saveScoreBtn.textContent = t('saved');
      this.el.saveScoreBtn.disabled = true;
      this.el.nameInput.disabled = true;
      this.openLeaderboard();
    });
  }

  refreshProgress() {
    this.progress = loadProgress();
    this.renderModeTabs();
    this.renderLevels();
    this.applyLanguage();
  }

  renderModeTabs() {
    if (!this.el.modeRow) return;
    this.el.modeRow.textContent = '';
    for (const [m, key] of [['campaign', 'modeCampaign'], ['sweep', 'modeSweep']]) {
      const btn = el('button', `chip-btn${this.gameMode === m ? ' active' : ''}`, t(key));
      btn.type = 'button';
      btn.addEventListener('click', () => {
        this.onClickSfx();
        this.gameMode = m;
        this.renderModeTabs();
        this.applyLanguage();
      });
      this.el.modeRow.appendChild(btn);
    }
    setHidden(this.el.levelGroup, this.gameMode === 'sweep');
    setHidden(this.el.sweepDescBox, this.gameMode !== 'sweep');
  }

  renderShoppers() {
    this.el.shopperRow.textContent = '';
    for (const sh of SHOPPERS) {
      const btn = el('button', `chip-btn shopper-chip${this.progress.shopper === sh.id ? ' active' : ''}`);
      btn.type = 'button';
      btn.append(
        el('span', 'sh-top', `${sh.icon} ${t(sh.labelKey)}`),
        el('span', 'sh-perk', t(sh.perkKey)),
      );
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
    this.el.levelGrid.textContent = '';
    LEVELS.forEach((lvl, idx) => {
      const locked = idx + 1 > this.progress.unlocked;
      const stars = this.progress.stars[idx] || 0;
      const btn = el('button', `lvl-btn ${lvl.store}${idx === this.selectedLevelIdx ? ' active' : ''}${locked ? ' locked' : ''}`);
      btn.type = 'button';
      btn.disabled = locked;
      btn.append(
        el('span', '', locked ? '🔒' : String(lvl.id)),
        el('span', 'lvl-store', lvl.store === 'lidl' ? 'LIDL' : 'KFL'),
        el('span', 'lvl-stars', `${'⭐'.repeat(stars)}${'·'.repeat(Math.max(0, 3 - stars))}`),
      );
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

    setText(this.el.homeLink, t('backGames'));
    setText(this.el.titleLbBtn, t('topScores'));
    setText(this.el.titleBadge, t('badge'));
    setText(this.el.titleSub, t('titleSub'));
    setText(this.el.shopperLabel, t('shopperLabel'));
    setText(this.el.levelGridLabel, t('levelGridLabel'));
    setText(this.el.playBtn, this.gameMode === 'sweep' ? t('playSweep') : t('play'));
    setText(this.el.controlsHint, t('controlsHint'));
    setText(this.el.titleBestPill, `🏆 ${this.progress.bestScore}`);
    setText(this.el.paperTitle, t('paperTitle'));
    if (this.el.sweepDescBox) {
      setText(
        this.el.sweepDescBox,
        t('sweepDesc', {
          wave: this.progress.bestSweepWave || 0,
          score: this.progress.bestSweepScore || 0,
        }),
      );
    }

    setText(this.el.pauseTitle, t('paused'));
    setText(this.el.pauseHint, t('pausedHint'));
    setText(this.el.resumeBtn, t('resume'));
    setText(this.el.restartBtn, t('restart'));
    setText(this.el.mainMenuBtn, t('mainMenu'));

    setText(this.el.clearTitle, t('levelClear'));
    setText(this.el.nextLevelBtn, t('nextLevel'));
    setText(this.el.clearReplayBtn, t('replay'));
    setText(this.el.clearMenuBtn, t('menu'));

    setText(this.el.gameOverTitle, t('gameOver'));
    setText(this.el.gameOverSub, t('gameOverSub'));
    setText(this.el.retryBtn, t('tryAgain'));
    setText(this.el.goMenuBtn, t('menu'));

    setText(this.el.victoryTitle, t('victory'));
    this.el.nameInput.placeholder = t('namePlaceholder');
    setText(this.el.saveScoreBtn, this.scoreSaved ? t('saved') : t('save'));
    setText(this.el.victoryLbBtn, t('top10'));
    setText(this.el.victoryMenuBtn, t('menu'));
    setText(this.el.lbTitle, t('lbTitle'));
    setText(this.el.lbCloseBtn, t('close'));
  }

  updateAudioIcons(muted, musicMuted = false) {
    this.el.muteBtn.textContent = muted ? '🔇' : '🔊';
    if (this.el.musicBtn) {
      const mOff = muted || musicMuted;
      this.el.musicBtn.textContent = mOff ? '🎵' : '🎶';
      this.el.musicBtn.style.opacity = mOff ? '0.48' : '1';
      this.el.musicBtn.title = mOff ? t('musicOff') : t('musicOn');
    }
  }

  updatePaperList(world) {
    if (!world) return;
    const isRo = getLang() === 'ro';
    let done = 0;
    this.el.paperItems.textContent = '';
    for (const id of world.level.targetItems) {
      const prod = getProduct(id);
      if (!prod) continue;
      const ok = world.player.cart.includes(id);
      if (ok) done++;
      const name = isRo ? prod.nameRo : prod.name;
      const row = el('div', `paper-item${ok ? ' checked' : ' clickable'}`);
      row.append(
        el('span', 'check-box', ok ? '☑' : '☐'),
        el('span', '', `${prod.icon} ${name}`),
      );
      if (!ok) {
        row.addEventListener('click', () => {
          this.onClickSfx();
          this.onPingProduct?.(id);
        });
      }
      this.el.paperItems.appendChild(row);
    }
    setText(this.el.paperProgress, `${done}/${world.level.targetItems.length}`);
  }

  updateTurnButtons(canL, canR) {
    this.el.btnLeft.classList.toggle('available', Boolean(canL));
    this.el.btnRight.classList.toggle('available', Boolean(canR));
  }

  setScreen(screen) {
    const isTouch = isCoarsePointer() || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setHidden(this.el.titleOverlay, screen !== 'title');
    setHidden(this.el.pauseModal, screen !== 'paused');
    setHidden(this.el.clearModal, screen !== 'level_clear');
    setHidden(this.el.gameOverModal, screen !== 'game_over');
    setHidden(this.el.victoryModal, screen !== 'victory');
    setHidden(this.el.paperPanel, screen !== 'play');
    setHidden(this.el.pauseBtn, screen !== 'play');
    setHidden(this.el.titleLbBtn, screen !== 'title');
    setHidden(this.el.touchDPad, !(screen === 'play' && isTouch));
    setHidden(this.el.touchActions, !(screen === 'play' && isTouch));
    if (screen === 'title') {
      setHidden(this.el.lbModal, true);
      this.refreshProgress();
    }
  }

  _makeStatTile(label, val, color = '#fff') {
    const tile = el('div', 'stat-tile');
    const valNode = el('div', 'stat-val', String(val));
    valNode.style.color = color;
    tile.append(el('div', 'stat-lbl', label), valNode);
    return tile;
  }

  showLevelClear(world) {
    this.selectedLevelIdx = world.levelIdx;
    setText(this.el.clearStars, '⭐'.repeat(world.starsEarned) + '☆'.repeat(3 - world.starsEarned));
    this.el.clearStats.textContent = '';
    this.el.clearStats.append(
      this._makeStatTile(t('scoreLabel'), world.score, '#4ade80'),
      this._makeStatTile(t('timeBonusLabel'), `+${world.timeBonus}`, '#facc15'),
      this._makeStatTile(t('mistakesLabel'), world.mistakes, '#fff'),
      this._makeStatTile(t('streakLabel'), `${world.maxStreak}x`, '#38bdf8'),
    );
    this.setScreen('level_clear');
  }

  showSweepOver(world) {
    if (world.score > 0 && world.wavesCleared > 0) {
      this.scoreSaved = false;
      this.lastVictoryScore = world.score;
      this.lastVictoryLevels = world.wavesCleared;
      this.el.saveScoreBtn.disabled = false;
      this.el.nameInput.disabled = false;
      setText(this.el.victoryTitle, t('sweepOverTitle'));
      setText(this.el.victoryStars, `⚡ ${world.wavesCleared}`);
      this.el.victoryStats.textContent = '';
      this.el.victoryStats.append(
        this._makeStatTile(t('scoreLabel'), world.score, '#facc15'),
        this._makeStatTile(t('streakLabel'), `${world.maxStreak}x`, '#38bdf8'),
      );
      this.setScreen('victory');
      return;
    }
    setText(this.el.gameOverTitle, t('sweepOverTitle'));
    setText(this.el.gameOverSub, t('sweepOverSub', { waves: world.wavesCleared, score: world.score }));
    this.setScreen('game_over');
  }

  showVictory(world) {
    this.scoreSaved = false;
    this.lastVictoryScore = world.score;
    this.lastVictoryLevels = LEVELS.length;
    this.el.saveScoreBtn.disabled = false;
    this.el.nameInput.disabled = false;
    setText(this.el.victoryTitle, t('victory'));
    setText(this.el.saveScoreBtn, t('save'));
    setText(this.el.victoryStars, '🏆 ' + '⭐'.repeat(world.starsEarned));
    this.el.victoryStats.textContent = '';
    this.el.victoryStats.append(
      this._makeStatTile(t('scoreLabel'), world.score, '#facc15'),
      this._makeStatTile(t('streakLabel'), `${world.maxStreak}x`, '#38bdf8'),
    );
    this.setScreen('victory');
  }

  renderLeaderboard() {
    setText(this.el.lbTitle, t('lbTitle'));
    const board = loadLeaderboard();
    this.el.lbList.textContent = '';
    if (!board.length) {
      this.el.lbList.appendChild(el('div', 'lb-empty', t('noScoresYet')));
      return;
    }
    board.slice(0, 10).forEach((entry, i) => {
      const badge = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `#${i + 1}`));
      const row = el('div', 'lb-row');
      row.append(
        el('span', 'lb-rank', badge),
        el('span', 'lb-name', String(entry.name || 'Coco')),
        el('span', 'lb-score', String(entry.score || 0)),
      );
      this.el.lbList.appendChild(row);
    });
  }

  openLeaderboard() {
    this.renderLeaderboard();
    setHidden(this.el.lbModal, false);
  }
}
