import { LEVEL_COUNT, getLevelConfig } from './levels.js';

export const WORLD_W = 1000;
export const WORLD_H = 560;
export const GROUND_Y = 468;
export const PLAYER_X = 165;
export const SWEET_SPOT_X = 280;
export const MISS_X = 108;
export const MACHINE_X = 875;
export const BARREL_Y = 338;
export const GRAVITY = 880;

export const MAX_HEARTS = 3;
export const TELEGRAPH_SEC = 0.36;
export const SWING_DURATION = 0.32;
export const SWING_ACT0 = 0.05;
export const SWING_ACT1 = 0.21;
export const SWING_BUFFER_SEC = 0.11;

export const PERFECT_R = 24;
export const GOOD_R = 54;
export const OK_R = 76;
export const POWER_RADIUS_MULT = 1.35;
export const POWER_CHARGE_MAX = 100;
export const POWER_DURATION = 7.0;
export const HIT_STOP_SEC = 0.055;

export const PITCH_TYPES = {
  FAST: 'fast',
  CURVE: 'curve',
  CHANGEUP: 'changeup',
  FIRE: 'fire',
  GOLD: 'gold',
};

export function makeRng(seed) {
  if (typeof seed !== 'number' || !Number.isFinite(seed)) {
    return () => Math.random();
  }
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function choosePitchType(cfg, rng) {
  const r = rng();
  let acc = 0;
  acc += cfg.goldChance;
  if (r < acc) return PITCH_TYPES.GOLD;
  acc += cfg.fireChance;
  if (r < acc) return PITCH_TYPES.FIRE;
  acc += cfg.changeupChance;
  if (r < acc) return PITCH_TYPES.CHANGEUP;
  acc += cfg.curveChance;
  if (r < acc) return PITCH_TYPES.CURVE;
  return PITCH_TYPES.FAST;
}

export function createWorld({ mode = 'campaign', level = 1, seed = null } = {}) {
  const safeMode = mode === 'derby' ? 'derby' : 'campaign';
  const cfg = safeMode === 'derby'
    ? getLevelConfig(7)
    : getLevelConfig(level);
  const rng = makeRng(seed);

  return {
    mode: safeMode,
    level: cfg.n,
    cfg,
    phase: 'play', // 'play' | 'paused' | 'complete' | 'failed' | 'champion' | 'derbyOver'
    elapsed: 0,
    hearts: MAX_HEARTS,
    maxHearts: MAX_HEARTS,
    score: 0,
    hits: 0,
    perfects: 0,
    homeRuns: 0,
    misses: 0,
    combo: 0,
    maxCombo: 0,
    longestDist: 0,
    finalStars: 0,
    justUnlocked: false,
    powerCharge: 0,
    powerActive: false,
    powerTimer: 0,
    balls: [],
    spawnTimer: 0.72,
    telegraphTimer: 0,
    nextPitchType: PITCH_TYPES.FAST,
    swingTimer: SWING_DURATION,
    swingActive: false,
    swingResolved: false,
    swingBuffer: 0,
    hitStop: 0,
    flash: 0,
    shake: 0,
    shakeX: 0,
    shakeY: 0,
    playerBob: 0,
    playerHop: 0,
    playerSlump: 0,
    crowdCheer: 0,
    machineRecoil: 0,
    machinePuff: 0,
    completeDelay: 0,
    particles: [],
    rings: [],
    popups: [],
    events: [],
    rng,
  };
}

export function drainEvents(world) {
  if (!world.events.length) return [];
  const out = world.events;
  world.events = [];
  return out;
}

function pushEvent(world, type, data = {}) {
  world.events.push({ type, ...data });
}

export function spawnParticles(world, x, y, colors, count = 16, speed = 260, size = 5) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const sp = speed * (0.3 + world.rng() * 0.85);
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - speed * 0.3,
      color: colors[Math.floor(world.rng() * colors.length)],
      size: size * (0.65 + world.rng() * 0.75),
      life: 0.48 + world.rng() * 0.36,
      maxLife: 0.84,
    });
  }
}

export function addRing(world, x, y, color, maxR = 135, lineWidth = 7, dur = 0.42) {
  world.rings.push({ x, y, r: 14, maxR, color, lineWidth, life: dur, maxLife: dur });
}

