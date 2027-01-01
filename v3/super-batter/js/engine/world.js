import { clamp, frameDamp } from '../../../shared/engine.js';
import { LEVEL_COUNT, getBatter, getLevelConfig } from './levels.js';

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
export const BLITZ_DURATION = 60;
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
  SPLITTER: 'splitter',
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

function choosePitchType(cfg, rng, goldLuck = 0) {
  const r = rng();
  let acc = 0;
  acc += (cfg.goldChance || 0) + goldLuck * 0.5;
  if (r < acc) return PITCH_TYPES.GOLD;
  acc += (cfg.fireChance || 0) + goldLuck * 0.5;
  if (r < acc) return PITCH_TYPES.FIRE;
  acc += cfg.splitterChance || 0;
  if (r < acc) return PITCH_TYPES.SPLITTER;
  acc += cfg.changeupChance || 0;
  if (r < acc) return PITCH_TYPES.CHANGEUP;
  acc += cfg.curveChance || 0;
  if (r < acc) return PITCH_TYPES.CURVE;
  return PITCH_TYPES.FAST;
}

function createOutfieldTargets() {
  return [
    { id: 'ring-low', x: 590, baseY: 205, y: 205, r: 34, pts: 150, color: '#22d3ee', cooldown: 0, phase: 0 },
    { id: 'ring-high', x: 785, baseY: 142, y: 142, r: 30, pts: 220, color: '#facc15', cooldown: 0, phase: 2.1 },
  ];
}

