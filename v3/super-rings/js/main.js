import { SKINS } from './data/skins.js';
import { computeFocal } from './engine/camera.js';
import { SuperRingsWorld } from './engine/physics.js';
import { RingsInput } from './engine/input.js';
import { RingsAudio } from './audio.js';
import {
  getBestTime,
  getEquippedSkin,
  loadPrefs,
  recordEndlessRun,
  recordLevelWin,
  savePrefs,
} from './storage.js';
import { t } from './i18n.js';
import { drawBackground } from './render/background.js';
import { drawWorldScene } from './render/worldRenderer.js';
import { drawCelebration, drawHUD } from './render/hud.js';
import { RingsMenus } from './ui/menus.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const jumpBtn = document.getElementById('jumpBtn');
const dashBtn = document.getElementById('dashBtn');

let W = window.innerWidth;
let H = window.innerHeight;
let topBar = 50;

const prefs = loadPrefs();
const audio = new RingsAudio(prefs.muted, prefs.musicMuted);
const input = new RingsInput(canvas, jumpBtn, dashBtn);

let screen = 'title'; // 'title' | 'play' | 'paused' | 'complete' | 'endlessOver' | 'champion'
let skinId = getEquippedSkin();
let currentBestTimeSec = 0;
let world = null;

function handleEvent(type, payload) {
  if (screen !== 'play') return;
  if (type === 'ringPass') {
    audio.ringPass(payload.combo);
    audio.setUrgent(payload.combo >= 5 || (world && world.mode === 'endless' && world.distanceM >= 220));
  } else if (type === 'goldRing') {
    audio.goldRing();
    audio.setUrgent(payload.combo >= 4 || (world && world.mode === 'endless' && world.distanceM >= 220));
  } else if (type === 'orbPickup') {
    audio.orbPickup();
  } else if (type === 'jump') {
    audio.jump();
  } else if (type === 'doubleJump') {
    audio.doubleJump();
  } else if (type === 'dash') {
    audio.dash();
  } else if (type === 'land') {
    audio.land();
  } else if (type === 'launch') {
    audio.launch();
  } else if (type === 'speedPad') {
    audio.speedPad();
  } else if (type === 'bouncePad') {
    audio.bouncePad();
  } else if (type === 'crumble') {
    audio.crumble();
  } else if (type === 'checkpoint') {
    audio.checkpoint();
  } else if (type === 'fall') {
    audio.fall();
    audio.setUrgent(false);
  } else if (type === 'respawn') {
    audio.respawn();
  } else if (type === 'endlessOver') {
    audio.stopMusic();
    const prevBest = loadPrefs();
    const isNewBest = payload.score > prevBest.endlessBestScore || payload.distanceM > prevBest.endlessBestDist;
    recordEndlessRun(payload.score, payload.distanceM);
    input.setActive(false);
    audio.levelDone();
    screen = 'endlessOver';
    menus.showEndlessOver(world, isNewBest);
  } else if (type === 'levelDone' || type === 'champion') {
    audio.stopMusic();
    const res = recordLevelWin(world.level.n, payload.stars, payload.timeSec, SKINS);
    input.setActive(false);
    if (type === 'champion') {
      audio.champion();
      screen = 'champion';
      menus.setScreen('champion');
    } else {
      audio.levelDone();
      if (res.newSkinId) audio.skinUnlock();
      screen = 'complete';
      menus.showComplete(world, res.newSkinId);
    }
  }
}

function buildAttractWorld() {
  world = new SuperRingsWorld(1, { langT: t, skinId });
}

function startLevel(levelNum) {
  audio.unlock();
  currentBestTimeSec = getBestTime(levelNum);
  world = new SuperRingsWorld(levelNum, { onEvent: handleEvent, langT: t, mode: 'campaign', skinId });
  screen = 'play';
  input.setActive(true);
  menus.setScreen('play');
  audio.setPaused(false);
  audio.setUrgent(false);
  audio.startMusic();
}

function startEndless() {
  audio.unlock();
  currentBestTimeSec = 0;
  const seed = (Date.now() & 0x7ffff) + 101;
  world = new SuperRingsWorld(1, { onEvent: handleEvent, langT: t, mode: 'endless', skinId, seed });
  screen = 'play';
  input.setActive(true);
  menus.setScreen('play');
  audio.setPaused(false);
  audio.setUrgent(false);
  audio.startMusic();
}

function restartCurrent() {
  if (world && world.mode === 'endless') startEndless();
  else startLevel(world ? world.level.n : 1);
}

function pauseGame() {
  if (screen !== 'play') return;
  screen = 'paused';
  input.setActive(false);
  audio.setPaused(true);
  menus.setScreen('paused');
}

