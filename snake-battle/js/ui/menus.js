import { PLAYER_SKINS } from '../data/skins.js';
import { ARENAS } from '../data/arenas.js';
import { getLang, setLang, t } from '../i18n.js';
import { getBest, loadLeaderboard, addLeaderboardEntry } from '../storage.js';

const MODES = [
  { id: 'endless', icon: '♾️', labelKey: 'modeEndless' },
  { id: 'boss', icon: '👑', labelKey: 'modeBoss' },
  { id: '2p', icon: '👥', labelKey: 'mode2p' },
];

export class MenuUI {
  constructor({ prefs, onPrefsChange, onStart, onResume, onRestart, onMainMenu, onToggleMute, onTogglePause, onClickSfx }) {
    this.prefs = prefs;
    this.onPrefsChange = onPrefsChange;
    this.onStart = onStart;
    this.onResume = onResume;
    this.onRestart = onRestart;
    this.onMainMenu = onMainMenu;
    this.onToggleMute = onToggleMute;
    this.onTogglePause = onTogglePause;
    this.onClickSfx = onClickSfx || (() => {});

    this.state = 'title';
    this.scoreSavedForRun = false;
    this.lastRunMeta = null;

    this.el = {
      homeLink: document.getElementById('homeLink'),
      pauseBtn: document.getElementById('pauseBtn'),
      muteBtn: document.getElementById('muteBtn'),
      titleLbBtn: document.getElementById('titleLbBtn'),
      langToggle: document.getElementById('langToggle'),
      boostBtn: document.getElementById('boostBtn'),

      titleOverlay: document.getElementById('titleOverlay'),
      titleBadge: document.getElementById('titleBadge'),
      title1: document.getElementById('title1'),
      title2: document.getElementById('title2'),
      titleSub: document.getElementById('titleSub'),
      modeLabel: document.getElementById('modeLabel'),
      skinLabel: document.getElementById('skinLabel'),
      arenaLabel: document.getElementById('arenaLabel'),
      modeRow: document.getElementById('modeRow'),
      skinRow: document.getElementById('skinRow'),
      arenaRow: document.getElementById('arenaRow'),
      playBtn: document.getElementById('playBtn'),
      titleBestPill: document.getElementById('titleBestPill'),
      controlsHint: document.getElementById('controlsHint'),

      pauseModal: document.getElementById('pauseModal'),
      pauseTitle: document.getElementById('pauseTitle'),
      resumeBtn: document.getElementById('resumeBtn'),
      pauseLbBtn: document.getElementById('pauseLbBtn'),
      restartBtn: document.getElementById('restartBtn'),
      mainMenuBtn: document.getElementById('mainMenuBtn'),

      gameOverModal: document.getElementById('gameOverModal'),
      gameOverTitle: document.getElementById('gameOverTitle'),
      gameOverReason: document.getElementById('gameOverReason'),
      newBestBanner: document.getElementById('newBestBanner'),
      gameOverStats: document.getElementById('gameOverStats'),
      saveScoreBox: document.getElementById('saveScoreBox'),
      nameInput: document.getElementById('nameInput'),
      saveScoreBtn: document.getElementById('saveScoreBtn'),
      playAgainBtn: document.getElementById('playAgainBtn'),
      goLbBtn: document.getElementById('goLbBtn'),
      goMenuBtn: document.getElementById('goMenuBtn'),

      leaderboardModal: document.getElementById('leaderboardModal'),
      lbTitle: document.getElementById('lbTitle'),
      lbList: document.getElementById('lbList'),
      lbCloseBtn: document.getElementById('lbCloseBtn'),
    };

    this._bind();
    this.renderChips();
    this.applyLanguage();
    this.updateMuteIcon(this.prefs.muted);
    this.setState('title');
  }

  _bind() {
    this.el.langToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-lang]');
      if (!btn) return;
      this.onClickSfx();
      setLang(btn.dataset.lang);
      this.applyLanguage();
      this.renderChips();
      if (!this.el.leaderboardModal.hidden) this.renderLeaderboard();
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