export function addPopup(world, x, y, text, color = '#fff', scale = 1) {
  world.popups.push({ x, y, vy: -76, text, color, scale, life: 1.05, maxLife: 1.05 });
}

export function spawnPitch(world, forcedType = null) {
  const cfg = world.cfg;
  const type = forcedType || choosePitchType(cfg, world.rng);
  let speed = cfg.speedMin + world.rng() * (cfg.speedMax - cfg.speedMin);
  let arc = cfg.arcMin + world.rng() * (cfg.arcMax - cfg.arcMin);
  let gravityScale = 1.0;
  let curveAmp = 0;
  let r = 13;

  if (type === PITCH_TYPES.CURVE) {
    speed *= 0.94;
    arc *= 1.06;
    curveAmp = (world.rng() < 0.5 ? 1 : -1) * 195;
  } else if (type === PITCH_TYPES.CHANGEUP) {
    speed *= 0.68;
    arc *= 0.82;
    gravityScale = 0.62;
  } else if (type === PITCH_TYPES.FIRE) {
    speed *= 1.18;
    arc *= 0.92;
    gravityScale = 0.88;
    r = 14;
  } else if (type === PITCH_TYPES.GOLD) {
    speed *= 0.88;
    arc *= 1.0;
    gravityScale = 0.86;
    r = 15;
  }

  const ball = {
    type,
    x: MACHINE_X,
    y: BARREL_Y,
    vx: -speed,
    vy: -arc,
    gravityScale,
    curveAmp,
    curveFreq: 8.5,
    age: 0,
    r,
    hit: false,
    resolved: false,
    launched: false,
    trail: [],
    spin: 0,
  };

  world.balls.push(ball);
  world.machineRecoil = 1.0;
  world.machinePuff = 0.4;
  pushEvent(world, 'launch', { pitchType: type });
  return ball;
}

export function computeHitPhysics(ball, offset, powerActive = false, rng = Math.random) {
  const multR = powerActive ? POWER_RADIUS_MULT : 1.0;
  const absOff = Math.abs(offset);
  const perfR = PERFECT_R * multR;
  const goodR = GOOD_R * multR;

  let quality = 'ok';
  if (absOff <= perfR) quality = 'perfect';
  else if (absOff <= goodR) quality = 'good';

  // Power active promotes GOOD hits into Home Runs!
  const isHomeRun = quality === 'perfect' || (powerActive && quality === 'good');
  const isSupernova = ball.type === PITCH_TYPES.FIRE && quality === 'perfect';
  const isGold = ball.type === PITCH_TYPES.GOLD;

  const qualityRatio = Math.max(0, 1 - absOff / (OK_R * multR));
  let vx;
  let vy;
  let distanceM;
  let basePts;

  if (isSupernova) {
    vx = 920;
    vy = -590;
    distanceM = Math.round(165 + rng() * 30);
    basePts = 120;
  } else if (isHomeRun) {
    vx = 720 + qualityRatio * 140;
    vy = -500 - qualityRatio * 90;
    distanceM = Math.round(115 + qualityRatio * 52 + rng() * 8);
    basePts = 80;
  } else if (quality === 'good') {
    vx = 520 + qualityRatio * 140;
    vy = -340 - qualityRatio * 70;
    distanceM = Math.round(62 + qualityRatio * 42);
    basePts = 35;
  } else {
    vx = 360 + qualityRatio * 120;
    vy = -240 - qualityRatio * 60;
    distanceM = Math.round(28 + qualityRatio * 28);
    basePts = 15;
  }

  let mult = 1;
  if (isGold) mult *= 3;
  if (isSupernova) mult *= 2;
  if (powerActive) mult *= 2;

  return {
    quality,
    vx,
    vy,
    distanceM,
    points: basePts * mult,
    isHomeRun,
    isSupernova,
    isGold,
  };
}

export function triggerSwing(world) {
  if (world.phase !== 'play') return false;
  if (world.swingTimer < SWING_DURATION) {
    world.swingBuffer = SWING_BUFFER_SEC;
    return false;
  }
  world.swingTimer = 0;
  world.swingActive = true;
  world.swingResolved = false;
  world.swingBuffer = 0;
  pushEvent(world, 'whoosh');
  return true;
}

function getDerbyConfig(world) {
  const wave = Math.min(LEVEL_COUNT, 4 + Math.floor(world.hits / 5));
  const cfg = getLevelConfig(wave);
  world.cfg = cfg;
  return cfg;
}

