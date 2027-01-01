import { bindHoldButton, el, setClass, setHidden, setText, setWidthPct } from '../../shared/engine.js';
import { sfx } from './audio.js';
import { createInputController } from './engine/input.js';
import { createStation } from './engine/stations.js';
import {
  FEVER_DURATION,
  FEVER_MAX,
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
import {
  allClassicMastered,
  getMeta,
  getUnlocked,
  saveRushBest,
  saveVipBest,
  setChef,
  setMusicMuted,
  setMuted,
  setStars,
  setUnlocked,
} from './storage.js';
import { createMenusController } from './ui/menus.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const hudTop = document.getElementById('hudTop');
const hudRecipe = document.getElementById('hudRecipe');
const hudDots = document.getElementById('hudDots');
const hudFeverFill = document.getElementById('hudFeverFill');
const hudFeverText = document.getElementById('hudFeverText');
const hudTimer = document.getElementById('hudTimer');
const hudScore = document.getElementById('hudScore');
const btnMusic = document.getElementById('btnMusic');
const btnMute = document.getElementById('btnMute');
const btnPause = document.getElementById('btnPause');
const btnAction = document.getElementById('btnAction');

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

let meta = getMeta();
sfx.setMuted(meta.muted);
sfx.setMusicMuted(meta.musicMuted);

let state = createSession({ mode: 'story', recipeIdx: 0, chef: meta.chef });
state.phase = 'title';
let paused = false;
let celebrateT = 0;
let cachedDotCount = -1;
let dotEls = [];

function startNewSession(opts) {
  sfx.unlock();
  celebrateT = 0;
  paused = false;
  meta = getMeta();
  state = createSession({ ...opts, chef: meta.chef });
  menus.showTitle(false);
  menus.showResult(null);
  menus.showPause(false);
  sfx.setPaused(false);
  sfx.setUrgent(false);
  sfx.startMusic();
}

const menus = createMenusController({
  onSelectChef: (chefId) => {
    sfx.unlock();
    sfx.tap();
    meta = setChef(chefId);
    if (state.phase === 'title') {
      state.chef = meta.chef;
    }
  },
  onStartStory: (idx) => {
    sfx.tap();
    startNewSession({ mode: 'story', recipeIdx: idx });
  },
  onStartRush: () => {
    sfx.bell();
    startNewSession({ mode: 'rush' });
  },
  onStartVip: () => {
    sfx.bell();
    startNewSession({ mode: 'vip' });
  },
  onLocked: () => sfx.buzz(),
  onResume: () => {
    paused = false;
    sfx.setPaused(false);
    menus.showPause(false);
  },
  onReplay: () => {
    sfx.tap();
    if (state.mode === 'rush') startNewSession({ mode: 'rush' });
    else if (state.mode === 'vip') startNewSession({ mode: 'vip' });
    else startNewSession({ mode: 'story', recipeIdx: state.recipe.idx });
  },
  onNextRecipe: () => {
    sfx.tap();
    const nextIdx = Math.min(7, state.recipe.idx + 1);
    startNewSession({ mode: 'story', recipeIdx: nextIdx });
  },
  onMainMenu: () => {
    sfx.stopMusic();
    celebrateT = 0;
    paused = false;
    meta = getMeta();
    state = createSession({ mode: 'story', recipeIdx: state.recipe.idx, chef: meta.chef });
    state.phase = 'title';
    menus.showPause(false);
    menus.showResult(null);
    menus.showTitle(true);
  },
  onToggleMute: toggleMute,
  onToggleMusic: toggleMusic,
  onLangChange: () => {},
});

const inputCtrl = createInputController(canvas, {
  getPhase: () => state.phase,
  getActKind: () => state.act?.kind || null,
  onTapAction: () => {
    if (paused || state.phase === 'title' || state.phase === 'result' || state.phase === 'rushOver' || state.phase === 'vipDone') return;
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
  onToggleMusic: toggleMusic,
});

if (btnAction) {
  bindHoldButton(
    btnAction,
    (down) => {
      inputCtrl.setHoldButton(down);
      if (down && !paused) {
        sfx.unlock();
        handleStationTap(state);
      }
    },
    'pressed',
  );
}

function toggleMute() {
  sfx.unlock();
  const m = !sfx.isMuted();
  sfx.setMuted(m);
  meta = setMuted(m);
  if (!m && !meta.musicMuted && state.phase !== 'title' && state.phase !== 'result' && state.phase !== 'rushOver' && state.phase !== 'vipDone') {
    sfx.startMusic();
  }
}

function toggleMusic() {
  sfx.unlock();
  const m = !sfx.isMusicMuted();
  sfx.setMusicMuted(m);
  meta = setMusicMuted(m);
  if (!m && !meta.muted && state.phase !== 'title' && state.phase !== 'result' && state.phase !== 'rushOver' && state.phase !== 'vipDone') {
    sfx.startMusic();
  }
}

function togglePause() {
  if (state.phase === 'title' || state.phase === 'result' || state.phase === 'rushOver' || state.phase === 'vipDone') return;
  paused = !paused;
  sfx.setPaused(paused);
  menus.showPause(paused);
}

btnMusic?.addEventListener('click', toggleMusic);
btnMute?.addEventListener('click', toggleMute);
btnPause?.addEventListener('click', togglePause);

document.addEventListener('visibilitychange', () => {
  if (document.hidden && !paused && state.phase !== 'title' && state.phase !== 'result' && state.phase !== 'rushOver' && state.phase !== 'vipDone') {
    togglePause();
  }
});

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
      case 'fever':
        sfx.fever();
        spawnSparkles(state, viewW * 0.5, viewH * 0.42, '#fde047', 18);
        break;
      case 'tip':
        sfx.tip();
        spawnSparkles(state, viewW * 0.16, viewH * 0.34, '#fde047', 12);
        break;
      case 'star':
        sfx.star();
        spawnSparkles(state, viewW * 0.5, viewH * 0.45, '#fde047', 14);
        break;
      case 'dishComplete': {
        sfx.stopMusic();
        if (ev.stars === 3) {
          sfx.bigStar();
          celebrateT = 0.01;
        }
        const prevUnl = getUnlocked();
        setStars(ev.recipeIdx, ev.stars);
        if (ev.recipeIdx < 6 && prevUnl <= ev.recipeIdx + 1) setUnlocked(ev.recipeIdx + 2);
        const unlockedNext = getUnlocked() > prevUnl;
        const masterChef = ev.recipeIdx === 5 && allClassicMastered();
        menus.showResult({
          isRush: false,
          isVip: false,
          recipeIdx: ev.recipeIdx,
          stars: ev.stars,
          score: ev.score,
          grade: ev.grade,
          unlockedNext,
          masterChef,
        });
        break;
      }
      case 'rushOver':
        sfx.stopMusic();
        saveRushBest(ev.score);
        menus.showResult({ isRush: true, isVip: false, score: ev.score, dishes: ev.dishes, grade: ev.grade });
        break;
      case 'vipComplete':
        sfx.stopMusic();
        sfx.bigStar();
        celebrateT = 0.01;
        saveVipBest(ev.score);
        menus.showResult({ isRush: false, isVip: true, score: ev.score, courses: ev.courses, grade: ev.grade });
        break;
      default: break;
    }
  }
}

