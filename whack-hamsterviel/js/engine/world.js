export const GAME_TIME = 45;
export const SURVIVAL_HEARTS = 3;
export const FREEZE_DURATION = 3.5;
export const FEVER_THRESHOLD = 10;
export const FEVER_DURATION = 6.0;
export const OHANA_BONUS = 100;

export const OCCUPANTS = {
  HAMSTER: 'H',
  ARMORED: 'A',
  GOLDEN: 'G',
  FREEZE: 'F',
  BOT: 'B',
  STITCH: 'S',
  LILO: 'L',
  ANGEL: 'N',
};

const VILLAIN_TYPES = new Set([OCCUPANTS.HAMSTER, OCCUPANTS.ARMORED, OCCUPANTS.GOLDEN]);
const FRIEND_TYPES = new Set([OCCUPANTS.STITCH, OCCUPANTS.LILO, OCCUPANTS.ANGEL]);

export function isVillain(type) {
  return VILLAIN_TYPES.has(type);
}

export function isFriend(type) {
  return FRIEND_TYPES.has(type);
}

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

export function layoutHoles(viewW, viewH) {
  const safeTop = Math.max(96, Math.min(138, viewH * 0.18));
  const safeBottom = Math.max(36, Math.min(68, viewH * 0.08));
  const availW = Math.max(280, viewW - 36);
  const availH = Math.max(260, viewH - safeTop - safeBottom);

  const cellW = Math.min(198, availW / 3);
  const cellH = Math.min(168, availH / 3);
  const rx = Math.max(40, Math.min(72, cellW * 0.37));
  const ry = Math.max(18, Math.min(31, rx * 0.42));

  const gridW = cellW * 3;
  const gridH = cellH * 3;
  const startX = (viewW - gridW) / 2 + cellW / 2;
  const startY = safeTop + (availH - gridH) / 2 + cellH * 0.62;

  const holes = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      holes.push({
        index: row * 3 + col,
        row,
        col,
        x: startX + col * cellW,
        y: startY + row * cellH,
        rx,
        ry,
        hitR: rx * 1.18,
      });
    }
  }
  return holes;
}

function createEmptyHoleState(index) {
  return {
    index,
    type: null,
    hp: 0,
    maxHp: 0,
    state: 'empty', // 'empty' | 'rising' | 'up' | 'sinking' | 'bonked'
    rise: 0,
    timer: 0,
    stayDur: 1.4,
    bonkTimer: 0,
    flashTimer: 0,
    shakePhase: 0,
    wobble: 0,
    wavePhase: 0,
    armorCracked: false,
    escapedCounted: false,
    hitByShockwave: false,
  };
}

export function createWorld({ mode = 'classic', seed = null, bestScore = 0, viewW = 960, viewH = 640 } = {}) {
  const safeMode = mode === 'survival' ? 'survival' : 'classic';
  const rng = makeRng(seed);
  const layout = layoutHoles(viewW, viewH);

  return {
    mode: safeMode,
    phase: 'playing', // 'playing' | 'paused' | 'over'
    elapsed: 0,
    timeLeft: safeMode === 'classic' ? GAME_TIME : 0,
    hearts: safeMode === 'survival' ? SURVIVAL_HEARTS : 0,
    maxHearts: SURVIVAL_HEARTS,
    score: 0,
    bestScore: Math.max(0, Math.floor(bestScore || 0)),
    newRecord: false,
    combo: 0,
    maxCombo: 0,
    feverTimer: 0,
    feverActive: false,
    feverCharge: 0,
    freezeTimer: 0,
    bonked: 0,
    missedTaps: 0,
    taps: 0,
    friendsHit: 0,
    escapedVillains: 0,
    goldenHit: 0,
    shockwaves: 0,
    ohanaBonusAwarded: false,
    wave: 1,
    spawnTimer: 0.45,
    lastTickSec: GAME_TIME,
    shake: 0,
    shakeX: 0,
    shakeY: 0,
    flashColor: null,
    flashAlpha: 0,
    viewW,
    viewH,
    layout,
    holes: Array.from({ length: 9 }, (_, i) => createEmptyHoleState(i)),
    hammers: [],
    particles: [],
    rings: [],
    popups: [],
    events: [],
    rng,
  };
}

