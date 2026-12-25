// Main entry point for Ohana Karts 2: wires 60Hz loop, dual-viewport 2P Split-Screen,
// keyboard + multi-touch controls, WebAudio, Cup progression, and UI overlays.

import { getLang, setLang, onLangChange, tr } from './i18n.js';
import {
  unlockAudio, isSfxMuted, isMusicMuted,
  toggleSfxMute, toggleMusicMute,
  startMusic, stopMusic, getMusicTheme, updateEngine, stopEngine, sfx,
} from './audio.js';
import { CUPS } from './data/tracks.js';
import { RaceWorld, aggregateCupStandings } from './engine/race.js';
import { renderRaceViewport } from './render/roadRenderer.js';
import { drawMinimap } from './render/minimap.js';
import { renderHud, showBanner } from './ui/hud.js';
import { buildTouchControls } from './ui/touch.js';
import { renderTitleOverlay, renderSelectOverlay, renderPauseModal, renderResultsModal } from './ui/screens.js';
import { loadAutoAccel, saveAutoAccel, saveRaceRecord, saveCupTrophy } from './storage.js';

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
  const root = document.getElementById('gameRoot');
  const rect = root.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = Math.max(320, rect.width);
  H = Math.max(240, rect.height);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

const cfg = {
  screen: 'title', // 'title' | 'select' | 'race'
  mode: 'gp',
  cc: 100,
  cupId: 'aloha',
  trackId: 'beach',
  p1Char: 'stitch',
  p2Char: 'lilo',
  autoAccel: loadAutoAccel(true),
  cupRaceIdx: 0,
  cupPoints: {},
};

let world = null;
let paused = false;
let demoWorld = new RaceWorld({ mode: 'quick', cc: 100, trackId: 'beach', p1Char: 'stitch' });
demoWorld.phase = 'race';

const keys = new Set();
const touchState = { steer: 0, brake: false, drift: false, useItem: false };
const touchStateP2 = { steer: 0, brake: false, drift: false, useItem: false };
const pendingItemPress = [false, false];
let lastTouchLayout = '';

function ensureTouchLayout() {
  const layout = cfg.mode === '2p' ? '2p' : '1p';
  if (layout === lastTouchLayout) return;
  lastTouchLayout = layout;
  buildTouchControls(touchLayer, touchState, layout, layout === '2p' ? touchStateP2 : null);
}
ensureTouchLayout();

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
  pauseBtn.classList.toggle('hidden', cfg.screen !== 'race');
  touchLayer.classList.toggle('hidden', !(cfg.screen === 'race' && isTouchDevice && !paused));
}

function showScreen() {
  modalOverlay.classList.add('hidden');
  paused = false;
  if (cfg.screen === 'title') {
    stopEngine();
    hudLayer.classList.add('hidden');
    renderTitleOverlay(screenOverlay, {
      onPickMode(mode) {
        unlockAudio();
        sfx.click();
        cfg.mode = mode;
        cfg.screen = 'select';
        showScreen();
      },
    });
  } else if (cfg.screen === 'select') {
    stopEngine();
    hudLayer.classList.add('hidden');
    renderSelectOverlay(screenOverlay, cfg, {
      onBack() { sfx.click(); cfg.screen = 'title'; showScreen(); },
      onToggleAutoAccel() {
        sfx.click();
        cfg.autoAccel = !cfg.autoAccel;
        saveAutoAccel(cfg.autoAccel);
        showScreen();
      },
      onPickCc(cc) { sfx.click(); cfg.cc = cc; showScreen(); },
      onPickCup(id) { sfx.click(); cfg.cupId = id; showScreen(); },
      onPickTrack(id) { sfx.click(); cfg.trackId = id; showScreen(); },
      onPickP1(id) {
        if (cfg.mode === '2p' && id === cfg.p2Char) return;
        sfx.click(); cfg.p1Char = id; showScreen();
      },
      onPickP2(id) {
        if (cfg.mode === '2p' && id === cfg.p1Char) return;
        sfx.click(); cfg.p2Char = id; showScreen();
      },
      onStart() {
        unlockAudio();
        sfx.click();
        cfg.cupRaceIdx = 0;
        cfg.cupPoints = {};
        startRaceNow();
      },
    });
  } else {
    screenOverlay.classList.add('hidden');
  }
  syncChrome();
}

