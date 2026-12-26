import { sfx, startMusic, stopMusic } from './audio.js';
import { createInputController } from './engine/input.js';
import { commandKeeperDive, createSession, drainEvents, stepWorld, takeShot, toggleSuperShot } from './engine/world.js';
import { getLang, t } from './i18n.js';
import { renderStadium } from './render/stadium.js';
import { getMeta, recordCupWin, saveEndlessBest, setMusicMuted, setMuted, setStars, setUnlocked, updateMeta } from './storage.js';
import { createMenusController } from './ui/menus.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const hudTop = document.getElementById('hudTop');
const hudHome = document.getElementById('hudHome');
const hudLvl = document.getElementById('hudLvl');
const hudWind = document.getElementById('hudWind');
const hudGoals = document.getElementById('hudGoals');
const hudShots = document.getElementById('hudShots');
const hudScore = document.getElementById('hudScore');
const btnSuper = document.getElementById('btnSuper');
const hudHint = document.getElementById('hudHint');
const btnMusic = document.getElementById('btnMusic');
const btnMute = document.getElementById('btnMute');
const btnPause = document.getElementById('btnPause');

let viewW = window.innerWidth;
let viewH = window.innerHeight;
function resize() {
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const initMeta = getMeta();
sfx.setMuted(initMeta.muted);
sfx.setMusicMuted(initMeta.musicMuted);
let state = createSession({ mode: 'campaign', levelNum: 1, phase: 'title', heroId: initMeta.heroId });
let carryScore = 0;
let paused = false;

function themeMusicName(st) {
  const th = st?.cfg?.theme || 0;
  return th === 2 ? 'night' : th === 1 ? 'sunset' : 'day';
}

function syncLangChrome() {
  document.documentElement.lang = getLang();
  document.title = `${t('gameTitle')} • ${t('subtitle')}`;
  const sfxLbl = sfx.isMuted() ? t('unmute') : t('mute');
  const musLbl = sfx.isMusicMuted() ? t('unmuteMusic') : t('muteMusic');
  btnMute?.setAttribute('aria-label', sfxLbl);
  btnMute?.setAttribute('title', sfxLbl);
  btnMusic?.setAttribute('aria-label', musLbl);
  btnMusic?.setAttribute('title', musLbl);
  btnPause?.setAttribute('aria-label', t('pause'));
  btnPause?.setAttribute('title', t('pause'));
  hudHome?.setAttribute('title', t('backToHub'));
  hudHome?.setAttribute('aria-label', t('backToHub'));
}

function beginPlaySession(nextState) {
  sfx.unlock();
  sfx.whistle();
  paused = false;
  state = nextState;
  window.__GOALS_STATE__ = state;
  startMusic(themeMusicName(state));
  menus.showTitle(false);
  menus.showResult(null);
  menus.showPause(false);
}

const menus = createMenusController({
  onPickHero: (heroId) => {
    sfx.tap();
    state.heroId = heroId;
  },
  onStartLevel: (n, heroId) => {
    carryScore = 0;
    beginPlaySession(createSession({ mode: 'campaign', levelNum: n, heroId, phase: 'aim' }));
  },
  onStartCup: (heroId) => {
    carryScore = 0;
    beginPlaySession(createSession({ mode: 'cup', cupRound: 0, heroId, phase: 'aim' }));
  },
  onStart2p: (heroId) => {
    carryScore = 0;
    const p2HeroId = heroId === 'lilo' ? 'stitch' : 'lilo';
    beginPlaySession(createSession({ mode: '2p', heroId, p2HeroId, phase: 'aim' }));
  },
  onStartEndless: (heroId) => {
    carryScore = 0;
    beginPlaySession(createSession({ mode: 'endless', heroId, phase: 'aim' }));
  },
  onLocked: () => sfx.aww(),
  onResume: () => {
    paused = false;
    menus.showPause(false);
    startMusic(themeMusicName(state));
  },
  onRetry: () => {
    const heroId = menus.getSelectedHero();
    if (state.mode === 'endless') {
      beginPlaySession(createSession({ mode: 'endless', heroId, phase: 'aim' }));
    } else if (state.mode === 'cup') {
      beginPlaySession(createSession({ mode: 'cup', cupRound: 0, heroId, phase: 'aim' }));
    } else if (state.mode === '2p') {
      beginPlaySession(createSession({ mode: '2p', heroId, p2HeroId: state.p2HeroId, phase: 'aim' }));
    } else {
      beginPlaySession(createSession({ mode: 'campaign', levelNum: state.levelNum, heroId, phase: 'aim', carryScore }));
    }
  },
  onNextLevel: () => {
    const heroId = menus.getSelectedHero();
    if (state.mode === 'cup') {
      beginPlaySession(createSession({ mode: 'cup', cupRound: state.cupRound + 1, heroId, phase: 'aim', carryScore, superCharge: state.superCharge }));
    } else {
      beginPlaySession(createSession({ mode: 'campaign', levelNum: state.levelNum + 1, heroId, phase: 'aim', carryScore, superCharge: state.superCharge }));
    }
  },
  onMainMenu: () => {
    paused = false;
    stopMusic();
    state = createSession({ mode: 'campaign', levelNum: state.levelNum, heroId: menus.getSelectedHero(), phase: 'title' });
    menus.showPause(false); menus.showResult(null); menus.showTitle(true);
  },
  onLangChange: () => {
    syncLangChrome();
    hudCache.dirty = true;
  },
});

syncLangChrome();

const inputCtrl = createInputController(canvas, {
  canAim: () => !paused && state.phase === 'aim' && state.turnRole === 'shoot',
  canKeepDive: () => !paused && (
    (state.turnRole === 'keep' && ['aim', 'aiRunup', 'flight'].includes(state.phase)) ||
    (state.mode === '2p' && state.phase === 'flight')
  ),
  is2P: () => state.mode === '2p',
  getShooterPlayer: () => state.shooterPlayer,
  isP2Keeper: () => state.mode === '2p' && state.shooterPlayer === 0,
  getAimSnapshot: () => ({ aimX: state.aimX, power: state.power, curveAmt: state.curveAmt, curveSign: state.curveSign }),
  onAimUpdate: (drag) => {
    state.aimX = drag.aimX;
    state.power = drag.power;
    state.curveAmt = drag.curveAmt;
    state.curveSign = drag.curveSign;
  },
  onShoot: (drag) => {
    sfx.unlock();
    takeShot(state, drag.aimX, drag.power, drag.curveAmt, drag.curveSign);
  },
  onKeyShoot: () => {
    if (paused || state.phase !== 'aim' || state.turnRole !== 'shoot') return;
    sfx.unlock();
    takeShot(state, state.aimX, state.power, state.curveAmt, state.curveSign);
  },
  onKeepDive: (nx, ny) => {
    sfx.unlock();
    if (commandKeeperDive(state, nx, ny)) sfx.tap();
  },
  onToggleSuper: () => {
    if (toggleSuperShot(state)) sfx.tap();
  },
  onCurve: (dir) => {
    if (state.phase !== 'aim') return;
    state.curveSign = dir;
    state.curveAmt = Math.min(1, state.curveAmt + 0.35);
    sfx.tap();
  },
  onToggleCurve: () => {
    if (state.phase !== 'aim') return;
    state.curveAmt = state.curveAmt > 0.1 ? 0 : 0.72;
    state.curveSign = state.aimX >= 0 ? -1 : 1;
    sfx.tap();
  },
  onEscape: () => menus.closeLb(),
  onPause: togglePause,
  onToggleMute: toggleMute,
});

function toggleMute() {
  const m = !sfx.isMuted();
  sfx.setMuted(m);
  setMuted(m);
  syncLangChrome();
}
function toggleMusic() {
  sfx.unlock();
  const m = !sfx.isMusicMuted();
  sfx.setMusicMuted(m);
  setMusicMuted(m);
  if (!m && ['aim', 'aiRunup', 'flight', 'settle'].includes(state.phase) && !paused) {
    startMusic(themeMusicName(state));
  }
  syncLangChrome();
}
function togglePause() {
  if (!['aim', 'aiRunup', 'flight', 'settle'].includes(state.phase)) return;
  paused = !paused;
  if (paused) stopMusic();
  else startMusic(themeMusicName(state));
  menus.showPause(paused);
}
btnMute?.addEventListener('click', toggleMute);
btnMusic?.addEventListener('click', toggleMusic);
btnPause?.addEventListener('click', togglePause);
btnSuper?.addEventListener('click', () => {
  if (toggleSuperShot(state)) sfx.tap();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    inputCtrl.clearAll();
    stopMusic();
  } else if (['aim', 'aiRunup', 'flight', 'settle'].includes(state.phase) && !paused) {
    startMusic(themeMusicName(state));
  }
});