export function resizeWorld(world, viewW, viewH) {
  world.viewW = viewW;
  world.viewH = viewH;
  world.layout = layoutHoles(viewW, viewH);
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

export function spawnParticles(world, x, y, color, count = 12, speed = 220, size = 5, gravity = 520) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const sp = speed * (0.35 + world.rng() * 0.85);
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - speed * 0.35,
      color,
      size: size * (0.65 + world.rng() * 0.7),
      life: 0.42 + world.rng() * 0.32,
      maxLife: 0.74,
      gravity,
    });
  }
}

export function addPopup(world, x, y, text, color = '#fff', scale = 1) {
  world.popups.push({
    x,
    y,
    vy: -78,
    text,
    color,
    scale,
    life: 0.95,
    maxLife: 0.95,
  });
}

export function addRing(world, x, y, color, maxR = 260, lineWidth = 8, dur = 0.52) {
  world.rings.push({
    x,
    y,
    r: 18,
    maxR,
    color,
    lineWidth,
    life: dur,
    maxLife: dur,
  });
}

export function addHammer(world, index, x, y, hitKind = 'bonk') {
  world.hammers.push({
    index,
    x,
    y,
    hitKind,
    t: 0,
    dur: 0.32,
    side: (index % 3 === 2) ? -1 : 1,
  });
}

export function setHoleOccupant(world, index, type, stayDur = 1.6) {
  const hole = world.holes[index];
  if (!hole) return null;
  hole.type = type;
  hole.maxHp = type === OCCUPANTS.ARMORED ? 2 : 1;
  hole.hp = hole.maxHp;
  hole.state = 'rising';
  hole.rise = 0;
  hole.timer = 0;
  hole.stayDur = stayDur;
  hole.bonkTimer = 0;
  hole.flashTimer = 0;
  hole.shakePhase = 0;
  hole.wobble = 0;
  hole.wavePhase = world.rng() * Math.PI * 2;
  hole.armorCracked = false;
  hole.escapedCounted = false;
  hole.hitByShockwave = false;
  return hole;
}

export function computeDifficulty(world) {
  if (world.mode === 'classic') {
    const p = Math.min(1, Math.max(0, 1 - world.timeLeft / GAME_TIME));
    return p;
  }
  // Survival ramps smoothly with elapsed time and bonked count
  const wave = 1 + Math.floor(world.bonked / 10);
  world.wave = wave;
  return Math.min(1, (wave - 1) / 9 + world.elapsed / 180);
}

function chooseOccupantType(world, diff) {
  const r = world.rng();
  const hasFriendAlready = world.holes.some((h) => h.state !== 'empty' && h.state !== 'bonked' && isFriend(h.type));
  const friendChance = hasFriendAlready ? 0.09 : 0.19;

  if (r < 0.055) return OCCUPANTS.BOT;
  if (r < 0.115 && world.freezeTimer <= 0.1) return OCCUPANTS.FREEZE;
  if (r < 0.185 + diff * 0.04) return OCCUPANTS.GOLDEN;
  if (r < 0.185 + diff * 0.04 + friendChance) {
    const pick = world.rng();
    if (pick < 0.34) return OCCUPANTS.STITCH;
    if (pick < 0.67) return OCCUPANTS.LILO;
    return OCCUPANTS.ANGEL;
  }
  if (r < 0.36 + diff * 0.24) return OCCUPANTS.ARMORED;
  return OCCUPANTS.HAMSTER;
}