function startRaceNow() {
  const cup = CUPS.find(c => c.id === cfg.cupId) || CUPS[0];
  const trackId = cfg.mode === 'gp' ? cup.tracks[cfg.cupRaceIdx % cup.tracks.length] : cfg.trackId;
  world = new RaceWorld({
    mode: cfg.mode,
    cc: cfg.cc,
    trackId,
    p1Char: cfg.p1Char,
    p2Char: cfg.p2Char,
  });
  window.__OHANA_KARTS2__ = world;
  cfg.screen = 'race';
  paused = false;
  screenOverlay.classList.add('hidden');
  modalOverlay.classList.add('hidden');
  bannerLayer.innerHTML = '';
  ensureTouchLayout();
  startMusic(world.track.music, 1);
  syncChrome();
}

function gatherInputs() {
  const p1Gas = cfg.autoAccel || keys.has('ArrowUp') || (cfg.mode !== '2p' && keys.has('KeyW'));
  const p1Brake = keys.has('ArrowDown') || touchState.brake || (cfg.mode !== '2p' && keys.has('KeyS'));
  let p1Steer = touchState.steer;
  if (keys.has('ArrowLeft') || (cfg.mode !== '2p' && keys.has('KeyA'))) p1Steer -= 1;
  if (keys.has('ArrowRight') || (cfg.mode !== '2p' && keys.has('KeyD'))) p1Steer += 1;
  p1Steer = Math.max(-1, Math.min(1, p1Steer));
  const p1Drift = touchState.drift || keys.has('Space') || keys.has('ShiftRight') || keys.has('KeyZ');
  const p1Item = pendingItemPress[0] || touchState.useItem;
  pendingItemPress[0] = false;
  touchState.useItem = false;

  const p2Gas = cfg.autoAccel || keys.has('KeyW');
  const p2Brake = keys.has('KeyS') || touchStateP2.brake;
  let p2Steer = touchStateP2.steer;
  if (keys.has('KeyA')) p2Steer -= 1;
  if (keys.has('KeyD')) p2Steer += 1;
  p2Steer = Math.max(-1, Math.min(1, p2Steer));
  const p2Drift = touchStateP2.drift || keys.has('ShiftLeft') || keys.has('KeyC');
  const p2Item = pendingItemPress[1] || touchStateP2.useItem;
  pendingItemPress[1] = false;
  touchStateP2.useItem = false;

  return [
    { gas: p1Gas && !p1Brake, brake: p1Brake, steer: p1Steer, drift: p1Drift, useItem: p1Item },
    { gas: p2Gas && !p2Brake, brake: p2Brake, steer: p2Steer, drift: p2Drift, useItem: p2Item },
  ];
}

function togglePause() {
  if (cfg.screen !== 'race' || !world || world.phase === 'finished') return;
  paused = !paused;
  if (paused) {
    stopEngine();
    stopMusic();
    renderPauseModal(modalOverlay, {
      onResume: () => { sfx.click(); togglePause(); },
      onRestart: () => { sfx.click(); startRaceNow(); },
      onMenu: () => { sfx.click(); stopMusic(); cfg.screen = 'title'; world = null; showScreen(); },
    });
  } else {
    modalOverlay.classList.add('hidden');
    const anyStar = world.getHumanRacers().some(r => r.starT > 0);
    startMusic(anyStar ? 'star' : world.track.music, anyStar ? 1.15 : (world.finalLapTriggered ? 1.16 : 1));
  }
  syncChrome();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopEngine();
    stopMusic();
  } else if (cfg.screen === 'race' && world && !paused && world.phase !== 'finished') {
    const anyStar = world.getHumanRacers().some(r => r.starT > 0);
    startMusic(anyStar ? 'star' : world.track.music, anyStar ? 1.15 : (world.finalLapTriggered ? 1.16 : 1));
  }
});

