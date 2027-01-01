import { bindHoldButton, el, setClass, setHidden, setText, setWidthPct } from '../../../shared/engine.js';
import { t } from '../i18n.js';
import { BATTERS, LEVEL_COUNT, getLevelConfig } from '../engine/levels.js';
import {
  getUnlocked,
  getStars,
  getTotalStars,
  loadLeaderboard,
  addLeaderboardEntry,
} from '../storage.js';
import { POWER_CHARGE_MAX, POWER_DURATION } from '../engine/world.js';

const THEME_ACCENTS = {
  beach: '#38bdf8',
  hills: '#4ade80',
  alien: '#c084fc',
  sunset: '#fb923c',
};

const THEME_KEYS = {
  beach: 'themeBeach',
  hills: 'themeHills',
  alien: 'themeAlien',
  sunset: 'themeSunset',
};

const BATTER_ICONS = {
  exp608: '🐨',
  stitch: '👽',
  gantu: '🦈',
  angel: '💖',
};

export function bindMenus({
  onSelectBatter,
  onStartCampaign,
  onStartDerby,
  onStartBlitz,
  onOpenLevels,
  onResume,
  onRestart,
  onNextLevel,
  onBackMenu,
  onToggleLang,
  onToggleMute,
  onToggleMusicMute,
  onPause,
  onSwingDown,
  onSwingUp,
}) {
  const els = {
    hud: document.getElementById('hud'),
    swingBar: document.getElementById('swingBar'),
    heartsPill: document.getElementById('heartsPill'),
    hudHearts: document.getElementById('hudHearts'),
    hudPrimaryLabel: document.getElementById('hudPrimaryLabel'),
    hudPrimaryVal: document.getElementById('hudPrimaryVal'),
    hudSecondaryLabel: document.getElementById('hudSecondaryLabel'),
    hudSecondaryVal: document.getElementById('hudSecondaryVal'),
    windPill: document.getElementById('windPill'),
    hudWindVal: document.getElementById('hudWindVal'),
    hudComboWrap: document.getElementById('hudComboWrap'),
    hudCombo: document.getElementById('hudCombo'),
    powerFill: document.getElementById('powerFill'),
    powerText: document.getElementById('powerText'),
    musicBtn: document.getElementById('musicBtn'),
    muteBtn: document.getElementById('muteBtn'),
    langBtnHud: document.getElementById('langBtnHud'),
    pauseBtn: document.getElementById('pauseBtn'),

    titleOverlay: document.getElementById('titleOverlay'),
    levelsOverlay: document.getElementById('levelsOverlay'),
    pauseOverlay: document.getElementById('pauseOverlay'),
    overOverlay: document.getElementById('overOverlay'),
    lbOverlay: document.getElementById('lbOverlay'),

    bestDerbyBadge: document.getElementById('bestDerbyBadge'),
    bestBlitzBadge: document.getElementById('bestBlitzBadge'),
    bestDistBadge: document.getElementById('bestDistBadge'),
    totalStarsBadge: document.getElementById('totalStarsBadge'),
    musicBtnTitle: document.getElementById('musicBtnTitle'),
    muteBtnTitle: document.getElementById('muteBtnTitle'),
    langBtnTitle: document.getElementById('langBtnTitle'),
    batterGrid: document.getElementById('batterGrid'),

    modeCampaignBtn: document.getElementById('modeCampaignBtn'),
    modeDerbyBtn: document.getElementById('modeDerbyBtn'),
    modeBlitzBtn: document.getElementById('modeBlitzBtn'),
    playBtn: document.getElementById('playBtn'),
    levelsBtn: document.getElementById('levelsBtn'),
    lbBtnTitle: document.getElementById('lbBtnTitle'),
    levelsBackBtn: document.getElementById('levelsBackBtn'),
    levelsGrid: document.getElementById('levelsGrid'),
    levelsTotalStars: document.getElementById('levelsTotalStars'),

    resumeBtn: document.getElementById('resumeBtn'),
    restartPauseBtn: document.getElementById('restartPauseBtn'),
    levelsPauseBtn: document.getElementById('levelsPauseBtn'),
    menuPauseBtn: document.getElementById('menuPauseBtn'),

    overTitle: document.getElementById('overTitle'),
    overSub: document.getElementById('overSub'),
    overStars: document.getElementById('overStars'),
    overBadges: document.getElementById('overBadges'),
    overStats: document.getElementById('overStats'),
    saveScoreWrap: document.getElementById('saveScoreWrap'),
    nameInput: document.getElementById('nameInput'),
    saveScoreBtn: document.getElementById('saveScoreBtn'),
    overPrimaryBtn: document.getElementById('overPrimaryBtn'),
    overLbBtn: document.getElementById('overLbBtn'),
    overLevelsBtn: document.getElementById('overLevelsBtn'),
    overMenuBtn: document.getElementById('overMenuBtn'),

    lbList: document.getElementById('lbList'),
    lbCloseBtn: document.getElementById('lbCloseBtn'),
  };

  let selectedMode = 'campaign';
  let overAction = 'retry';
  let currentLang = 'en';
  let lastRunEntry = null;
  let savedThisRun = false;

  function setMode(mode) {
    selectedMode = mode === 'derby' || mode === 'blitz' ? mode : 'campaign';
    setClass(els.modeCampaignBtn, 'active', selectedMode === 'campaign');
    setClass(els.modeDerbyBtn, 'active', selectedMode === 'derby');
    setClass(els.modeBlitzBtn, 'active', selectedMode === 'blitz');
  }

  function renderLeaderboard(lang) {
    if (!els.lbList) return;
    const board = loadLeaderboard();
    if (!board.length) {
      els.lbList.replaceChildren(el('div', 'lb-empty', t(lang, 'lbEmpty')));
      return;
    }
    els.lbList.replaceChildren(
      ...board.slice(0, 10).map((entry, idx) => {
        const badge = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
        const row = el('div', 'lb-row');
        const left = el('div', 'lb-left');
        left.append(
          el('span', 'lb-rank', badge),
          el('span', 'lb-name', String(entry.name || 'Slugger')),
          el('span', 'lb-meta', `${entry.dist || 0}m`),
        );
        row.append(left, el('span', 'lb-score', String(entry.score || 0)));
        return row;
      }),
    );
  }

  function openLeaderboard() {
    renderLeaderboard(currentLang);
    setHidden(els.lbOverlay, false);
  }

  els.modeCampaignBtn?.addEventListener('click', () => setMode('campaign'));
  els.modeDerbyBtn?.addEventListener('click', () => setMode('derby'));
  els.modeBlitzBtn?.addEventListener('click', () => setMode('blitz'));
  els.playBtn?.addEventListener('click', () => {
    if (selectedMode === 'derby') onStartDerby();
    else if (selectedMode === 'blitz') onStartBlitz?.();
    else onOpenLevels();
  });
  els.levelsBtn?.addEventListener('click', () => onOpenLevels());
  els.lbBtnTitle?.addEventListener('click', () => openLeaderboard());
  els.overLbBtn?.addEventListener('click', () => openLeaderboard());
  els.lbCloseBtn?.addEventListener('click', () => setHidden(els.lbOverlay, true));
  els.levelsBackBtn?.addEventListener('click', () => onBackMenu());
  els.resumeBtn?.addEventListener('click', () => onResume());
  els.restartPauseBtn?.addEventListener('click', () => onRestart());
  els.levelsPauseBtn?.addEventListener('click', () => onOpenLevels());
  els.menuPauseBtn?.addEventListener('click', () => onBackMenu());
  els.overLevelsBtn?.addEventListener('click', () => onOpenLevels());
  els.overMenuBtn?.addEventListener('click', () => onBackMenu());
  els.overPrimaryBtn?.addEventListener('click', () => {
    if (overAction === 'next') onNextLevel();
    else onRestart();
  });
  els.pauseBtn?.addEventListener('click', () => onPause());
  els.muteBtn?.addEventListener('click', () => onToggleMute());
  els.muteBtnTitle?.addEventListener('click', () => onToggleMute());
  els.musicBtn?.addEventListener('click', () => onToggleMusicMute?.());
  els.musicBtnTitle?.addEventListener('click', () => onToggleMusicMute?.());
  els.langBtnHud?.addEventListener('click', () => onToggleLang());
  els.langBtnTitle?.addEventListener('click', () => onToggleLang());

  if (els.swingBar) {
    bindHoldButton(
      els.swingBar,
      (down) => {
        if (down) onSwingDown?.();
        else onSwingUp?.();
      },
      'pressed',
    );
  }

  els.saveScoreBtn?.addEventListener('click', () => {
    if (savedThisRun || !lastRunEntry) return;
    const name = els.nameInput?.value?.trim() || 'Slugger';
    addLeaderboardEntry({ ...lastRunEntry, name });
    savedThisRun = true;
    setText(els.saveScoreBtn, t(currentLang, 'savedScore'));
    els.saveScoreBtn.disabled = true;
    if (els.nameInput) els.nameInput.disabled = true;
    openLeaderboard();
  });
  els.nameInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') els.saveScoreBtn?.click();
  });

  function renderBatters(lang, activeBatter = 'exp608') {
    if (!els.batterGrid) return;
    els.batterGrid.replaceChildren(
      ...BATTERS.map((b) => {
        const card = el('button', `batter-card${b.id === activeBatter ? ' active' : ''}`);
        card.type = 'button';
        card.append(
          el('span', 'batter-name', `${BATTER_ICONS[b.id] || '⚾'} ${t(lang, b.nameKey)}`),
          el('span', 'batter-perk', t(lang, b.perkKey)),
        );
        card.addEventListener('click', () => {
          onSelectBatter?.(b.id);
        });
        return card;
      }),
    );
  }

  function applyLang(lang, meta) {
    currentLang = lang;
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.getAttribute('data-i18n');
      if (key) setText(node, t(lang, key));
    });
    setText(els.bestDerbyBadge, `${t(lang, 'bestScore')}: ${meta.derbyBest}`);
    setText(els.bestBlitzBadge, `${t(lang, 'bestBlitz')}: ${meta.blitzBest || 0}`);
    setText(els.bestDistBadge, `${t(lang, 'bestDist')}: ${meta.bestDistance}m`);
    setText(els.totalStarsBadge, `★ ${getTotalStars()}/${LEVEL_COUNT * 3}`);

    const muteIcon = meta.muted ? '🔇' : '🔊';
    setText(els.muteBtn, muteIcon);
    setText(els.muteBtnTitle, muteIcon);
    setClass(els.muteBtn, 'muted-off', meta.muted);
    setClass(els.muteBtnTitle, 'muted-off', meta.muted);
    if (els.muteBtn) els.muteBtn.title = t(lang, meta.muted ? 'soundOff' : 'soundOn');

    const musicIcon = meta.musicMuted ? '🔕' : '🎵';
    setText(els.musicBtn, musicIcon);
    setText(els.musicBtnTitle, musicIcon);
    setClass(els.musicBtn, 'muted-off', meta.musicMuted);
    setClass(els.musicBtnTitle, 'muted-off', meta.musicMuted);
    if (els.musicBtn) els.musicBtn.title = t(lang, meta.musicMuted ? 'musicOff' : 'musicOn');

    setText(els.langBtnHud, t(lang, 'langBtn'));
    setText(els.langBtnTitle, t(lang, 'langBtn'));
    if (els.nameInput) els.nameInput.placeholder = t(lang, 'namePlaceholder');
    setText(els.saveScoreBtn, savedThisRun ? t(lang, 'savedScore') : t(lang, 'saveScore'));
    renderBatters(lang, meta.batter || 'exp608');
  }

  function renderLevels(lang) {
    const unlocked = getUnlocked();
    setText(els.levelsTotalStars, `★ ${getTotalStars()} / ${LEVEL_COUNT * 3}`);
    els.levelsGrid.replaceChildren();

    for (let i = 0; i < LEVEL_COUNT; i++) {
      const cfg = getLevelConfig(i + 1);
      const isUnlocked = i < unlocked;
      const stars = getStars(i);
      const btn = el('button', `lvl-card${isUnlocked ? '' : ' locked'}`);
      btn.type = 'button';
      btn.style.setProperty('--lvl-accent', THEME_ACCENTS[cfg.theme] || '#38bdf8');
      if (isUnlocked) {
        btn.append(
          el('span', 'lvl-num', String(cfg.n)),
          el('span', 'lvl-theme', t(lang, THEME_KEYS[cfg.theme])),
          el('span', 'lvl-stars', '★'.repeat(stars) + '☆'.repeat(3 - stars)),
        );
      } else {
        btn.append(
          el('span', 'lvl-num', '🔒'),
          el('span', 'lvl-theme', `${cfg.n} · ${t(lang, THEME_KEYS[cfg.theme])}`),
          el('span', 'lvl-stars', '☆☆☆'),
        );
      }
      btn.addEventListener('click', () => {
        if (isUnlocked) onStartCampaign(cfg.n);
      });
      els.levelsGrid.appendChild(btn);
    }
  }

  function showScreen(screen) {
    setHidden(els.titleOverlay, screen !== 'title');
    setHidden(els.levelsOverlay, screen !== 'levels');
    setHidden(els.pauseOverlay, screen !== 'paused');
    setHidden(els.overOverlay, screen !== 'over');
    if (screen !== 'over' && screen !== 'title') setHidden(els.lbOverlay, true);
    setHidden(els.hud, screen !== 'play' && screen !== 'paused');
    setHidden(els.swingBar, screen !== 'play');
  }

  function updateHud(world, lang) {
    if (!world) return;
    if (world.mode === 'blitz') {
      setHidden(els.heartsPill, true);
      setText(els.hudPrimaryLabel, t(lang, 'timeLabel'));
      setText(els.hudPrimaryVal, `${Math.ceil(world.blitzTimer)}s`);
      setText(els.hudSecondaryLabel, t(lang, 'scoreLabel'));
      setText(els.hudSecondaryVal, String(world.score));
    } else {
      setHidden(els.heartsPill, false);
      setText(
        els.hudHearts,
        '♥'.repeat(world.hearts) + '♡'.repeat(Math.max(0, world.maxHearts - world.hearts)),
      );
      setClass(els.hudHearts, 'urgent', world.hearts <= 1);

      if (world.mode === 'derby') {
        setText(els.hudPrimaryLabel, t(lang, 'scoreLabel'));
        setText(els.hudPrimaryVal, String(world.score));
        setText(els.hudSecondaryLabel, t(lang, 'distLabel'));
        setText(els.hudSecondaryVal, `${world.longestDist}m`);
      } else {
        setText(els.hudPrimaryLabel, `${t(lang, 'levelLabel')} ${world.level}`);
        setText(els.hudPrimaryVal, `${world.hits}/${world.cfg.target}`);
        setText(els.hudSecondaryLabel, t(lang, 'scoreLabel'));
        setText(els.hudSecondaryVal, String(world.score));
      }
    }

    const wind = world.windMps || 0;
    const arrow = Math.abs(wind) < 0.2 ? '•' : (wind > 0 ? '→' : '←');
    setText(els.hudWindVal, `${arrow} ${Math.abs(wind).toFixed(1)}m/s`);

    if (world.combo >= 2) {
      setHidden(els.hudComboWrap, false);
      setText(els.hudCombo, `${world.combo}×`);
    } else {
      setHidden(els.hudComboWrap, true);
    }

    const pDur = POWER_DURATION + (world.batterDef?.powerDurBonus || 0);
    if (world.powerActive) {
      setWidthPct(els.powerFill, (world.powerTimer / pDur) * 100);
      setClass(els.powerFill, 'active', true);
      setText(els.powerText, `${t(lang, 'powerActive')} ${world.powerTimer.toFixed(1)}s`);
    } else if (world.chargingSwing && world.chargeHold > 0.05) {
      setWidthPct(els.powerFill, world.chargeHold * 100);
      setClass(els.powerFill, 'active', world.chargeHold >= 0.72);
      setText(
        els.powerText,
        world.chargeHold >= 0.72 ? `⚡ ${t(lang, 'chargeReady')}` : `${Math.round(world.chargeHold * 100)}%`,
      );
    } else {
      setWidthPct(els.powerFill, (world.powerCharge / POWER_CHARGE_MAX) * 100);
      setClass(els.powerFill, 'active', false);
      setText(els.powerText, t(lang, 'powerLabel'));
    }
  }

  function renderEndScreen(world, lang, { newRecord = false } = {}) {
    els.overBadges.replaceChildren();
    setText(els.overStars, '');
    savedThisRun = false;
    if (els.saveScoreBtn) {
      els.saveScoreBtn.disabled = false;
      setText(els.saveScoreBtn, t(lang, 'saveScore'));
    }
    if (els.nameInput) els.nameInput.disabled = false;
    lastRunEntry = world.score > 0
      ? { score: world.score, dist: world.longestDist, mode: world.mode, batter: world.batter }
      : null;
    setHidden(els.saveScoreWrap, !(world.score > 0));

    if (world.phase === 'complete') {
      setText(els.overTitle, `${t(lang, 'completeTitle')} · ${t(lang, 'levelLabel')} ${world.level}`);
      setText(els.overSub, world.justUnlocked ? `🔓 ${t(lang, 'unlockedNext')}` : '');
      setText(els.overStars, '★'.repeat(world.finalStars) + '☆'.repeat(3 - world.finalStars));
      setText(els.overPrimaryBtn, t(lang, 'nextLevel'));
      overAction = 'next';
    } else if (world.phase === 'champion') {
      setText(els.overTitle, `🏆 ${t(lang, 'champTitle')}`);
      setText(els.overSub, t(lang, 'champSub'));
      setText(els.overStars, '★★★');
      setText(els.overPrimaryBtn, t(lang, 'retry'));
      overAction = 'retry';
    } else if (world.phase === 'derbyOver') {
      setText(els.overTitle, t(lang, 'derbyOverTitle'));
      setText(els.overSub, '');
      setText(els.overPrimaryBtn, t(lang, 'retry'));
      overAction = 'retry';
    } else if (world.phase === 'blitzOver') {
      setText(els.overTitle, t(lang, 'blitzOverTitle'));
      setText(els.overSub, '');
      setText(els.overPrimaryBtn, t(lang, 'retry'));
      overAction = 'retry';
    } else {
      setText(els.overTitle, t(lang, 'failedTitle'));
      setText(els.overSub, t(lang, 'failedSub'));
      setText(els.overPrimaryBtn, t(lang, 'retry'));
      overAction = 'retry';
    }

    if (newRecord) {
      els.overBadges.appendChild(el('span', 'over-badge gold', `🏆 ${t(lang, 'newRecord')}`));
    }

    const rows = [
      [t(lang, 'statScore'), String(world.score)],
      [t(lang, 'statHits'), String(world.hits)],
      [t(lang, 'statHR'), String(world.homeRuns)],
      [t(lang, 'statMaxDist'), `${world.longestDist}m`],
      [t(lang, 'statCombo'), `${world.maxCombo}×`],
      [t(lang, 'statTargets'), String(world.targetHits || 0)],
    ];
    els.overStats.replaceChildren(
      ...rows.map(([k, v]) => {
        const cell = el('div', 'stat-cell');
        cell.append(el('span', '', k), el('strong', '', v));
        return cell;
      }),
    );
  }

  return {
    setMode,
    applyLang,
    renderLevels,
    showScreen,
    updateHud,
    renderEndScreen,
  };
}
