// Main entry point for Super Jumper 2: wires 60Hz loop, 1P/2P Co-Op,
// WebAudio, 12-World Island Map, touch controls & Golden Medal Ceremony.

import { getLang, setLang, onLangChange, tr } from './i18n.js';
import {
  unlockAudio, isSfxMuted, isMusicMuted,
  toggleSfxMute, toggleMusicMute,
  startMusic, stopMusic, sfx,
} from './audio.js';
import { SuperJumperWorld } from './engine/world.js';
import { renderWorldFrame } from './render/worldRenderer.js';
import { renderHud } from './ui/hud.js';
import { buildTouchControls } from './ui/touch.js';
import {
  renderTitleScreen, renderWorldMapScreen,
  renderPauseModal, renderScoresModal, renderOutcomeModal,
} from './ui/screens.js';
import { saveWorldStars, unlockWorld, saveWorldFriend } from './storage.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const hudLayer = document.getElementById('hudLayer');
const bossBar = document.getElementById('bossBar');
const touchLayer = document.getElementById('touchLayer');
const screenOverlay = document.getElementById('screenOverlay');
const modalOverlay = document.getElementById('modalOverlay');
const pauseBtn = document.getElementById('pauseBtn');

let W = 800, H = 600;
function resize() {
  const rect = document.getElementById('gameRoot').getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = Math.max(320, rect.width);
  H = Math.max(240, rect.height);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
let screen = 'title'; // 'title' | 'map' | 'play'
let mode = 'stitch';
let worldIdx = 0;
let world = null;
let paused = false;
let camX = 0;
const demoWorld = new SuperJumperWorld(0, { mode: 'stitch' });

const keys = new Set();
const touchState = { left: false, right: false, jump: false, down: false, fire: false };
function mountTouchControls() {
  buildTouchControls(touchLayer, touchState, () => {
    if (screen === 'play') openWorldMap();
  });
}
mountTouchControls();

function syncChrome() {
  document.documentElement.lang = getLang();
  document.title = tr('gameTitle');
  document.getElementById('barTitle').textContent = tr('gameTitle');
  document.getElementById('homeLink').textContent = tr('gamesLink');
  document.getElementById('sfxBtn').textContent = isSfxMuted() ? '🔇' : '🔊';
  document.getElementById('musicBtn').textContent = isMusicMuted() ? '🔇' : '🎵';
  document.querySelectorAll('#langToggle button').forEach(b => {
    b.classList.toggle('active', b.dataset.lang === getLang());
  });
  pauseBtn.classList.toggle('hidden', screen !== 'play');
  touchLayer.classList.toggle('hidden', !(screen === 'play' && isTouch && mode !== '2p' && !paused));
}

function showTitle() {
  screen = 'title';
  world = null;
  paused = false;
  stopMusic();
  modalOverlay.classList.add('hidden');
  hudLayer.classList.add('hidden');
  bossBar.classList.add('hidden');
  renderTitleScreen(screenOverlay, {
    onPickMode(picked) {
      unlockAudio(); sfx.click();
      mode = picked;
      openWorldMap();
    },
    onOpenScores() {
      unlockAudio(); sfx.click();
      renderScoresModal(modalOverlay, () => modalOverlay.classList.add('hidden'));
    },
  });
  syncChrome();
}

function openWorldMap() {
  screen = 'map';
  paused = false;
  stopMusic();
  modalOverlay.classList.add('hidden');
  renderWorldMapScreen(screenOverlay, worldIdx, {
    onBack: () => { sfx.click(); showTitle(); },
    onPickWorld(idx) {
      unlockAudio(); sfx.click();
      startWorld(idx);
    },
  });
  syncChrome();
}

function startWorld(idx) {
  worldIdx = Math.max(0, Math.min(11, idx));
  world = new SuperJumperWorld(worldIdx, { mode });
  window.__SUPER_JUMPER2__ = world;
  camX = 0;
  screen = 'play';
  paused = false;
  screenOverlay.classList.add('hidden');
  modalOverlay.classList.add('hidden');
  startMusic(world.level.meta.music);
  syncChrome();
}

function togglePause() {
  if (screen !== 'play' || !world || world.status !== 'playing') return;
  paused = !paused;
  if (paused) {
    stopMusic();
    renderPauseModal(modalOverlay, {
      onResume: () => { sfx.click(); togglePause(); },
      onWorldMap: () => { sfx.click(); openWorldMap(); },
      onRestart: () => { sfx.click(); startWorld(worldIdx); },
      onMenu: () => { sfx.click(); showTitle(); },
    });
  } else {
    modalOverlay.classList.add('hidden');
    startMusic(world.level.meta.music);
  }
  syncChrome();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopMusic();
  } else if (screen === 'play' && world && !paused && world.status === 'playing') {
    startMusic(world.level.meta.music);
  }
});