function processEvents() {
  for (const ev of drainEvents(state)) {
    switch (ev.type) {
      case 'kick': sfx.kick(); break;
      case 'superKick': sfx.superKick(); break;
      case 'bounce': sfx.bounce(); break;
      case 'wallBlock': sfx.wallBlock(); break;
      case 'goal': sfx.netSwish(); sfx.cheer(); break;
      case 'topBins': sfx.netSwish(); sfx.topBins(); break;
      case 'save': sfx.save(); break;
      case 'heroSave': sfx.heroSave(); sfx.cheer(); break;
      case 'post': sfx.postClang(); break;
      case 'aww': sfx.aww(); break;
      case 'complete':
        stopMusic();
        sfx.levelWin();
        carryScore = ev.score;
        setStars(ev.levelNum - 1, ev.stars);
        setUnlocked(ev.levelNum + 1);
        if (state.fastestKmh > getMeta().fastestKmh) updateMeta({ fastestKmh: state.fastestKmh });
        menus.showResult({ type: 'complete', levelNum: ev.levelNum, stars: ev.stars, score: ev.score });
        break;
      case 'cupAdvance':
        stopMusic();
        sfx.levelWin();
        carryScore = ev.score;
        menus.showResult({ type: 'cupAdvance', cupRound: ev.cupRound, score: ev.score, goalsA: ev.goalsA, goalsB: ev.goalsB });
        break;
      case 'cupChampion':
        stopMusic();
        sfx.champion();
        recordCupWin();
        menus.showResult({ type: 'cupChampion', score: ev.score, goalsA: ev.goalsA, goalsB: ev.goalsB });
        break;
      case 'duelOver':
        stopMusic();
        sfx.champion();
        menus.showResult({ type: 'duelOver', winner: ev.winner, goalsA: ev.goalsA, goalsB: ev.goalsB });
        break;
      case 'champion':
        stopMusic();
        sfx.champion();
        carryScore = ev.score;
        setStars(ev.levelNum - 1, ev.stars);
        menus.showResult({ type: 'champion', levelNum: ev.levelNum, stars: ev.stars, score: ev.score });
        break;
      case 'failed':
        stopMusic();
        sfx.fail();
        menus.showResult({ type: 'failed', cupEliminated: ev.cupEliminated, score: state.score, goalsA: ev.goalsA, goalsB: ev.goalsB });
        break;
      case 'endlessOver':
        stopMusic();
        sfx.fail();
        saveEndlessBest(ev.score);
        menus.showResult({ type: 'endlessOver', score: ev.score, goals: ev.goals });
        break;
      default: break;
    }
  }
}

