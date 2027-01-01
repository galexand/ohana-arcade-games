import { isCoarsePointer, setHidden, setText } from '../../shared/engine.js';
import { sfx } from './audio.js';
import { createInputController } from './engine/input.js';
import {
  createWorld,
  drainEvents,
  stepWorld,
  triggerDash,
  triggerJump,
  triggerSlam,
} from './engine/world.js';
import { t } from './i18n.js';
import { renderScene } from './render/scene.js';
import {
  getBestTime,
  getMeta,
  recordEndlessRun,
  setBestTime,
  setPrefs,
  setStars,
  setUnlocked,
} from './storage.js';
import { createMenusController } from './ui/menus.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const hudTop = document.getElementById('hudTop');
const hudLvl = document.getElementById('hudLvl');
const hudHearts = document.getElementById('hudHearts');
const hudRings = document.getElementById('hudRings');
const hudScore = document.getElementById('hudScore');
const hudTime = document.getElementById('hudTime');
const hudStatus = document.getElementById('hudStatus');
const hudCombo = document.getElementById('hudCombo');
const btnMusic = document.getElementById('btnMusic');
const btnMute = document.getElementById('btnMute');
const btnPause = document.getElementById('btnPause');
const touchLeft = document.getElementById('touchLeft');
const touchRight = document.getElementById('touchRight');
const btnJump = document.getElementById('btnJump');
const btnDash = document.getElementById('btnDash');
const btnSlam = document.getElementById('btnSlam');

