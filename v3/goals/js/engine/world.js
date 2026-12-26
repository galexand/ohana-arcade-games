import { getCupConfig, getEndlessConfig, getHero, getLevelConfig, LEVEL_COUNT } from '../data/levels.js';
import {
  BALL_R,
  GOAL_H,
  GOAL_HALF_W,
  GOAL_Z,
  KEEPER_Z,
  WALL_Z,
  computeLaunchVelocity,
  stepBallPhysics,
} from './ballistics.js';

function makeBall(kickX = 0) {
  return {
    x: kickX,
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
    bouncedTurf: false,
    flightAge: 0,
    wallJumpH: 0,
    superKind: null,
    rainbowDip: false,
    knuckle: false,
    pierceFingertip: false,
    trail: [],
  };
}

function makeTargetRing(cfg, hero) {
  if (!cfg.hasTargetRing) return null;
  const side = Math.random() < 0.5 ? -1 : 1;
  return {
    x: side * (GOAL_HALF_W - 0.85),
    y: GOAL_H - 0.62,
    r: 0.58 * (hero?.ringMult || 1),
    hit: false,
  };
}

export function createKeeperMind() {
  return {
    // 3x2 grid: 0..2 low (L,C,R), 3..5 high (L,C,R)
    zones: [0, 0, 0, 0, 0, 0],
    total: 0,
    biasX: 0,
    favZone: -1,
  };
}

export function recordKeeperMemory(mind, x, y) {
  if (!mind) return;
  const col = x < -0.95 ? 0 : (x > 0.95 ? 2 : 1);
  const row = y >= 1.25 ? 1 : 0;
  const idx = row * 3 + col;
  // Decay slightly so recent patterns stand out
  for (let i = 0; i < 6; i++) mind.zones[i] *= 0.82;
  mind.zones[idx] += 1;
  mind.total += 1;
  let best = 0;
  for (let i = 1; i < 6; i++) if (mind.zones[i] > mind.zones[best]) best = i;
  mind.favZone = mind.zones[best] >= 1.8 ? best : -1;
  const leftWeight = mind.zones[0] + mind.zones[3];
  const rightWeight = mind.zones[2] + mind.zones[5];
  const diff = rightWeight - leftWeight;
  mind.biasX = Math.max(-0.68, Math.min(0.68, diff * 0.24));
}

/**
 * Official FIFA 5-kick regulation + Sudden Death shootout verdict:
 * returns 'pending' | 'winA' | 'winB' | 'suddenDeath'.
 */
export function shootoutVerdict(goalsA, takenA, goalsB, takenB, regRounds = 5) {
  if (takenA <= regRounds && takenB <= regRounds) {
    const remA = regRounds - takenA;
    const remB = regRounds - takenB;
    if (goalsA > goalsB + remB) return 'winA';
    if (goalsB > goalsA + remA) return 'winB';
    if (takenA === regRounds && takenB === regRounds) {
      return 'suddenDeath';
    }
    return 'pending';
  }
  // Sudden death: resolve only after equal kicks taken!
  if (takenA === takenB && takenA > regRounds) {
    if (goalsA > goalsB) return 'winA';
    if (goalsB > goalsA) return 'winB';
    return 'suddenDeath';
  }
  return 'pending';
}

