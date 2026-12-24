import { SupermarketWorld, TURN_TRANSITION_DUR } from './engine/world.js';
import { ShopInput } from './engine/input.js';
import { ShopAudio } from './audio.js';
import { loadProgress, saveProgress, recordLevelClear } from './storage.js';
import { t } from './i18n.js';
import { HORIZON_FRAC, computeFocal } from './render/camera.js';
import { drawCorridorScene } from './render/aisle.js';
import { drawCartAndShopper, drawEffects } from './render/shopper.js';
import { chromeMetrics, drawTurnCues, drawHUD } from './render/hud.js';
import { ShopMenus } from './ui/menus.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let W = window.innerWidth;
let H = window.innerHeight;
let focal = computeFocal(W);

const progress = loadProgress();
const audio = new ShopAudio(progress.muted);
const input = new ShopInput(canvas, {
  up: document.getElementById('btnUp'),
  down: document.getElementById('btnDown'),
  left: document.getElementById('btnLeft'),
  right: document.getElementById('btnRight'),
  sprint: document.getElementById('btnSprint'),
  grab: document.getElementById('btnGrab'),
});

let screen = 'title'; // 'title' | 'play' | 'paused' | 'level_clear' | 'game_over' | 'victory'
let world = null;
let totalScore = 0;
let billboardHits = [];

function handleEvent(type, payload) {
  if (screen === 'title') return;
  if (type === 'pop') {
    audio.pop(payload.streak);
    menus.updatePaperList(world);
  } else if (type === 'promo') {
    audio.promo();
    menus.updatePaperList(world);
  } else if (type === 'wrong') {
    audio.wrong();
  } else if (type === 'turn') {
    audio.turn();
  } else if (type === 'scanBeep') {
    audio.scanBeep(payload.idx);
  } else if (type === 'timerWarn') {
    audio.timerWarn();
  } else if (type === 'gameOver') {
    audio.stopMusic();
    audio.gameOver();
    screen = 'game_over';
    input.setActive(false);
    menus.setScreen('game_over');
  } else if (type === 'fanfare') {
    audio.stopMusic();
    audio.fanfare();
    totalScore = world.score;
    recordLevelClear(world.levelIdx, world.starsEarned, world.score);
    input.setActive(false);
    if (payload.status === 'victory') {
      screen = 'victory';
      menus.showVictory(world);
    } else {
      screen = 'level_clear';
      menus.showLevelClear(world);
    }
  }
}

function buildAttractWorld() {
  world = new SupermarketWorld({
    levelIdx: 0,
    totalScore: 0,
    shopper: progress.shopper,
    langT: t,
  });
}

function startLevel(lvlIdx, resetScore = false) {
  audio.unlock();
  if (resetScore) totalScore = 0;
  world = new SupermarketWorld({
    levelIdx: lvlIdx,
    totalScore,
    shopper: progress.shopper,
    onEvent: handleEvent,
    langT: t,
  });
  screen = 'play';
  input.setActive(true);
  menus.setScreen('play');
  menus.updatePaperList(world);
  audio.startMusic();
}

function pauseGame() {
  if (screen !== 'play') return;
  screen = 'paused';
  input.setActive(false);
  menus.setScreen('paused');
}

function resumeGame() {
  if (screen !== 'paused') return;
  screen = 'play';
  input.setActive(true);
  menus.setScreen('play');
}

function goMainMenu() {
  audio.stopMusic();
  screen = 'title';
  input.setActive(false);
  buildAttractWorld();
  menus.setScreen('title');
}

const menus = new ShopMenus({
  onPrefsChange: (partial) => {
    Object.assign(progress, saveProgress(partial));
    if (world && partial.shopper) world.shopper = partial.shopper;
  },
  onStartLevel: (lvlIdx, reset) => startLevel(lvlIdx, reset),
  onResume: () => resumeGame(),
  onRestart: () => startLevel(world ? world.levelIdx : 0, false),
  onMainMenu: () => goMainMenu(),
  onToggleMute: () => {
    audio.unlock();
    const muted = audio.toggleMute();
    progress.muted = muted;
    saveProgress({ muted });
    if (!muted && screen === 'play') audio.startMusic();
    return muted;
  },
  onTogglePause: () => {
    if (screen === 'paused') resumeGame();
    else pauseGame();
  },
  onClickSfx: () => {
    audio.unlock();
    audio.click();
  },
});