export function spawnRandomOccupant(world) {
  const free = [];
  for (let i = 0; i < 9; i++) {
    if (world.holes[i].state === 'empty') free.push(i);
  }
  if (!free.length) return -1;

  const active = world.holes.filter((h) => h.state !== 'empty' && h.state !== 'bonked').length;
  const diff = computeDifficulty(world);
  const maxActive = Math.min(6, 2 + Math.floor(diff * 3.5) + (world.feverActive ? 1 : 0));
  if (active >= maxActive) return -1;

  const idx = free[Math.floor(world.rng() * free.length)];
  const type = chooseOccupantType(world, diff);
  let baseStay = 1.65 - diff * 0.68;
  if (type === OCCUPANTS.GOLDEN) baseStay *= 0.72;
  if (type === OCCUPANTS.ARMORED) baseStay *= 1.25;
  if (type === OCCUPANTS.FREEZE || type === OCCUPANTS.BOT) baseStay *= 1.05;
  if (isFriend(type)) baseStay *= 0.95;

  setHoleOccupant(world, idx, type, Math.max(0.68, baseStay));
  pushEvent(world, 'pop', { index: idx, occupant: type });
  return idx;
}

function awardComboAndFever(world, x, y) {
  world.combo += 1;
  if (world.combo > world.maxCombo) world.maxCombo = world.combo;

  if (!world.feverActive) {
    world.feverCharge = Math.min(FEVER_THRESHOLD, world.feverCharge + 1);
    if (world.feverCharge >= FEVER_THRESHOLD) {
      world.feverActive = true;
      world.feverTimer = FEVER_DURATION;
      world.feverCharge = 0;
      world.shake = Math.max(world.shake, 11);
      world.flashColor = '#fde047';
      world.flashAlpha = 0.28;
      addRing(world, world.viewW / 2, world.viewH / 2, '#facc15', Math.max(world.viewW, world.viewH) * 0.55, 12, 0.55);
      addPopup(world, x, y - 54, 'FEVER ×2!', '#fde047', 1.4);
      pushEvent(world, 'fever', { combo: world.combo });
    }
  } else {
    // Extend slightly on streaks during fever (capped)
    world.feverTimer = Math.min(FEVER_DURATION, world.feverTimer + 0.18);
  }

  if (world.combo >= 5 && world.combo % 5 === 0) {
    const streakBonus = world.combo * 2 * (world.feverActive ? 2 : 1);
    world.score += streakBonus;
    addPopup(world, x, y - 78, `+${streakBonus}`, '#fde68a', 1.15);
    pushEvent(world, 'streak', { combo: world.combo, bonus: streakBonus });
  }
}

function breakCombo(world) {
  world.combo = 0;
  if (!world.feverActive) {
    world.feverCharge = 0;
  }
}

function triggerGameOver(world) {
  if (world.phase === 'over') return;
  world.phase = 'over';
  world.feverActive = false;
  world.feverTimer = 0;

  if (world.mode === 'classic' && world.friendsHit === 0 && world.bonked > 0 && !world.ohanaBonusAwarded) {
    world.ohanaBonusAwarded = true;
    world.score += OHANA_BONUS;
    pushEvent(world, 'ohanaBonus', { bonus: OHANA_BONUS });
  }

  if (world.score > world.bestScore) {
    world.bestScore = world.score;
    world.newRecord = true;
  }
  pushEvent(world, 'over', {
    mode: world.mode,
    score: world.score,
    newRecord: world.newRecord,
    ohanaBonusAwarded: world.ohanaBonusAwarded,
  });
}

