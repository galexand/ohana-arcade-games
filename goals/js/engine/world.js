import { getEndlessConfig, getLevelConfig, LEVEL_COUNT } from '../data/levels.js';
import {
  BALL_R,
  GOAL_H,
  GOAL_HALF_W,
  GOAL_Z,
  computeLaunchVelocity,
  stepBallPhysics,
} from './ballistics.js';

function makeBall() {
  return {
    x: 0,
    y: BALL_R,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    omega: 0,
    rot: 0,
    active: false,
    scored: false,
    rebounded: false,
    hitPost: false,
    flightAge: 0,
    wallJumpH: 0,
    trail: [],
  };
}

function makeTargetRing(cfg) {
  if (!cfg.hasTargetRing) return null;
  const side = Math.random() < 0.5 ? -1 : 1;
  return {
    x: side * (GOAL_HALF_W - 0.85),
    y: GOAL_H - 0.62,
    r: 0.58,
    hit: false,
  };
}

export function createSession(options = {}) {
  const mode = options.mode === 'endless' ? 'endless' : 'campaign';
  const levelNum = Math.max(1, Math.min(LEVEL_COUNT, options.levelNum || 1));
  const cfg = mode === 'endless' ? getEndlessConfig(0) : getLevelConfig(levelNum);

  return {
    mode,
    levelNum,
    cfg,
    phase: options.phase || 'title', // 'title' | 'aim' | 'flight' | 'settle' | 'complete' | 'failed' | 'champion' | 'endlessOver'
    time: 0,
    shotsLeft: mode === 'endless' ? 3 : cfg.shots,
    goalsScored: 0,
    lives: 3,
    score: options.carryScore || 0,
    streak: 0,
    aimX: 0,
    power: 0.58,
    curveAmt: 0,
    curveSign: 1,
    ball: makeBall(),
    keeperX: 0,
    keeperY: 0.95,
    keeperDiveTarget: 0,
    keeperDiving: false,
    keeperReactTimer: 0,
    wallJumpT: 0,
    netRipple: 0,
    netImpactX: 0,
    netImpactY: 1.2,
    targetRing: makeTargetRing(cfg),
    lastShotOutcome: null,
    settleTimer: 0,
    shakeT: 0,
    finalStars: 0,
    particles: [],
    callouts: [],
    events: [],
  };
}

export function drainEvents(state) {
  const ev = state.events;
  state.events = [];
  return ev;
}

export function spawnBurst(state, x, y, z, color, count = 18) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 2.0 + Math.random() * 4.5;
    state.particles.push({
      x, y, z,
      vx: Math.cos(a) * spd,
      vy: 1.5 + Math.random() * 4.0,
      vz: (Math.random() - 0.5) * 2.5,
      color,
      life: 0.7 + Math.random() * 0.45,
      maxLife: 1.15,
    });
  }
}

export function spawnCallout(state, key, color = '#4ade80', vars = null) {
  state.callouts.push({ key, vars, color, life: 1.35, maxLife: 1.35 });
}

export function takeShot(state, aimX, power, curveAmt = 0, curveSign = 1, rng = Math.random) {
  if (state.phase !== 'aim') return false;
  if (state.mode === 'campaign' && state.shotsLeft <= 0) return false;

  const lv = computeLaunchVelocity(aimX, power, curveAmt, curveSign);
  const b = state.ball;
  b.x = 0; b.y = BALL_R; b.z = 0;
  b.vx = lv.vx; b.vy = lv.vy; b.vz = lv.vz; b.omega = lv.omega;
  b.rot = 0; b.active = true; b.scored = false; b.rebounded = false;
  b.hitPost = false; b.flightAge = 0; b.wallJumpH = 0; b.trail = [];

  if (state.mode === 'campaign') state.shotsLeft -= 1;

  // Predict rough landing X at GOAL_Z for keeper dive AI with level-scaled error
  const t = lv.flightT;
  const predX = b.vx * t + 0.5 * (b.omega * b.vz * 0.42 + state.cfg.windX * 0.45) * t * t;
  const err = (rng() * 2 - 1) * state.cfg.keeperError;
  state.keeperDiveTarget = Math.max(-state.cfg.keeperReach, Math.min(state.cfg.keeperReach, predX + err));
  state.keeperReactTimer = 0.14;
  state.keeperDiving = false;
  state.wallJumpT = 0.25;
  state.lastShotOutcome = null;
  state.phase = 'flight';
  state.events.push({ type: 'kick' });
  return true;
}

function handleGoalScored(state, viaPost) {
  state.goalsScored += 1;
  state.streak += 1;
  state.netRipple = 1.0;
  state.netImpactX = state.ball.x;
  state.netImpactY = state.ball.y;
  state.shakeT = 0.26;

  let pts = 100 + Math.min(3, state.streak - 1) * 40;
  let hitRing = false;
  if (state.targetRing && !state.targetRing.hit) {
    const d = Math.hypot(state.ball.x - state.targetRing.x, state.ball.y - state.targetRing.y);
    if (d <= state.targetRing.r + 0.28) {
      hitRing = true;
      state.targetRing.hit = true;
      pts += 150;
    }
  }
  if (viaPost) pts += 100;
  state.score += pts;

  spawnBurst(state, state.ball.x, state.ball.y, GOAL_Z, hitRing ? '#facc15' : '#4ade80', 22);
  if (hitRing) {
    spawnCallout(state, 'topBinsCallout', '#facc15');
    state.events.push({ type: 'topBins' });
  } else if (viaPost) {
    spawnCallout(state, 'postInCallout', '#38bdf8');
    state.events.push({ type: 'goal' });
  } else {
    spawnCallout(state, 'goalCallout', '#4ade80');
    state.events.push({ type: 'goal' });
  }
  if (state.streak >= 2) {
    spawnCallout(state, 'streakCallout', '#fde047', { n: state.streak });
  }
}