function gatherInputs() {
  const p1 = {
    left: touchState.left || keys.has('ArrowLeft') || (mode !== '2p' && keys.has('KeyA')),
    right: touchState.right || keys.has('ArrowRight') || (mode !== '2p' && keys.has('KeyD')),
    jump: touchState.jump || keys.has('ArrowUp') || keys.has('Space') || (mode !== '2p' && keys.has('KeyW')),
    down: touchState.down || keys.has('ArrowDown') || (mode !== '2p' && keys.has('KeyS')),
    fire: touchState.fire || keys.has('KeyF') || keys.has('Enter'),
  };
  const p2 = {
    left: keys.has('KeyA'),
    right: keys.has('KeyD'),
    jump: keys.has('KeyW'),
    down: keys.has('KeyS'),
    fire: keys.has('ShiftLeft') || keys.has('KeyG'),
  };
  return [p1, p2];
}

const callbacks = {
  onJump: (_, dbl) => (dbl ? sfx.doubleJump() : sfx.jump()),
  onSpring: () => sfx.spring(),
  onCoin: () => sfx.coin(),
  onBrick: () => sfx.brick(),
  onStomp: (combo) => sfx.stomp(combo),
  onLaserHit: () => sfx.laserHit(),
  onShieldBreak: () => sfx.shieldBreak(),
  onLowFuel: () => sfx.lowFuel(),
  onFire: () => sfx.pistol(),
  onShip: () => sfx.ship(),
  onPowerup: () => sfx.powerup(),
  onFriend: (fr) => {
    sfx.aloha();
    if (fr?.code) saveWorldFriend(worldIdx, fr.code);
  },
  onCheckpoint: () => sfx.checkpoint(),
  onScream: () => sfx.scream(),
  onHurt: () => sfx.hurt(),
  onBossHit: () => sfx.bossHit(),
  onBossEnter: () => startMusic('boss'),
  onClear() {
    stopMusic();
    sfx.win();
    saveWorldStars(worldIdx, world.stars);
    unlockWorld(worldIdx + 1);
    const showOutcome = () => renderOutcomeModal(modalOverlay, world, {
      onNext: () => { sfx.click(); startWorld(worldIdx + 1); },
      onSaveScore: () => renderScoresModal(modalOverlay, showOutcome, {
        score: world.score, coins: world.coins, world: worldIdx + 1,
      }),
      onRestart: () => { sfx.click(); startWorld(worldIdx); },
      onMenu: () => { sfx.click(); showTitle(); },
    });
    showOutcome();
  },
  onGameOver() {
    stopMusic();
    sfx.lose();
    const showOutcome = () => renderOutcomeModal(modalOverlay, world, {
      onSaveScore: () => renderScoresModal(modalOverlay, showOutcome, {
        score: world.score, coins: world.coins, world: worldIdx + 1,
      }),
      onRestart: () => { sfx.click(); startWorld(worldIdx); },
      onMenu: () => { sfx.click(); showTitle(); },
    });
    showOutcome();
  },
};

window.addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (!e.repeat) {
    if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); return; }
    if (e.code === 'KeyN' && screen === 'play') { openWorldMap(); return; }
  }
  keys.add(e.code);
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => {
  keys.clear();
  touchState.left = false;
  touchState.right = false;
  touchState.jump = false;
  touchState.down = false;
  touchState.fire = false;
});

document.getElementById('langToggle').addEventListener('click', e => {
  const b = e.target.closest('button[data-lang]');
  if (!b) return;
  unlockAudio(); sfx.click(); setLang(b.dataset.lang);
});
document.getElementById('sfxBtn').addEventListener('click', () => { unlockAudio(); toggleSfxMute(); syncChrome(); });
document.getElementById('musicBtn').addEventListener('click', () => { unlockAudio(); toggleMusicMute(); syncChrome(); });
pauseBtn.addEventListener('click', () => { sfx.click(); togglePause(); });
onLangChange(() => {
  mountTouchControls();
  syncChrome();
  if (screen === 'title') showTitle();
  else if (screen === 'map') openWorldMap();
});

let lastTime = performance.now();
let accum = 0;
const FIXED_DT = 1 / 60;

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) * 0.001);
  lastTime = now;

  if (screen === 'play' && world) {
    if (!paused) {
      accum += dt;
      while (accum >= FIXED_DT) {
        world.step(gatherInputs(), FIXED_DT, callbacks);
        accum -= FIXED_DT;
      }
      const alive = world.players.filter(p => p.alive);
      if (alive.length > 0) {
        const focusX = alive.reduce((a, p) => a + p.x, 0) / alive.length;
        const scaleY = Math.min(1.15, Math.max(0.72, H / world.level.heightPx));
        const visW = W / scaleY;
        const targetCam = Math.max(0, Math.min(world.level.widthPx - visW, focusX - visW * 0.38));
        camX += (targetCam - camX) * Math.min(1, dt * 7.5);
      }
    }
    renderWorldFrame(ctx, world, W, H, camX, now);
    renderHud(hudLayer, bossBar, world);
  } else {
    renderWorldFrame(ctx, demoWorld, W, H, (now * 0.04) % 900, now);
  }

  requestAnimationFrame(loop);
}

showTitle();
requestAnimationFrame(loop);
