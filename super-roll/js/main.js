import { sfx } from './audio.js';
import { createInputController } from './engine/input.js';
import { createWorld, drainEvents, stepWorld, triggerDash, triggerJump } from './engine/world.js';
import { t } from './i18n.js';
import { renderScene } from './render/scene.js';
import { getMeta, setBestTime, setPrefs, setStars, setUnlocked } from './storage.js';
import { createMenusController } from './ui/menus.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const hudTop = document.getElementById('hudTop');
const hudLvl = document.getElementById('hudLvl');
const hudRings = document.getElementById('hudRings');
const hudTime = document.getElementById('hudTime');
const hudCombo = document.getElementById('hudCombo');
const btnMute = document.getElementById('btnMute');
const btnPause = document.getElementById('btnPause');
const touchLeft = document.getElementById('touchLeft');
const touchRight = document.getElementById('touchRight');
const btnJump = document.getElementById('btnJump');
const btnDash = document.getElementById('btnDash');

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

const meta = getMeta();
sfx.setMuted(meta.muted);
let state = createWorld(0, { mode: 'title', skin: meta.skin });
let paused = false;

const menus = createMenusController({
  onSkin: (sk) => { state.skin = sk; sfx.tap(); },
  onStart: (idx) => {
    sfx.unlock(); sfx.tap();
    paused = false;
    state = createWorld(idx, { mode: 'play', skin: getMeta().skin });
    menus.showTitle(false); menus.showPause(false); menus.showResult(null);
  },
  onLocked: () => sfx.locked(),
  onResume: () => { paused = false; menus.showPause(false); },
  onRestart: () => {
    sfx.tap(); paused = false;
    state = createWorld(state.levelIdx, { mode: 'play', skin: getMeta().skin });
    menus.showPause(false); menus.showResult(null);
  },
  onNext: () => {
    sfx.tap(); paused = false;
    state = createWorld(Math.min(19, state.levelIdx + 1), { mode: 'play', skin: getMeta().skin });
    menus.showResult(null);
  },
  onMainMenu: () => {
    paused = false;
    state = createWorld(state.levelIdx, { mode: 'title', skin: getMeta().skin });
    menus.showPause(false); menus.showResult(null); menus.showTitle(true);
  },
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
  onRestart: () => {
    if (state.mode !== 'play') return;
    state = createWorld(state.levelIdx, { mode: 'play', skin: getMeta().skin });
  },
  onPause: togglePause,
  onToggleMute: toggleMute,
});

function toggleMute() {
  const m = !sfx.isMuted();
  sfx.setMuted(m);
  setPrefs({ muted: m });
}
function togglePause() {
  if (state.mode !== 'play') return;
  paused = !paused;
  menus.showPause(paused);
}
btnMute?.addEventListener('click', toggleMute);
btnPause?.addEventListener('click', togglePause);

function processEvents() {
  for (const ev of drainEvents(state)) {
    switch (ev.type) {
      case 'jump': sfx.jump(); break;
      case 'doubleJump': sfx.doubleJump(); break;
      case 'land': sfx.land(); break;
      case 'dash': sfx.dash(); break;
      case 'boost': sfx.boost(); break;
      case 'bounce': sfx.bounce(); break;
      case 'ring': sfx.ring(ev.combo); break;
      case 'goldRing': sfx.goldRing(); break;
      case 'checkpoint': sfx.checkpoint(); break;
      case 'crumble': sfx.crumble(); break;
      case 'fall': sfx.fall(); break;
      case 'complete':
      case 'champion':
        if (ev.type === 'champion') sfx.champion(); else sfx.complete();
        setStars(ev.levelNum, ev.stars);
        setBestTime(ev.levelNum, ev.time);
        if (ev.levelNum < 20) setUnlocked(ev.levelNum + 1);
        menus.showResult({ mode: ev.type, stars: ev.stars, time: ev.time });
        break;
      default: break;
    }
  }
}

function updateHud() {
  const active = state.mode === 'play';
  hudTop.hidden = !active;
  const showTouch = active && (window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 900);
  touchLeft.hidden = !showTouch;
  touchRight.hidden = !showTouch;
  btnJump.textContent = `⬆ ${t('touchJump')}`;
  btnDash.textContent = `⚡ ${t('touchDash')}`;
  btnMute.textContent = sfx.isMuted() ? '🔇' : '🔊';
  if (!active) return;
  hudLvl.textContent = t('lvlLabel', { n: state.level.n });
  hudRings.textContent = `🎯 ${state.ringsHit}/${state.level.ringTotal}`;
  hudTime.textContent = `${state.runTime.toFixed(1)}s`;
  hudCombo.hidden = state.combo < 2;
  if (state.combo >= 2) hudCombo.textContent = `🔥 ×${state.combo}`;
}

const params = new URLSearchParams(window.location.search);
if (params.get('autostart') === '1') {
  const lvl = Math.max(1, Math.min(20, Number(params.get('level')) || 1));
  state = createWorld(lvl - 1, { mode: 'play', skin: getMeta().skin });
  menus.showTitle(false);
}

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  if (!paused) {
    stepWorld(state, inputCtrl.sample(), dt, viewW, viewH);
    processEvents();
  }
  renderScene(ctx, state, viewW, viewH);
  updateHud();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
