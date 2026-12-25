import { sfx } from './audio.js';
import { createInputController } from './engine/input.js';
import { createStation } from './engine/stations.js';
import {
  beginStep,
  createSession,
  drainEvents,
  handleMixSwirl,
  handleStationTap,
  pickIngredient,
  spawnSparkles,
  stepWorld,
} from './engine/world.js';
import { t } from './i18n.js';
import { getCounterRects, renderKitchen } from './render/kitchen.js';
import { allClassicMastered, getMeta, getUnlocked, saveRushBest, setMuted, setStars, setUnlocked } from './storage.js';
import { createMenusController } from './ui/menus.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const hudTop = document.getElementById('hudTop');
const hudRecipe = document.getElementById('hudRecipe');
const hudDots = document.getElementById('hudDots');
const hudTimer = document.getElementById('hudTimer');
const hudScore = document.getElementById('hudScore');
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

const meta = getMeta();
sfx.setMuted(meta.muted);

let state = createSession({ mode: 'story', recipeIdx: 0 });
state.phase = 'title';
let paused = false;

const menus = createMenusController({
  onStartStory: (idx) => {
    sfx.unlock(); sfx.tap();
    paused = false;
    state = createSession({ mode: 'story', recipeIdx: idx });
    menus.showTitle(false); menus.showResult(null); menus.showPause(false);
  },
  onStartRush: () => {
    sfx.unlock(); sfx.bell();
    paused = false;
    state = createSession({ mode: 'rush' });
    menus.showTitle(false); menus.showResult(null); menus.showPause(false);
  },
  onLocked: () => sfx.buzz(),
  onResume: () => { paused = false; menus.showPause(false); },
  onReplay: () => {
    sfx.unlock(); sfx.tap();
    paused = false;
    state = state.mode === 'rush'
      ? createSession({ mode: 'rush' })
      : createSession({ mode: 'story', recipeIdx: state.recipe.idx });
    menus.showResult(null); menus.showPause(false);
  },
  onNextRecipe: () => {
    sfx.tap();
    const nextIdx = Math.min(7, state.recipe.idx + 1);
    state = createSession({ mode: 'story', recipeIdx: nextIdx });
    menus.showResult(null);
  },
  onMainMenu: () => {
    paused = false;
    state = createSession({ mode: 'story', recipeIdx: state.recipe.idx });
    state.phase = 'title';
    menus.showPause(false); menus.showResult(null); menus.showTitle(true);
  },
  onLangChange: () => {},
});

const inputCtrl = createInputController(canvas, {
  getPhase: () => state.phase,
  getActKind: () => state.act?.kind || null,
  onTapAction: () => {
    if (paused || state.phase === 'title' || state.phase === 'result' || state.phase === 'rushOver') return;
    sfx.unlock();
    handleStationTap(state);
  },
  onTapCounter: (px, py, w, h) => {
    if (paused || state.phase !== 'ing') return;
    sfx.unlock();
    const rects = getCounterRects(state.counter, w, h);
    for (const rc of rects) {
      if (px >= rc.x && px <= rc.x + rc.w && py >= rc.y && py <= rc.y + rc.h) {
        pickIngredient(state, rc.id, rc.cx / w, rc.cy / h);
        break;
      }
    }
  },
  onPickIndex: (idx) => {
    if (paused || state.phase !== 'ing') return;
    const item = state.counter[idx];
    if (item) pickIngredient(state, item.id, 0.5, 0.8);
  },
  onSwirl: (dAngle) => {
    if (paused) return;
    handleMixSwirl(state, dAngle);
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
  if (state.phase === 'title' || state.phase === 'result' || state.phase === 'rushOver') return;
  paused = !paused;
  menus.showPause(paused);
}
btnMute?.addEventListener('click', toggleMute);
btnPause?.addEventListener('click', togglePause);

function processEvents() {
  for (const ev of drainEvents(state)) {
    switch (ev.type) {
      case 'tap': sfx.tap(); break;
      case 'correct':
        sfx.correct();
        spawnSparkles(state, viewW * 0.5, viewH * 0.5, '#4ade80', 10);
        break;
      case 'buzz': sfx.buzz(); break;
      case 'chop': sfx.chop(); break;
      case 'swirl': sfx.swirl(); break;
      case 'bubble': sfx.bubble(); break;
      case 'sizzle': sfx.sizzle(); break;
      case 'flip': sfx.flip(); break;
      case 'garnish': sfx.garnish(); break;
      case 'bell': sfx.bell(); break;
      case 'star':
        sfx.star();
        spawnSparkles(state, viewW * 0.5, viewH * 0.45, '#fde047', 14);
        break;
      case 'dishComplete': {
        if (ev.stars === 3) sfx.bigStar();
        const prevUnl = getUnlocked();
        setStars(ev.recipeIdx, ev.stars);
        if (ev.recipeIdx < 6 && prevUnl <= ev.recipeIdx + 1) setUnlocked(ev.recipeIdx + 2);
        const unlockedNext = getUnlocked() > prevUnl;
        const masterChef = ev.recipeIdx === 5 && allClassicMastered();
        menus.showResult({ isRush: false, recipeIdx: ev.recipeIdx, stars: ev.stars, score: ev.score, unlockedNext, masterChef });
        break;
      }
      case 'rushOver':
        saveRushBest(ev.score);
        menus.showResult({ isRush: true, score: ev.score, dishes: ev.dishes });
        break;
      default: break;
    }
  }
}

function updateHud() {
  const active = state.phase !== 'title' && state.phase !== 'result' && state.phase !== 'rushOver';
  hudTop.hidden = !active;
  btnMute.textContent = sfx.isMuted() ? '🔇' : '🔊';
  if (!active) return;
  hudRecipe.textContent = state.mode === 'rush' ? `🔥 ${t('dishesLabel')}: ${state.dishesServed}` : t(`rec_${state.recipe.idx}`);
  hudScore.textContent = `⭐ ${state.score}`;
  hudTimer.hidden = state.mode !== 'rush';
  if (state.mode === 'rush') {
    const secs = Math.ceil(state.rushTimeLeft);
    hudTimer.textContent = `${secs}s`;
    hudTimer.classList.toggle('urgent', secs <= 15);
  }
  hudDots.innerHTML = state.recipe.steps.map((_, i) => (
    `<span class="hud-dot${i < state.step ? ' done' : (i === state.step ? ' cur' : '')}"></span>`
  )).join('');
}

// URL query hooks for visual QA
const params = new URLSearchParams(window.location.search);
if (params.get('autostart') === '1') {
  const rIdx = Math.max(0, Math.min(7, Number(params.get('recipe')) || 0));
  state = createSession({ mode: 'story', recipeIdx: rIdx });
  menus.showTitle(false);
  beginStep(state);
  const st = params.get('station');
  if (st) {
    state.phase = 'act';
    state.act = createStation(st);
  }
}

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  if (!paused) {
    const inp = inputCtrl.sample();
    stepWorld(state, inp, dt);
    processEvents();
  }
  renderKitchen(ctx, state, viewW, viewH);
  updateHud();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