function completeCampaign(world) {
  const perfectRatio = world.hits > 0 ? world.perfects / world.hits : 0;
  let stars = 1;
  if (world.misses === 0 && perfectRatio >= 0.45) stars = 3;
  else if (world.misses <= 1 || perfectRatio >= 0.3) stars = 2;

  world.finalStars = stars;
  if (world.level === LEVEL_COUNT) {
    world.phase = 'champion';
    pushEvent(world, 'champion', { stars });
  } else {
    world.phase = 'complete';
    pushEvent(world, 'complete', { level: world.level, stars });
  }
}

function applyContact(world, ball) {
  const offset = ball.x - SWEET_SPOT_X;
  const res = computeHitPhysics(ball, offset, world.powerActive, world.rng);

  ball.hit = true;
  ball.launched = true;
  ball.vx = res.vx;
  ball.vy = res.vy;

  world.hits += 1;
  world.combo += 1;
  if (world.combo > world.maxCombo) world.maxCombo = world.combo;
  world.score += res.points;

  if (res.distanceM > world.longestDist) world.longestDist = res.distanceM;
  if (res.quality === 'perfect') world.perfects += 1;
  if (res.isHomeRun) {
    world.homeRuns += 1;
    world.crowdCheer = 1.6;
    world.hitStop = HIT_STOP_SEC;
    world.shake = Math.max(world.shake, res.isSupernova ? 15 : 10);
    world.flash = res.isSupernova ? 0.32 : 0.2;
    addRing(world, ball.x, ball.y, res.isSupernova ? '#fb923c' : '#fde047', res.isSupernova ? 210 : 150, 9, 0.46);
    spawnParticles(
      world,
      ball.x,
      ball.y,
      res.isSupernova ? ['#fde047', '#fb923c', '#ef4444', '#ffffff'] : ['#fde047', '#fb7185', '#38bdf8', '#ffffff'],
      res.isSupernova ? 30 : 22,
      360,
      6,
    );
  } else {
    world.shake = Math.max(world.shake, 4.5);
    spawnParticles(world, ball.x, ball.y, ['#fef08a', '#bae6fd', '#ffffff'], 12, 230, 4.5);
  }

  // Golden ball heals 1 lost heart!
  if (res.isGold) {
    if (world.hearts < world.maxHearts) {
      world.hearts += 1;
      addPopup(world, PLAYER_X, GROUND_Y - 120, '+1 HEART!', '#86efac', 1.12);
    }
    pushEvent(world, 'gold', { points: res.points, distanceM: res.distanceM });
  } else if (res.isSupernova) {
    pushEvent(world, 'supernova', { points: res.points, distanceM: res.distanceM });
  } else if (res.isHomeRun) {
    pushEvent(world, 'homerun', { points: res.points, distanceM: res.distanceM });
  } else {
    pushEvent(world, 'crack', { quality: res.quality, points: res.points, distanceM: res.distanceM });
  }

  // Popup text
  if (res.isSupernova) {
    addPopup(world, ball.x, ball.y - 34, `SUPERNOVA! ${res.distanceM}m`, '#fb923c', 1.38);
  } else if (res.isGold) {
    addPopup(world, ball.x, ball.y - 34, `GOLD ×3! ${res.distanceM}m`, '#fde047', 1.3);
  } else if (res.isHomeRun) {
    addPopup(world, ball.x, ball.y - 30, `HOME RUN! ${res.distanceM}m`, '#fde047', 1.24);
  } else if (res.quality === 'good') {
    addPopup(world, ball.x, ball.y - 26, `SMASH! ${res.distanceM}m`, '#86efac', 1.05);
  } else {
    addPopup(world, ball.x, ball.y - 22, `+${res.points} (${res.distanceM}m)`, '#e2e8f0', 0.94);
  }

  world.playerHop = res.isHomeRun ? 22 : 12;

  // Slugger Power charging
  if (!world.powerActive) {
    const gain = res.isSupernova ? 42 : res.isHomeRun ? 28 : res.quality === 'good' ? 14 : 8;
    world.powerCharge = Math.min(POWER_CHARGE_MAX, world.powerCharge + gain);
    if (world.powerCharge >= POWER_CHARGE_MAX) {
      world.powerActive = true;
      world.powerTimer = POWER_DURATION;
      world.powerCharge = 0;
      addRing(world, PLAYER_X, GROUND_Y - 46, '#fde047', 180, 10, 0.55);
      addPopup(world, PLAYER_X + 75, GROUND_Y - 145, 'SLUGGER ×2!', '#fde047', 1.32);
      pushEvent(world, 'powerUp');
    }
  } else {
    world.powerTimer = Math.min(POWER_DURATION, world.powerTimer + 0.35);
  }

  if (world.mode === 'derby') {
    getDerbyConfig(world);
  } else if (world.hits >= world.cfg.target && world.completeDelay <= 0) {
    world.completeDelay = 0.52;
  }
}

