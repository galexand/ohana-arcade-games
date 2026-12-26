// Main entry point for SpaceShip Racers: 60Hz loop, 1P/2P Split-Screen,
// Barrel Roll deflect, Warp Rings, Leroy Chase & Galactic Champion Ceremony.

import { getLang, setLang, onLangChange, tr } from './i18n.js';
import {
  unlockAudio, isSfxMuted, isMusicMuted,
  toggleSfxMute, toggleMusicMute,
  startMusic, stopMusic, sfx,
} from './audio.js';
import { SpaceRaceWorld } from './engine/world.js';
import { renderSpaceViewport } from './render/spaceRenderer.js';
import { renderHud, showBanner } from './ui/hud.js';
import { buildTouchControls } from './ui/touch.js';
import { renderTitleScreen, renderSelectScreen, renderPauseModal, renderResultsModal } from './ui/screens.js';
import { saveBestTime, markLevelCleared } from './storage.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const hudLayer = document.getElementById('hudLayer');
const bannerLayer = document.getElementById('bannerLayer');
const touchLayer = document.getElementById('touchLayer');
const screenOverlay = document.getElementById('screenOverlay');
const modalOverlay = document.getElementById('modalOverlay');
const pauseBtn = document.getElementById('pauseBtn');

let W = 800, H = 600;
function resize() {
  const rect = document.getElementById('gameRoot').getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = Math.max(320, rect.width); H = Math.max(240, rect.height);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const cfg = { screen: 'title', mode: '1p', levelIdx: 0, p1Ship: 'stitch', p2Ship: 'lilo' };
let world = null;
let paused = false;
const demoWorld = new SpaceRaceWorld({ mode: '1p', levelIdx: 4, p1Ship: 'stitch' });
demoWorld.phase = 'race';

const keys = new Set();
const touchState = { steer: 0, roll: false, fire: false };
const rollPulse = [false, false];
buildTouchControls(touchLayer, touchState);

function syncChrome() {
  document.documentElement.lang = getLang();
  document.title = tr('gameTitle');
  document.getElementById('barTitle').textContent = tr('gameTitle');
  document.getElementById('homeLink').textContent = tr('gamesLink');
  document.getElementById('sfxBtn').textContent = isSfxMuted() ? '🔇' : '🔊';
  document.getElementById('musicBtn').textContent = isMusicMuted() ? '🔇' : '🎵';
  document.querySelectorAll('#langToggle button').forEach(b => b.classList.toggle('active', b.dataset.lang === getLang()));
  pauseBtn.classList.toggle('hidden', cfg.screen !== 'race');
  touchLayer.classList.toggle('hidden', !(cfg.screen === 'race' && isTouch && cfg.mode !== '2p' && !paused));
}

function showScreen() {
  modalOverlay.classList.add('hidden');
  paused = false;
  if (cfg.screen === 'title') {
    stopMusic(); hudLayer.classList.add('hidden');
    renderTitleScreen(screenOverlay, {
      onPickMode(mode) { unlockAudio(); sfx.click(); cfg.mode = mode; cfg.screen = 'select'; showScreen(); },
    });
  } else if (cfg.screen === 'select') {
    hudLayer.classList.add('hidden');
    renderSelectScreen(screenOverlay, cfg, {
      onBack: () => { sfx.click(); cfg.screen = 'title'; showScreen(); },
      onPickLevel: (i) => { sfx.click(); cfg.levelIdx = i; showScreen(); },
      onPickP1: (id) => { sfx.click(); cfg.p1Ship = id; showScreen(); },
      onPickP2: (id) => { sfx.click(); cfg.p2Ship = id; showScreen(); },
      onStart: () => { unlockAudio(); sfx.click(); startRace(); },
    });
  } else {
    screenOverlay.classList.add('hidden');
  }
  syncChrome();
}

function startRace() {
  world = new SpaceRaceWorld({ mode: cfg.mode, levelIdx: cfg.levelIdx, p1Ship: cfg.p1Ship, p2Ship: cfg.p2Ship });
  window.__SPACESHIP_RACERS__ = world;
  cfg.screen = 'race'; paused = false;
  screenOverlay.classList.add('hidden'); modalOverlay.classList.add('hidden');
  bannerLayer.innerHTML = '';
  startMusic(world.level.music);
  syncChrome();
}

function togglePause() {
  if (cfg.screen !== 'race' || !world || world.phase === 'finished') return;
  paused = !paused;
  if (paused) {
    renderPauseModal(modalOverlay, {
      onResume: () => { sfx.click(); togglePause(); },
      onRestart: () => { sfx.click(); startRace(); },
      onMenu: () => { sfx.click(); cfg.screen = 'title'; world = null; showScreen(); },
    });
  } else modalOverlay.classList.add('hidden');
  syncChrome();
}

function gatherInputs() {
  let s1 = touchState.steer;
  if (keys.has('ArrowLeft') || (cfg.mode !== '2p' && keys.has('KeyA'))) s1 -= 1;
  if (keys.has('ArrowRight') || (cfg.mode !== '2p' && keys.has('KeyD'))) s1 += 1;
  const r1 = rollPulse[0] || touchState.roll; rollPulse[0] = false; touchState.roll = false;
  const p1 = {
    steer: Math.max(-1, Math.min(1, s1)),
    gas: keys.has('ArrowUp'),
    brake: keys.has('ArrowDown'),
    roll: r1,
    fire: touchState.fire || keys.has('KeyF') || keys.has('Enter') || keys.has('KeyX'),
  };

  let s2 = 0;
  if (keys.has('KeyA')) s2 -= 1;
  if (keys.has('KeyD')) s2 += 1;
  const r2 = rollPulse[1]; rollPulse[1] = false;
  const p2 = {
    steer: s2,
    gas: keys.has('KeyW'),
    brake: keys.has('KeyS'),
    roll: r2,
    fire: keys.has('KeyQ') || keys.has('KeyE') || keys.has('KeyG'),
  };
  return [p1, p2];
}

const callbacks = {
  onCountdown: () => sfx.countdown(),
  onGo: () => sfx.go(),
  onLaser: (s) => { if (s.isHuman) sfx.laser(); },
  onRoll: (s) => { if (s.isHuman) sfx.barrelRoll(); },
  onDeflect: (s) => { if (s.isHuman) { sfx.deflect(); showBanner(bannerLayer, tr('deflectMsg')); } },
  onWarpGate: (s) => { if (s.isHuman) { sfx.warpGate(); showBanner(bannerLayer, tr('warpBoost')); } },
  onShieldUp: (s) => { if (s.isHuman) { sfx.shieldRecharge(); showBanner(bannerLayer, tr('shieldUp')); } },
  onPickup: (s) => { if (s.isHuman) { sfx.pickup(); showBanner(bannerLayer, tr('ammoUp')); } },
  onHit: (s) => { if (s.isHuman) sfx.hit(); },
  onEnemyBoom: () => { sfx.enemyBoom(); showBanner(bannerLayer, tr('enemyBoom')); },
  onLeroyAppear: () => { sfx.leroyWarn(); showBanner(bannerLayer, tr('leroyAlert')); },
  onLeroyShoot: () => sfx.leroyShoot(),
  onLeroyRetreat: () => { sfx.leroyRetreat(); showBanner(bannerLayer, tr('leroyRetreat')); },
  onFinishRacer: () => showBanner(bannerLayer, tr('finishBanner')),
  onRaceComplete(results) {
    const h = results.find(r => r.isHuman && r.playerIndex === 0) || results[0];
    const isNewBest = saveBestTime(cfg.levelIdx, h.finishTime);
    if (h.place === 1) markLevelCleared(cfg.levelIdx);
    const isChamp = cfg.levelIdx === 4 && h.place === 1;
    if (isChamp) sfx.champion(); else if (h.place <= 2) sfx.win(); else sfx.lose();
    renderResultsModal(modalOverlay, {
      results, score: world.score, isChampion: isChamp, isNewBest,
      hasNext: cfg.levelIdx < 4, p1Ship: cfg.p1Ship,
    }, {
      onNext: () => { sfx.click(); cfg.levelIdx++; startRace(); },
      onRestart: () => { sfx.click(); startRace(); },
      onMenu: () => { sfx.click(); cfg.screen = 'title'; world = null; showScreen(); },
    });
  },
};

window.addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (!e.repeat) {
    if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); return; }
    if (e.code === 'Space' || e.code === 'KeyZ') rollPulse[0] = true;
    if (e.code === 'ShiftLeft' || e.code === 'KeyC') rollPulse[1] = true;
  }
  keys.add(e.code);
});
window.addEventListener('keyup', e => keys.delete(e.code));