function updateHud() {
  const active = state.phase !== 'title' && state.phase !== 'result' && state.phase !== 'rushOver' && state.phase !== 'vipDone';
  setHidden(hudTop, !active);
  setText(btnMute, sfx.isMuted() ? '🔇' : '🔊');
  setClass(btnMute, 'muted-off', sfx.isMuted());
  setText(btnMusic, sfx.isMusicMuted() ? '🔕' : '🎵');
  setClass(btnMusic, 'muted-off', sfx.isMusicMuted());

  const showAction = active && !paused && (state.phase === 'intro' || state.phase === 'act');
  setHidden(btnAction, !showAction);
  if (showAction) {
    const isHold = state.phase === 'act' && (state.act?.kind === 'boil' || state.act?.kind === 'mix');
    setText(btnAction, isHold ? t('actionBtnHold') : t('actionBtnTap'));
  }

  if (!active) return;

  const recipeTitle = state.mode === 'rush'
    ? `🔥 ${t('dishesLabel')}: ${state.dishesServed}`
    : state.mode === 'vip'
      ? `👑 ${t('vipCourseLabel', { n: state.vipCourseIdx + 1 })}`
      : t(`rec_${state.recipe.idx}`);
  setText(hudRecipe, recipeTitle);
  setText(hudScore, `⭐ ${state.score}`);
  setHidden(hudTimer, state.mode !== 'rush');
  if (state.mode === 'rush') {
    const secs = Math.ceil(state.rushTimeLeft);
    setText(hudTimer, `${secs}s`);
    setClass(hudTimer, 'urgent', secs <= 15);
  }

  // Zero-thrash step dots!
  const stepLen = state.recipe.steps.length;
  if (stepLen !== cachedDotCount) {
    cachedDotCount = stepLen;
    dotEls = Array.from({ length: stepLen }, () => el('span', 'hud-dot'));
    hudDots.replaceChildren(...dotEls);
  }
  for (let i = 0; i < dotEls.length; i++) {
    setClass(dotEls[i], 'done', i < state.step);
    setClass(dotEls[i], 'cur', i === state.step);
  }

  // Fever meter bar
  if (state.feverActive) {
    setWidthPct(hudFeverFill, (state.feverTimer / FEVER_DURATION) * 100);
    setClass(hudFeverFill, 'active', true);
    setText(hudFeverText, `🔥 ${state.feverTimer.toFixed(1)}s`);
  } else {
    setWidthPct(hudFeverFill, (state.fever / FEVER_MAX) * 100);
    setClass(hudFeverFill, 'active', false);
    setText(hudFeverText, t('feverLabel'));
  }
}

// URL query hooks for visual QA
const params = new URLSearchParams(window.location.search);
if (params.get('chef')) {
  meta = setChef(params.get('chef'));
  menus.render();
}
if (params.get('autostart') === '1') {
  const mode = params.get('mode') === 'vip' ? 'vip' : (params.get('mode') === 'rush' ? 'rush' : 'story');
  const rIdx = Math.max(0, Math.min(7, Number(params.get('recipe')) || 0));
  state = createSession({ mode, recipeIdx: rIdx, chef: meta.chef });
  menus.showTitle(false);
  beginStep(state);
  const st = params.get('station');
  if (st) {
    state.phase = 'act';
    state.act = createStation(st, Math.random, { chefDef: state.chefDef });
  }
}

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  if (celebrateT > 0) celebrateT += dt;
  if (!paused) {
    const inp = inputCtrl.sample();
    stepWorld(state, inp, dt);
    processEvents();
    sfx.setUrgent(state.feverActive || (state.mode === 'rush' && state.rushTimeLeft <= 15));
  }
  renderKitchen(ctx, state, viewW, viewH, celebrateT);
  updateHud();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
