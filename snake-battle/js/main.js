import { ARENA_W, ARENA_H, headOf, lengthSegs } from './engine/snake.js';
import { SnakeWorld } from './engine/world.js';
import { InputController } from './engine/input.js';
import { SnakeAudio } from './audio.js';
import { getBest, setBest, loadPrefs, savePrefs } from './storage.js';
import { t } from './i18n.js';
import { drawArenaBackground } from './render/background.js';
import { drawCandies, drawPowerups, drawSnakes, drawEffects } from './render/entities.js';
import { drawHUD } from './render/hud.js';
import { MenuUI } from './ui/menus.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const boostBtn = document.getElementById('boostBtn');

let W = window.innerWidth;
let H = window.innerHeight;
let topBar = 50;

const prefs = loadPrefs();
const audio = new SnakeAudio(prefs.muted);
const input = new InputController(canvas, boostBtn);

let appMode = 'title'; // 'title' | 'play' | '2p' | 'paused' | 'gameover'
let pausedReturnMode = 'play';
let world = null;
const camState = {
  p1: { x: ARENA_W / 2, y: ARENA_H / 2, zoom: 1 },
  p2: { x: ARENA_W / 2, y: ARENA_H / 2, zoom: 1 },
};

function handleWorldEvent(type, payload) {
  if (appMode === 'title') return;
  if (type === 'candy') audio.candy(payload.combo);
  else if (type === 'powerup') audio.powerup(payload.type);
  else if (type === 'kill') audio.kill(payload.isRobot, payload.isBoss);
  else if (type === 'shieldDeflect') audio.shieldDeflect();
  else if (type === 'bossAlert') audio.bossAlert();
  else if (type === 'wallHit') audio.wallHit();
  else if (type === 'death') audio.death();
  else if (type === 'gameOver') finishRun();
}

function buildAttractWorld() {
  world = new SnakeWorld({
    mode: 'attract',
    arenaId: prefs.arena,
    p1Skin: prefs.skin,
    langT: t,
  });
  camState.p1.x = ARENA_W / 2;
  camState.p1.y = ARENA_H / 2;
  camState.p1.zoom = 0.88;
}

function startRun(overrideMode = null) {
  audio.unlock();
  const mode = overrideMode || prefs.mode || 'endless';
  world = new SnakeWorld({
    mode,
    arenaId: prefs.arena,
    p1Skin: prefs.skin,
    p2Skin: prefs.skin === 'dragon' ? 'stitch' : 'dragon',
    onEvent: handleWorldEvent,
    langT: t,
  });
  const p1 = world.getPlayer(0);
  const p2 = world.getPlayer(1);
  if (p1) {
    const h = headOf(p1);
    camState.p1 = { x: h.x, y: h.y, zoom: 1 };
  }
  if (p2) {
    const h = headOf(p2);
    camState.p2 = { x: h.x, y: h.y, zoom: 0.92 };
  }
  appMode = mode === '2p' ? '2p' : 'play';
  input.setMode(appMode);
  menu.setState(appMode);
  audio.start();
  audio.startMusic();
}

function finishRun() {
  if (!world) return;
  audio.stopMusic();
  audio.gameOver();
  const is2p = world.mode === '2p';
  const p1 = world.getPlayer(0);
  const p2 = world.getPlayer(1);
  let isNewBest = false;
  if (!is2p && p1) {
    const prev = getBest();
    if (p1.score > prev) {
      setBest(p1.score);
      isNewBest = true;
    }
  }
  appMode = 'gameover';
  input.setMode('gameover');
  menu.showGameOver({
    is2p,
    winner: world.winner,
    reason: world.gameOverReason,
    p1,
    p2,
    isNewBest,
    mode: world.mode,
    skin: prefs.skin,
  });
}

function pauseRun() {
  if (appMode !== 'play' && appMode !== '2p') return;
  pausedReturnMode = appMode;
  appMode = 'paused';
  input.setMode('paused');
  menu.setState('paused');
}

function resumeRun() {
  if (appMode !== 'paused') return;
  appMode = pausedReturnMode;
  input.setMode(appMode);
  menu.setState(appMode);
}

function goMainMenu() {
  audio.stopMusic();
  appMode = 'title';
  input.setMode('title');
  buildAttractWorld();
  menu.setState('title');
}

const menu = new MenuUI({
  prefs,
  onPrefsChange: (partial) => {
    Object.assign(prefs, savePrefs(partial));
    if (appMode === 'title' && partial.arena && world) {
      world.arenaId = partial.arena;
    }
  },
  onStart: () => startRun(),
  onResume: () => resumeRun(),
  onRestart: () => startRun(world && world.mode !== 'attract' ? world.mode : null),
  onMainMenu: () => goMainMenu(),
  onToggleMute: () => {
    audio.unlock();
    const muted = audio.toggleMute();
    prefs.muted = muted;
    savePrefs({ muted });
    if (!muted && (appMode === 'play' || appMode === '2p')) audio.startMusic();
    return muted;
  },
  onTogglePause: () => {
    if (appMode === 'paused') resumeRun();
    else pauseRun();
  },
  onClickSfx: () => {
    audio.unlock();
    audio.click();
  },
});