function resumeGame() {
  if (screen !== 'paused') return;
  screen = 'play';
  input.setActive(true);
  audio.setPaused(false);
  menus.setScreen('play');
}

function goMainMenu() {
  audio.stopMusic();
  screen = 'title';
  input.setActive(false);
  buildAttractWorld();
  menus.setScreen('title');
}

const menus = new RingsMenus({
  onStartLevel: (n) => startLevel(n),
  onStartEndless: () => startEndless(),
  onResume: () => resumeGame(),
  onRestart: () => restartCurrent(),
  onMainMenu: () => goMainMenu(),
  onToggleMute: () => {
    audio.unlock();
    const muted = audio.toggleMute();
    prefs.muted = muted;
    savePrefs({ muted });
    if (!muted && screen === 'play') audio.startMusic();
    return muted;
  },
  onToggleMusic: () => {
    audio.unlock();
    const musicMuted = audio.toggleMusicMute();
    prefs.musicMuted = musicMuted;
    savePrefs({ musicMuted });
    if (!musicMuted && screen === 'play') audio.startMusic();
    return musicMuted;
  },
  onTogglePause: () => {
    if (screen === 'paused') resumeGame();
    else pauseGame();
  },
  onSkinChange: (next) => {
    skinId = next;
    if (world) world.setSkin(next);
  },
  onClickSfx: () => { audio.unlock(); audio.click(); },
});

input.onUserGesture = () => audio.unlock();
input.onTogglePause = () => {
  if (screen === 'paused') resumeGame();
  else if (screen === 'play') pauseGame();
};
input.onRestart = () => restartCurrent();

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseGame();
});

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vv = window.visualViewport;
  W = vv ? Math.round(vv.width) : window.innerWidth;
  H = vv ? Math.round(vv.height) : window.innerHeight;
  topBar = H < 500 && W > H ? 38 : 50;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
resize();

buildAttractWorld();

// Query param hooks for visual screenshot verification (?demo=l1 | ?demo=l6 | ?demo=l12 | ?demo=endless)
const params = new URLSearchParams(window.location.search);
const demo = params.get('demo');
if (demo === 'l1') startLevel(1);
else if (demo === 'l6') startLevel(6);
else if (demo === 'l12') startLevel(12);
else if (demo === 'endless') startEndless();

window.__superRings = {
  getState: () => ({
    screen,
    mode: world ? world.mode : 'campaign',
    skinId,
    level: world ? world.level.n : null,
    z: world ? world.player.z : 0,
    distanceM: world ? world.distanceM : 0,
    hearts: world ? world.player.hearts : 0,
    rings: world ? world.ringsPassed : 0,
    score: world ? world.score : 0,
  }),
};

const STEP = 1000 / 60;
let lastTs = performance.now();
let acc = 0;

function render(nowSec) {
  if (!world) return;
  const speedBoost = Math.hypot(world.player.boostVx, world.player.boostVz);
  const focal = computeFocal(W, speedBoost);

  ctx.save();
  if (world.shakeT > 0) {
    const sx = Math.sin(nowSec * 65) * world.shakeT * 0.42;
    const sy = Math.cos(nowSec * 53) * world.shakeT * 0.42;
    ctx.translate(sx, sy);
  }
  drawBackground(ctx, world.theme, W, H, nowSec);
  drawWorldScene(ctx, world, skinId, W, H, focal);
  ctx.restore();

  if (world.flashT > 0) {
    ctx.save();
    ctx.globalAlpha = (world.flashT / 10) * 0.32;
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (screen === 'play' || screen === 'paused') {
    drawHUD(ctx, world, input, W, H, topBar, currentBestTimeSec);
  } else if (screen === 'complete' || screen === 'champion') {
    drawCelebration(ctx, W, H, nowSec);
  } else if (screen === 'title') {
    menus.renderTitleBall(skinId, nowSec);
  }
}

function loop(ts) {
  let dt = ts - lastTs;
  lastTs = ts;
  if (dt > 120) dt = 120;
  acc += dt;

  while (acc >= STEP) {
    if (world) {
      if (screen === 'title') {
        const p = world.player;
        const jumpNow = Math.sin(world.timeSec * 1.4) > 0.992 && p.grounded;
        world.step({ moveX: 0, moveZ: 0.45, jumpPressed: jumpNow, jumpReleased: false, dashPressed: false });
        if (world.player.z > 420 || world.player.y < -120) buildAttractWorld();
      } else if (screen === 'play') {
        world.step(input.sample());
      }
    }
    acc -= STEP;
  }

  render(ts * 0.001);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
