import { getLang, setLang } from './i18n.js';
import { getUnlocked, setUnlocked, setStars, loadMeta, saveMeta } from './storage.js';
import { sound } from './audio.js';
import { LEVEL_COUNT } from './engine/levels.js';
import {
  createWorld,
  triggerSwing,
  stepWorld,
  drainEvents,
  seedDemoScene,
} from './engine/world.js';
import { attachInput } from './engine/input.js';
import { renderScene } from './render/scene.js';
import { bindMenus } from './ui/menus.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let lang = getLang();
let meta = loadMeta();
sound.setMuted(meta.muted);

let viewW = window.innerWidth;
let viewH = window.innerHeight;
let dpr = Math.min(2, window.devicePixelRatio || 1);
let screen = 'title';
let world = createWorld({ mode: 'campaign', level: Math.min(LEVEL_COUNT, getUnlocked()) });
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
}

function handleEvents() {
  const evs = drainEvents(world);
  for (const ev of evs) {
    if (ev.type === 'charge') sound.charge();
    else if (ev.type === 'launch') sound.launch();
    else if (ev.type === 'whoosh') sound.whoosh();
    else if (ev.type === 'crack') sound.crack(ev.quality);
    else if (ev.type === 'homerun') sound.homerun();
    else if (ev.type === 'supernova') sound.supernova();
    else if (ev.type === 'gold') sound.gold();
    else if (ev.type === 'powerUp') sound.powerUp();
    else if (ev.type === 'miss') sound.miss();
    else if (ev.type === 'complete' || ev.type === 'champion') {
      const prevUnlocked = getUnlocked();
      setStars(world.level - 1, world.finalStars);
      if (world.level < LEVEL_COUNT) setUnlocked(world.level + 1);
      world.justUnlocked = getUnlocked() > prevUnlocked;
      const newRec = world.longestDist > meta.bestDistance;
      meta = saveMeta({ bestDistance: world.longestDist });
      if (ev.type === 'champion') sound.champion();
      else sound.levelWin();
      menus.applyLang(lang, meta);
      menus.renderEndScreen(world, lang, { newRecord: newRec });
      screen = 'over';
      menus.showScreen('over');
    } else if (ev.type === 'failed' || ev.type === 'derbyOver') {
      sound.fail();
      const newRec = (world.mode === 'derby' && world.score > meta.derbyBest) || world.longestDist > meta.bestDistance;
      meta = saveMeta({
        derbyBest: world.mode === 'derby' ? world.score : meta.derbyBest,
        bestDistance: world.longestDist,
      });
      menus.applyLang(lang, meta);
      menus.renderEndScreen(world, lang, { newRecord: newRec });
      screen = 'over';
      menus.showScreen('over');
    }
  }
}

function startCampaign(level = 1) {
  world = createWorld({ mode: 'campaign', level });
  screen = 'play';
  menus.showScreen('play');
  menus.updateHud(world, lang);
  sound.click();
}

function startDerby() {
  world = createWorld({ mode: 'derby', level: 7 });
  screen = 'play';
  menus.showScreen('play');
  menus.updateHud(world, lang);
  sound.click();
}

function openLevels() {
  screen = 'levels';
  menus.renderLevels(lang);
  menus.showScreen('levels');
  sound.click();
}

function backToMenu() {
  screen = 'title';
  world = createWorld({ mode: 'campaign', level: Math.min(LEVEL_COUNT, getUnlocked()) });
  seedDemoScene(world);
  menus.applyLang(lang, meta);
  menus.showScreen('title');
}

function togglePause() {
  if (screen === 'play') {
    screen = 'paused';
    world.phase = 'paused';
    menus.showScreen('paused');
  } else if (screen === 'paused') {
    screen = 'play';
    world.phase = 'play';
    menus.showScreen('play');
    lastTs = performance.now();
  }
}

function toggleMute() {
  meta = saveMeta({ muted: !meta.muted });
  sound.setMuted(meta.muted);
  menus.applyLang(lang, meta);
}

function toggleLang() {
  lang = setLang(lang === 'en' ? 'ro' : 'en');
  menus.applyLang(lang, meta);
  if (screen === 'levels') menus.renderLevels(lang);
  menus.updateHud(world, lang);
  if (screen === 'over') menus.renderEndScreen(world, lang);
}

function doSwing() {
  if (screen !== 'play') return;
  sound.ensure();
  triggerSwing(world);
  handleEvents();
}

const menus = bindMenus({
  onStartCampaign: (lvl) => startCampaign(lvl),
  onStartDerby: () => startDerby(),
  onOpenLevels: () => openLevels(),
  onResume: () => togglePause(),
  onRestart: () => {
    if (world.mode === 'derby') startDerby();
    else startCampaign(world.level);
  },
  onNextLevel: () => startCampaign(Math.min(LEVEL_COUNT, world.level + 1)),
  onBackMenu: () => backToMenu(),
  onToggleLang: () => toggleLang(),
  onToggleMute: () => toggleMute(),
  onPause: () => togglePause(),
  onSwingBtn: () => doSwing(),
});

attachInput(canvas, {
  onSwing: () => doSwing(),
  onPause: () => togglePause(),
  onMute: () => toggleMute(),
});

window.addEventListener('resize', fitCanvas);
fitCanvas();
menus.applyLang(lang, meta);

const params = new URLSearchParams(window.location.search);
if (params.get('screen') === 'levels') {
  seedDemoScene(world);
  openLevels();
} else if (params.get('autostart') === '1') {
  if (params.get('mode') === 'derby') startDerby();
  else startCampaign(Math.max(1, parseInt(params.get('level') || '1', 10) || 1));
  if (params.get('demo') === '1') {
    seedDemoScene(world);
    menus.updateHud(world, lang);
  }
} else {
  seedDemoScene(world);
  menus.showScreen('title');
}

function frame(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  clock += dt;

  if (screen === 'play') {
    stepWorld(world, dt);
    handleEvents();
    menus.updateHud(world, lang);
  } else {
    world.playerBob += dt * 3.0;
  }

  renderScene(ctx, world, viewW, viewH, clock);
  rafId = requestAnimationFrame(frame);
}

window.__batterDestroy = () => cancelAnimationFrame(rafId);
rafId = requestAnimationFrame(frame);
