import { getLang, setLang } from './i18n.js';
import { getUnlocked, setUnlocked, setStars, loadMeta, saveMeta } from './storage.js';
import { sound } from './audio.js';
import { LEVEL_COUNT } from './engine/levels.js';
import {
  createWorld,
  startSwingCharge,
  releaseSwingCharge,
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
sound.setMusicMuted(meta.musicMuted);

let viewW = window.innerWidth;
let viewH = window.innerHeight;
let dpr = Math.min(2, window.devicePixelRatio || 1);
let screen = 'title';
let world = createWorld({
  mode: 'campaign',
  level: Math.min(LEVEL_COUNT, getUnlocked()),
  batter: meta.batter,
});
let rafId = 0;
let lastTs = 0;
let clock = 0;
let celebrateT = 0;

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
    if (screen === 'title') continue;
    if (ev.type === 'charge') sound.charge();
    else if (ev.type === 'chargeHold') sound.chargeHold();
    else if (ev.type === 'launch') sound.launch();
    else if (ev.type === 'whoosh') sound.whoosh();
    else if (ev.type === 'crack') sound.crack(ev.quality);
    else if (ev.type === 'homerun') sound.homerun();
    else if (ev.type === 'supernova') sound.supernova();
    else if (ev.type === 'gold') sound.gold();
    else if (ev.type === 'targetHit') sound.targetHit();
    else if (ev.type === 'scoreboardHit') sound.scoreboardHit();
    else if (ev.type === 'powerUp') sound.powerUp();
    else if (ev.type === 'miss') sound.miss();
    else if (ev.type === 'complete' || ev.type === 'champion') {
      sound.stopMusic();
      const prevUnlocked = getUnlocked();
      setStars(world.level - 1, world.finalStars);
      if (world.level < LEVEL_COUNT) setUnlocked(world.level + 1);
      world.justUnlocked = getUnlocked() > prevUnlocked;
      const newRec = world.longestDist > meta.bestDistance;
      meta = saveMeta({ bestDistance: world.longestDist });
      if (ev.type === 'champion') sound.champion();
      else sound.levelWin();
      celebrateT = 0.01;
      menus.applyLang(lang, meta);
      menus.renderEndScreen(world, lang, { newRecord: newRec });
      screen = 'over';
      menus.showScreen('over');
    } else if (ev.type === 'failed' || ev.type === 'derbyOver' || ev.type === 'blitzOver') {
      sound.stopMusic();
      const newDerby = world.mode === 'derby' && world.score > meta.derbyBest;
      const newBlitz = world.mode === 'blitz' && world.score > (meta.blitzBest || 0);
      const newDist = world.longestDist > meta.bestDistance;
      const newRec = newDerby || newBlitz || newDist;
      if (newRec) {
        sound.levelWin();
        celebrateT = 0.01;
      } else {
        sound.fail();
      }
      meta = saveMeta({
        derbyBest: world.mode === 'derby' ? world.score : meta.derbyBest,
        blitzBest: world.mode === 'blitz' ? world.score : meta.blitzBest,
        bestDistance: world.longestDist,
      });
      menus.applyLang(lang, meta);
      menus.renderEndScreen(world, lang, { newRecord: newRec });
      screen = 'over';
      menus.showScreen('over');
    }
  }
}

function enterPlay(nextWorld) {
  sound.ensure();
  celebrateT = 0;
  world = nextWorld;
  screen = 'play';
  menus.showScreen('play');
  menus.updateHud(world, lang);
  sound.setPaused(false);
  sound.setUrgent(false);
  sound.click();
  sound.startMusic();
}

function startCampaign(level = 1) {
  enterPlay(createWorld({ mode: 'campaign', level, batter: meta.batter }));
}

function startDerby() {
  enterPlay(createWorld({ mode: 'derby', level: 7, batter: meta.batter }));
}

function startBlitz() {
  enterPlay(createWorld({ mode: 'blitz', level: 9, batter: meta.batter }));
}

function openLevels() {
  sound.stopMusic();
  celebrateT = 0;
  screen = 'levels';
  menus.renderLevels(lang);
  menus.showScreen('levels');
  sound.click();
}

function backToMenu() {
  sound.stopMusic();
  celebrateT = 0;
  screen = 'title';
  world = createWorld({
    mode: 'campaign',
    level: Math.min(LEVEL_COUNT, getUnlocked()),
    batter: meta.batter,
  });
  seedDemoScene(world);
  menus.applyLang(lang, meta);
  menus.showScreen('title');
}