// Dirty-checked zero-thrash HUD updater (0 DOM mutations during steady 60/120Hz frames!)
const hudCache = {
  dirty: true, active: null, hintHidden: null, muteTxt: '', musicTxt: '',
  lvlTxt: '', windHidden: null, windTxt: '', goalsTxt: '', shotsTxt: '',
  scoreTxt: '', hintTxt: '', superHidden: null, superTxt: '', superCls: '',
};

function setProp(obj, key, val, apply) {
  if (hudCache.dirty || obj[key] !== val) {
    obj[key] = val;
    apply(val);
  }
}

export function updateHud() {
  const active = ['aim', 'aiRunup', 'flight', 'settle'].includes(state.phase);
  setProp(hudCache, 'active', active, (v) => { hudTop.hidden = !v; });
  const hideHint = !active || viewW <= 680 || viewH <= 500;
  setProp(hudCache, 'hintHidden', hideHint, (v) => { hudHint.hidden = v; });
  setProp(hudCache, 'muteTxt', sfx.isMuted() ? '🔇' : '🔊', (v) => { if (btnMute) btnMute.textContent = v; });
  setProp(hudCache, 'musicTxt', sfx.isMusicMuted() ? '🔇' : '🎵', (v) => { if (btnMusic) btnMusic.textContent = v; });
  if (!active) { hudCache.dirty = false; return; }

  const lvlStr = state.mode === 'endless' ? t('endlessLabel')
    : state.mode === 'cup' ? `${t(`round_${state.cfg.roundId}`)} • ${t(`boss_${state.cfg.bossId}`)}`
    : state.mode === '2p' ? `${t('duelLabel')} • P${state.shooterPlayer + 1}`
    : t('levelLabel', { n: state.levelNum });
  setProp(hudCache, 'lvlTxt', lvlStr, (v) => { hudLvl.textContent = v; });

  const wHid = Math.abs(state.cfg.windX) < 0.1;
  setProp(hudCache, 'windHidden', wHid, (v) => { hudWind.hidden = v; });
  if (!wHid) {
    const wStr = t('windLabel', { dir: state.cfg.windX > 0 ? '→' : '←', spd: Math.abs(state.cfg.windX).toFixed(1) });
    setProp(hudCache, 'windTxt', wStr, (v) => { hudWind.textContent = v; });
  }

  const gStr = state.mode === 'cup' || state.mode === '2p'
    ? `⚽ ${state.shootout.goalsA} - ${state.shootout.goalsB}`
    : state.mode === 'endless' ? `⚽ ${state.goalsScored}` : `⚽ ${state.goalsScored}/${state.cfg.target}`;
  setProp(hudCache, 'goalsTxt', gStr, (v) => { hudGoals.textContent = v; });

  const sStr = state.mode === 'cup' || state.mode === '2p'
    ? `👟 ${Math.max(state.shootout.takenA, state.shootout.takenB)}/5`
    : state.mode === 'endless' ? '❤️'.repeat(state.lives) : `👟 ${state.shotsLeft}`;
  setProp(hudCache, 'shotsTxt', sStr, (v) => { hudShots.textContent = v; });
  setProp(hudCache, 'scoreTxt', `⭐ ${state.score}`, (v) => { hudScore.textContent = v; });

  const showSup = state.mode !== '2p' && state.turnRole === 'shoot';
  setProp(hudCache, 'superHidden', !showSup, (v) => { if (btnSuper) btnSuper.hidden = v; });
  if (showSup && btnSuper) {
    const pct = Math.round(state.superCharge || 0);
    const supStr = pct >= 100 ? (state.superArmed ? t('superArmedLabel') : t('superBtn')) : `⚡ ${pct}%`;
    const supCls = `hud-pill super-pill${pct >= 100 ? ' ready' : ''}${state.superArmed ? ' armed' : ''}`;
    setProp(hudCache, 'superTxt', supStr, (v) => { btnSuper.textContent = v; });
    setProp(hudCache, 'superCls', supCls, (v) => { btnSuper.className = v; });
  }

  const hintStr = state.mode === '2p' ? t('duelHint') : state.turnRole === 'keep' ? t('keepHint') : t('aimHint');
  setProp(hudCache, 'hintTxt', hintStr, (v) => { hudHint.textContent = v; });
  hudCache.dirty = false;
}

// URL query hooks for visual QA
const params = new URLSearchParams(window.location.search);
if (params.get('autostart') === '1') {
  const lvl = Math.max(1, Math.min(12, Number(params.get('level')) || 1));
  state = createSession({ mode: 'campaign', levelNum: lvl, phase: 'aim' });
  menus.showTitle(false);
}

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  if (!paused) {
    if (state.phase === 'aim' && state.turnRole === 'shoot' && !inputCtrl.isDragging()) {
      const k = inputCtrl.sampleKeyAim(state.mode === '2p', state.shooterPlayer);
      if (k.dx) state.aimX = Math.max(-1.25, Math.min(1.25, state.aimX + k.dx * dt * 1.25));
      if (k.dy) state.power = Math.max(0.05, Math.min(1, state.power + k.dy * dt * 0.72));
    }
    stepWorld(state, dt);
    processEvents();
  }
  renderStadium(ctx, state, viewW, viewH);
  updateHud();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