export function createSession(options = {}) {
  const validModes = ['campaign', 'endless', 'cup', '2p'];
  const mode = validModes.includes(options.mode) ? options.mode : 'campaign';
  const hero = getHero(options.heroId || 'stitch');
  const p2Hero = getHero(options.p2HeroId || 'lilo');
  const levelNum = Math.max(1, Math.min(LEVEL_COUNT, options.levelNum || 1));
  const cupRound = Math.max(0, Math.min(2, options.cupRound || 0));

  const cfg = mode === 'cup'
    ? getCupConfig(cupRound)
    : mode === 'endless'
      ? getEndlessConfig(0)
      : mode === '2p'
        ? { ...getLevelConfig(4), wallCount: 0, wallHalfW: 0, windX: 0, hasTargetRing: false, theme: 1, kickX: 0 }
        : getLevelConfig(levelNum);

  const kickX = cfg.kickX || 0;

  return {
    mode,
    heroId: hero.id,
    hero,
    p2HeroId: p2Hero.id,
    p2Hero,
    levelNum,
    cupRound,
    cfg,
    phase: options.phase || 'title',
    // 'shoot' (player shoots) vs 'keep' (human goalkeeper defends vs AI or other human!)
    turnRole: 'shoot',
    shooterPlayer: 0, // 0 = P1, 1 = P2 (in 2P duel)
    hideAimArc: mode === '2p',
    time: 0,
    shotsLeft: mode === 'endless' ? 3 : cfg.shots,
    goalsScored: 0,
    lives: 3,
    score: options.carryScore || 0,
    streak: 0,
    superCharge: options.superCharge || 0,
    superArmed: false,
    lastShotKmh: 0,
    fastestKmh: 0,
    kickX,
    aimX: 0,
    power: 0.58,
    curveAmt: 0,
    curveSign: 1,
    ball: makeBall(kickX),
    keeperHomeX: 0,
    keeperX: 0,
    keeperY: 0.95,
    keeperDiveTarget: 0,
    keeperDiveTargetY: 0.95,
    keeperDiveDir: 0,
    keeperDiving: false,
    keeperReactTimer: 0,
    keeperMind: createKeeperMind(),
    humanKeeperQueued: false,
    aiRunupT: 0,
    aiPlannedShot: null,
    strikerKickT: 0,
    wallWillJump: Boolean(cfg.wallCount > 0 && (cfg.wallJumpChance || 0) > 0),
    wallJumpDelay: 0,
    wallJumpT: 0,
    netRipple: 0,
    netImpactX: 0,
    netImpactY: 1.2,
    targetRing: makeTargetRing(cfg, hero),
    // Shootout scoreboard for Cup & 2P Duel
    shootout: {
      goalsA: 0,
      takenA: 0,
      goalsB: 0,
      takenB: 0,
      historyA: [], // true / false per kick
      historyB: [],
      suddenDeath: false,
    },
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

export function toggleSuperShot(state) {
  if (state.phase !== 'aim' || state.turnRole !== 'shoot') return false;
  if (state.superCharge < 100) return false;
  state.superArmed = !state.superArmed;
  return state.superArmed;
}

export function commandKeeperDive(state, normX, normY = 0.45) {
  if (state.mode !== '2p' && state.turnRole !== 'keep') return false;
  if (!['aim', 'aiRunup', 'flight'].includes(state.phase)) return false;
  const clampedX = Math.max(-1, Math.min(1, normX));
  const clampedY = Math.max(0, Math.min(1, normY));
  state.keeperDiveTarget = clampedX * 3.05;
  state.keeperDiveTargetY = 0.45 + clampedY * 1.65;
  const dir = state.keeperDiveTarget - state.keeperX;
  state.keeperDiveDir = Math.abs(dir) > 0.08 ? Math.sign(dir) : Math.sign(clampedX || 1);
  state.humanKeeperQueued = true;
  if (state.phase === 'flight') {
    state.keeperDiving = true;
    state.keeperReactTimer = 0;
  }
  return true;
}

export function planAiShot(state, rng = Math.random) {
  const skill = state.cfg.aiSkill ?? 0.72;
  const side = rng() < 0.5 ? -1 : 1;
  const aimX = side * (0.45 + rng() * (0.42 * skill));
  const power = 0.44 + rng() * 0.44;
  const curveAmt = rng() < 0.45 ? 0.35 + rng() * 0.55 : 0;
  const curveSign = -side;
  return { aimX, power, curveAmt, curveSign, feintDir: rng() < 0.3 ? -side : side };
}

export function takeShot(state, aimX, power, curveAmt = 0, curveSign = 1, rng = Math.random) {
  if (state.phase !== 'aim' && state.phase !== 'aiRunup') return false;
  if (state.mode === 'campaign' && state.shotsLeft <= 0) return false;

  const isAiKick = state.turnRole === 'keep';
  const activeHero = state.mode === '2p' && state.shooterPlayer === 1 ? state.p2Hero : state.hero;
  const useSuper = !isAiKick && state.superArmed && state.superCharge >= 100;
  const superKind = useSuper ? activeHero.superKind : null;
  if (useSuper) {
    state.superCharge = 0;
    state.superArmed = false;
  }

  const lv = computeLaunchVelocity(aimX, power, curveAmt, curveSign, {
    kickX: state.kickX || 0,
    speedMult: isAiKick ? 1.0 : activeHero.speedMult,
    spinMult: isAiKick ? 1.0 : activeHero.spinMult,
    superKind,
  });

  const b = state.ball;
  b.x = state.kickX || 0;
  b.y = BALL_R;
  b.z = 0;
  b.vx = lv.vx; b.vy = lv.vy; b.vz = lv.vz; b.omega = lv.omega;
  b.rot = 0; b.active = true; b.scored = false; b.rebounded = false;
  b.hitPost = false; b.bouncedTurf = false; b.flightAge = 0; b.wallJumpH = 0;
  b.superKind = superKind;
  b.rainbowDip = superKind === 'rainbow_dip';
  b.knuckle = superKind === 'knuckle_mirage';
  b.pierceFingertip = superKind === 'meteor_cannon';
  b.trail = [];

  state.lastShotKmh = lv.kmh;
  if (!isAiKick && lv.kmh > state.fastestKmh) state.fastestKmh = lv.kmh;
  state.strikerKickT = 0.38;

  if (state.mode === 'campaign') state.shotsLeft -= 1;

  const humanIsKeeper = state.mode === '2p' || state.turnRole === 'keep';
  if (humanIsKeeper) {
    if (state.humanKeeperQueued) {
      state.keeperReactTimer = 0.02;
      state.keeperDiving = true;
    } else {
      state.keeperDiving = false;
      state.keeperDiveTarget = state.keeperX;
      state.keeperDiveTargetY = 0.95;
    }
  } else {
    // 2D Adaptive AI Keeper dive prediction (closes unblockable center top-shelf exploit!)
    const t = lv.flightT;
    const predX = b.x + b.vx * t + 0.5 * (b.omega * b.vz * 0.42 + state.cfg.windX * 0.45) * t * t;
    const predY = Math.max(0.35, BALL_R + b.vy * t - 0.5 * 9.81 * t * t);
    const errX = (rng() * 2 - 1) * state.cfg.keeperError;
    const errY = (rng() * 2 - 1) * (state.cfg.keeperError * 0.45);
    state.keeperDiveTarget = Math.max(-state.cfg.keeperReach, Math.min(state.cfg.keeperReach, predX + errX));
    state.keeperDiveTargetY = Math.max(0.55, Math.min(2.18, predY + errY));

    // Wrong-foot penalty if keeper was leaning/patrolling opposite the shot!
    const deltaX = state.keeperDiveTarget - state.keeperX;
    state.keeperDiveDir = Math.abs(deltaX) > 0.08 ? Math.sign(deltaX) : Math.sign(state.keeperDiveTarget || 1);
    const wrongFoot = state.keeperHomeX !== 0 && Math.sign(deltaX) !== 0 && Math.sign(deltaX) !== Math.sign(state.keeperHomeX);
    state.keeperReactTimer = 0.13 + (activeHero.keeperDelay || 0) + (wrongFoot ? 0.08 : -0.02 * Math.abs(state.keeperHomeX));
    state.keeperDiving = false;
  }

  // Synced wall jump timing: peaks right at WALL_Z (~0.31s) instead of expiring at 0.25s!
  if (state.wallWillJump && state.cfg.wallCount > 0) {
    state.wallJumpDelay = 0.05;
    state.wallJumpT = 0.56;
  } else {
    state.wallJumpDelay = 0;
    state.wallJumpT = 0;
  }

  state.lastShotOutcome = null;
  state.phase = 'flight';
  spawnBurst(state, b.x, 0.12, 0.1, useSuper ? '#38bdf8' : '#fef08a', useSuper ? 16 : 7);
  state.events.push({ type: useSuper ? 'superKick' : 'kick', kmh: lv.kmh });
  return true;
}

function addSuperCharge(state, amt) {
  if (state.mode === '2p') return;
  state.superCharge = Math.min(100, (state.superCharge || 0) + amt);
}

function handleGoalScored(state, viaPost) {
  const isAiKick = state.turnRole === 'keep';
  if (!isAiKick) {
    state.goalsScored += 1;
    state.streak += 1;
    recordKeeperMemory(state.keeperMind, state.ball.x, state.ball.y);
  } else {
    state.streak = 0;
  }

  state.netRipple = 1.0;
  state.netImpactX = state.ball.x;
  state.netImpactY = state.ball.y;
  state.shakeT = 0.26;

  let hitRing = false;
  if (!isAiKick) {
    let pts = 100 + Math.min(3, state.streak - 1) * 40;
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
    addSuperCharge(state, hitRing ? 55 : 35);
  }

  spawnBurst(state, state.ball.x, state.ball.y, GOAL_Z, hitRing ? '#facc15' : '#4ade80', 22);
  if (hitRing) {
    spawnCallout(state, 'topBinsCallout', '#facc15');
    state.events.push({ type: 'topBins' });
  } else if (viaPost) {
    spawnCallout(state, 'postInCallout', '#38bdf8');
    state.events.push({ type: 'goal' });
  } else {
    spawnCallout(state, 'goalCallout', isAiKick ? '#fb7185' : '#4ade80');
    state.events.push({ type: isAiKick ? 'aww' : 'goal' });
  }
  if (!isAiKick && state.streak >= 2) {
    spawnCallout(state, 'streakCallout', '#fde047', { n: state.streak });
  }
}

function resolveShootoutTurn(state) {
  const sh = state.shootout;
  const scored = state.lastShotOutcome === 'goal' || state.lastShotOutcome === 'postIn';

  if (state.mode === 'cup') {
    if (state.turnRole === 'shoot') {
      sh.takenA += 1;
      if (scored) sh.goalsA += 1;
      sh.historyA.push(scored);
    } else {
      sh.takenB += 1;
      if (scored) sh.goalsB += 1;
      else {
        state.score += 140;
        addSuperCharge(state, 50);
      }
      sh.historyB.push(scored);
    }
  } else if (state.mode === '2p') {
    if (state.shooterPlayer === 0) {
      sh.takenA += 1;
      if (scored) sh.goalsA += 1;
      sh.historyA.push(scored);
    } else {
      sh.takenB += 1;
      if (scored) sh.goalsB += 1;
      sh.historyB.push(scored);
    }
  }

  const v = shootoutVerdict(sh.goalsA, sh.takenA, sh.goalsB, sh.takenB, 5);
  if (v === 'suddenDeath' && !sh.suddenDeath) {
    sh.suddenDeath = true;
    spawnCallout(state, 'suddenDeathCallout', '#facc15');
  }

  if (v === 'winA' || v === 'winB') {
    if (state.mode === '2p') {
      state.phase = 'duelOver';
      state.duelWinner = v === 'winA' ? 1 : 2;
      state.events.push({ type: 'duelOver', winner: state.duelWinner, goalsA: sh.goalsA, goalsB: sh.goalsB });
      return;
    }
    if (v === 'winA') {
      state.score += 300 + state.cupRound * 150;
      if (state.cupRound >= 2) {
        state.phase = 'cupChampion';
        state.events.push({ type: 'cupChampion', score: state.score, goalsA: sh.goalsA, goalsB: sh.goalsB });
      } else {
        state.phase = 'cupAdvance';
        state.events.push({ type: 'cupAdvance', cupRound: state.cupRound, score: state.score, goalsA: sh.goalsA, goalsB: sh.goalsB });
      }
    } else {
      state.phase = 'cupEliminated';
      state.events.push({ type: 'failed', cupEliminated: true, score: state.score, goalsA: sh.goalsA, goalsB: sh.goalsB });
    }
    return;
  }

  // Next alternating kick
  if (state.mode === 'cup') {
    state.turnRole = state.turnRole === 'shoot' ? 'keep' : 'shoot';
  } else if (state.mode === '2p') {
    state.shooterPlayer = state.shooterPlayer === 0 ? 1 : 0;
  }
  resetBallToSpot(state);
}

function resolveAfterShot(state) {
  if (state.mode === 'cup' || state.mode === '2p') {
    resolveShootoutTurn(state);
    return;
  }

  if (state.mode === 'endless') {
    const scored = state.lastShotOutcome === 'goal' || state.lastShotOutcome === 'postIn';
    if (state.turnRole === 'keep') {
      // Bonus Goalkeeper Save round every 5 goals: saving earns +1 Life (up to 4)!
      if (!scored) {
        state.lives = Math.min(4, state.lives + 1);
        state.score += 200;
        addSuperCharge(state, 50);
        spawnCallout(state, 'bonusSaveCallout', '#38bdf8');
      }
      state.turnRole = 'shoot';
      resetBallToSpot(state);
      return;
    }

    if (scored) {
      state.cfg = getEndlessConfig(state.goalsScored);
      state.kickX = state.cfg.kickX || 0;
      state.targetRing = makeTargetRing(state.cfg, state.hero);
      if (state.goalsScored > 0 && state.goalsScored % 5 === 0) {
        state.turnRole = 'keep';
      }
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
  state.kickX = state.cfg.kickX || 0;
  state.ball = makeBall(state.kickX);
  state.keeperDiving = false;
  state.humanKeeperQueued = false;
  state.keeperHomeX = state.turnRole === 'shoot' && state.mode !== '2p' ? (state.keeperMind?.biasX || 0) : 0;
  state.keeperX = state.keeperHomeX;
  state.keeperY = 0.95;
  state.keeperDiveTarget = state.keeperHomeX;
  state.keeperDiveTargetY = 0.95;
  state.keeperDiveDir = 0;
  state.curveAmt = 0;
  state.lastShotOutcome = null;
  state.wallWillJump = Boolean(state.cfg.wallCount > 0 && Math.random() < (state.cfg.wallJumpChance || 0));

  if (state.turnRole === 'keep' && state.mode !== '2p') {
    state.phase = 'aiRunup';
    state.aiRunupT = 0.85;
    state.aiPlannedShot = planAiShot(state);
  } else {
    state.phase = 'aim';
  }
}

export function stepWorld(state, dt = 1 / 60) {
  const cdt = Math.min(0.05, Math.max(0, dt));
  state.time += cdt;
  state.shakeT = Math.max(0, state.shakeT - cdt);
  state.netRipple = Math.max(0, state.netRipple - cdt * 1.35);
  if (state.strikerKickT > 0) state.strikerKickT = Math.max(0, state.strikerKickT - cdt);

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

  if (state.phase === 'aiRunup') {
    state.aiRunupT -= cdt;
    if (state.aiRunupT <= 0) {
      const p = state.aiPlannedShot || planAiShot(state);
      takeShot(state, p.aimX, p.power, p.curveAmt, p.curveSign);
    }
    return;
  }

  if (state.phase === 'aim' || state.phase === 'title') {
    if (state.mode !== '2p' && state.turnRole === 'shoot') {
      if (state.cfg.moveKeeper) {
        state.keeperX = state.keeperHomeX + Math.sin(state.time * state.cfg.keeperMoveSpeed) * state.cfg.keeperMoveAmp;
      } else {
        state.keeperX = state.keeperHomeX;
      }
      state.keeperY = 0.95;
    }
    return;
  }

  if (state.phase === 'flight') {
    const b = state.ball;
    b.flightAge += cdt;

    // Synced wall jump curve peaking around WALL_Z arrival (~0.31s)
    if (state.wallJumpDelay > 0) {
      state.wallJumpDelay = Math.max(0, state.wallJumpDelay - cdt);
      b.wallJumpH = 0;
    } else if (state.wallJumpT > 0) {
      state.wallJumpT = Math.max(0, state.wallJumpT - cdt);
      b.wallJumpH = Math.sin((1 - state.wallJumpT / 0.56) * Math.PI) * 0.48;
    } else {
      b.wallJumpH = 0;
    }

    if (state.keeperReactTimer > 0) {
      state.keeperReactTimer -= cdt;
      if (state.keeperReactTimer <= 0) state.keeperDiving = true;
    }
    if (state.keeperDiving) {
      const spd = state.mode === '2p' || state.turnRole === 'keep' ? 7.6 : state.cfg.keeperSpeed;
      const dx = state.keeperDiveTarget - state.keeperX;
      const stepX = spd * cdt;
      if (Math.abs(dx) <= stepX) state.keeperX = state.keeperDiveTarget;
      else state.keeperX += Math.sign(dx) * stepX;

      const dy = (state.keeperDiveTargetY ?? 0.95) - state.keeperY;
      const stepY = spd * 0.65 * cdt;
      if (Math.abs(dy) <= stepY) state.keeperY = state.keeperDiveTargetY ?? 0.95;
      else state.keeperY += Math.sign(dy) * stepY;
    }

    b.trail.push({ x: b.x, y: b.y, z: b.z });
    if (b.trail.length > 16) b.trail.shift();

    const keeperHero = state.turnRole === 'keep' ? state.hero : (state.mode === '2p' ? (state.shooterPlayer === 0 ? state.p2Hero : state.hero) : null);
    const ev = stepBallPhysics(b, {
      windX: state.cfg.windX,
      wallCount: state.cfg.wallCount,
      wallHalfW: state.cfg.wallHalfW,
      wallCenterX: state.cfg.wallCenterX || 0,
      wallHeight: state.cfg.wallHeight,
      keeperX: state.keeperX,
      keeperY: state.keeperY,
      keeperReachBonus: keeperHero?.reachBonus || 0,
    }, cdt);

    if (b.bouncedTurf) {
      b.bouncedTurf = false;
      spawnBurst(state, b.x, 0.1, b.z, '#4ade80', 5);
      state.events.push({ type: 'bounce' });
    }

    if (ev && !state.lastShotOutcome) {
      state.lastShotOutcome = ev;
      const isAiKick = state.turnRole === 'keep';
      if (ev === 'goal' || ev === 'postIn') {
        handleGoalScored(state, ev === 'postIn');
      } else if (ev === 'wall') {
        if (!isAiKick) state.streak = 0;
        spawnBurst(state, b.x, b.y, WALL_Z, '#fb923c', 12);
        spawnCallout(state, 'wallCallout', '#fb923c');
        state.events.push({ type: 'wallBlock' });
        state.shakeT = 0.18;
      } else if (ev === 'save') {
        if (!isAiKick) state.streak = 0;
        spawnBurst(state, state.keeperX, state.keeperY, KEEPER_Z, '#38bdf8', 14);
        spawnCallout(state, 'savedCallout', isAiKick ? '#4ade80' : '#fb7185');
        state.events.push({ type: isAiKick ? 'heroSave' : 'save' });
        state.shakeT = 0.18;
      } else if (ev === 'post') {
        if (!isAiKick) state.streak = 0;
        spawnBurst(state, b.x, b.y, GOAL_Z, '#fde047', 14);
        spawnCallout(state, 'postCallout', '#facc15');
        state.events.push({ type: 'post' });
        state.shakeT = 0.22;
      } else if (ev === 'over') {
        if (!isAiKick) state.streak = 0;
        spawnCallout(state, 'overCallout', '#f87171');
        state.events.push({ type: 'aww' });
      } else if (ev === 'wide') {
        if (!isAiKick) state.streak = 0;
        spawnCallout(state, 'wideCallout', '#f87171');
        state.events.push({ type: 'aww' });
      } else if (ev === 'short') {
        if (!isAiKick) state.streak = 0;
        spawnCallout(state, 'shortCallout', '#f87171');
        state.events.push({ type: 'aww' });
      }
    }

    if (!b.active || b.flightAge > 2.2) {
      state.phase = 'settle';
      state.settleTimer = 0.85;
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
