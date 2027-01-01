import { expLerp, expTrackLinear } from '../../shared/engine.js';
import { ARENA_W, ARENA_H, headOf, lengthSegs } from './engine/snake.js';
import { SnakeWorld } from './engine/world.js';
import { InputController } from './engine/input.js';
import { SnakeAudio } from './audio.js';
import { getBest, setBest, loadPrefs, savePrefs, recordRoyaleWin } from './storage.js';
import { t } from './i18n.js';
import { drawArenaBackground } from './render/background.js';
import { drawCandies, drawPowerups, drawSnakes, drawEffects } from './render/entities.js';
import { drawHUD } from './render/hud.js';
import { MenuUI } from './ui/menus.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const boostBtn = document.getElementById('boostBtn');
const p2BoostBtn = document.getElementById('p2BoostBtn');

let W = window.innerWidth;
let H = window.innerHeight;
let topBar = 50;

const prefs = loadPrefs();
const audio = new SnakeAudio(prefs.muted, prefs.musicMuted);
const input = new InputController(canvas, boostBtn, p2BoostBtn);

let appMode = 'title'; // 'title' | 'play' | '2p' | 'paused' | 'gameover'
let pausedReturnMode = 'play';
let world = null;
let celebrateT = 0;

const camState = {
  p1: { x: ARENA_W / 2, y: ARENA_H / 2, prevX: ARENA_W / 2, prevY: ARENA_H / 2, zoom: 1 },
  p2: { x: ARENA_W / 2, y: ARENA_H / 2, prevX: ARENA_W / 2, prevY: ARENA_H / 2, zoom: 1 },
};

function handleWorldEvent(type, payload) {
  if (appMode === 'title') return;
  if (type === 'candy') audio.candy(payload.combo);
  else if (type === 'powerup') audio.powerup(payload.type);
  else if (type === 'kill') audio.kill(payload.isRobot, payload.isBoss);
  else if (type === 'shieldDeflect') audio.shieldDeflect();
  else if (type === 'warp') audio.warp();
  else if (type === 'ventErupt') audio.ventErupt();
  else if (type === 'bossAlert') audio.bossAlert();
  else if (type === 'wallHit') audio.wallHit();
  else if (type === 'death') audio.death();
  else if (type === 'royaleWin') {
    recordRoyaleWin();
    audio.victory();
  } else if (type === 'gameOver') finishRun();
}

function buildAttractWorld() {
  world = new SnakeWorld({
    mode: 'attract',
    arenaId: prefs.arena,
    p1Skin: prefs.skin,
    langT: t,
  });
  camState.p1 = { x: ARENA_W / 2, y: ARENA_H / 2, prevX: ARENA_W / 2, prevY: ARENA_H / 2, zoom: 0.88 };
}

function startRun(overrideMode = null) {
  audio.unlock();
  celebrateT = 0;
  const mode = overrideMode || prefs.mode || 'endless';
  world = new SnakeWorld({
    mode,
    arenaId: prefs.arena,
    p1Skin: prefs.skin,
    p2Skin: prefs.p2Skin || (prefs.skin === 'dragon' ? 'stitch' : 'dragon'),
    onEvent: handleWorldEvent,
    langT: t,
  });
  const p1 = world.getPlayer(0);
  const p2 = world.getPlayer(1);
  if (p1) {
    const h = headOf(p1);
    camState.p1 = { x: h.x, y: h.y, prevX: h.x, prevY: h.y, zoom: 1 };
  }
  if (p2) {
    const h = headOf(p2);
    camState.p2 = { x: h.x, y: h.y, prevX: h.x, prevY: h.y, zoom: 0.92 };
  }
  appMode = mode === '2p' ? '2p' : 'play';
  input.setMode(appMode);
  menu.setState(appMode);
  audio.setPaused(false);
  audio.setUrgent(false);
  audio.start();
  audio.startMusic();
}