function togglePause() {
  if (screen === 'play') {
    screen = 'paused';
    world.phase = 'paused';
    sound.setPaused(true);
    menus.showScreen('paused');
  } else if (screen === 'paused') {
    screen = 'play';
    world.phase = 'play';
    sound.setPaused(false);
    menus.showScreen('play');
    lastTs = performance.now();
  }
}

function toggleMute() {
  sound.ensure();
  meta = saveMeta({ muted: !meta.muted });
  sound.setMuted(meta.muted);
  if (!meta.muted && !meta.musicMuted && screen === 'play') sound.startMusic();
  menus.applyLang(lang, meta);
}

function toggleMusicMute() {
  sound.ensure();
  meta = saveMeta({ musicMuted: !meta.musicMuted });
  sound.setMusicMuted(meta.musicMuted);
  if (!meta.musicMuted && !meta.muted && screen === 'play') sound.startMusic();
  menus.applyLang(lang, meta);
}

function toggleLang() {
  lang = setLang(lang === 'en' ? 'ro' : 'en');
  menus.applyLang(lang, meta);
  if (screen === 'levels') menus.renderLevels(lang);
  menus.updateHud(world, lang);
  if (screen === 'over') menus.renderEndScreen(world, lang);
}

function isBallNearPlate() {
  return world.balls.some((b) => !b.hit && !b.resolved && b.x < 445);
}

function doSwing() {
  if (screen !== 'play') return;
  sound.ensure();
  triggerSwing(world);
  handleEvents();
}

function doStartCharge() {
  if (screen !== 'play') return;
  sound.ensure();
  startSwingCharge(world);
  handleEvents();
}

function doReleaseCharge() {
  if (screen !== 'play') return;
  sound.ensure();
  releaseSwingCharge(world);
  handleEvents();
}

const menus = bindMenus({
  onSelectBatter: (batterId) => {
    sound.ensure();
    sound.click();
    meta = saveMeta({ batter: batterId });
    if (screen === 'title') {
      world = createWorld({
        mode: 'campaign',
        level: Math.min(LEVEL_COUNT, getUnlocked()),
        batter: meta.batter,
      });
      seedDemoScene(world);
    }
    menus.applyLang(lang, meta);
  },
  onStartCampaign: (lvl) => startCampaign(lvl),
  onStartDerby: () => startDerby(),
  onStartBlitz: () => startBlitz(),
  onOpenLevels: () => openLevels(),
  onResume: () => togglePause(),
  onRestart: () => {
    if (world.mode === 'derby') startDerby();
    else if (world.mode === 'blitz') startBlitz();
    else startCampaign(world.level);
  },
  onNextLevel: () => startCampaign(Math.min(LEVEL_COUNT, world.level + 1)),
  onBackMenu: () => backToMenu(),
  onToggleLang: () => toggleLang(),
  onToggleMute: () => toggleMute(),
  onToggleMusicMute: () => toggleMusicMute(),
  onPause: () => togglePause(),
  onSwingDown: () => {
    if (isBallNearPlate()) doSwing();
    else doStartCharge();
  },
  onSwingUp: () => {
    if (world.chargingSwing) doReleaseCharge();
  },
});

attachInput(canvas, {
  onSwing: () => doSwing(),
  onStartCharge: () => doStartCharge(),
  onReleaseCharge: () => doReleaseCharge(),
  isBallNearPlate: () => isBallNearPlate(),
  onPause: () => togglePause(),
  onMute: () => toggleMute(),
  onMusicMute: () => toggleMusicMute(),
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'play') togglePause();
});

window.addEventListener('resize', fitCanvas);
fitCanvas();
menus.applyLang(lang, meta);

const params = new URLSearchParams(window.location.search);
if (params.get('batter')) {
  meta.batter = params.get('batter');
  world = createWorld({ mode: 'campaign', level: 1, batter: meta.batter });
  menus.applyLang(lang, meta);
}
if (params.get('screen') === 'levels') {
  seedDemoScene(world);
  openLevels();
} else if (params.get('autostart') === '1') {
  if (params.get('mode') === 'derby') startDerby();
  else if (params.get('mode') === 'blitz') startBlitz();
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
  if (celebrateT > 0) celebrateT += dt;

  if (screen === 'play') {
    stepWorld(world, dt);
    handleEvents();
    menus.updateHud(world, lang);
    sound.setUrgent(world.powerActive || (world.mode === 'blitz' && world.blitzTimer <= 12));
  } else {
    world.playerBob += dt * 3.0;
  }

  renderScene(ctx, world, viewW, viewH, clock, celebrateT);
  rafId = requestAnimationFrame(frame);
}

window.__batterDestroy = () => cancelAnimationFrame(rafId);
rafId = requestAnimationFrame(frame);