function applyMiss(world, ball) {
  ball.resolved = true;
  world.misses += 1;
  world.hearts = Math.max(0, world.hearts - 1);
  world.combo = 0;
  world.playerSlump = 0.45;
  world.shake = Math.max(world.shake, 8);
  spawnParticles(world, MISS_X, GROUND_Y - 10, ['#f87171', '#d6b27e', '#ffffff'], 10, 160, 4);
  addPopup(world, PLAYER_X + 20, GROUND_Y - 104, 'MISS! -♥', '#fca5a5', 1.18);
  pushEvent(world, 'miss');

  if (world.hearts <= 0) {
    world.phase = world.mode === 'derby' ? 'derbyOver' : 'failed';
    pushEvent(world, world.phase, { score: world.score, longestDist: world.longestDist });
  }
}

export function stepWorld(world, rawDt) {
  const dt = Math.min(0.05, Math.max(0, rawDt));

  // Animate juice layers
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    if (p.life <= 0) { world.particles.splice(i, 1); continue; }
    p.vy += 460 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  for (let i = world.rings.length - 1; i >= 0; i--) {
    const r = world.rings[i];
    r.life -= dt;
    if (r.life <= 0) { world.rings.splice(i, 1); continue; }
    const p = 1 - r.life / r.maxLife;
    r.r = 14 + (r.maxR - 14) * (1 - Math.pow(1 - p, 2.4));
  }
  for (let i = world.popups.length - 1; i >= 0; i--) {
    const pop = world.popups[i];
    pop.life -= dt;
    if (pop.life <= 0) { world.popups.splice(i, 1); continue; }
    pop.y += pop.vy * dt;
    pop.vy *= 0.94;
  }

  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.15);
  if (world.crowdCheer > 0) world.crowdCheer = Math.max(0, world.crowdCheer - dt);
  if (world.shake > 0) {
    world.shake = Math.max(0, world.shake - dt * 42);
    world.shakeX = (world.rng() * 2 - 1) * world.shake;
    world.shakeY = (world.rng() * 2 - 1) * world.shake;
  } else {
    world.shakeX = 0;
    world.shakeY = 0;
  }

  if (world.phase !== 'play') return;

  if (world.hitStop > 0) {
    world.hitStop = Math.max(0, world.hitStop - dt);
    return;
  }

  world.elapsed += dt;
  world.playerBob += dt * 4.2;
  if (world.playerHop > 0) world.playerHop = Math.max(0, world.playerHop - dt * 62);
  if (world.playerSlump > 0) world.playerSlump = Math.max(0, world.playerSlump - dt);
  if (world.machineRecoil > 0) world.machineRecoil = Math.max(0, world.machineRecoil - dt * 5.2);
  if (world.machinePuff > 0) world.machinePuff = Math.max(0, world.machinePuff - dt);

  if (world.completeDelay > 0) {
    world.completeDelay -= dt;
    if (world.completeDelay <= 0) {
      completeCampaign(world);
      return;
    }
  }

  // Slugger Power countdown
  if (world.powerActive) {
    world.powerTimer -= dt;
    if (world.powerTimer <= 0) {
      world.powerActive = false;
      world.powerTimer = 0;
    }
  }

  // Swing timer & input buffer
  if (world.swingBuffer > 0) world.swingBuffer = Math.max(0, world.swingBuffer - dt);
  if (world.swingTimer < SWING_DURATION) {
    world.swingTimer += dt;
    if (world.swingTimer >= SWING_DURATION) {
      world.swingActive = false;
      if (world.swingBuffer > 0) {
        triggerSwing(world);
      }
    }
  }

  const inHitWindow = world.swingActive && world.swingTimer >= SWING_ACT0 && world.swingTimer <= SWING_ACT1;

  // Pitch telegraph & spawning (pause spawning once target reached)
  if (world.completeDelay <= 0) {
    const activeIncoming = world.balls.filter((b) => !b.resolved && !b.hit).length;
    if (world.telegraphTimer > 0) {
      world.telegraphTimer -= dt;
      if (world.telegraphTimer <= 0) {
        spawnPitch(world, world.nextPitchType);
        const cfg = world.cfg;
        world.spawnTimer = cfg.minGapSec + world.rng() * (cfg.maxGapSec - cfg.minGapSec);
      }
    } else {
      world.spawnTimer -= dt;
      if (world.spawnTimer <= 0 && activeIncoming < world.cfg.maxConcurrent) {
        world.nextPitchType = choosePitchType(world.cfg, world.rng);
        world.telegraphTimer = TELEGRAPH_SEC;
        pushEvent(world, 'charge', { pitchType: world.nextPitchType });
      }
    }
  }

  // Ball physics
  const hitRadius = OK_R * (world.powerActive ? POWER_RADIUS_MULT : 1.0);
  for (const b of world.balls) {
    if (b.resolved) continue;
    b.age += dt;
    b.spin += dt * (b.type === PITCH_TYPES.CURVE ? 18 : 10);

    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 12) b.trail.shift();

    if (b.launched) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += GRAVITY * 0.56 * dt;
      if (b.x > WORLD_W + 140 || b.y < -140 || b.y > WORLD_H + 80) {
        b.resolved = true;
      }
      continue;
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += GRAVITY * b.gravityScale * dt;
    if (b.curveAmp !== 0) {
      b.vy += Math.sin(b.age * b.curveFreq) * b.curveAmp * dt * 2.1;
    }

    if (b.y > GROUND_Y - b.r * 0.5) {
      b.y = GROUND_Y - b.r * 0.5;
      b.vy = -Math.abs(b.vy) * 0.42;
    }

    if (inHitWindow && !world.swingResolved && !b.hit) {
      if (Math.abs(b.x - SWEET_SPOT_X) <= hitRadius) {
        world.swingResolved = true;
        applyContact(world, b);
      }
    }

    if (!b.hit && b.x <= MISS_X) {
      applyMiss(world, b);
      if (world.phase !== 'play') break;
    }
  }

  world.balls = world.balls.filter((b) => !b.resolved);
}

