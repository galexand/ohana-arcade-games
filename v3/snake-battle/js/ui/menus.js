import { el, isCoarsePointer, setHidden, setText } from '../../../shared/engine.js';
import { PLAYER_SKINS } from '../data/skins.js';
import { ARENAS } from '../data/arenas.js';
import { getLang, setLang, t } from '../i18n.js';
import { getBest, loadLeaderboard, addLeaderboardEntry, loadPrefs } from '../storage.js';

const MODES = [
  { id: 'endless', icon: '♾️', labelKey: 'modeEndless' },
  { id: 'boss', icon: '👑', labelKey: 'modeBoss' },
  { id: 'royale', icon: '🔥', labelKey: 'modeRoyale' },
  { id: '2p', icon: '👥', labelKey: 'mode2p' },
];

export class MenuUI {
  constructor({
    prefs,
    onPrefsChange,
    onStart,
    onResume,
    onRestart,
    onMainMenu,
    onToggleMute,
    onToggleMusicMute,
    onTogglePause,
    onClickSfx,
  }) {
    this.prefs = prefs;
    this.onPrefsChange = onPrefsChange;
    this.onStart = onStart;
    this.onResume = onResume;
    this.onRestart = onRestart;
    this.onMainMenu = onMainMenu;
    this.onToggleMute = onToggleMute;
    this.onToggleMusicMute = onToggleMusicMute || (() => false);
    this.onTogglePause = onTogglePause;
    this.onClickSfx = onClickSfx || (() => {});

    this.state = 'title';
    this.scoreSavedForRun = false;
    this.lastRunMeta = null;

    this.el = {
      homeLink: document.getElementById('homeLink'),
      pauseBtn: document.getElementById('pauseBtn'),
      musicBtn: document.getElementById('musicBtn'),
      muteBtn: document.getElementById('muteBtn'),
      titleLbBtn: document.getElementById('titleLbBtn'),
      langToggle: document.getElementById('langToggle'),
      boostBtn: document.getElementById('boostBtn'),
      p2BoostBtn: document.getElementById('p2BoostBtn'),

      titleOverlay: document.getElementById('titleOverlay'),
      titleBadge: document.getElementById('titleBadge'),
      title1: document.getElementById('title1'),
      title2: document.getElementById('title2'),
      titleSub: document.getElementById('titleSub'),
      modeLabel: document.getElementById('modeLabel'),
      skinLabel: document.getElementById('skinLabel'),
      p2SkinGroup: document.getElementById('p2SkinGroup'),
      p2SkinLabel: document.getElementById('p2SkinLabel'),
      arenaLabel: document.getElementById('arenaLabel'),
      modeRow: document.getElementById('modeRow'),
      skinRow: document.getElementById('skinRow'),
      p2SkinRow: document.getElementById('p2SkinRow'),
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
    this.updateMusicIcon(this.prefs.musicMuted);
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

    if (this.el.musicBtn) {
      this.el.musicBtn.addEventListener('click', () => {
        this.onClickSfx();
        const musicMuted = this.onToggleMusicMute();
        this.updateMusicIcon(musicMuted);
      });
    }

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
      setHidden(this.el.leaderboardModal, true);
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
      setText(this.el.saveScoreBtn, t('saved'));
      this.el.saveScoreBtn.disabled = true;
      this.el.nameInput.disabled = true;
      this.openLeaderboard();
    });

