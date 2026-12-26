// Main entry point: fixed-60Hz accumulator loop, keyboard + multi-touch, audio, screens.

import { getLang, setLang, onLangChange, t } from './i18n.js';
import { audio } from './audio.js';
import {
  getUnlockedWorlds,
  unlockWorld,
  getWorldStars,
  saveWorldStars,
  getLeaderboard,
  addLeaderboardEntry,
  getLastPlayerName,
} from './storage.js';
import { WORLDS, buildWorld, buildGemRushArena } from './data/levels.js';
import { GameWorld } from './engine/world.js';
import { renderWorld } from './render/worldRenderer.js';
import { renderHud, showBanner } from './ui/hud.js';
import { createTouchController } from './ui/touch.js';
import {
  renderTitleScreen,
  renderSelectScreen,
  showPauseModal,
  showEndModal,
  showLeaderboardModal,
} from './ui/screens.js';

const els = {
  homeLink: document.getElementById('homeLink'),
  barTitle: document.getElementById('barTitle'),
  musicBtn: document.getElementById('musicBtn'),
  sfxBtn: document.getElementById('sfxBtn'),
  pauseBtn: document.getElementById('pauseBtn'),
  langToggle: document.getElementById('langToggle'),
  canvas: document.getElementById('gameCanvas'),
  hudLayer: document.getElementById('hudLayer'),
  bossBarLayer: document.getElementById('bossBarLayer'),
  bannerLayer: document.getElementById('bannerLayer'),
  touchLayer: document.getElementById('touchLayer'),
  screenOverlay: document.getElementById('screenOverlay'),
  modalOverlay: document.getElementById('modalOverlay'),
};

const ctx = els.canvas.getContext('2d');
let viewW = window.innerWidth;
let viewH = window.innerHeight;
let dpr = 1;

function resizeCanvas() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  viewW = Math.max(1, window.innerWidth);
  viewH = Math.max(1, window.innerHeight);
  els.canvas.width = Math.round(viewW * dpr);
  els.canvas.height = Math.round(viewH * dpr);
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

const keys = new Set();
let appScreen = 'title'; // 'title' | 'select' | 'playing'
let paused = false;
let world = null;
let endShown = false;

const sel = {
  mode: '1p',
  p1Char: 'jazz',
  p2Char: 'spaz',
  worldIdx: 0,
};

const touch = createTouchController(els.touchLayer, (playerIdx) => {
  if (!world || !world.players[playerIdx]) return;
  audio.click();
  world.players[playerIdx].cycleWeapon();
});

function syncChrome() {
  document.title = t('gameTitle');
  els.homeLink.textContent = t('gamesLink');
  els.barTitle.textContent = t('gameTitle');
  els.musicBtn.classList.toggle('off', audio.isMusicMuted());
  els.sfxBtn.classList.toggle('off', audio.isSfxMuted());
  els.pauseBtn.classList.toggle('hidden', appScreen !== 'playing');
  els.langToggle.querySelectorAll('button[data-lang]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === getLang());
  });
}

function refreshScreens() {
  syncChrome();
  if (appScreen === 'title') {
    audio.stopMusic();
    touch.hide();
    renderHud(els.hudLayer, els.bossBarLayer, null);
    renderTitleScreen(els.screenOverlay, {
      onPickMode(mode) {
        audio.unlock();
        audio.click();
        sel.mode = mode;
        appScreen = 'select';
        refreshScreens();
      },
      onLeaderboard() {
        audio.unlock();
        audio.click();
        showLeaderboardModal(els.modalOverlay, getLeaderboard(), {});
      },
    });
  } else if (appScreen === 'select') {
    touch.hide();
    renderHud(els.hudLayer, els.bossBarLayer, null);
    renderSelectScreen(els.screenOverlay, sel, getUnlockedWorlds(), getWorldStars(), {
      onUpdate(patch) {
        audio.click();
        Object.assign(sel, patch);
        refreshScreens();
      },
      onBack() {
        audio.click();
        appScreen = 'title';
        refreshScreens();
      },
      onStart() {
        audio.unlock();
        audio.click();
        startLevel(sel.worldIdx);
      },
    });
  } else {
    els.screenOverlay.classList.add('hidden');
    els.screenOverlay.innerHTML = '';
    touch.render(sel.mode);
  }
}