export function seedDemoScene(world) {
  world.score = 480;
  world.hits = 7;
  world.perfects = 4;
  world.homeRuns = 4;
  world.combo = 5;
  world.maxCombo = 5;
  world.longestDist = 158;
  world.powerCharge = 78;
  world.crowdCheer = 1.4;
  world.swingTimer = 0.14;
  world.swingActive = true;
  world.telegraphTimer = 0.25;
  world.nextPitchType = PITCH_TYPES.GOLD;

  // One soaring fireball home run in sky
  world.balls.push({
    type: PITCH_TYPES.FIRE,
    x: 610,
    y: 155,
    vx: 760,
    vy: -420,
    gravityScale: 0.6,
    curveAmp: 0,
    curveFreq: 8,
    age: 0.5,
    r: 14,
    hit: true,
    resolved: false,
    launched: true,
    spin: 3,
    trail: [
      { x: 300, y: 315 }, { x: 350, y: 270 }, { x: 410, y: 228 },
      { x: 470, y: 196 }, { x: 530, y: 172 }, { x: 580, y: 160 },
    ],
  });

  // Incoming curveball approaching sweet spot
  world.balls.push({
    type: PITCH_TYPES.CURVE,
    x: 430,
    y: 342,
    vx: -430,
    vy: -80,
    gravityScale: 1,
    curveAmp: 180,
    curveFreq: 8.5,
    age: 0.4,
    r: 13,
    hit: false,
    resolved: false,
    launched: false,
    spin: 2,
    trail: [
      { x: 590, y: 310 }, { x: 545, y: 326 }, { x: 495, y: 342 }, { x: 455, y: 345 },
    ],
  });

  addRing(world, SWEET_SPOT_X, 345, '#fde047', 120, 7, 0.42);
  world.rings[0].r = 68;
  addPopup(world, 600, 122, 'HOME RUN! 158m', '#fde047', 1.24);
}
