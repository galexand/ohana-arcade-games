import { sfx } from './audio.js';
import { resolveTournamentOpponent, TOURNAMENT_LADDER } from './data/fighters.js';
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
sfx.setMusicMuted(prefs.musicMuted);

let state = createMatch({
  mode: 'duel',
  p1Id: 'stitch',
  p2Id: prefs.p2Id || 'reuben',
  arenaId: prefs.arena || 'beach',
  phase: 'title',
});
let lastCfg = {
  mode: 'duel',
  p1Id: 'stitch',
  p2Id: prefs.p2Id || 'reuben',
  arenaId: prefs.arena || 'beach',
  difficulty: prefs.difficulty || 'normal',
  stage: 0,
};
let paused = false;

const hud = createHudController({
  onToggleMusic: () => {
    sfx.unlock();
    const m = !sfx.isMusicMuted();
    sfx.setMusicMuted(m);
    setPrefs({ musicMuted: m });
    hud.invalidate();
  },
  onToggleMute: () => {
    const m = !sfx.isMuted();
    sfx.setMuted(m);
    setPrefs({ muted: m });
    hud.invalidate();
  },
  onPause: togglePause,
});

const menus = createMenusController({
  onPreviewChange: ({ p1Id, p2Id, arenaId }) => {
    state = createMatch({
      mode: 'duel',
      p1Id,
      p2Id: p2Id || 'reuben',
      arenaId,
      phase: 'title',
    });
  },
  onStart: (cfg) => {
    sfx.unlock();
    sfx.hyoshigi();
    if (cfg.mode === 'tournament') {
      const bout = TOURNAMENT_LADDER[0];
      lastCfg = {
        ...cfg,
        stage: 0,
        arenaId: bout.arena,
        difficulty: bout.difficulty,
        p2Id: resolveTournamentOpponent(0, cfg.p1Id),
      };
    } else {
      lastCfg = {
        ...cfg,
        stage: 0,
        p2Id: cfg.p2Id || (cfg.p1Id === 'reuben' ? 'stitch' : 'reuben'),
      };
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
      p2Id: resolveTournamentOpponent(nextStage, lastCfg.p1Id),
    };
    startBout(lastCfg);
  },
  onRematch: () => startBout(lastCfg),
  onResume: () => {
    paused = false;
    sfx.pauseBgm(false);
    menus.showPause(false);
  },
  onMainMenu: () => {
    paused = false;
    sfx.stopBgm();
    inputCtrl.reset();
    menus.showPause(false);
    menus.showMatchEnd(null);
    state = createMatch({
      mode: 'duel',
      p1Id: lastCfg.p1Id,
      p2Id: lastCfg.p2Id,
      arenaId: lastCfg.arenaId,
      phase: 'title',
    });
    menus.showTitle(true);
    hud.invalidate();
  },
  onLangChange: () => hud.invalidate(),
});

const inputCtrl = createInputController({
  isVersus: () => state.mode === 'versus',
  isGameplayActive: () => !paused && (state.phase === 'round' || state.phase === 'count'),
  onPause: togglePause,
  onToggleMute: () => {
    const m = !sfx.isMuted();
    sfx.setMuted(m);
    setPrefs({ muted: m });
    hud.invalidate();
  },
});

function togglePause() {
  if (state.phase === 'title' || state.phase === 'matchEnd') return;
  paused = !paused;
  sfx.pauseBgm(paused);
  inputCtrl.reset();
  menus.showPause(paused);
}

function startBout(cfg) {
  paused = false;
  inputCtrl.reset();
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
  sfx.startBgm(false);
  hud.invalidate();
}