export function createWorld({ mode = 'campaign', level = 1, batter = 'exp608', seed = null } = {}) {
  const safeMode = mode === 'derby' || mode === 'blitz' ? mode : 'campaign';
  const cfg = safeMode === 'derby'
    ? getLevelConfig(7)
    : safeMode === 'blitz'
      ? { ...getLevelConfig(9), minGapSec: 0.92, maxGapSec: 1.32, splitterChance: 0.14 }
      : getLevelConfig(level);
  const rng = makeRng(seed);
  const batterDef = getBatter(batter);
  const maxHearts = MAX_HEARTS + (batterDef.extraHearts || 0);
  const swingDur = Number((SWING_DURATION * (batterDef.swingDurMult || 1)).toFixed(3));

  return {
    mode: safeMode,
    level: cfg.n,
    cfg,
    batter: batterDef.id,
    batterDef,
    windMps: cfg.windMps || 0,
    blitzTimer: BLITZ_DURATION,
    phase: 'play', // 'play' | 'paused' | 'complete' | 'failed' | 'champion' | 'derbyOver' | 'blitzOver'
    elapsed: 0,
    hearts: maxHearts,
    maxHearts,
    score: 0,
    hits: 0,
    perfects: 0,
    homeRuns: 0,
    targetHits: 0,
    misses: 0,
    combo: 0,
    maxCombo: 0,
    longestDist: 0,
    finalStars: 0,
    justUnlocked: false,
    powerCharge: 0,
    powerActive: false,
    powerTimer: 0,
    chargingSwing: false,
    chargeHold: 0,
    swingChargeBoost: 0,
    balls: [],
    targets: createOutfieldTargets(),
    boardSparkT: 0,
    spawnTimer: 0.72,
    telegraphTimer: 0,
    nextPitchType: PITCH_TYPES.FAST,
    swingDuration: swingDur,
    swingTimer: swingDur,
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
  const luck = world.batterDef?.goldLuck || 0;
  const type = forcedType || choosePitchType(cfg, world.rng, luck);
  let speed = cfg.speedMin + world.rng() * (cfg.speedMax - cfg.speedMin);
  let arc = cfg.arcMin + world.rng() * (cfg.arcMax - cfg.arcMin);
  let gravityScale = 1.0;
  let curveAmp = 0;
  let splitDrop = 0;
  let r = 13;

  if (type === PITCH_TYPES.CURVE) {
    speed *= 0.94;
    arc *= 1.06;
    curveAmp = (world.rng() < 0.5 ? 1 : -1) * 195;
  } else if (type === PITCH_TYPES.CHANGEUP) {
    speed *= 0.68;
    arc *= 0.82;
    gravityScale = 0.62;
  } else if (type === PITCH_TYPES.SPLITTER) {
    speed *= 1.05;
    arc *= 0.96;
    gravityScale = 0.86;
    splitDrop = 1250;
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
    prevX: MACHINE_X,
    y: BARREL_Y,
    prevY: BARREL_Y,
    vx: -speed,
    vy: -arc,
    gravityScale,
    curveAmp,
    curveFreq: 8.5,
    splitDrop,
    age: 0,
    r,
    hit: false,
    resolved: false,
    launched: false,
    hitTargets: new Set(),
    smashedBoard: false,
    trail: [],
    spin: 0,
  };

  world.balls.push(ball);
  world.machineRecoil = 1.0;
  world.machinePuff = 0.4;
  pushEvent(world, 'launch', { pitchType: type });
  return ball;
}

export function computeHitPhysics(ball, offset, powerActive = false, rng = Math.random, opts = {}) {
  const sweetMult = opts.sweetMult || 1.0;
  const distMult = opts.distMult || 1.0;
  const chargeBoost = clamp(opts.chargeBoost || 0, 0, 1);
  const windMps = opts.windMps || 0;

  const multR = (powerActive ? POWER_RADIUS_MULT : 1.0) * sweetMult;
  const absOff = Math.abs(offset);
  const perfR = PERFECT_R * multR;
  const goodR = GOOD_R * multR;

  let quality = 'ok';
  if (absOff <= perfR) quality = 'perfect';
  else if (absOff <= goodR) quality = 'good';

  const isHomeRun = quality === 'perfect' || (powerActive && quality === 'good') || (chargeBoost >= 0.72 && quality === 'good');
  const isSupernova = ball.type === PITCH_TYPES.FIRE && quality === 'perfect';
  const isGold = ball.type === PITCH_TYPES.GOLD;
  const isSplitter = ball.type === PITCH_TYPES.SPLITTER;

  const qualityRatio = Math.max(0, 1 - absOff / (OK_R * multR));
  let vx;
  let vy;
  let distanceM;
  let basePts;

  if (isSupernova) {
    vx = 920;
    vy = -590;
    distanceM = 165 + rng() * 30;
    basePts = 120;
  } else if (isHomeRun) {
    vx = 720 + qualityRatio * 140;
    vy = -500 - qualityRatio * 90;
    distanceM = 115 + qualityRatio * 52 + rng() * 8;
    basePts = 80;
  } else if (quality === 'good') {
    vx = 520 + qualityRatio * 140;
    vy = -340 - qualityRatio * 70;
    distanceM = 62 + qualityRatio * 42;
    basePts = 35;
  } else {
    vx = 360 + qualityRatio * 120;
    vy = -240 - qualityRatio * 60;
    distanceM = 28 + qualityRatio * 28;
    basePts = 15;
  }

  const velMult = distMult * (1 + chargeBoost * 0.22);
  vx *= velMult;
  vy *= 1 + chargeBoost * 0.14;
  distanceM = Math.max(12, Math.round(distanceM * distMult + chargeBoost * 26 + windMps * 2.4));

  let mult = 1;
  if (isGold) mult *= 3;
  if (isSupernova) mult *= 2;
  if (powerActive) mult *= 2;

  let points = basePts * mult;
  if (isSplitter) points = Math.round(points * 1.5);
  if (chargeBoost > 0.15) points = Math.round(points * (1 + chargeBoost * 0.35));

  return {
    quality,
    vx,
    vy,
    distanceM,
    points,
    isHomeRun,
    isSupernova,
    isGold,
    isSplitter,
  };
}

export function startSwingCharge(world) {
  if (world.phase !== 'play') return false;
  if (!world.chargingSwing) {
    world.chargingSwing = true;
    world.chargeHold = 0;
    pushEvent(world, 'chargeHold');
  }
  return true;
}

export function releaseSwingCharge(world) {
  if (!world.chargingSwing) return false;
  const held = world.chargeHold;
  world.chargingSwing = false;
  world.chargeHold = 0;
  return triggerSwing(world, held);
}

export function triggerSwing(world, chargeBoost = 0) {
  if (world.phase !== 'play') return false;
  world.chargingSwing = false;
  world.chargeHold = 0;
  const dur = world.swingDuration || SWING_DURATION;
  if (world.swingTimer < dur) {
    world.swingBuffer = SWING_BUFFER_SEC;
    world.swingChargeBoost = Math.max(world.swingChargeBoost || 0, clamp(chargeBoost, 0, 1));
    return false;
  }
  world.swingTimer = 0;
  world.swingActive = true;
  world.swingResolved = false;
  world.swingBuffer = 0;
  world.swingChargeBoost = clamp(chargeBoost, 0, 1);
  pushEvent(world, 'whoosh', { chargeBoost: world.swingChargeBoost });
  return true;
}

function getDerbyConfig(world) {
  const wave = Math.min(LEVEL_COUNT, 4 + Math.floor(world.hits / 5));
  const cfg = getLevelConfig(wave);
  world.cfg = cfg;
  world.windMps = cfg.windMps || 0;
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

function sweptSweetOffset(prevX, curX) {
  if ((prevX >= SWEET_SPOT_X && curX <= SWEET_SPOT_X) || (prevX <= SWEET_SPOT_X && curX >= SWEET_SPOT_X)) {
    return 0;
  }
  return Math.abs(curX - SWEET_SPOT_X) < Math.abs(prevX - SWEET_SPOT_X)
    ? curX - SWEET_SPOT_X
    : prevX - SWEET_SPOT_X;
}

function applyContact(world, ball, offset) {
  const bd = world.batterDef || {};
  const res = computeHitPhysics(ball, offset, world.powerActive, world.rng, {
    sweetMult: bd.sweetMult || 1,
    distMult: bd.distMult || 1,
    chargeBoost: world.swingChargeBoost || 0,
    windMps: world.windMps || 0,
  });
  world.swingChargeBoost = 0;

  ball.hit = true;
  ball.launched = true;
  ball.vx = res.vx;
  ball.vy = res.vy;

  world.hits += 1;
  world.combo += 1;
  if (world.combo > world.maxCombo) world.maxCombo = world.combo;

  const comboBonusMult = world.combo >= 2 && bd.comboPtsBonus
    ? 1 + Math.min(0.8, (world.combo - 1) * bd.comboPtsBonus * 0.35)
    : 1;
  const totalPts = Math.round(res.points * comboBonusMult);
  world.score += totalPts;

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
    } else if (world.mode === 'blitz') {
      world.blitzTimer += 3;
      addPopup(world, PLAYER_X, GROUND_Y - 120, '+3s GOLD!', '#fde047', 1.12);
    }
    pushEvent(world, 'gold', { points: totalPts, distanceM: res.distanceM });
  } else if (res.isSupernova) {
    pushEvent(world, 'supernova', { points: totalPts, distanceM: res.distanceM });
  } else if (res.isHomeRun) {
    pushEvent(world, 'homerun', { points: totalPts, distanceM: res.distanceM });
  } else {
    pushEvent(world, 'crack', { quality: res.quality, points: totalPts, distanceM: res.distanceM });
  }

  if (res.isSupernova) {
    addPopup(world, ball.x, ball.y - 34, `SUPERNOVA! ${res.distanceM}m`, '#fb923c', 1.38);
  } else if (res.isGold) {
    addPopup(world, ball.x, ball.y - 34, `GOLD ×3! ${res.distanceM}m`, '#fde047', 1.3);
  } else if (res.isHomeRun) {
    addPopup(world, ball.x, ball.y - 30, `HOME RUN! ${res.distanceM}m`, '#fde047', 1.24);
  } else if (res.quality === 'good') {
    addPopup(world, ball.x, ball.y - 26, `SMASH! ${res.distanceM}m`, '#86efac', 1.05);
  } else {
    addPopup(world, ball.x, ball.y - 22, `+${totalPts} (${res.distanceM}m)`, '#e2e8f0', 0.94);
  }

  world.playerHop = res.isHomeRun ? 22 : 12;

  // Slugger Power charging
  const pDur = POWER_DURATION + (bd.powerDurBonus || 0);
  if (!world.powerActive) {
    const rawGain = res.isSupernova ? 42 : res.isHomeRun ? 28 : res.quality === 'good' ? 14 : 8;
    const gain = rawGain * (bd.chargeGainMult || 1);
    world.powerCharge = Math.min(POWER_CHARGE_MAX, world.powerCharge + gain);
    if (world.powerCharge >= POWER_CHARGE_MAX) {
      world.powerActive = true;
      world.powerTimer = pDur;
      world.powerCharge = 0;
      addRing(world, PLAYER_X, GROUND_Y - 46, '#fde047', 180, 10, 0.55);
      addPopup(world, PLAYER_X + 75, GROUND_Y - 145, 'SLUGGER ×2!', '#fde047', 1.32);
      pushEvent(world, 'powerUp');
    }
  } else {
    world.powerTimer = Math.min(pDur, world.powerTimer + 0.35);
  }

  if (world.mode === 'derby') {
    getDerbyConfig(world);
  } else if (world.mode === 'campaign' && world.hits >= world.cfg.target && world.completeDelay <= 0) {
    world.completeDelay = 0.52;
  }
}