function startLevel(worldIdx) {
  sel.worldIdx = worldIdx;
  const level = sel.mode === 'rush' ? buildGemRushArena() : buildWorld(worldIdx);
  world = new GameWorld(level, { mode: sel.mode, p1Char: sel.p1Char, p2Char: sel.p2Char });
  window.__JAZZ2_WORLD__ = world;
  paused = false;
  endShown = false;
  appScreen = 'playing';
  els.modalOverlay.classList.add('hidden');
  audio.startMusic(level.worldIdx);
  refreshScreens();
  showBanner(els.bannerLayer, sel.mode === 'rush' ? t('modeRush') : `${worldIdx + 1}. ${t(`world_${level.meta.id}`)}`);
}

function togglePause() {
  if (appScreen !== 'playing' || endShown) return;
  paused = !paused;
  keys.clear();
  if (paused) {
    audio.pauseMusic();
    showPauseModal(els.modalOverlay, {
      onResume: () => { paused = false; audio.resumeMusic(); },
      onRestart: () => startLevel(sel.worldIdx),
      onMenu: () => { paused = false; appScreen = 'title'; refreshScreens(); },
    });
  } else {
    audio.resumeMusic();
    els.modalOverlay.classList.add('hidden');
  }
}

function handleWorldEnd() {
  if (endShown || !world || world.status === 'playing') return;
  endShown = true;
  audio.stopMusic();

  const score = world.getTotalScore();
  const gems = world.players.reduce((a, p) => a + p.gems, 0);

  if (world.status === 'worldClear') {
    const stars = world.computeStars();
    saveWorldStars(sel.worldIdx, stars);
    if (sel.worldIdx + 1 < WORLDS.length) unlockWorld(sel.worldIdx + 2);
    const isFinal = sel.worldIdx === WORLDS.length - 1;
    showEndModal(els.modalOverlay, {
      title: isFinal ? t('victoryTitle') : t('worldClearTitle'),
      subtitle: isFinal ? t('victorySub') : t(`world_${world.level.meta.id}`),
      stars, score, gems,
      showEva: isFinal,
      allowSave: true,
      defaultName: getLastPlayerName(),
      hasNext: !isFinal,
    }, {
      onSaveScore: (name) => addLeaderboardEntry({ name, score, mode: sel.mode, world: sel.worldIdx + 1 }),
      onNext: () => startLevel(sel.worldIdx + 1),
      onRetry: () => startLevel(sel.worldIdx),
      onMenu: () => { appScreen = 'title'; refreshScreens(); },
    });
  } else if (world.status === 'rushOver') {
    const p1 = world.players[0];
    const p2 = world.players[1];
    const winnerText = p1.gems > p2.gems
      ? t('rushWinner', { name: t(`char_${p1.charId}`) })
      : (p2.gems > p1.gems ? t('rushWinner', { name: t(`char_${p2.charId}`) }) : t('rushDraw'));
    showEndModal(els.modalOverlay, {
      title: t('rushOverTitle'),
      subtitle: winnerText,
      score, gems,
      allowSave: true,
      defaultName: getLastPlayerName(),
      hasNext: false,
    }, {
      onSaveScore: (name) => addLeaderboardEntry({ name, score, mode: 'Rush', world: 1 }),
      onRetry: () => startLevel(sel.worldIdx),
      onMenu: () => { appScreen = 'title'; refreshScreens(); },
    });
  } else {
    showEndModal(els.modalOverlay, {
      title: t('gameOverTitle'),
      score, gems,
      allowSave: score > 0,
      defaultName: getLastPlayerName(),
      hasNext: false,
    }, {
      onSaveScore: (name) => addLeaderboardEntry({ name, score, mode: sel.mode, world: sel.worldIdx + 1 }),
      onRetry: () => startLevel(sel.worldIdx),
      onMenu: () => { appScreen = 'title'; refreshScreens(); },
    });
  }
}