function processEvents() {
  if (state.phase === 'title') {
    drainEvents(state);
    return;
  }
  sfx.setBgmUrgent(state.shrinking);

  for (const ev of drainEvents(state)) {
    switch (ev.type) {
      case 'salt': sfx.saltToss(); break;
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
      case 'armorClang':
        sfx.armorClang();
        spawnShockwave(state, ev.x, ev.y, '#ef4444', 76, 0.24);
        spawnCallout(state, ev.x, ev.y - 22, t('armorCallout'), '#fca5a5');
        break;
      case 'chargeBreak':
        sfx.chargeBreak();
        spawnBurst(state, ev.x, ev.y, '#f97316', 10, 145);
        spawnCallout(state, ev.x, ev.y - 22, t('breakCallout'), '#fdba74');
        break;
      case 'hatakikomi':
        sfx.hatakikomi();
        spawnShockwave(state, ev.x, ev.y, '#f472b6', 92, 0.30);
        spawnCallout(state, ev.x, ev.y - 24, t('hatakikomiCallout'), '#f9a8d4');
        break;
      case 'kiaiReady':
        sfx.kiaiReady();
        spawnCallout(state, ev.x, ev.y - 26, t('kiaiReadyCallout'), '#fde047');
        break;
      case 'kiaiSpecial': {
        sfx.kiaiSpecial();
        const specColors = { stitch: '#38bdf8', reuben: '#facc15', angel: '#f472b6', gantu: '#ef4444' };
        const col = specColors[ev.id] || '#fde047';
        spawnShockwave(state, ev.x, ev.y, col, 175, 0.45);
        spawnBurst(state, ev.x, ev.y, col, 22, 235);
        spawnCallout(state, ev.x, ev.y - 28, t(`special_${ev.id}`), col);
        break;
      }
      case 'shove': sfx.shove(); break;
      case 'shoveHit':
        spawnShockwave(state, ev.x, ev.y, '#38bdf8', 70, 0.25);
        spawnCallout(state, ev.x, ev.y - 20, t('shoveCallout'), '#38bdf8');
        break;
      case 'dash': sfx.dash(); break;
      case 'dodge': sfx.dodge(); break;
      case 'whiff': sfx.whiff(); break;
      case 'tideStart':
        sfx.tideHorn();
        spawnCallout(state, 0, -56, t('tideWarning'), '#38bdf8');
        break;
      case 'ventBlast': {
        sfx.ventBlast();
        const cKey = ev.kind === 'wave'
          ? 'waveCallout'
          : ev.kind === 'geyser'
            ? 'geyserCallout'
            : ev.kind === 'pulse'
              ? 'pulseCallout'
              : 'ventCallout';
        spawnCallout(state, 0, -40, t(cKey), '#fb923c');
        break;
      }
      case 'pickup': {
        sfx.pickup();
        const key = ev.kind === 'mega' ? 'megaCallout' : ev.kind === 'turbo' ? 'turboCallout' : 'sandwichCallout';
        spawnCallout(state, ev.x, ev.y - 18, t(key), '#4ade80');
        break;
      }
      case 'ringOut':
        sfx.ringOut(state.arena.id);
        spawnCallout(state, ev.x * 0.7, ev.y * 0.7, t('outCallout'), '#ef4444');
        break;
      case 'draw':
        sfx.drawGong();
        spawnCallout(state, 0, -24, t('monoiiCallout'), '#fde047');
        break;
      case 'roundEnd':
        sfx.roundWin();
        break;
      case 'matchEnd': {
        sfx.pauseBgm(true);
        sfx.matchWin();
        const winF = ev.winnerSlot === 'p1' ? state.p1 : state.p2;
        const loseF = ev.winnerSlot === 'p1' ? state.p2 : state.p1;
        const isTourney = state.mode === 'tournament';
        const p1Won = ev.winnerSlot === 'p1';
        const isChamp = isTourney && p1Won && state.stage >= TOURNAMENT_LADDER.length - 1;
        const recOpts = state.mode === 'versus' ? null : { onlyFighterId: state.p1.id };
        recordMatchResult(winF.id, loseF.id, isChamp, recOpts);
        menus.showMatchEnd({
          winnerId: winF.id,
          wins: state.wins,
          kimarite: ev.kimarite,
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
  hud.update(state, sfx.isMuted(), sfx.isMusicMuted());
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