function knockOutVillain(world, hole, lay, { fromShockwave = false } = {}) {
  const mult = world.feverActive ? 2 : 1;
  let pts = 10;
  let color = '#fef08a';
  let label = `+${10 * mult}`;

  if (hole.type === OCCUPANTS.GOLDEN) {
    pts = 30;
    color = '#facc15';
    label = `GOLD +${30 * mult}`;
    world.goldenHit += 1;
    spawnParticles(world, lay.x, lay.y - 36, '#fde047', 22, 290, 6);
    spawnParticles(world, lay.x, lay.y - 36, '#f97316', 10, 220, 4);
    addRing(world, lay.x, lay.y - 24, '#facc15', 145, 7, 0.42);
    pushEvent(world, 'golden', { index: hole.index });
  } else if (hole.type === OCCUPANTS.ARMORED) {
    pts = 25;
    color = '#67e8f9';
    label = `+${25 * mult}`;
    spawnParticles(world, lay.x, lay.y - 34, '#cbd5e1', 16, 260, 5);
    spawnParticles(world, lay.x, lay.y - 34, '#38bdf8', 10, 210, 4);
    pushEvent(world, 'bonk', { index: hole.index, combo: world.combo + 1, armored: true });
  } else {
    spawnParticles(world, lay.x, lay.y - 30, '#fef3c7', 12, 220, 5);
    spawnParticles(world, lay.x, lay.y - 30, '#ef4444', 6, 170, 4);
    if (!fromShockwave) {
      pushEvent(world, 'bonk', { index: hole.index, combo: world.combo + 1 });
    }
  }

  world.score += pts * mult;
  world.bonked += 1;
  hole.hp = 0;
  hole.state = 'bonked';
  hole.bonkTimer = 0.28;
  hole.flashTimer = 0.2;
  hole.hitByShockwave = fromShockwave;

  world.shake = Math.max(world.shake, fromShockwave ? 12 : (hole.type === OCCUPANTS.GOLDEN ? 9 : 5.5));
  addPopup(world, lay.x, lay.y - 58, label, color, hole.type === OCCUPANTS.GOLDEN ? 1.28 : 1.05);
  awardComboAndFever(world, lay.x, lay.y);
}