input.onUserGesture = () => audio.unlock();
input.onTogglePause = () => {
  if (appMode === 'paused') resumeRun();
  else if (appMode === 'play' || appMode === '2p') pauseRun();
};

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseRun();
});

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vv = window.visualViewport;
  W = vv ? Math.round(vv.width) : window.innerWidth;
  H = vv ? Math.round(vv.height) : window.innerHeight;
  topBar = H < 500 && W > H ? 36 : 50;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  input.setViewport(W, H, topBar);
}

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
resize();

function updateCamera(cam, targetSnake, dt, isSplit) {
  if (targetSnake) {
    const h = headOf(targetSnake);
    const lerp = Math.min(1, dt * 8.5);
    cam.x += (h.x - cam.x) * lerp;
    cam.y += (h.y - cam.y) * lerp;
    const baseZ = isSplit ? 0.85 : 1.02;
    const lenZoom = Math.max(0.64, baseZ - (lengthSegs(targetSnake) - 10) * 0.0028);
    cam.zoom += (lenZoom - cam.zoom) * Math.min(1, dt * 3);
  }
}

function renderViewport(vp, cam) {
  let sx = 0;
  let sy = 0;
  if (world.shakeT > 0) {
    const mag = world.shakeT * 18;
    sx = (Math.random() - 0.5) * mag;
    sy = (Math.random() - 0.5) * mag;
  }
  const shakenCam = { x: cam.x + sx, y: cam.y + sy };

  ctx.save();
  ctx.beginPath();
  ctx.rect(vp.x, vp.y, vp.w, vp.h);
  ctx.clip();

  drawArenaBackground(ctx, world, shakenCam, vp, cam.zoom);
  drawCandies(ctx, world, shakenCam, vp, cam.zoom);
  drawPowerups(ctx, world, shakenCam, vp, cam.zoom);
  drawSnakes(ctx, world, shakenCam, vp, cam.zoom);
  drawEffects(ctx, world, shakenCam, vp, cam.zoom);

  ctx.restore();
}

function render() {
  if (!world) return;
  ctx.fillStyle = '#06130e';
  ctx.fillRect(0, 0, W, H);

  if (world.mode === '2p') {
    const halfW = W / 2;
    const vpH = H - topBar;
    renderViewport({ x: 0, y: topBar, w: halfW, h: vpH }, camState.p1);
    renderViewport({ x: halfW, y: topBar, w: halfW, h: vpH }, camState.p2);
  } else {
    renderViewport({ x: 0, y: topBar, w: W, h: H - topBar }, camState.p1);
  }

  if (appMode === 'play' || appMode === '2p' || appMode === 'paused') {
    drawHUD(ctx, world, W, H, topBar, getBest());
  }
}

// Start with live attract-mode arena behind title screen
buildAttractWorld();

// Optional query param for automated screenshot inspection (?demo=1p | ?demo=2p | ?demo=boss)
const params = new URLSearchParams(window.location.search);
const demo = params.get('demo');
if (demo === '1p') startRun('endless');
else if (demo === 'boss') {
  startRun('boss');
  world.spawnBoss();
} else if (demo === '2p') {
  startRun('2p');
}

// Read-only debug hook
window.__snakeBattle = {
  getState: () => ({
    appMode,
    worldMode: world ? world.mode : null,
    arenaId: world ? world.arenaId : null,
    snakes: world ? world.snakes.length : 0,
    candies: world ? world.candies.length : 0,
    powerups: world ? world.powerups.length : 0,
    p1: world && world.getPlayer(0) ? {
      score: world.getPlayer(0).score,
      len: lengthSegs(world.getPlayer(0)),
      kills: world.getPlayer(0).kills,
      alive: world.getPlayer(0).alive,
    } : null,
  }),
};

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;

  if (world && appMode !== 'paused') {
    const inputs = appMode === 'play' || appMode === '2p' ? input.sample() : {};
    world.step(dt, inputs);

    if (world.mode === 'attract') {
      const alive = world.snakes.find((s) => s.alive && s.id === world.leaderId) || world.snakes.find((s) => s.alive);
      if (alive) updateCamera(camState.p1, alive, dt, false);
    } else if (world.mode === '2p') {
      updateCamera(camState.p1, world.getPlayer(0), dt, true);
      updateCamera(camState.p2, world.getPlayer(1), dt, true);
    } else {
      updateCamera(camState.p1, world.getPlayer(0), dt, false);
    }
  }

  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