    this.el.nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.el.saveScoreBtn.click();
    });
  }

  renderChips() {
    this.el.modeRow.replaceChildren(
      ...MODES.map((m) => {
        const btn = el(
          'button',
          `chip-btn inline${this.prefs.mode === m.id ? ' active' : ''}`,
          `${m.icon} ${t(m.labelKey)}`,
        );
        btn.type = 'button';
        btn.addEventListener('click', () => {
          this.onClickSfx();
          this.prefs.mode = m.id;
          this.onPrefsChange({ mode: m.id });
          this.renderChips();
          this.refreshBestPill();
        });
        return btn;
      }),
    );

    this.el.skinRow.replaceChildren(
      ...PLAYER_SKINS.map((s) => {
        const btn = el('button', `chip-btn${this.prefs.skin === s.id ? ' active' : ''}`);
        btn.type = 'button';
        const top = el('span', 'chip-top');
        const swatch = el('span', 'skin-swatch');
        swatch.style.background = s.rainbow
          ? 'linear-gradient(135deg, #f472b6, #facc15, #4ade80, #38bdf8)'
          : s.body;
        top.append(swatch, el('span', '', t(s.labelKey)));
        btn.append(top, el('span', 'chip-sub', t(s.perkKey)));
        btn.addEventListener('click', () => {
          this.onClickSfx();
          this.prefs.skin = s.id;
          this.onPrefsChange({ skin: s.id });
          this.renderChips();
        });
        return btn;
      }),
    );

    if (this.el.p2SkinGroup && this.el.p2SkinRow) {
      setHidden(this.el.p2SkinGroup, this.prefs.mode !== '2p');
      this.el.p2SkinRow.replaceChildren(
        ...PLAYER_SKINS.map((s) => {
          const btn = el('button', `chip-btn inline${this.prefs.p2Skin === s.id ? ' active' : ''}`);
          btn.type = 'button';
          const swatch = el('span', 'skin-swatch');
          swatch.style.background = s.rainbow
            ? 'linear-gradient(135deg, #f472b6, #facc15, #4ade80, #38bdf8)'
            : s.body;
          btn.append(swatch, el('span', '', t(s.labelKey)));
          btn.addEventListener('click', () => {
            this.onClickSfx();
            this.prefs.p2Skin = s.id;
            this.onPrefsChange({ p2Skin: s.id });
            this.renderChips();
          });
          return btn;
        }),
      );
    }

    this.el.arenaRow.replaceChildren(
      ...ARENAS.map((a) => {
        const btn = el('button', `chip-btn${this.prefs.arena === a.id ? ' active' : ''}`);
        btn.type = 'button';
        const top = el('span', 'chip-top');
        const swatch = el('span', 'arena-swatch');
        swatch.style.background = a.swatch;
        top.append(swatch, el('span', '', t(a.labelKey)));
        btn.append(top, el('span', 'chip-sub', t(a.featureKey)));
        btn.addEventListener('click', () => {
          this.onClickSfx();
          this.prefs.arena = a.id;
          this.onPrefsChange({ arena: a.id });
          this.renderChips();
        });
        return btn;
      }),
    );
  }

  refreshBestPill() {
    const wins = loadPrefs().royaleWins || 0;
    if (this.prefs.mode === 'royale' && wins > 0) {
      setText(this.el.titleBestPill, `${t('royaleWinsShort', { n: wins })} • 🏆 ${getBest()}`);
    } else {
      setText(this.el.titleBestPill, `🏆 ${t('bestShort', { n: getBest() })}`);
    }
  }

  applyLanguage() {
    const cur = getLang();
    this.el.langToggle.querySelectorAll('button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === cur);
    });

    setText(this.el.homeLink, t('backGames'));
    setText(this.el.titleLbBtn, t('leaderboard'));
    setText(this.el.titleBadge, t('badge'));
    setText(this.el.title1, t('title1'));
    setText(this.el.title2, t('title2'));
    setText(this.el.titleSub, t('sub'));
    setText(this.el.modeLabel, t('modeLabel'));
    setText(this.el.skinLabel, t('skinLabel'));
    if (this.el.p2SkinLabel) setText(this.el.p2SkinLabel, t('p2SkinLabel'));
    setText(this.el.arenaLabel, t('arenaLabel'));
    setText(this.el.playBtn, t('play'));
    setText(this.el.controlsHint, t('controlsHint'));
    this.refreshBestPill();

    setText(this.el.pauseTitle, t('paused'));
    setText(this.el.resumeBtn, t('resume'));
    setText(this.el.pauseLbBtn, t('leaderboard'));
    setText(this.el.restartBtn, t('restart'));
    setText(this.el.mainMenuBtn, t('mainMenu'));

    this.el.nameInput.placeholder = t('namePlaceholder');
    setText(this.el.saveScoreBtn, this.scoreSavedForRun ? t('saved') : t('save'));
    setText(this.el.playAgainBtn, t('playAgain'));
    setText(this.el.goLbBtn, t('top10'));
    setText(this.el.goMenuBtn, t('menu'));
    setText(this.el.lbTitle, t('topScores'));
    setText(this.el.lbCloseBtn, t('close'));
  }

  updateMuteIcon(muted) {
    setText(this.el.muteBtn, muted ? '🔇' : '🔊');
    this.el.muteBtn.classList.toggle('muted-off', Boolean(muted));
  }

  updateMusicIcon(musicMuted) {
    if (!this.el.musicBtn) return;
    setText(this.el.musicBtn, musicMuted ? '🔕' : '🎵');
    this.el.musicBtn.classList.toggle('muted-off', Boolean(musicMuted));
  }

  setState(nextState) {
    this.state = nextState;
    const isTouch = isCoarsePointer() || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setHidden(this.el.titleOverlay, nextState !== 'title');
    setHidden(this.el.pauseModal, nextState !== 'paused');
    setHidden(this.el.gameOverModal, nextState !== 'gameover');
    setHidden(this.el.pauseBtn, nextState !== 'play' && nextState !== '2p');
    setHidden(this.el.titleLbBtn, nextState !== 'title');
    setHidden(this.el.boostBtn, !((nextState === 'play' || nextState === '2p') && isTouch));
    if (this.el.p2BoostBtn) {
      setHidden(this.el.p2BoostBtn, !(nextState === '2p' && isTouch));
    }
    if (nextState === 'title') {
      setHidden(this.el.leaderboardModal, true);
      this.refreshBestPill();
    }
  }

  _statTile(lbl, val, color = null) {
    const tile = el('div', 'stat-tile');
    const valNode = el('div', 'stat-val', String(val));
    if (color) valNode.style.color = color;
    tile.append(el('div', 'stat-lbl', lbl), valNode);
    return tile;
  }

  showGameOver({ is2p, winner, victory = false, rank = null, reason, p1, p2, isNewBest, mode, skin }) {
    this.scoreSavedForRun = false;
    this.el.saveScoreBtn.disabled = false;
    this.el.nameInput.disabled = false;
    setText(this.el.saveScoreBtn, t('save'));

    if (is2p) {
      setText(
        this.el.gameOverTitle,
        winner === 'p1' ? t('winnerP1') : (winner === 'p2' ? t('winnerP2') : t('drawMatch')),
      );
      this.el.gameOverTitle.className = 'modal-title gold';
      setText(this.el.gameOverReason, t('matchOver'));
      setHidden(this.el.newBestBanner, true);
      setHidden(this.el.saveScoreBox, true);
      this.el.gameOverStats.replaceChildren(
        this._statTile(`${t('p1Label')} ${t('scoreLabel')}`, p1 ? p1.score : 0, '#38bdf8'),
        this._statTile(`${t('p2Label')} ${t('scoreLabel')}`, p2 ? p2.score : 0, '#fb923c'),
        this._statTile(`${t('p1Label')} ${t('maxLenLabel')}`, p1 ? p1.maxLen : 0),
        this._statTile(`${t('p2Label')} ${t('maxLenLabel')}`, p2 ? p2.maxLen : 0),
      );
      this.lastRunMeta = null;
    } else {
      const score = p1 ? p1.score : 0;
      const maxLen = p1 ? p1.maxLen : 0;
      const kills = p1 ? p1.kills : 0;
      const maxCombo = p1 ? p1.maxCombo : 0;
      this.lastRunMeta = { score, maxLen, kills, mode, skin };

      if (victory) {
        setText(this.el.gameOverTitle, t('royaleVictory'));
        this.el.gameOverTitle.className = 'modal-title gold';
      } else {
        setText(this.el.gameOverTitle, t('gameOver'));
        this.el.gameOverTitle.className = 'modal-title danger';
      }

      const subReason = mode === 'royale' && !victory && rank
        ? `${reason || ''} • ${t('royalePlaced', { rank })}`
        : (reason || '');
      setText(this.el.gameOverReason, subReason);
      setText(this.el.newBestBanner, t('newBest'));
      setHidden(this.el.newBestBanner, !isNewBest);
      setHidden(this.el.saveScoreBox, score <= 0);

      const fourthTile = mode === 'royale' && rank
        ? this._statTile(t('rankLabel'), `#${rank}`, rank === 1 ? '#facc15' : '#cbd5e1')
        : this._statTile(t('maxComboLabel'), `${maxCombo}x`, '#facc15');

      this.el.gameOverStats.replaceChildren(
        this._statTile(t('scoreLabel'), score, '#2dd4bf'),
        this._statTile(t('maxLenLabel'), maxLen),
        this._statTile(t('killsLabel'), kills, '#38bdf8'),
        fourthTile,
      );
    }

    this.setState('gameover');
  }

  renderLeaderboard() {
    setText(this.el.lbTitle, t('topScores'));
    const board = loadLeaderboard();
    if (!board.length) {
      this.el.lbList.replaceChildren(el('div', 'lb-empty', t('noScoresYet')));
      return;
    }
    this.el.lbList.replaceChildren(
      ...board.slice(0, 10).map((entry, idx) => {
        const badge = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${idx + 1}`));
        const meta = t('lbMeta', { len: entry.length || 0, kills: entry.kills || 0 });
        const row = el('div', 'lb-row');
        const wrap = el('span', 'lb-name-wrap');
        wrap.append(
          el('span', 'lb-name', String(entry.name || 'Snake')),
          el('span', 'lb-meta', meta),
        );
        row.append(
          el('span', 'lb-rank', badge),
          wrap,
          el('span', 'lb-score', String(entry.score || 0)),
        );
        return row;
      }),
    );
  }

  openLeaderboard() {
    this.renderLeaderboard();
    setHidden(this.el.leaderboardModal, false);
  }
}