let viewW = window.innerWidth;
let viewH = window.innerHeight;
function resize() {
  const vv = window.visualViewport;
  viewW = vv ? Math.round(vv.width) : window.innerWidth;
  viewH = vv ? Math.round(vv.height) : window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  canvas.style.width = `${viewW}px`;
  canvas.style.height = `${viewH}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
resize();

const meta = getMeta();
sfx.setMuted(meta.muted);
sfx.setMusicMuted(meta.musicMuted);

let state = createWorld(0, { mode: 'title', skin: meta.skin });
let paused = false;
let currentPbSec = null;

function startCampaignLevel(idx) {
  sfx.unlock();
  paused = false;
  currentPbSec = getBestTime(idx + 1);
  state = createWorld(idx, { mode: 'play', skin: getMeta().skin, endless: false });
  menus.showTitle(false);
  menus.showPause(false);
  menus.showResult(null);
  menus.showEndlessResult(null);
  sfx.pauseBgm(false);
  sfx.setUrgent(false);
  sfx.startBgm(false);
}

function startEndlessMode() {
  sfx.unlock();
  paused = false;
  currentPbSec = null;
  const seed = (Date.now() & 0x7ffff) + 303;
  state = createWorld(0, { mode: 'play', skin: getMeta().skin, endless: true, seed });
  menus.showTitle(false);
  menus.showPause(false);
  menus.showResult(null);
  menus.showEndlessResult(null);
  sfx.pauseBgm(false);
  sfx.setUrgent(false);
  sfx.startBgm(false);
}

function restartCurrent() {
  if (state.endless) startEndlessMode();
  else startCampaignLevel(state.levelIdx);
}

function toggleMute() {
  sfx.unlock();
  const m = !sfx.isMuted();
  sfx.setMuted(m);
  setPrefs({ muted: m });
  if (!m && state.mode === 'play' && !paused) sfx.startBgm(false);
  menus.syncAudioButtons();
}

function toggleMusic() {
  sfx.unlock();
  const m = !sfx.isMusicMuted();
  sfx.setMusicMuted(m);
  setPrefs({ musicMuted: m });
  if (!m && state.mode === 'play' && !paused) sfx.startBgm(false);
  menus.syncAudioButtons();
}

function togglePause() {
  if (state.mode !== 'play') return;
  paused = !paused;
  sfx.pauseBgm(paused);
  menus.showPause(paused);
}

const menus = createMenusController({
  onTap: () => { sfx.unlock(); sfx.tap(); },
  onSkin: (sk) => { state.skin = sk; sfx.unlock(); sfx.tap(); },
  onStart: (idx) => { sfx.tap(); startCampaignLevel(idx); },
  onStartEndless: () => { sfx.tap(); startEndlessMode(); },
  onLocked: () => { sfx.unlock(); sfx.locked(); },
  onResume: () => {
    sfx.tap();
    paused = false;
    sfx.pauseBgm(false);
    menus.showPause(false);
  },
  onRestart: () => { sfx.tap(); restartCurrent(); },
  onNext: () => { sfx.tap(); startCampaignLevel(Math.min(19, state.levelIdx + 1)); },
  onMainMenu: () => {
    sfx.tap();
    sfx.stopBgm();
    paused = false;
    state = createWorld(state.levelIdx, { mode: 'title', skin: getMeta().skin });
    menus.showPause(false);
    menus.showResult(null);
    menus.showEndlessResult(null);
    menus.showTitle(true);
  },
  onToggleMute: toggleMute,
  onToggleMusic: toggleMusic,
});

const inputCtrl = createInputController({
  onJump: () => {
    if (paused || state.mode !== 'play') return;
    sfx.unlock();
    triggerJump(state);
  },
  onDash: () => {
    if (paused || state.mode !== 'play') return;
    sfx.unlock();
    const inp = inputCtrl.sample();
    triggerDash(state, inp.steer);
  },
  onSlam: () => {
    if (paused || state.mode !== 'play') return;
    sfx.unlock();
    triggerSlam(state);
  },
  onRestart: () => {
    if (state.mode !== 'play') return;
    restartCurrent();
  },
  onPause: togglePause,
  onToggleMute: toggleMute,
});

btnMute?.addEventListener('click', toggleMute);
btnMusic?.addEventListener('click', toggleMusic);
btnPause?.addEventListener('click', togglePause);

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.mode === 'play' && !paused) togglePause();
});

function processEvents() {
  for (const ev of drainEvents(state)) {
    switch (ev.type) {
      case 'jump': sfx.jump(); break;
      case 'doubleJump': sfx.doubleJump(); break;
      case 'land': sfx.land(); break;
      case 'dash': sfx.dash(); break;
      case 'slam': sfx.slam(); break;
      case 'slamImpact': sfx.slamImpact(); break;
      case 'slamVault': sfx.bounce(); break;
      case 'boost': sfx.boost(); sfx.setUrgent(true); break;
      case 'bounce': sfx.bounce(); break;
      case 'bumper': sfx.bumper(); break;
      case 'orb': sfx.orb(); break;
      case 'ring':
        sfx.ring(ev.combo);
        sfx.setUrgent(ev.combo >= 4 || state.ball.turboTimer > 0);
        break;
      case 'goldRing':
        sfx.goldRing();
        sfx.setUrgent(true);
        break;
      case 'checkpoint': sfx.checkpoint(); break;
      case 'crumble': sfx.crumble(); break;
      case 'fall': sfx.fall(); sfx.setUrgent(false); break;
      case 'respawn': sfx.respawn(); break;
      case 'endlessOver': {
        sfx.stopBgm();
        const prev = getMeta();
        const isNewBest = ev.score > prev.endlessBestScore || ev.distanceM > prev.endlessBestDist;
        recordEndlessRun(ev.score, ev.distanceM);
        sfx.complete();
        menus.showEndlessResult({
          score: ev.score,
          distanceM: ev.distanceM,
          ringsHit: ev.ringsHit,
          maxCombo: ev.maxCombo,
          isNewBest,
        });
        break;
      }
      case 'complete':
      case 'champion':
        sfx.stopBgm();
        if (ev.type === 'champion') sfx.champion(); else sfx.complete();
        setStars(ev.levelNum, ev.stars);
        setBestTime(ev.levelNum, ev.time);
        if (ev.levelNum < 20) setUnlocked(ev.levelNum + 1);
        menus.showResult({
          mode: ev.type,
          levelNum: ev.levelNum,
          theme: state.level.theme,
          stars: ev.stars,
          time: ev.time,
          score: ev.score,
          ringsHit: state.ringsHit,
          ringTotal: state.level.ringTotal,
          maxCombo: state.maxCombo,
        });
        break;
      default: break;
    }
  }
}

function updateHud() {
  const active = state.mode === 'play';
  setHidden(hudTop, !active);
  const showTouch = active && (isCoarsePointer() || viewW <= 900);
  setHidden(touchLeft, !showTouch);
  setHidden(touchRight, !showTouch);
  setText(btnJump, `⬆ ${t('touchJump')}`);
  setText(btnDash, `⚡ ${t('touchDash')}`);
  setText(btnSlam, `⬇ ${t('touchSlam')}`);
  setText(btnMute, sfx.isMuted() ? '🔇' : '🔊');
  setText(btnMusic, sfx.isMusicMuted() ? '🎵✕' : '🎵');
  if (!active) return;

  if (state.endless) {
    setText(hudLvl, t('endlessHud', { d: state.distanceM }));
    setHidden(hudHearts, false);
    setText(hudHearts, `${'❤️'.repeat(Math.max(0, state.ball.hearts))}${'🖤'.repeat(Math.max(0, 3 - state.ball.hearts))}`);
    setText(hudRings, `🎯 ${state.ringsHit}`);
    setText(hudTime, `${state.runTime.toFixed(1)}s`);
  } else {
    setText(hudLvl, t('lvlLabel', { n: state.level.n }));
    setHidden(hudHearts, true);
    setText(hudRings, `🎯 ${state.ringsHit}/${state.level.ringTotal}`);
    const pbStr = currentPbSec !== null ? ` / PB ${currentPbSec.toFixed(1)}s` : '';
    setText(hudTime, `${state.runTime.toFixed(1)}s${pbStr}`);
  }
  setText(hudScore, `⭐ ${state.score}`);

  const dashReady = state.ball.dashCd <= 0 ? '⚡' : `⚡${state.ball.dashCd.toFixed(1)}`;
  const magStr = state.ball.magnetTimer > 0 ? ` 🧲${Math.ceil(state.ball.magnetTimer)}s` : '';
  setText(hudStatus, `${dashReady}${magStr}`);

  setHidden(hudCombo, state.combo < 2);
  if (state.combo >= 2) setText(hudCombo, `🔥 ×${state.combo}`);
}

const params = new URLSearchParams(window.location.search);
const demo = params.get('demo');
if (params.get('autostart') === '1') {
  const lvl = Math.max(1, Math.min(20, Number(params.get('level')) || 1));
  startCampaignLevel(lvl - 1);
} else if (demo === 'l1') {
  startCampaignLevel(0);
} else if (demo === 'l5') {
  startCampaignLevel(4);
} else if (demo === 'endless') {
  startEndlessMode();
}

window.__superRoll = {
  getState: () => ({
    mode: state.mode,
    endless: state.endless,
    skin: state.skin,
    level: state.level.n,
    x: state.ball.x,
    distanceM: state.distanceM,
    score: state.score,
    ringsHit: state.ringsHit,
    hearts: state.ball.hearts,
  }),
};

const FIXED_DT = 1 / 60;
let lastTs = performance.now();
let acc = 0;

function loop(ts) {
  let frameDt = (ts - lastTs) / 1000;
  lastTs = ts;
  if (frameDt > 0.1) frameDt = 0.1;

  if (!paused) {
    acc += frameDt;
    while (acc >= FIXED_DT) {
      stepWorld(state, inputCtrl.sample(), FIXED_DT, viewW, viewH);
      processEvents();
      acc -= FIXED_DT;
    }
  }
  renderScene(ctx, state, viewW, viewH);
  updateHud();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