function resolveAfterShot(state) {
  if (state.mode === 'endless') {
    if (state.lastShotOutcome === 'goal' || state.lastShotOutcome === 'postIn') {
      state.cfg = getEndlessConfig(state.goalsScored);
      state.targetRing = makeTargetRing(state.cfg);
    } else {
      state.lives -= 1;
      state.streak = 0;
      if (state.lives <= 0) {
        state.phase = 'endlessOver';
        state.events.push({ type: 'endlessOver', score: state.score, goals: state.goalsScored });
        return;
      }
    }
    resetBallToSpot(state);
    return;
  }

  if (state.goalsScored >= state.cfg.target) {
    const left = state.shotsLeft;
    state.finalStars = left >= 2 ? 3 : (left >= 1 ? 2 : 1);
    state.score += state.finalStars * 50;
    if (state.levelNum >= LEVEL_COUNT) {
      state.phase = 'champion';
      state.events.push({ type: 'champion', levelNum: state.levelNum, stars: state.finalStars, score: state.score });
    } else {
      state.phase = 'complete';
      state.events.push({ type: 'complete', levelNum: state.levelNum, stars: state.finalStars, score: state.score });
    }
    return;
  }

  if (state.shotsLeft <= 0) {
    state.phase = 'failed';
    state.events.push({ type: 'failed' });
    return;
  }

  resetBallToSpot(state);
}

function resetBallToSpot(state) {
  state.ball = makeBall();
  state.keeperDiving = false;
  state.keeperX = 0;
  state.phase = 'aim';
  state.curveAmt = 0;
  state.lastShotOutcome = null;
}

export function stepWorld(state, dt = 1 / 60) {
  const cdt = Math.min(0.05, Math.max(0, dt));
  state.time += cdt;
  state.shakeT = Math.max(0, state.shakeT - cdt);
  state.netRipple = Math.max(0, state.netRipple - cdt * 1.35);

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * cdt;
    p.y += p.vy * cdt;
    p.z += p.vz * cdt;
    p.vy -= 9.5 * cdt;
    p.life -= cdt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.callouts.length - 1; i >= 0; i--) {
    const c = state.callouts[i];
    c.life -= cdt;
    if (c.life <= 0) state.callouts.splice(i, 1);
  }

  if (state.phase === 'aim' || state.phase === 'title') {
    if (state.cfg.moveKeeper) {
      state.keeperX = Math.sin(state.time * state.cfg.keeperMoveSpeed) * state.cfg.keeperMoveAmp;
    } else {
      state.keeperX = 0;
    }
    return;
  }

  if (state.phase === 'flight') {
    const b = state.ball;
    b.flightAge += cdt;
    if (state.wallJumpT > 0) {
      state.wallJumpT = Math.max(0, state.wallJumpT - cdt);
      b.wallJumpH = Math.sin((state.wallJumpT / 0.25) * Math.PI) * 0.35;
    } else {
      b.wallJumpH = 0;
    }

    if (state.keeperReactTimer > 0) {
      state.keeperReactTimer -= cdt;
      if (state.keeperReactTimer <= 0) state.keeperDiving = true;
    }
    if (state.keeperDiving) {
      const dx = state.keeperDiveTarget - state.keeperX;
      const step = state.cfg.keeperSpeed * cdt;
      if (Math.abs(dx) <= step) state.keeperX = state.keeperDiveTarget;
      else state.keeperX += Math.sign(dx) * step;
    }

    b.trail.push({ x: b.x, y: b.y, z: b.z });
    if (b.trail.length > 14) b.trail.shift();

    const ev = stepBallPhysics(b, {
      windX: state.cfg.windX,
      wallCount: state.cfg.wallCount,
      wallHalfW: state.cfg.wallHalfW,
      wallHeight: state.cfg.wallHeight,
      keeperX: state.keeperX,
      keeperY: state.keeperY,
    }, cdt);

    if (ev && !state.lastShotOutcome) {
      state.lastShotOutcome = ev;
      if (ev === 'goal' || ev === 'postIn') {
        handleGoalScored(state, ev === 'postIn');
      } else if (ev === 'wall') {
        state.streak = 0;
        spawnCallout(state, 'wallCallout', '#fb923c');
        state.events.push({ type: 'save' });
        state.shakeT = 0.18;
      } else if (ev === 'save') {
        state.streak = 0;
        spawnCallout(state, 'savedCallout', '#fb7185');
        state.events.push({ type: 'save' });
        state.shakeT = 0.18;
      } else if (ev === 'post') {
        state.streak = 0;
        spawnCallout(state, 'postCallout', '#facc15');
        state.events.push({ type: 'post' });
        state.shakeT = 0.22;
      } else if (ev === 'over') {
        state.streak = 0;
        spawnCallout(state, 'overCallout', '#f87171');
        state.events.push({ type: 'aww' });
      } else if (ev === 'wide') {
        state.streak = 0;
        spawnCallout(state, 'wideCallout', '#f87171');
        state.events.push({ type: 'aww' });
      } else if (ev === 'short') {
        state.streak = 0;
        spawnCallout(state, 'shortCallout', '#f87171');
        state.events.push({ type: 'aww' });
      }
    }

    if (!b.active || b.flightAge > 2.2) {
      state.phase = 'settle';
      state.settleTimer = 0.9;
    }
    return;
  }

  if (state.phase === 'settle') {
    state.settleTimer -= cdt;
    if (state.settleTimer <= 0) {
      resolveAfterShot(state);
    }
  }
}