    this.el.playBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.onStart();
    });

    this.el.resumeBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.onResume();
    });

    this.el.restartBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.onRestart();
    });

    this.el.mainMenuBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.onMainMenu();
    });

    this.el.pauseLbBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.openLeaderboard();
    });

    this.el.playAgainBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.onRestart();
    });

    this.el.goLbBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.openLeaderboard();
    });

    this.el.goMenuBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.onMainMenu();
    });

    this.el.lbCloseBtn.addEventListener('click', () => {
      this.onClickSfx();
      this.el.leaderboardModal.hidden = true;
    });

    this.el.saveScoreBtn.addEventListener('click', () => {
      if (this.scoreSavedForRun || !this.lastRunMeta) return;
      this.onClickSfx();
      const name = this.el.nameInput.value.trim() || 'Slither';
      addLeaderboardEntry({
        name,
        score: this.lastRunMeta.score,
        length: this.lastRunMeta.maxLen,
        kills: this.lastRunMeta.kills,
        mode: this.lastRunMeta.mode,
        skin: this.lastRunMeta.skin,
      });
      this.scoreSavedForRun = true;
      this.el.saveScoreBtn.textContent = t('saved');
      this.el.saveScoreBtn.disabled = true;
      this.el.nameInput.disabled = true;
      this.openLeaderboard();
    });

    this.el.nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.el.saveScoreBtn.click();
    });
  }

  renderChips() {
    this.el.modeRow.innerHTML = '';
    for (const m of MODES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip-btn${this.prefs.mode === m.id ? ' active' : ''}`;
      btn.textContent = `${m.icon} ${t(m.labelKey)}`;
      btn.addEventListener('click', () => {
        this.onClickSfx();
        this.prefs.mode = m.id;
        this.onPrefsChange({ mode: m.id });
        this.renderChips();
      });
      this.el.modeRow.appendChild(btn);
    }

    this.el.skinRow.innerHTML = '';
    for (const s of PLAYER_SKINS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip-btn${this.prefs.skin === s.id ? ' active' : ''}`;
      const swatch = document.createElement('span');
      swatch.className = 'skin-swatch';
      swatch.style.background = s.rainbow
        ? 'linear-gradient(135deg, #f472b6, #facc15, #4ade80, #38bdf8)'
        : s.body;
      btn.appendChild(swatch);
      const lbl = document.createElement('span');
      lbl.textContent = t(s.labelKey);
      btn.appendChild(lbl);
      btn.addEventListener('click', () => {
        this.onClickSfx();
        this.prefs.skin = s.id;
        this.onPrefsChange({ skin: s.id });
        this.renderChips();
      });
      this.el.skinRow.appendChild(btn);
    }

    this.el.arenaRow.innerHTML = '';
    for (const a of ARENAS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip-btn${this.prefs.arena === a.id ? ' active' : ''}`;
      const swatch = document.createElement('span');
      swatch.className = 'arena-swatch';
      swatch.style.background = a.swatch;
      btn.appendChild(swatch);
      const lbl = document.createElement('span');
      lbl.textContent = t(a.labelKey);
      btn.appendChild(lbl);
      btn.addEventListener('click', () => {
        this.onClickSfx();
        this.prefs.arena = a.id;
        this.onPrefsChange({ arena: a.id });
        this.renderChips();
      });
      this.el.arenaRow.appendChild(btn);
    }
  }

  applyLanguage() {
    const cur = getLang();
    this.el.langToggle.querySelectorAll('button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === cur);
    });

    this.el.homeLink.textContent = t('backGames');
    this.el.titleLbBtn.textContent = t('leaderboard');
    this.el.titleBadge.textContent = t('badge');
    this.el.title1.textContent = t('title1');
    this.el.title2.textContent = t('title2');
    this.el.titleSub.textContent = t('sub');
    this.el.modeLabel.textContent = t('modeLabel');
    this.el.skinLabel.textContent = t('skinLabel');
    this.el.arenaLabel.textContent = t('arenaLabel');
    this.el.playBtn.textContent = t('play');
    this.el.controlsHint.textContent = t('controlsHint');
    this.el.titleBestPill.textContent = `🏆 ${t('bestShort', { n: getBest() })}`;

    this.el.pauseTitle.textContent = t('paused');
    this.el.resumeBtn.textContent = t('resume');
    this.el.pauseLbBtn.textContent = t('leaderboard');
    this.el.restartBtn.textContent = t('restart');
    this.el.mainMenuBtn.textContent = t('mainMenu');

    this.el.nameInput.placeholder = t('namePlaceholder');
    this.el.saveScoreBtn.textContent = this.scoreSavedForRun ? t('saved') : t('save');
    this.el.playAgainBtn.textContent = t('playAgain');
    this.el.goLbBtn.textContent = t('top10');
    this.el.goMenuBtn.textContent = t('menu');
    this.el.lbTitle.textContent = t('topScores');
    this.el.lbCloseBtn.textContent = t('close');
  }

  updateMuteIcon(muted) {
    this.el.muteBtn.textContent = muted ? '🔇' : '🔊';
  }

  setState(nextState) {
    this.state = nextState;
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.el.titleOverlay.hidden = nextState !== 'title';
    this.el.pauseModal.hidden = nextState !== 'paused';
    this.el.gameOverModal.hidden = nextState !== 'gameover';
    this.el.pauseBtn.hidden = nextState !== 'play' && nextState !== '2p';
    this.el.titleLbBtn.hidden = nextState !== 'title';
    this.el.boostBtn.hidden = !(nextState === 'play' && isTouch);
    if (nextState === 'title') {
      this.el.leaderboardModal.hidden = true;
      this.el.titleBestPill.textContent = `🏆 ${t('bestShort', { n: getBest() })}`;
    }
  }

  showGameOver({ is2p, winner, reason, p1, p2, isNewBest, mode, skin }) {
    this.scoreSavedForRun = false;
    this.el.saveScoreBtn.disabled = false;
    this.el.nameInput.disabled = false;
    this.el.saveScoreBtn.textContent = t('save');

    if (is2p) {
      this.el.gameOverTitle.textContent = winner === 'p1'
        ? t('winnerP1')
        : (winner === 'p2' ? t('winnerP2') : t('drawMatch'));
      this.el.gameOverTitle.className = 'modal-title gold';
      this.el.gameOverReason.textContent = t('matchOver');
      this.el.newBestBanner.hidden = true;
      this.el.saveScoreBox.hidden = true;
      this.el.gameOverStats.innerHTML = `
        <div class="stat-tile"><div class="stat-lbl">${t('p1Label')} ${t('scoreLabel')}</div><div class="stat-val">${p1 ? p1.score : 0}</div></div>
        <div class="stat-tile"><div class="stat-lbl">${t('p2Label')} ${t('scoreLabel')}</div><div class="stat-val">${p2 ? p2.score : 0}</div></div>
        <div class="stat-tile"><div class="stat-lbl">${t('p1Label')} ${t('maxLenLabel')}</div><div class="stat-val">${p1 ? p1.maxLen : 0}</div></div>
        <div class="stat-tile"><div class="stat-lbl">${t('p2Label')} ${t('maxLenLabel')}</div><div class="stat-val">${p2 ? p2.maxLen : 0}</div></div>
      `;
      this.lastRunMeta = null;
    } else {
      const score = p1 ? p1.score : 0;
      const maxLen = p1 ? p1.maxLen : 0;
      const kills = p1 ? p1.kills : 0;
      const maxCombo = p1 ? p1.maxCombo : 0;
      this.lastRunMeta = { score, maxLen, kills, mode, skin };

      this.el.gameOverTitle.textContent = t('gameOver');
      this.el.gameOverTitle.className = 'modal-title danger';
      this.el.gameOverReason.textContent = reason || '';
      this.el.newBestBanner.textContent = t('newBest');
      this.el.newBestBanner.hidden = !isNewBest;
      this.el.saveScoreBox.hidden = score <= 0;
      this.el.gameOverStats.innerHTML = `
        <div class="stat-tile"><div class="stat-lbl">${t('scoreLabel')}</div><div class="stat-val" style="color:#4ade80">${score}</div></div>
        <div class="stat-tile"><div class="stat-lbl">${t('maxLenLabel')}</div><div class="stat-val">${maxLen}</div></div>
        <div class="stat-tile"><div class="stat-lbl">${t('killsLabel')}</div><div class="stat-val" style="color:#38bdf8">${kills}</div></div>
        <div class="stat-tile"><div class="stat-lbl">${t('maxComboLabel')}</div><div class="stat-val" style="color:#facc15">${maxCombo}x</div></div>
      `;
    }

    this.setState('gameover');
  }

  renderLeaderboard() {
    this.el.lbTitle.textContent = t('topScores');
    const board = loadLeaderboard();
    if (!board.length) {
      this.el.lbList.innerHTML = `<div class="lb-empty">${t('noScoresYet')}</div>`;
      return;
    }
    this.el.lbList.innerHTML = board.slice(0, 10).map((entry, idx) => {
      const badge = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${idx + 1}`));
      const safeName = String(entry.name || 'Snake')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      const meta = t('lbMeta', { len: entry.length || 0, kills: entry.kills || 0 });
      return `
        <div class="lb-row">
          <span class="lb-rank">${badge}</span>
          <span class="lb-name-wrap">
            <span class="lb-name">${safeName}</span>
            <span class="lb-meta">${meta}</span>
          </span>
          <span class="lb-score">${entry.score || 0}</span>
        </div>
      `;
    }).join('');
  }

  openLeaderboard() {
    this.renderLeaderboard();
    this.el.leaderboardModal.hidden = false;
  }
}