document.getElementById('langToggle').addEventListener('click', e => {
  const b = e.target.closest('button[data-lang]'); if (!b) return;
  unlockAudio(); sfx.click(); setLang(b.dataset.lang);
});
document.getElementById('sfxBtn').addEventListener('click', () => { unlockAudio(); toggleSfxMute(); syncChrome(); });
document.getElementById('musicBtn').addEventListener('click', () => { unlockAudio(); toggleMusicMute(); syncChrome(); });
pauseBtn.addEventListener('click', () => { sfx.click(); togglePause(); });
onLangChange(() => { syncChrome(); if (cfg.screen !== 'race') showScreen(); });

let lastTime = performance.now(), accum = 0;
const FIXED_DT = 1 / 60;
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) * 0.001);
  lastTime = now;
  if (cfg.screen === 'race' && world) {
    if (!paused) {
      accum += dt;
      while (accum >= FIXED_DT) { world.step(gatherInputs(), FIXED_DT, callbacks); accum -= FIXED_DT; }
    }
    const humans = world.getHumanRacers();
    if (humans.length === 2) {
      const half = Math.floor(H / 2);
      renderSpaceViewport(ctx, world, humans[0], { x: 0, y: 0, w: W, h: half }, now);
      renderSpaceViewport(ctx, world, humans[1], { x: 0, y: half, w: W, h: H - half }, now);
    } else {
      renderSpaceViewport(ctx, world, humans[0] || world.racers[0], { x: 0, y: 0, w: W, h: H }, now);
    }
    renderHud(hudLayer, world);
  } else {
    demoWorld.racers[0].z = (now * 2.2) % (demoWorld.level.finishDist - 2000);
    renderSpaceViewport(ctx, demoWorld, demoWorld.racers[0], { x: 0, y: 0, w: W, h: H }, now);
  }
  requestAnimationFrame(loop);
}

showScreen();
requestAnimationFrame(loop);