function finishRun() {
  if (!world) return;
  audio.stopMusic();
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
  if (!world.victory) {
    audio.gameOver();
  }
  if (world.victory || isNewBest || (is2p && (world.winner === 'p1' || world.winner === 'p2'))) {
    celebrateT = 0.01;
  }
  appMode = 'gameover';
  input.setMode('gameover');
  menu.showGameOver({
    is2p,
    winner: world.winner,
    victory: world.victory,
    rank: world.royaleRank,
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
  audio.setPaused(true);
  input.setMode('paused');
  menu.setState('paused');
}

function resumeRun() {
  if (appMode !== 'paused') return;
  appMode = pausedReturnMode;
  audio.setPaused(false);
  input.setMode(appMode);
  menu.setState(appMode);
}

function goMainMenu() {
  audio.stopMusic();
  celebrateT = 0;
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
      world.setArena(partial.arena);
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
    if (!muted && !prefs.musicMuted && (appMode === 'play' || appMode === '2p')) audio.startMusic();
    return muted;
  },
  onToggleMusicMute: () => {
    audio.unlock();
    const musicMuted = audio.toggleMusicMute();
    prefs.musicMuted = musicMuted;
    savePrefs({ musicMuted });
    if (!musicMuted && !prefs.muted && (appMode === 'play' || appMode === '2p')) audio.startMusic();
    return musicMuted;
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
  topBar = H < 520 && W > H ? 36 : 50;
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
    const warpJump = Math.hypot(h.x - cam.prevX, h.y - cam.prevY) > 420;
    if (warpJump) {
      cam.x = expLerp(cam.x, h.x, 12, dt);
      cam.y = expLerp(cam.y, h.y, 12, dt);
    } else {
      cam.x = expTrackLinear(cam.x, cam.prevX, h.x, 8.8, dt);
      cam.y = expTrackLinear(cam.y, cam.prevY, h.y, 8.8, dt);
    }
    cam.prevX = h.x;
    cam.prevY = h.y;
    const baseZ = isSplit ? 0.85 : 1.02;
    const lenZoom = Math.max(0.64, baseZ - (lengthSegs(targetSnake) - 10) * 0.0028);
    cam.zoom = expLerp(cam.zoom, lenZoom, 3.2, dt);
  }
}

function renderViewport(vp, cam) {
  let sx = 0;
  let sy = 0;
  if (world.shakeT > 0) {
    const mag = world.shakeT * 18;
    sx = Math.sin(world.runTime * 57) * mag * 0.5;
    sy = Math.cos(world.runTime * 43) * mag * 0.5;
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
  ctx.fillStyle = '#04100d';
  ctx.fillRect(0, 0, W, H);

  if (world.mode === '2p') {
    const halfW = W / 2;
    const vpH = H - topBar;
    renderViewport({ x: 0, y: topBar, w: halfW, h: vpH }, camState.p1);
    renderViewport({ x: halfW, y: topBar, w: halfW, h: vpH }, camState.p2);
  } else {
    renderViewport({ x: 0, y: topBar, w: W, h: H - topBar }, camState.p1);
  }

  if (appMode === 'play' || appMode === '2p' || appMode === 'paused' || celebrateT > 0) {
    drawHUD(ctx, world, W, H, topBar, getBest(), celebrateT);
  }
}

buildAttractWorld();

// Optional query param for automated screenshot inspection (?demo=1p | ?demo=2p | ?demo=boss | ?demo=royale)
const params = new URLSearchParams(window.location.search);
const demo = params.get('demo');
const demoArena = params.get('arena');
if (demoArena) {
  prefs.arena = demoArena;
  if (world) world.setArena(demoArena);
}
if (demo === '1p') startRun('endless');
else if (demo === 'boss') {
  startRun('boss');
  world.spawnBoss();
} else if (demo === 'royale') {
  startRun('royale');
} else if (demo === '2p') {
  startRun('2p');
}

window.__snakeBattle = {
  getState: () => ({
    appMode,
    worldMode: world ? world.mode : null,
    arenaId: world ? world.arenaId : null,
    snakes: world ? world.snakes.length : 0,
    candies: world ? world.candies.length : 0,
    powerups: world ? world.powerups.length : 0,
    stormRadius: world && world.stormActive ? Math.round(world.stormRadius) : null,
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

  if (celebrateT > 0) celebrateT += dt;

  if (world && appMode !== 'paused') {
    const inputs = appMode === 'play' || appMode === '2p' ? input.sample() : {};
    if (world.mode === 'attract') {
      const alive = world.snakes.find((s) => s.alive && s.id === world.leaderId) || world.snakes.find((s) => s.alive);
      if (alive) {
        camState.p1.prevX = headOf(alive).x;
        camState.p1.prevY = headOf(alive).y;
      }
      world.step(dt, inputs);
      const nextAlive = world.snakes.find((s) => s.alive && s.id === world.leaderId) || world.snakes.find((s) => s.alive);
      if (nextAlive) updateCamera(camState.p1, nextAlive, dt, false);
    } else if (world.mode === '2p') {
      const p1 = world.getPlayer(0);
      const p2 = world.getPlayer(1);
      if (p1) { camState.p1.prevX = headOf(p1).x; camState.p1.prevY = headOf(p1).y; }
      if (p2) { camState.p2.prevX = headOf(p2).x; camState.p2.prevY = headOf(p2).y; }
      world.step(dt, inputs);
      updateCamera(camState.p1, p1, dt, true);
      updateCamera(camState.p2, p2, dt, true);
    } else {
      const p1 = world.getPlayer(0);
      if (p1) { camState.p1.prevX = headOf(p1).x; camState.p1.prevY = headOf(p1).y; }
      world.step(dt, inputs);
      updateCamera(camState.p1, p1, dt, false);

      if (appMode === 'play') {
        const hasBoss = world.snakes.some((s) => s.isBoss && s.alive);
        const tightStorm = world.stormActive && world.stormRadius < 950;
        audio.setUrgent(hasBoss || tightStorm);
      }
    }
  }

  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
