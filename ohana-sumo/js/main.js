import { sfx } from './audio.js';
import { TOURNAMENT_LADDER } from './data/fighters.js';
import { createInputController } from './engine/input.js';
import { createMatch, drainEvents, spawnBurst, spawnCallout, spawnShockwave, stepWorld } from './engine/world.js';
import { t } from './i18n.js';
import { createHudController } from './render/hud.js';
import { renderScene } from './render/scene.js';
import { loadProgress, recordMatchResult, setPrefs } from './storage.js';
import { createMenusController } from './ui/menus.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let viewW = window.innerWidth;
let viewH = window.innerHeight;

function resize() {
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const prefs = loadProgress();
sfx.setMuted(prefs.muted);

let state = createMatch({ mode: 'duel', p1Id: 'stitch', p2Id: 'reuben', arenaId: prefs.arena || 'beach', phase: 'title' });
let lastCfg = { mode: 'duel', p1Id: 'stitch', p2Id: 'reuben', arenaId: prefs.arena || 'beach', difficulty: prefs.difficulty || 'normal', stage: 0 };
let paused = false;

const hud = createHudController({
  getWins: () => state.wins,
  onToggleMute: () => {
    const m = !sfx.isMuted();
    sfx.setMuted(m);
    setPrefs({ muted: m });
    hud.invalidate();
  },
  onPause: togglePause,
});

const menus = createMenusController({
  onPreviewChange: ({ p1Id, arenaId }) => {
    const p2Id = p1Id === 'reuben' ? 'stitch' : 'reuben';
    state = createMatch({ mode: 'duel', p1Id, p2Id, arenaId, phase: 'title' });
  },
  onStart: (cfg) => {
    sfx.unlock();
    sfx.hyoshigi();
    if (cfg.mode === 'tournament') {
      const bout = TOURNAMENT_LADDER[0];
      lastCfg = { ...cfg, stage: 0, arenaId: bout.arena, difficulty: bout.difficulty, p2Id: bout.opponent === cfg.p1Id ? 'stitch' : bout.opponent };
    } else if (cfg.mode === 'versus') {
      lastCfg = { ...cfg, stage: 0, p2Id: cfg.p1Id === 'reuben' ? 'stitch' : 'reuben' };
    } else {
      lastCfg = { ...cfg, stage: 0, p2Id: cfg.p1Id === 'reuben' ? 'stitch' : 'reuben' };
    }
    startBout(lastCfg);
  },
  onNextBout: () => {
    const nextStage = lastCfg.stage + 1;
    const bout = TOURNAMENT_LADDER[nextStage];
    if (!bout) return;
    lastCfg = {
      ...lastCfg,
      stage: nextStage,
      arenaId: bout.arena,
      difficulty: bout.difficulty,
      p2Id: bout.opponent === lastCfg.p1Id ? 'stitch' : bout.opponent,
    };
    startBout(lastCfg);
  },
  onRematch: () => startBout(lastCfg),
  onResume: () => { paused = false; menus.showPause(false); },
  onMainMenu: () => {
    paused = false;
    menus.showPause(false);
    menus.showMatchEnd(null);
    state = createMatch({ mode: 'duel', p1Id: lastCfg.p1Id, p2Id: lastCfg.p2Id, arenaId: lastCfg.arenaId, phase: 'title' });
    menus.showTitle(true);
    hud.invalidate();
  },
  onLangChange: () => hud.invalidate(),
});

const inputCtrl = createInputController({
  isVersus: () => state.mode === 'versus',
  onPause: togglePause,
  onToggleMute: () => {
    const m = !sfx.isMuted();
    sfx.setMuted(m);
    setPrefs({ muted: m });
  },
});

function togglePause() {
  if (state.phase === 'title' || state.phase === 'matchEnd') return;
  paused = !paused;
  menus.showPause(paused);
}

function startBout(cfg) {
  paused = false;
  menus.showTitle(false);
  menus.showPause(false);
  menus.showMatchEnd(null);
  state = createMatch({
    mode: cfg.mode,
    stage: cfg.stage || 0,
    p1Id: cfg.p1Id,
    p2Id: cfg.p2Id,
    arenaId: cfg.arenaId,
    difficulty: cfg.difficulty,
    phase: 'count',
  });
  hud.invalidate();
}

function processEvents() {
  for (const ev of drainEvents(state)) {
    switch (ev.type) {
      case 'count': sfx.taiko(); break;
      case 'hajime': sfx.hajime(); break;
      case 'thud':
        sfx.thud(ev.intensity);
        spawnBurst(state, ev.x, ev.y, '#fef08a', 8, 120);
        break;
      case 'clash':
        sfx.clash();
        spawnShockwave(state, ev.x, ev.y, '#facc15', 140, 0.42);
        spawnBurst(state, ev.x, ev.y, '#fde047', 16, 230);
        spawnCallout(state, ev.x, ev.y - 24, t('clashCallout'), '#fde047');
        break;
      case 'shove': sfx.shove(); break;
      case 'shoveHit':
        spawnShockwave(state, ev.x, ev.y, '#38bdf8', 70, 0.25);
        spawnCallout(state, ev.x, ev.y - 20, t('shoveCallout'), '#38bdf8');
        break;
      case 'dash': sfx.dash(); break;
      case 'dodge': sfx.dodge(); break;
      case 'whiff': sfx.whiff(); break;
      case 'ventBlast':
        sfx.ventBlast();
        spawnCallout(state, 0, -40, t('ventCallout'), '#fb923c');
        break;
      case 'pickup': {
        sfx.pickup();
        const key = ev.kind === 'mega' ? 'megaCallout' : ev.kind === 'turbo' ? 'turboCallout' : 'sandwichCallout';
        spawnCallout(state, ev.x, ev.y - 18, t(key), '#4ade80');
        break;
      }
      case 'ringOut':
        sfx.ringOut();
        spawnCallout(state, ev.x * 0.7, ev.y * 0.7, t('outCallout'), '#ef4444');
        break;
      case 'roundEnd': sfx.roundWin(); break;
      case 'matchEnd': {
        sfx.matchWin();
        const winF = ev.winnerSlot === 'p1' ? state.p1 : state.p2;
        const loseF = ev.winnerSlot === 'p1' ? state.p2 : state.p1;
        const isTourney = state.mode === 'tournament';
        const p1Won = ev.winnerSlot === 'p1';
        const isChamp = isTourney && p1Won && state.stage >= TOURNAMENT_LADDER.length - 1;
        recordMatchResult(winF.id, loseF.id, isChamp);
        menus.showMatchEnd({
          winnerId: winF.id,
          wins: state.wins,
          canAdvance: isTourney && p1Won && state.stage < TOURNAMENT_LADDER.length - 1,
          isTourneyChamp: isChamp,
          isTourneyLoss: isTourney && !p1Won,
        });
        break;
      }
      default: break;
    }
  }
}

// URL query hooks for visual QA
const params = new URLSearchParams(window.location.search);
if (params.get('autostart') === '1') {
  const p1Id = params.get('p1') || 'stitch';
  const p2Id = params.get('p2') || 'reuben';
  const arenaId = params.get('arena') || 'beach';
  lastCfg = { mode: 'duel', p1Id, p2Id, arenaId, difficulty: 'normal', stage: 0 };
  startBout(lastCfg);
  // Skip straight into active round for clean screenshot if requested
  if (params.get('skipCount') === '1') state.phase = 'round';
}

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  if (!paused) {
    const inp = inputCtrl.sample(state.mode === 'versus');
    stepWorld(state, inp.p1, inp.p2, dt);
    processEvents();
  }
  renderScene(ctx, state, viewW, viewH);
  hud.update(state, sfx.isMuted());
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