function handleRaceComplete(results) {
  stopEngine();
  const cup = CUPS.find(c => c.id === cfg.cupId) || CUPS[0];
  const humanRes = results.find(r => r.isHuman && r.playerIndex === 0) || results[0];
  const isNewBest = saveRaceRecord(world.track.id, cfg.cc, humanRes.finishTime, humanRes.bestLap);

  if (cfg.mode === 'gp') {
    cfg.cupPoints = aggregateCupStandings(cfg.cupPoints, results);
    const isLast = cfg.cupRaceIdx >= cup.tracks.length - 1;
    if (isLast) {
      const sorted = results.map(r => ({ ...r, totalPoints: cfg.cupPoints[r.id] || 0 }))
        .sort((a, b) => b.totalPoints - a.totalPoints || a.finishTime - b.finishTime);
      const humanRank = sorted.findIndex(r => r.isHuman) + 1;
      const medal = humanRank === 1 ? 'gold' : humanRank === 2 ? 'silver' : humanRank === 3 ? 'bronze' : null;
      if (medal) saveCupTrophy(cup.id, cfg.cc, medal);
      if (medal) sfx.win(); else sfx.lose();
      renderResultsModal(modalOverlay, {
        results: sorted, isCupFinal: true, medal, isNewBest, nextRaceAvailable: false,
      }, {
        onRestart: () => { sfx.click(); cfg.cupRaceIdx = 0; cfg.cupPoints = {}; startRaceNow(); },
        onMenu: () => { sfx.click(); stopMusic(); cfg.screen = 'title'; world = null; showScreen(); },
      });
    } else {
      if (humanRes.place <= 3) sfx.win(); else sfx.lose();
      renderResultsModal(modalOverlay, {
        results, isCupFinal: false, medal: null, isNewBest, nextRaceAvailable: true,
      }, {
        onNext: () => { sfx.click(); cfg.cupRaceIdx++; startRaceNow(); },
        onRestart: () => { sfx.click(); startRaceNow(); },
        onMenu: () => { sfx.click(); stopMusic(); cfg.screen = 'title'; world = null; showScreen(); },
      });
    }
  } else {
    const medal = humanRes.place === 1 ? 'gold' : humanRes.place === 2 ? 'silver' : humanRes.place === 3 ? 'bronze' : null;
    if (humanRes.place <= 2) sfx.win(); else sfx.lose();
    renderResultsModal(modalOverlay, {
      results, isCupFinal: false, medal, isNewBest, nextRaceAvailable: false,
    }, {
      onRestart: () => { sfx.click(); startRaceNow(); },
      onMenu: () => { sfx.click(); stopMusic(); cfg.screen = 'title'; world = null; showScreen(); },
    });
  }
}

const raceCallbacks = {
  onCountdown() { sfx.countdown(); },
  onGo() { sfx.go(); },
  onRocketStart(r, mega) {
    if (r.isHuman) { sfx.turbo(); showBanner(bannerLayer, mega ? tr('ultraTurbo') : tr('rocketStart')); }
  },
  onHop(r) { if (r.isHuman) sfx.hop(); },
  onDriftSpark(r, tier) { if (r.isHuman) sfx.driftSpark(tier); },
  onTurbo(r, tier) {
    if (r.isHuman) {
      sfx.turbo();
      if (tier === 3) showBanner(bannerLayer, tr('ultraTurbo'));
    }
  },
  onTrick(r) {
    if (r.isHuman) showBanner(bannerLayer, tr('trickBoost'));
  },
  onRescue(r) {
    if (r.isHuman) { sfx.zap(); showBanner(bannerLayer, tr('rescueBanner')); }
  },
  onSlipstream(r) {
    if (r.isHuman) { sfx.slipstream(); showBanner(bannerLayer, tr('slipstream')); }
  },
  onCoin(r) {
    if (r.isHuman) sfx.coin();
  },
  onIncomingWarn(r) {
    if (r.isHuman) sfx.warn();
  },
  onBlock(defenderId) {
    const defR = world?.racers.find(x => x.id === defenderId);
    if (defR?.isHuman) { sfx.shield(); showBanner(bannerLayer, tr('blockedBanner')); }
  },
  onItemTick(r) { if (r.isHuman) sfx.itemTick(); },
  onItemLock(r) { if (r.isHuman) sfx.itemLock(); },
  onThrow(r) { if (r.isHuman) sfx.throwItem(); },
  onShield(r) { if (r.isHuman) sfx.shield(); },
  onThunder() { sfx.thunder(); },
  onStar(r) {
    if (r.isHuman) {
      sfx.star();
      startMusic('star', 1.15);
    }
  },
  onHit(r, outcome, type, shooterId) {
    if (r.isHuman) {
      if (outcome === 'shielded') sfx.shield();
      else sfx.splat();
    } else if (shooterId && world?.racers.find(x => x.id === shooterId)?.isHuman && outcome === 'hit') {
      sfx.coin();
      showBanner(bannerLayer, tr('hitBanner'));
    }
  },
  onBump(a, b) { if (a.isHuman || b.isHuman) sfx.bump(); },
  onLap(r, isFinal) {
    if (isFinal) {
      sfx.finalLap();
      showBanner(bannerLayer, tr('finalLap'));
      startMusic(world.track.music, 1.16);
    } else {
      sfx.lap();
    }
  },
  onFinishRacer(r) {
    if (r.isHuman) showBanner(bannerLayer, tr('finishBanner'));
  },
  onRaceComplete: handleRaceComplete,
};