export function whackHole(world, index) {
  if (world.phase !== 'playing') return { hit: false, reason: 'inactive' };
  const hole = world.holes[index];
  const lay = world.layout[index];
  if (!hole || !lay) return { hit: false, reason: 'invalid' };

  world.taps += 1;

  if (hole.state === 'empty' || hole.state === 'bonked' || hole.rise < 0.16) {
    world.missedTaps += 1;
    breakCombo(world);
    addHammer(world, index, lay.x, lay.y, 'miss');
    spawnParticles(world, lay.x, lay.y, '#e7c68c', 7, 130, 4, 380);
    pushEvent(world, 'miss', { index });
    return { hit: false, reason: 'empty' };
  }

  // Friend — penalty!
  if (isFriend(hole.type)) {
    world.friendsHit += 1;
    world.score = Math.max(0, world.score - 5);
    breakCombo(world);
    if (world.mode === 'classic') {
      world.timeLeft = Math.max(0, world.timeLeft - 2);
    } else {
      world.hearts = Math.max(0, world.hearts - 1);
    }
    hole.state = 'bonked';
    hole.bonkTimer = 0.34;
    hole.flashTimer = 0.28;
    world.shake = Math.max(world.shake, 11);
    world.flashColor = '#ef4444';
    world.flashAlpha = 0.26;
    addHammer(world, index, lay.x, lay.y, 'friend');
    spawnParticles(world, lay.x, lay.y - 30, '#f87171', 16, 220, 5);
    addPopup(world, lay.x, lay.y - 56, world.mode === 'classic' ? '-5  -2s!' : '-5  -♥!', '#fca5a5', 1.2);
    pushEvent(world, 'ouch', { index, occupant: hole.type });
    if ((world.mode === 'classic' && world.timeLeft <= 0) || (world.mode === 'survival' && world.hearts <= 0)) {
      triggerGameOver(world);
    }
    return { hit: true, type: hole.type, outcome: 'friend' };
  }

  // Freeze Hibiscus
  if (hole.type === OCCUPANTS.FREEZE) {
    const mult = world.feverActive ? 2 : 1;
    world.freezeTimer = Math.max(world.freezeTimer, FREEZE_DURATION);
    world.score += 10 * mult;
    hole.state = 'bonked';
    hole.bonkTimer = 0.28;
    hole.flashTimer = 0.24;
    world.flashColor = '#67e8f9';
    world.flashAlpha = 0.22;
    addHammer(world, index, lay.x, lay.y, 'freeze');
    spawnParticles(world, lay.x, lay.y - 32, '#67e8f9', 20, 260, 5, 160);
    spawnParticles(world, lay.x, lay.y - 32, '#ffffff', 10, 200, 4, 100);
    addRing(world, lay.x, lay.y - 24, '#38bdf8', 240, 8, 0.5);
    addPopup(world, lay.x, lay.y - 58, 'FREEZE 3.5s!', '#67e8f9', 1.24);
    pushEvent(world, 'freeze', { index });
    return { hit: true, type: hole.type, outcome: 'freeze' };
  }

  // Shockwave Bot — clears all active villains, spares friends!
  if (hole.type === OCCUPANTS.BOT) {
    const mult = world.feverActive ? 2 : 1;
    world.shockwaves += 1;
    hole.state = 'bonked';
    hole.bonkTimer = 0.3;
    hole.flashTimer = 0.25;
    addHammer(world, index, lay.x, lay.y, 'bot');
    addRing(world, lay.x, lay.y - 22, '#a855f7', Math.max(world.viewW, world.viewH) * 0.65, 12, 0.58);
    addRing(world, lay.x, lay.y - 22, '#38bdf8', Math.max(world.viewW, world.viewH) * 0.45, 7, 0.42);
    spawnParticles(world, lay.x, lay.y - 32, '#38bdf8', 22, 320, 5, 140);
    spawnParticles(world, lay.x, lay.y - 32, '#e879f9', 16, 260, 4, 120);
    world.flashColor = '#c084fc';
    world.flashAlpha = 0.24;

    let cleared = 0;
    for (let i = 0; i < 9; i++) {
      if (i === index) continue;
      const other = world.holes[i];
      if (other.state !== 'empty' && other.state !== 'bonked' && other.rise >= 0.12 && isVillain(other.type)) {
        knockOutVillain(world, other, world.layout[i], { fromShockwave: true });
        cleared += 1;
      }
    }
    const basePts = (cleared === 0 ? 20 : 15) * mult;
    world.score += basePts;
    addPopup(world, lay.x, lay.y - 62, cleared > 0 ? `SHOCKWAVE ×${cleared}!` : `SHOCK +${basePts}`, '#e879f9', 1.32);
    pushEvent(world, 'shockwave', { index, cleared });
    return { hit: true, type: hole.type, outcome: 'shockwave', cleared };
  }

  // Armored Hämsterviel — 2-hit helmet crack!
  if (hole.type === OCCUPANTS.ARMORED && hole.hp > 1) {
    hole.hp -= 1;
    hole.armorCracked = true;
    hole.flashTimer = 0.18;
    hole.wobble = 1.0;
    hole.timer = Math.max(0, hole.timer - 0.35);
    world.shake = Math.max(world.shake, 5);
    addHammer(world, index, lay.x, lay.y, 'clang');
    spawnParticles(world, lay.x, lay.y - 42, '#e2e8f0', 12, 230, 4);
    spawnParticles(world, lay.x, lay.y - 42, '#38bdf8', 6, 190, 3);
    addRing(world, lay.x, lay.y - 36, '#e2e8f0', 78, 5, 0.25);
    addPopup(world, lay.x, lay.y - 66, 'CLANG!', '#e2e8f0', 1.12);
    pushEvent(world, 'clang', { index });
    return { hit: true, type: hole.type, outcome: 'cracked' };
  }

  // Standard, cracked armored, or golden KO
  const hitType = hole.type;
  addHammer(world, index, lay.x, lay.y, hitType === OCCUPANTS.GOLDEN ? 'golden' : 'bonk');
  knockOutVillain(world, hole, lay, { fromShockwave: false });
  return { hit: true, type: hitType, outcome: 'bonked' };
}