function getPlayerInputs() {
  const tp = touch.state;
  return [
    {
      left: keys.has('ArrowLeft') || tp.p1.left,
      right: keys.has('ArrowRight') || tp.p1.right,
      jump: keys.has('ArrowUp') || tp.p1.jump,
      down: keys.has('ArrowDown') || tp.p1.down,
      fire: keys.has('Period') || keys.has('ShiftRight') || keys.has('Enter') || keys.has('KeyM') || keys.has('MetaRight') || tp.p1.fire,
    },
    {
      left: keys.has('KeyA') || tp.p2.left,
      right: keys.has('KeyD') || tp.p2.right,
      jump: keys.has('KeyW') || tp.p2.jump,
      down: keys.has('KeyS') || tp.p2.down,
      fire: keys.has('KeyF') || keys.has('Space') || keys.has('ShiftLeft') || keys.has('Tab') || tp.p2.fire,
    },
  ];
}

// Keyboard listeners (safe during High Score input & tab blur!)
window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || endShown) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && appScreen === 'playing') {
    e.preventDefault();
  }
  keys.add(e.code);

  if (appScreen === 'playing' && world) {
    if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
    else if (!paused) {
      if (e.code === 'Slash' || e.code === 'KeyN') world.players[0]?.cycleWeapon();
      else if (e.code === 'KeyQ' || e.code === 'KeyE') world.players[1]?.cycleWeapon();
      else if (e.code.startsWith('Digit')) {
        const slot = Number(e.code.replace('Digit', ''));
        if (slot >= 1 && slot <= 6) world.players[0]?.selectWeaponBySlot(slot);
      }
    }
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    keys.clear();
    audio.pauseMusic();
  } else if (appScreen === 'playing' && !paused && !endShown) {
    audio.resumeMusic();
  }
});

els.musicBtn.addEventListener('click', () => { audio.toggleMusic(); syncChrome(); });
els.sfxBtn.addEventListener('click', () => { audio.toggleSfx(); syncChrome(); });
els.pauseBtn.addEventListener('click', togglePause);
els.langToggle.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-lang]');
  if (!btn) return;
  audio.click();
  setLang(btn.dataset.lang);
});
onLangChange(() => {
  refreshScreens();
  if (world) renderHud(els.hudLayer, els.bossBarLayer, world);
});

// Fixed-60Hz accumulator loop
const FIXED_DT = 1 / 60;
let acc = 0;
let last = performance.now();

function frame(now) {
  const rawDt = Math.min(0.05, (now - last) * 0.001);
  last = now;

  if (appScreen === 'playing' && world && !paused) {
    acc += rawDt;
    const inputs = getPlayerInputs();
    while (acc >= FIXED_DT) {
      world.step(FIXED_DT, inputs);
      acc -= FIXED_DT;
    }

    // Drain banner events
    while (world.events.length > 0) {
      const ev = world.events.shift();
      if (ev.type === 'sugarRush') showBanner(els.bannerLayer, t('sugarRush'));
      else if (ev.type === 'bossIncoming') {
        audio.startBossMusic();
        showBanner(els.bannerLayer, t('bossIncoming'));
      }
    }

    const cam = world.computeCamera(viewW, viewH);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderWorld(ctx, world, viewW, viewH, cam, now);
    ctx.restore();

    renderHud(els.hudLayer, els.bossBarLayer, world);
    if (world.status !== 'playing') handleWorldEnd();
  }

  requestAnimationFrame(frame);
}

refreshScreens();
requestAnimationFrame(frame);
