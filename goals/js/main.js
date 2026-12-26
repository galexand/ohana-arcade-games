import { sfx } from './audio.js';
import { createInputController } from './engine/input.js';
import { createSession, drainEvents, stepWorld, takeShot } from './engine/world.js';
import { t } from './i18n.js';
import { renderStadium } from './render/stadium.js';
import { getMeta, saveEndlessBest, setMuted, setStars, setUnlocked } from './storage.js';
import { createMenusController } from './ui/menus.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const hudTop = document.getElementById('hudTop');
const hudLvl = document.getElementById('hudLvl');
const hudWind = document.getElementById('hudWind');
const hudGoals = document.getElementById('hudGoals');
const hudShots = document.getElementById('hudShots');
const hudScore = document.getElementById('hudScore');
const hudHint = document.getElementById('hudHint');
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

sfx.setMuted(getMeta().muted);
let state = createSession({ mode: 'campaign', levelNum: 1, phase: 'title' });
let carryScore = 0;
let paused = false;

const menus = createMenusController({
  onStartLevel: (n) => {
    sfx.unlock(); sfx.whistle();
    paused = false; carryScore = 0;
    state = createSession({ mode: 'campaign', levelNum: n, phase: 'aim' });
    menus.showTitle(false); menus.showResult(null); menus.showPause(false);
  },
  onStartEndless: () => {
    sfx.unlock(); sfx.whistle();
    paused = false; carryScore = 0;
    state = createSession({ mode: 'endless', phase: 'aim' });
    menus.showTitle(false); menus.showResult(null); menus.showPause(false);
  },
  onLocked: () => sfx.aww(),
  onResume: () => { paused = false; menus.showPause(false); },
  onRetry: () => {
    sfx.unlock(); sfx.whistle();
    paused = false;
    state = state.mode === 'endless'
      ? createSession({ mode: 'endless', phase: 'aim' })
      : createSession({ mode: 'campaign', levelNum: state.levelNum, phase: 'aim', carryScore });
    menus.showResult(null); menus.showPause(false);
  },
  onNextLevel: () => {
    sfx.whistle();
    paused = false;
    state = createSession({ mode: 'campaign', levelNum: state.levelNum + 1, phase: 'aim', carryScore });
    menus.showResult(null);
  },
  onMainMenu: () => {
    paused = false;
    state = createSession({ mode: 'campaign', levelNum: state.levelNum, phase: 'title' });
    menus.showPause(false); menus.showResult(null); menus.showTitle(true);
  },
  onLangChange: () => {},
});

const inputCtrl = createInputController(canvas, {
  canAim: () => !paused && state.phase === 'aim',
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
    if (paused || state.phase !== 'aim') return;
    sfx.unlock();
    takeShot(state, state.aimX, state.power, state.curveAmt, state.curveSign);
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
  onPause: togglePause,
  onToggleMute: toggleMute,
});

function toggleMute() {
  const m = !sfx.isMuted();
  sfx.setMuted(m);
  setMuted(m);
}
function togglePause() {
  if (['title', 'complete', 'failed', 'champion', 'endlessOver'].includes(state.phase)) return;
  paused = !paused;
  menus.showPause(paused);
}
btnMute?.addEventListener('click', toggleMute);
btnPause?.addEventListener('click', togglePause);

function processEvents() {
  for (const ev of drainEvents(state)) {
    switch (ev.type) {
      case 'kick': sfx.kick(); break;
      case 'goal': sfx.netSwish(); sfx.cheer(); break;
      case 'topBins': sfx.netSwish(); sfx.topBins(); break;
      case 'save': sfx.save(); break;
      case 'post': sfx.postClang(); break;
      case 'aww': sfx.aww(); break;
      case 'complete':
        sfx.levelWin();
        carryScore = ev.score;
        setStars(ev.levelNum - 1, ev.stars);
        setUnlocked(ev.levelNum + 1);
        menus.showResult({ type: 'complete', levelNum: ev.levelNum, stars: ev.stars, score: ev.score });
        break;
      case 'champion':
        sfx.champion();
        carryScore = ev.score;
        setStars(ev.levelNum - 1, ev.stars);
        menus.showResult({ type: 'champion', levelNum: ev.levelNum, stars: ev.stars, score: ev.score });
        break;
      case 'failed':
        sfx.fail();
        menus.showResult({ type: 'failed', score: state.score });
        break;
      case 'endlessOver':
        sfx.fail();
        saveEndlessBest(ev.score);
        menus.showResult({ type: 'endlessOver', score: ev.score, goals: ev.goals });
        break;
      default: break;
    }
  }
}

function updateHud() {
  const active = ['aim', 'flight', 'settle'].includes(state.phase);
  hudTop.hidden = !active;
  hudHint.hidden = !active || window.innerWidth <= 680;
  btnMute.textContent = sfx.isMuted() ? '🔇' : '🔊';
  if (!active) return;
  hudLvl.textContent = state.mode === 'endless' ? t('endlessLabel') : t('levelLabel', { n: state.levelNum });
  hudWind.hidden = Math.abs(state.cfg.windX) < 0.1;
  if (!hudWind.hidden) {
    hudWind.textContent = t('windLabel', { dir: state.cfg.windX > 0 ? '→' : '←', spd: Math.abs(state.cfg.windX).toFixed(1) });
  }
  hudGoals.textContent = state.mode === 'endless' ? `⚽ ${state.goalsScored}` : `⚽ ${state.goalsScored}/${state.cfg.target}`;
  hudShots.textContent = state.mode === 'endless' ? '❤️'.repeat(state.lives) : `👟 ${state.shotsLeft}`;
  hudScore.textContent = `⭐ ${state.score}`;
  hudHint.textContent = t('aimHint');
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
    if (state.phase === 'aim' && !inputCtrl.isDragging()) {
      const k = inputCtrl.sampleKeyAim();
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