function applyMiss(world, ball) {
  ball.resolved = true;
  world.misses += 1;
  world.combo = 0;
  world.playerSlump = 0.45;
  world.shake = Math.max(world.shake, 8);
  spawnParticles(world, MISS_X, GROUND_Y - 10, ['#f87171', '#d6b27e', '#ffffff'], 10, 160, 4);
  pushEvent(world, 'miss');

  if (world.mode === 'blitz') {
    world.blitzTimer = Math.max(0, world.blitzTimer - 2.5);
    addPopup(world, PLAYER_X + 20, GROUND_Y - 104, 'MISS! -2.5s', '#fca5a5', 1.15);
    if (world.blitzTimer <= 0) {
      world.phase = 'blitzOver';
      pushEvent(world, 'blitzOver', { score: world.score, longestDist: world.longestDist });
    }
    return;
  }

  world.hearts = Math.max(0, world.hearts - 1);
  addPopup(world, PLAYER_X + 20, GROUND_Y - 104, 'MISS! -♥', '#fca5a5', 1.18);

  if (world.hearts <= 0) {
    world.phase = world.mode === 'derby' ? 'derbyOver' : 'failed';
    pushEvent(world, world.phase, { score: world.score, longestDist: world.longestDist });
  }
}

function checkOutfieldTargets(world, b) {
  if (!b.launched) return;
  if (!b.hitTargets) b.hitTargets = new Set();

  // Outfield floating Bullseye Rings
  if (world.targets) {
    for (const tgt of world.targets) {
      if (tgt.cooldown > 0 || b.hitTargets.has(tgt.id)) continue;
      if (Math.hypot(b.x - tgt.x, b.y - tgt.y) <= tgt.r + b.r) {
        b.hitTargets.add(tgt.id);
        tgt.cooldown = 1.6;
        world.targetHits += 1;
        const pts = world.powerActive ? tgt.pts * 2 : tgt.pts;
        world.score += pts;
        if (world.mode === 'blitz') {
          world.blitzTimer += 3.0;
          addPopup(world, tgt.x, tgt.y - 26, `🎯 +${pts} +3s!`, tgt.color, 1.2);
        } else {
          addPopup(world, tgt.x, tgt.y - 26, `🎯 BULLSEYE +${pts}!`, tgt.color, 1.18);
        }
        if (!world.powerActive) {
          world.powerCharge = Math.min(POWER_CHARGE_MAX, world.powerCharge + 22);
        }
        addRing(world, tgt.x, tgt.y, tgt.color, 120, 7, 0.4);
        spawnParticles(world, tgt.x, tgt.y, [tgt.color, '#ffffff', '#fde047'], 16, 280, 5);
        pushEvent(world, 'targetHit', { points: pts });
      }
    }
  }

  // Outfield Scoreboard Smash (x: 438..572, y: GROUND_Y - 128 .. GROUND_Y - 66)
  if (!b.smashedBoard && b.x >= 438 && b.x <= 572 && b.y >= GROUND_Y - 130 && b.y <= GROUND_Y - 64) {
    b.smashedBoard = true;
    world.targetHits += 1;
    world.boardSparkT = 0.85;
    const pts = world.powerActive ? 500 : 250;
    world.score += pts;
    world.shake = Math.max(world.shake, 9);
    addRing(world, 505, GROUND_Y - 97, '#fde047', 140, 8, 0.45);
    spawnParticles(world, 505, GROUND_Y - 97, ['#fde047', '#38bdf8', '#fb923c', '#ffffff'], 22, 320, 5.5);
    addPopup(world, 505, GROUND_Y - 146, `💥 SCOREBOARD +${pts}!`, '#fde047', 1.25);
    pushEvent(world, 'scoreboardHit', { points: pts });
  }
}