export function whackAt(world, x, y) {
  if (world.phase !== 'playing') return { hit: false, reason: 'inactive' };
  let bestIdx = -1;
  let bestDist = Infinity;

  for (let i = 0; i < 9; i++) {
    const lay = world.layout[i];
    const hole = world.holes[i];
    const cy = hole.state !== 'empty' ? lay.y - lay.rx * 0.45 * hole.rise : lay.y;
    const dx = x - lay.x;
    const dy = (y - cy) * 0.92;
    const d = Math.hypot(dx, dy);
    if (d <= lay.hitR * 1.06 && d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }

  if (bestIdx >= 0) {
    return whackHole(world, bestIdx);
  }
  return { hit: false, reason: 'outside' };
}

export function stepWorld(world, rawDt) {
  const dt = Math.min(0.05, Math.max(0, rawDt));

  // Always animate residual particles/hammers/popups smoothly even briefly after over
  for (let i = world.hammers.length - 1; i >= 0; i--) {
    world.hammers[i].t += dt;
    if (world.hammers[i].t >= world.hammers[i].dur) world.hammers.splice(i, 1);
  }
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  for (let i = world.rings.length - 1; i >= 0; i--) {
    const r = world.rings[i];
    r.life -= dt;
    if (r.life <= 0) {
      world.rings.splice(i, 1);
      continue;
    }
    const p = 1 - r.life / r.maxLife;
    r.r = 18 + (r.maxR - 18) * (1 - Math.pow(1 - p, 2.5));
  }
  for (let i = world.popups.length - 1; i >= 0; i--) {
    const pop = world.popups[i];
    pop.life -= dt;
    if (pop.life <= 0) {
      world.popups.splice(i, 1);
      continue;
    }
    pop.y += pop.vy * dt;
    pop.vy *= 0.94;
  }

  if (world.flashAlpha > 0) {
    world.flashAlpha = Math.max(0, world.flashAlpha - dt * 1.15);
  }
  if (world.shake > 0) {
    world.shake = Math.max(0, world.shake - dt * 36);
    world.shakeX = (world.rng() * 2 - 1) * world.shake;
    world.shakeY = (world.rng() * 2 - 1) * world.shake;
  } else {
    world.shakeX = 0;
    world.shakeY = 0;
  }

  if (world.phase !== 'playing') return;

  world.elapsed += dt;

  // Fever timer
  if (world.feverActive) {
    world.feverTimer -= dt;
    if (world.feverTimer <= 0) {
      world.feverActive = false;
      world.feverTimer = 0;
    }
  }

  // Freeze timer
  const frozen = world.freezeTimer > 0;
  if (frozen) {
    world.freezeTimer = Math.max(0, world.freezeTimer - dt);
  } else if (world.mode === 'classic') {
    world.timeLeft = Math.max(0, world.timeLeft - dt);
    const sec = Math.ceil(world.timeLeft);
    if (sec !== world.lastTickSec && sec <= 10 && sec > 0) {
      world.lastTickSec = sec;
      pushEvent(world, 'tick', { sec, urgent: sec <= 5 });
    }
    if (world.timeLeft <= 0) {
      triggerGameOver(world);
      return;
    }
  }

  // Update burrow occupants
  const retreatSpeed = frozen ? 0.25 : 1;
  for (let i = 0; i < 9; i++) {
    const h = world.holes[i];
    if (h.state === 'empty') continue;

    if (h.flashTimer > 0) h.flashTimer = Math.max(0, h.flashTimer - dt);
    if (h.wobble > 0) h.wobble = Math.max(0, h.wobble - dt * 3.6);
    h.wavePhase += dt * 6;
    h.shakePhase += dt * 16;

    if (h.state === 'rising') {
      h.rise = Math.min(1, h.rise + dt * 5.6);
      if (h.rise >= 1) {
        h.state = 'up';
        h.timer = 0;
      }
    } else if (h.state === 'up') {
      h.timer += dt * retreatSpeed;
      if (h.timer >= h.stayDur) {
        h.state = 'sinking';
      }
    } else if (h.state === 'sinking') {
      h.rise = Math.max(0, h.rise - dt * 4.4 * retreatSpeed);
      if (h.rise <= 0) {
        if (world.mode === 'survival' && isVillain(h.type) && !h.escapedCounted) {
          h.escapedCounted = true;
          world.escapedVillains += 1;
          world.hearts = Math.max(0, world.hearts - 1);
          breakCombo(world);
          const lay = world.layout[i];
          world.flashColor = '#ef4444';
          world.flashAlpha = 0.2;
          world.shake = Math.max(world.shake, 9);
          addPopup(world, lay.x, lay.y - 34, 'ESCAPED! -♥', '#fca5a5', 1.08);
          pushEvent(world, 'escaped', { index: i, occupant: h.type });
          if (world.hearts <= 0) {
            world.holes[i] = createEmptyHoleState(i);
            triggerGameOver(world);
            return;
          }
        }
        world.holes[i] = createEmptyHoleState(i);
      }
    } else if (h.state === 'bonked') {
      h.bonkTimer -= dt;
      h.rise = Math.max(0, h.rise - dt * 3.8);
      if (h.bonkTimer <= 0) {
        world.holes[i] = createEmptyHoleState(i);
      }
    }
  }

  // Spawn pacing
  const diff = computeDifficulty(world);
  world.spawnTimer -= dt * (frozen ? 0.4 : 1);
  if (world.spawnTimer <= 0) {
    spawnRandomOccupant(world);
    const feverMult = world.feverActive ? 0.72 : 1;
    const minInterval = 0.34;
    const baseInterval = (0.98 - diff * 0.46) * feverMult;
    world.spawnTimer = Math.max(minInterval, baseInterval * (0.78 + world.rng() * 0.44));
  }
}

export function seedDemoBoard(world) {
  world.score = 240;
  world.combo = 8;
  world.maxCombo = 8;
  world.feverCharge = 8;
  world.timeLeft = 32;
  world.freezeTimer = 0;

  const setup = [
    [0, OCCUPANTS.HAMSTER, 0.95],
    [1, OCCUPANTS.ARMORED, 0.98],
    [2, OCCUPANTS.GOLDEN, 1.0],
    [3, OCCUPANTS.STITCH, 0.95],
    [4, OCCUPANTS.BOT, 1.0],
    [5, OCCUPANTS.FREEZE, 0.95],
    [6, OCCUPANTS.LILO, 0.92],
    [7, OCCUPANTS.ANGEL, 0.92],
    [8, OCCUPANTS.HAMSTER, 0.85],
  ];
  for (const [idx, type, rise] of setup) {
    const h = setHoleOccupant(world, idx, type, 4.0);
    h.state = 'up';
    h.rise = rise;
    if (type === OCCUPANTS.ARMORED) {
      h.armorCracked = true;
      h.hp = 1;
    }
  }
  const lay = world.layout[4];
  addHammer(world, 4, lay.x, lay.y, 'golden');
  world.hammers[0].t = 0.14;
  addRing(world, lay.x, lay.y - 20, '#38bdf8', 180, 7, 0.5);
  world.rings[0].r = 95;
  addPopup(world, world.layout[2].x, world.layout[2].y - 84, 'GOLD ×3!', '#facc15', 1.2);
  addPopup(world, world.layout[1].x, world.layout[1].y - 84, 'CLANG!', '#e2e8f0', 1.1);
}