input.onUserGesture = () => audio.unlock();
input.onTogglePause = () => {
  if (screen === 'paused') resumeGame();
  else if (screen === 'play') pauseGame();
};
input.onTurn = (dir) => {
  if (world && screen === 'play') world.attemptTurn(dir);
};
input.onGrabCenter = () => {
  if (!world || screen !== 'play') return;
  const reachable = billboardHits.filter((h) => h.reachable);
  if (!reachable.length) return;
  let best = reachable[0];
  let bestD = Math.abs(best.x - W / 2);
  for (const h of reachable) {
    const d = Math.abs(h.x - W / 2);
    if (d < bestD) { best = h; bestD = d; }
  }
  world.grabProduct(best.entry, best.x, best.y);
};
input.onTapCanvas = (px, py) => {
  if (!world || screen !== 'play' || world.turnTransition) return;
  let best = null;
  let bestD = Infinity;
  for (const h of billboardHits) {
    const d = Math.hypot(px - h.x, py - h.y);
    if (d < h.r && d < bestD) { best = h; bestD = d; }
  }
  if (best && best.reachable) {
    world.grabProduct(best.entry, best.x, best.y);
  }
};

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseGame();
});

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vv = window.visualViewport;
  W = vv ? Math.round(vv.width) : window.innerWidth;
  H = vv ? Math.round(vv.height) : window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  focal = computeFocal(W);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
resize();

buildAttractWorld();

// Query param demo hooks for automated screenshot checks
const params = new URLSearchParams(window.location.search);
const demo = params.get('demo');
if (demo === 'l1') startLevel(0, true);
else if (demo === 'l4') startLevel(3, true);
else if (demo === 'l4turn') {
  startLevel(3, true);
  world.player.z = 260;
  world.camera.z = 90;
}

window.__coco3d = {
  getState: () => ({
    screen,
    level: world ? world.level.id : null,
    corridor: world ? world.player.corridorId : null,
    z: world ? world.player.z : 0,
    cart: world ? world.player.cart.length : 0,
    score: world ? world.score : 0,
    hits: billboardHits.length,
  }),
};

function render() {
  if (!world) return;
  ctx.fillStyle = '#0b1426';
  ctx.fillRect(0, 0, W, H);

  const { topBar, hudH } = chromeMetrics(H);
  const horizonY = H * HORIZON_FRAC;
  const cor = world.currentCorridor();

  // Backdrop behind vanishing point
  const bg = ctx.createLinearGradient(0, topBar + hudH, 0, horizonY);
  bg.addColorStop(0, '#0b1426');
  bg.addColorStop(1, '#1f2d47');
  ctx.fillStyle = bg;
  ctx.fillRect(0, topBar + hudH, W, Math.max(0, horizonY - (topBar + hudH)));

  let flashAlpha = 0;
  if (world.turnTransition) {
    const p = Math.min(1, world.turnTransition.t / TURN_TRANSITION_DUR);
    const eased = 1 - Math.pow(1 - p, 3);
    const startAng = (world.turnTransition.dir === 'L' ? -1 : 1) * (Math.PI / 2);
    flashAlpha = Math.sin(p * Math.PI) * 0.55;
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(startAng * (1 - eased));
    ctx.translate(-W / 2, -H / 2);
    billboardHits = drawCorridorScene(ctx, world, cor, W, H, focal);
    ctx.restore();
  } else {
    billboardHits = drawCorridorScene(ctx, world, cor, W, H, focal);
  }

  if (flashAlpha > 0.01) {
    ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
    ctx.fillRect(0, 0, W, H);
  }

  if (screen === 'play' || screen === 'paused') {
    drawTurnCues(ctx, world, W, H);
  }

  drawCartAndShopper(ctx, world, W, H);
  drawEffects(ctx, world, W, H);

  if (screen !== 'title') {
    drawHUD(ctx, world, W, H);
  }
}

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;

  if (world) {
    if (screen === 'title') {
      // Gentle attract glide down Level 1 aisle
      world.elapsed += dt;
      world.player.z = (world.player.z + 42 * dt) % 680;
      world.player.walkPhase += dt * 4;
      world.camera.z = world.player.z - 170;
    } else if (screen === 'play') {
      const inp = input.sample();
      world.step(dt, inp);
      menus.updateTurnButtons(world.getActiveJunction('L'), world.getActiveJunction('R'));
    }
  }

  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