export function stepWorld(world, rawDt) {
  const dt = Math.min(0.05, Math.max(0, rawDt));
  const popDamp = frameDamp(0.94, dt);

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
    pop.vy *= popDamp;
  }

  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.15);
  if (world.crowdCheer > 0) world.crowdCheer = Math.max(0, world.crowdCheer - dt);
  if (world.boardSparkT > 0) world.boardSparkT = Math.max(0, world.boardSparkT - dt);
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

  if (world.chargingSwing) {
    world.chargeHold = Math.min(1, world.chargeHold + dt / 0.55);
  }

  // Target Blitz 60s countdown
  if (world.mode === 'blitz') {
    world.blitzTimer = Math.max(0, world.blitzTimer - dt);
    if (world.blitzTimer <= 0) {
      world.phase = 'blitzOver';
      pushEvent(world, 'blitzOver', { score: world.score, longestDist: world.longestDist });
      return;
    }
  }

  // Animate outfield bullseye rings
  if (world.targets) {
    for (const tgt of world.targets) {
      if (tgt.cooldown > 0) {
        tgt.cooldown = Math.max(0, tgt.cooldown - dt);
        if (tgt.cooldown === 0) {
          tgt.baseY = 125 + Math.round(world.rng() * 115);
        }
      }
      tgt.phase += dt * 2.1;
      tgt.y = tgt.baseY + Math.sin(tgt.phase) * 14;
    }
  }

  if (world.completeDelay > 0) {
    world.completeDelay -= dt;
    if (world.completeDelay <= 0) {
      completeCampaign(world);
      return;
    }
  }

  if (world.powerActive) {
    world.powerTimer -= dt;
    if (world.powerTimer <= 0) {
      world.powerActive = false;
      world.powerTimer = 0;
    }
  }

  const swingDur = world.swingDuration || SWING_DURATION;
  const act0 = SWING_ACT0 * (swingDur / SWING_DURATION);
  const act1 = SWING_ACT1 * (swingDur / SWING_DURATION);

  if (world.swingBuffer > 0) world.swingBuffer = Math.max(0, world.swingBuffer - dt);
  if (world.swingTimer < swingDur) {
    world.swingTimer += dt;
    if (world.swingTimer >= swingDur) {
      world.swingActive = false;
      if (world.swingBuffer > 0) {
        triggerSwing(world, world.swingChargeBoost || 0);
      }
    }
  }

  const inHitWindow = world.swingActive && world.swingTimer >= act0 && world.swingTimer <= act1;

  // Pitch telegraph & spawning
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
        world.nextPitchType = choosePitchType(world.cfg, world.rng, world.batterDef?.goldLuck || 0);
        world.telegraphTimer = TELEGRAPH_SEC;
        pushEvent(world, 'charge', { pitchType: world.nextPitchType });
      }
    }
  }

  // Ball physics & swept plate contact
  const sweetMult = world.batterDef?.sweetMult || 1.0;
  const hitRadius = OK_R * (world.powerActive ? POWER_RADIUS_MULT : 1.0) * sweetMult;
  for (const b of world.balls) {
    if (b.resolved) continue;
    b.age += dt;
    b.spin += dt * (b.type === PITCH_TYPES.CURVE ? 18 : 10);

    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 12) b.trail.shift();

    if (b.launched) {
      b.vx += (world.windMps || 0) * 20 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += GRAVITY * 0.56 * dt;
      checkOutfieldTargets(world, b);
      if (b.x > WORLD_W + 140 || b.y < -140 || b.y > WORLD_H + 80) {
        b.resolved = true;
      }
      continue;
    }

    const prevX = b.x;
    b.prevX = prevX;
    b.prevY = b.y;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += GRAVITY * b.gravityScale * dt;
    if (b.curveAmp !== 0) {
      b.vy += Math.sin(b.age * b.curveFreq) * b.curveAmp * dt * 2.1;
    }
    if (b.splitDrop && b.x < 520) {
      b.vy += b.splitDrop * dt;
    }

    if (b.y > GROUND_Y - b.r * 0.5) {
      b.y = GROUND_Y - b.r * 0.5;
      b.vy = -Math.abs(b.vy) * 0.42;
    }

    if (inHitWindow && !world.swingResolved && !b.hit) {
      const sweptOff = sweptSweetOffset(prevX, b.x);
      if (Math.abs(sweptOff) <= hitRadius) {
        world.swingResolved = true;
        applyContact(world, b, sweptOff);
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
  world.score = 640;
  world.hits = 7;
  world.perfects = 4;
  world.homeRuns = 4;
  world.combo = 5;
  world.maxCombo = 5;
  world.longestDist = 172;
  world.powerCharge = 78;
  world.crowdCheer = 1.4;
  world.swingTimer = 0.14;
  world.swingActive = true;
  world.telegraphTimer = 0.25;
  world.nextPitchType = PITCH_TYPES.GOLD;

  world.balls.push({
    type: PITCH_TYPES.FIRE,
    x: 610,
    y: 165,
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
    hitTargets: new Set(),
    smashedBoard: false,
    spin: 3,
    trail: [
      { x: 300, y: 315 }, { x: 350, y: 270 }, { x: 410, y: 228 },
      { x: 470, y: 196 }, { x: 530, y: 172 }, { x: 580, y: 166 },
    ],
  });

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
    hitTargets: new Set(),
    smashedBoard: false,
    spin: 2,
    trail: [
      { x: 590, y: 310 }, { x: 545, y: 326 }, { x: 495, y: 342 }, { x: 455, y: 345 },
    ],
  });

  addRing(world, SWEET_SPOT_X, 345, '#fde047', 120, 7, 0.42);
  world.rings[0].r = 68;
  addPopup(world, 600, 122, 'HOME RUN! 172m', '#fde047', 1.24);
}
