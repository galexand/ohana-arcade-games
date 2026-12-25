import { getLang, setLang } from './i18n.js';
import { loadBest, saveBest, loadMeta, saveMeta } from './storage.js';
import { sound } from './audio.js';
import {
  createWorld,
  resizeWorld,
  stepWorld,
  whackAt,
  whackHole,
  drainEvents,
  seedDemoBoard,
} from './engine/world.js';
import { attachInput } from './engine/input.js';
import { renderScene } from './render/scene.js';
import { bindMenus } from './ui/menus.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let lang = getLang();
let meta = loadMeta();
let bestScore = loadBest();
sound.setMuted(meta.muted);

let viewW = window.innerWidth;
let viewH = window.innerHeight;
let dpr = Math.min(2, window.devicePixelRatio || 1);
let screen = 'title';
let activeMode = 'classic';
let world = createWorld({ mode: 'classic', bestScore, viewW, viewH });
let rafId = 0;
let lastTs = 0;
let clock = 0;

function fitCanvas() {
  viewW = Math.max(320, window.innerWidth);
  viewH = Math.max(320, window.innerHeight);
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  resizeWorld(world, viewW, viewH);
}

function handleEvents() {
  const evs = drainEvents(world);
  for (const ev of evs) {
    if (ev.type === 'pop') sound.pop();
    else if (ev.type === 'bonk') sound.bonk(ev.combo || 1);
    else if (ev.type === 'clang') sound.clang();
    else if (ev.type === 'golden') sound.golden();
    else if (ev.type === 'freeze') sound.freeze();
    else if (ev.type === 'shockwave') sound.shockwave();
    else if (ev.type === 'fever') sound.fever();
    else if (ev.type === 'ouch' || ev.type === 'escaped') sound.ouch();
    else if (ev.type === 'tick') sound.tick(Boolean(ev.urgent));
    else if (ev.type === 'over') {
      sound.over();
      if (world.mode === 'classic') {
        bestScore = saveBest(world.score);
      } else if (world.score > meta.endlessBest) {
        meta = saveMeta({ endlessBest: world.score });
      }
      menus.applyLang(lang, bestScore, meta.endlessBest, meta.muted);
      menus.renderGameOver(world, lang);
      screen = 'over';
      menus.showScreen('over');
    }
  }
}

function startGame(mode = activeMode) {
  activeMode = mode === 'survival' ? 'survival' : 'classic';
  const targetBest = activeMode === 'classic' ? bestScore : meta.endlessBest;
  world = createWorld({ mode: activeMode, bestScore: targetBest, viewW, viewH });
  screen = 'playing';
  menus.showScreen('playing');
  menus.updateHud(world, lang);
  sound.go();
}

function togglePause() {
  if (screen === 'playing') {
    screen = 'paused';
    world.phase = 'paused';
    menus.showScreen('paused');
  } else if (screen === 'paused') {
    screen = 'playing';
    world.phase = 'playing';
    menus.showScreen('playing');
    lastTs = performance.now();
  }
}

function toggleMute() {
  meta = saveMeta({ muted: !meta.muted });
  sound.setMuted(meta.muted);
  menus.applyLang(lang, bestScore, meta.endlessBest, meta.muted);
}

function toggleLang() {
  lang = setLang(lang === 'en' ? 'ro' : 'en');
  menus.applyLang(lang, bestScore, meta.endlessBest, meta.muted);
  menus.updateHud(world, lang);
  if (screen === 'over') menus.renderGameOver(world, lang);
}

function backToMenu() {
  screen = 'title';
  world = createWorld({ mode: activeMode, bestScore, viewW, viewH });
  seedDemoBoard(world);
  menus.showScreen('title');
  menus.applyLang(lang, bestScore, meta.endlessBest, meta.muted);
}

const menus = bindMenus({
  onStart: (mode) => startGame(mode),
  onResume: () => togglePause(),
  onRestart: () => startGame(activeMode),
  onBackMenu: () => backToMenu(),
  onToggleLang: () => toggleLang(),
  onToggleMute: () => toggleMute(),
  onPause: () => togglePause(),
});

attachInput(canvas, {
  onTapPoint: (x, y) => {
    if (screen !== 'playing') return;
    sound.ensure();
    whackAt(world, x, y);
    handleEvents();
    menus.updateHud(world, lang);
  },
  onTapHole: (idx) => {
    if (screen !== 'playing') return;
    sound.ensure();
    whackHole(world, idx);
    handleEvents();
    menus.updateHud(world, lang);
  },
  onPause: () => togglePause(),
  onMute: () => toggleMute(),
});

window.addEventListener('resize', fitCanvas);
fitCanvas();
menus.applyLang(lang, bestScore, meta.endlessBest, meta.muted);

// Support automated QA URL params (?autostart=1&demo=1)
const params = new URLSearchParams(window.location.search);
if (params.get('autostart') === '1') {
  const modeParam = params.get('mode') === 'survival' ? 'survival' : 'classic';
  menus.setMode(modeParam);
  startGame(modeParam);
  if (params.get('demo') === '1') {
    seedDemoBoard(world);
    menus.updateHud(world, lang);
  }
} else {
  seedDemoBoard(world);
  menus.showScreen('title');
}

function frame(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  clock += dt;

  if (screen === 'playing') {
    stepWorld(world, dt);
    handleEvents();
    menus.updateHud(world, lang);
  } else {
    // Gentle ambient sway on title screen without advancing gameplay clock
    for (const h of world.holes) {
      h.wavePhase += dt * 4.5;
    }
  }

  renderScene(ctx, world, clock);
  rafId = requestAnimationFrame(frame);
}

window.__whackDestroy = () => cancelAnimationFrame(rafId);
rafId = requestAnimationFrame(frame);