// Keyboard listeners
window.addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (!e.repeat) {
    if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); return; }
    if (e.code === 'Enter' || e.code === 'Period' || e.code === 'KeyX') pendingItemPress[0] = true;
    if (e.code === 'KeyF' || e.code === 'KeyQ' || e.code === 'KeyE') pendingItemPress[1] = true;
  }
  keys.add(e.code);
});
window.addEventListener('keyup', e => keys.delete(e.code));

// Top chrome buttons
document.getElementById('langToggle').addEventListener('click', e => {
  const b = e.target.closest('button[data-lang]');
  if (!b) return;
  unlockAudio(); sfx.click(); setLang(b.dataset.lang);
});
document.getElementById('sfxBtn').addEventListener('click', () => {
  unlockAudio(); toggleSfxMute(); syncChrome();
});
document.getElementById('musicBtn').addEventListener('click', () => {
  unlockAudio(); toggleMusicMute(); syncChrome();
});
pauseBtn.addEventListener('click', () => { sfx.click(); togglePause(); });
onLangChange(() => { syncChrome(); if (cfg.screen !== 'race') showScreen(); });

// Fixed 60Hz loop
let lastTime = performance.now();
let accum = 0;
const FIXED_DT = 1 / 60;

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) * 0.001);
  lastTime = now;

  if (cfg.screen === 'race' && world) {
    if (!paused) {
      accum += dt;
      while (accum >= FIXED_DT) {
        world.step(gatherInputs(), FIXED_DT, raceCallbacks);
        accum -= FIXED_DT;
      }
      const p1 = world.getHumanRacers()[0];
      const anyStar = world.getHumanRacers().some(r => r.starT > 0);
      if (!anyStar && getMusicTheme() === 'star') {
        startMusic(world.track.music, world.finalLapTriggered ? 1.16 : 1);
      }
      updateEngine(p1 ? p1.speed / 4400 : 0, Boolean(p1 && (p1.boostT > 0 || p1.starT > 0)), world.phase === 'race');
    }

    const humans = world.getHumanRacers();
    if (humans.length === 2) {
      const halfH = Math.floor(H / 2);
      renderRaceViewport(ctx, world, humans[0], { x: 0, y: 0, w: W, h: halfH }, now);
      renderRaceViewport(ctx, world, humans[1], { x: 0, y: halfH, w: W, h: H - halfH }, now);
      const mapSz = Math.min(104, Math.max(76, H * 0.16));
      drawMinimap(ctx, world.track, world.racers, W - mapSz - 12, halfH - mapSz / 2, mapSz);
    } else {
      renderRaceViewport(ctx, world, humans[0] || world.racers[0], { x: 0, y: 0, w: W, h: H }, now);
      const mapSz = Math.min(126, Math.max(88, Math.min(W, H) * 0.21));
      drawMinimap(ctx, world.track, world.racers, 12, H - mapSz - (isTouchDevice ? 104 : 14), mapSz);
    }

    renderHud(hudLayer, world, idx => { pendingItemPress[idx] = true; });
  } else {
    // Live animated demo backdrop behind Title / Select!
    demoWorld.step([{ gas: true, brake: false, steer: 0, drift: false, useItem: false }], dt, {});
    renderRaceViewport(ctx, demoWorld, demoWorld.racers[5], { x: 0, y: 0, w: W, h: H }, now);
  }

  requestAnimationFrame(loop);
}

showScreen();
requestAnimationFrame(loop);
