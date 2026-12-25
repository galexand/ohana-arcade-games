import { sfx } from './audio.js';
import { getProduct } from './data/products.js';
import { createInputController } from './engine/input.js';
import { computeCameraTarget, createCamera, updateCamera } from './engine/iso.js';
import {
  addItemToCart,
  createWorld,
  drainEvents,
  removeItemFromCart,
  returnExtraItems,
  setCheckoutTarget,
  setMoveTarget,
  setShelfTarget,
  startCheckout,
  stepWorld,
} from './engine/world.js';
import { localizedProductName, t } from './i18n.js';
import { createHudController } from './render/hud.js';
import { renderScene } from './render/scene.js';
import { loadProgress, saveLevelResult, setMuted } from './storage.js';
import { createMenusController } from './ui/menus.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let viewW = window.innerWidth;
let viewH = window.innerHeight;
let dpr = Math.min(2, window.devicePixelRatio || 1);

function resize() {
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const initialProg = loadProgress();
sfx.setMuted(initialProg.muted);

let state = createWorld(1, { shopper: initialProg.shopper, mode: 'title' });
let carryScore = 0;
const cam = createCamera(state.level.width * 0.5, state.level.height * 0.5, 0.85, viewW, viewH);

const hud = createHudController({
  onToggleMute: toggleMute,
  onPause: togglePause,
  onCloseShelf: closeShelf,
  onReturnExtras: () => {
    const n = returnExtraItems(state);
    if (n > 0) {
      sfx.returnItem();
      hud.pushToast(t('returnedExtrasToast', { n }), 'info');
      hud.renderShelfDrawer(state);
    }
  },
  onAddItem: handleAddItem,
  onRemoveItem: handleRemoveItem,
  onAction: handlePrimaryAction,
});

const menus = createMenusController({
  onSelectShopper: (sh) => {
    sfx.click();
    state.shopper = sh;
  },
  onStartLevel: (lvl) => {
    sfx.unlock();
    sfx.click();
    carryScore = 0;
    startLevel(lvl, false);
  },
  onNextLevel: (lvl) => {
    sfx.click();
    startLevel(lvl, true);
  },
  onRestart: () => {
    sfx.click();
    startLevel(state.level.level, false);
  },
  onResume: () => {
    sfx.click();
    state.mode = 'playing';
    menus.showMode('playing');
  },
  onMainMenu: () => {
    sfx.click();
    carryScore = 0;
    state = createWorld(state.level.level, { shopper: loadProgress().shopper, mode: 'title' });
    menus.showMode('title');
    hud.invalidate();
  },
  onLangChange: () => {
    hud.invalidate();
    if (state.mode === 'shelf') hud.renderShelfDrawer(state);
  },
});

const inputCtrl = createInputController(canvas, cam, {
  getLevel: () => (state.mode === 'playing' ? state.level : null),
  onTapShelf: (shelf) => {
    if (state.mode !== 'playing') return;
    sfx.unlock();
    setShelfTarget(state, shelf);
  },
  onTapCheckout: () => {
    if (state.mode !== 'playing') return;
    sfx.unlock();
    setCheckoutTarget(state);
  },
  onTapFloor: (wx, wy) => {
    if (state.mode !== 'playing') return;
    sfx.unlock();
    setMoveTarget(state, wx, wy);
  },
  onAction: () => {
    if (state.mode === 'playing') {
      sfx.unlock();
      handlePrimaryAction();
    } else if (state.mode === 'shelf') {
      closeShelf();
    }
  },
  onEscape: () => {
    if (menus.isLeaderboardOpen()) {
      menus.closeLeaderboard();
    } else if (state.mode === 'shelf') {
      closeShelf();
    } else if (state.mode === 'playing' || state.mode === 'paused') {
      togglePause();
    }
  },
  onToggleMute: toggleMute,
  onDigit: (digit) => {
    if (state.mode !== 'shelf') return;
    const shelf = state.level.shelves.find((s) => s.id === state.activeShelfId);
    if (!shelf) return;
    const itemId = shelf.stock[digit - 1];
    if (!itemId) return;
    if (state.cart.includes(itemId)) handleRemoveItem(itemId);
    else handleAddItem(itemId);
  },
});

function toggleMute() {
  const next = !sfx.isMuted();
  sfx.setMuted(next);
  setMuted(next);
  hud.invalidate();
}

function togglePause() {
  if (state.mode === 'playing') {
    state.mode = 'paused';
    menus.showMode('paused');
  } else if (state.mode === 'paused') {
    state.mode = 'playing';
    menus.showMode('playing');
  }
}

function openShelf(shelfId) {
  state.activeShelfId = shelfId;
  state.mode = 'shelf';
  state.autoPath = [];
  state.moveGoal = null;
  state.pendingTarget = null;
  sfx.click();
  hud.renderShelfDrawer(state);
}

function closeShelf() {
  if (state.mode !== 'shelf') return;
  state.activeShelfId = null;
  state.mode = 'playing';
  sfx.click();
  hud.invalidate();
}

function handleAddItem(productId) {
  const res = addItemToCart(state, productId);
  const prod = getProduct(productId);
  if (!res.ok) {
    if (res.reason === 'duplicate' && prod) {
      sfx.error();
      hud.pushToast(t('duplicateToast', { name: localizedProductName(prod) }), 'warn');
    }
    return;
  }
  if (res.wasPromo && prod) {
    sfx.promoGrab();
    const timeBonus = res.timeAdded > 0 ? t('promoTimePart', { s: res.timeAdded }) : '';
    hud.pushToast(
      t('promoToast', { icon: prod.icon, name: localizedProductName(prod), pts: res.pts, timeBonus }),
      'promo',
    );
  } else if (res.isNeeded && prod) {
    sfx.grab();
    hud.pushToast(t('addedToast', { icon: prod.icon, name: localizedProductName(prod) }), 'ok');
  } else if (prod) {
    sfx.click();
    hud.pushToast(t('addedExtraToast', { icon: prod.icon, name: localizedProductName(prod) }), 'warn');
  }
  hud.renderShelfDrawer(state);
}

function handleRemoveItem(productId) {
  const prod = getProduct(productId);
  if (removeItemFromCart(state, productId) && prod) {
    sfx.returnItem();
    hud.pushToast(t('returnedToast', { icon: prod.icon, name: localizedProductName(prod) }), 'info');
    hud.renderShelfDrawer(state);
  }
}

function handlePrimaryAction() {
  if (state.mode !== 'playing') return;
  if (state.nearbyShelfId) {
    openShelf(state.nearbyShelfId);
  } else if (state.nearCheckout) {
    if (!startCheckout(state)) {
      sfx.error();
    }
  }
}

function startLevel(lvlNum, keepCarry) {
  const prog = loadProgress();
  state = createWorld(lvlNum, {
    shopper: prog.shopper,
    mode: 'playing',
    carryScore: keepCarry ? carryScore : 0,
  });
  menus.showMode('playing');
  hud.invalidate();
  const target = computeCameraTarget(state.player, state.level, viewW, viewH);
  updateCamera(cam, target, viewW, viewH, 1, true);
}

function processEvents() {
  const events = drainEvents(state);
  for (const ev of events) {
    switch (ev.type) {
      case 'openShelf':
        openShelf(ev.shelfId);
        break;
      case 'tryCheckout':
        if (!startCheckout(state)) sfx.error();
        break;
      case 'missingItems':
        hud.pushToast(t('missingCheckoutToast', { n: ev.count }), 'warn');
        break;
      case 'scanBeep':
        sfx.beep();
        break;
      case 'slip':
        sfx.slip();
        hud.pushToast(t('slipCallout'), 'warn');
        break;
      case 'bump':
        sfx.bump();
        break;
      case 'sprint':
        sfx.sprint();
        break;
      case 'streak':
        hud.pushToast(t('streakCallout', { n: ev.streak }), 'promo');
        break;
      case 'tick':
        sfx.tick();
        break;
      case 'levelComplete': {
        sfx.levelWin();
        const r = ev.result;
        carryScore = r.totalScore;
        saveLevelResult(r.level, r.stars, r.levelScore);
        menus.showMode('levelComplete', r);
        break;
      }
      case 'gameOver':
        sfx.gameOver();
        menus.showMode('gameOver', { level: state.level.level, score: state.score });
        break;
      default:
        break;
    }
  }
}

// URL query hooks for deterministic testing / visual inspection
const params = new URLSearchParams(window.location.search);
if (params.get('level')) {
  const n = Math.max(1, Math.min(10, Number(params.get('level')) || 1));
  menus.setSelectedLevel(n);
  if (params.get('autostart') === '1') {
    startLevel(n, false);
    if (params.get('openShelf') !== null) {
      const idx = Number(params.get('openShelf')) || 0;
      const shelf = state.level.shelves[idx] || state.level.shelves[0];
      if (shelf) openShelf(shelf.id);
    }
  }
}

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;

  if (state.mode === 'title') {
    // Gentle living demo pan behind title card
    state.time += dt;
    const tx = state.level.width * 0.5 + Math.cos(state.time * 0.3) * 80;
    const ty = state.level.height * 0.5 + Math.sin(state.time * 0.25) * 60;
    updateCamera(cam, { x: tx, y: ty, zoom: Math.min(0.92, Math.max(0.65, viewW / 1280)) }, viewW, viewH, dt);
  } else {
    const inp = inputCtrl.sample();
    stepWorld(state, inp, dt);
    processEvents();
    const target = computeCameraTarget(state.player, state.level, viewW, viewH);
    updateCamera(cam, target, viewW, viewH, dt);
  }

  renderScene(ctx, state, cam, viewW, viewH);
  hud.update(state, sfx.isMuted());

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
