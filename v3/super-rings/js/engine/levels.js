import { clamp, lerp } from '../../../shared/engine.js';
import { THEMES, themeForLevel } from '../data/themes.js';

export const BALL_R = 20;
export const GRAVITY = 0.85;
export const JUMP_VY = 17.6;
export const MAX_SPEED = 6.2;

const THEME_IDS = ['space', 'sky', 'neon', 'sunset'];

/**
 * Computes conservative single-jump horizontal reach (in world units)
 * for a given height delta and upward launch speed.
 */
export function guaranteedSingleJumpReach(deltaH = 0, vy = JUMP_VY, speed = MAX_SPEED) {
  const disc = vy * vy - 2 * GRAVITY * deltaH;
  if (disc <= 0) return 0;
  const airFrames = (vy + Math.sqrt(disc)) / GRAVITY;
  return Math.max(0, airFrames * speed);
}

export function buildLevel(n) {
  const levelNum = clamp(Math.round(n), 1, 20);
  const diff = (levelNum - 1) / 19;
  const theme = themeForLevel(levelNum);

  let seed = levelNum * 7919 + 17;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return (seed % 1000) / 1000;
  };

  const platCount = 9 + Math.floor(diff * 5); // 9..14 after start pad
  const movingChance = levelNum >= 6 ? 0.18 + diff * 0.24 : 0;
  const heightsOn = diff > 0.1;
  const wanderOn = diff > 0.15;
  const rampsOn = levelNum >= 2;
  const launchOn = levelNum >= 4;
  const speedOn = levelNum >= 5;
  const bounceOn = levelNum >= 9;
  const crumbleOn = levelNum >= 11;

  const platforms = [
    {
      idx: 0,
      x: 0, z: 0, hx: 132, hz: 140, h: 0,
      kind: 'standard',
      moving: null,
      slopeZ: 0, slopeX: 0,
      launch: null,
      crumble: null,
      start: true,
      prevX: 0,
      prevZ: 0,
      shakeX: 0,
    },
  ];

  let x = 0;
  let z = 0;
  let h = 0;
  let prev = platforms[0];

  for (let i = 0; i < platCount; i++) {
    const isLast = i === platCount - 1;
    const hx = isLast ? 115 : clamp(lerp(102, 62, diff) + (rnd() - 0.5) * 18, 52, 130);
    const hz = isLast ? 115 : clamp(lerp(92, 64, diff) + (rnd() - 0.5) * 18, 52, 130);

    let dh = 0;
    let launchVy = JUMP_VY;
    let extraVz = 0;

    if (prev.kind === 'launch' && prev.launch) {
      launchVy = prev.launch.vy;
      extraVz = prev.launch.vzBoost * 0.65;
      dh = lerp(45, 130, diff) * (0.55 + rnd() * 0.45);
    } else if (prev.kind === 'bounce') {
      launchVy = 25.5;
      dh = lerp(40, 110, diff) * (0.5 + rnd() * 0.5);
    } else if (prev.kind === 'speed') {
      extraVz = 2.8;
      dh = heightsOn && rnd() < 0.4 ? lerp(-25, 30, rnd()) : 0;
    } else if (heightsOn && i > 0 && rnd() < 0.52) {
      dh = (rnd() < 0.5 ? -1 : 1) * lerp(18, 48, diff) * (0.5 + rnd() * 0.5);
    }

    h = clamp(prev.h + dh, -80, prev.kind === 'launch' ? 240 : 140);
    const actualDh = h - prev.h;

    const maxSafeSingle = guaranteedSingleJumpReach(actualDh, launchVy, MAX_SPEED + extraVz) * 0.74;
    let gapMin = lerp(52, 108, diff);
    let gapMax = lerp(92, 200, diff);

    if (prev.kind === 'launch') {
      gapMin = lerp(195, 290, diff);
      gapMax = lerp(240, 360, diff);
    } else if (prev.kind === 'speed') {
      gapMin = lerp(120, 185, diff);
      gapMax = lerp(155, 240, diff);
    } else if (prev.slopeZ < -0.25) {
      gapMin += 18;
      gapMax += 36;
    }

    let gap = gapMin + rnd() * Math.max(10, gapMax - gapMin);
    if (maxSafeSingle > 40) {
      gap = Math.min(gap, Math.max(45, maxSafeSingle));
    } else {
      gap = 55;
      h = prev.h + 16;
    }

    z = prev.z + prev.hz + gap + hz;

    if (wanderOn) {
      const targetX = clamp(prev.x + (rnd() * 2 - 1) * lerp(30, 105, diff), -180, 180);
      const maxLat = Math.max(30, Math.min(130, (hx + prev.hx) * 0.75));
      x = clamp(targetX, prev.x - maxLat, prev.x + maxLat);
    }

    let kind = 'standard';
    let moving = null;
    let slopeZ = 0;
    let slopeX = 0;
    let launch = null;
    let crumble = null;

    if (!isLast && i > 0) {
      const roll = rnd();
      if (prev.kind !== 'launch' && prev.kind !== 'bounce' && launchOn && roll < 0.14 + diff * 0.12) {
        kind = 'launch';
        launch = { vy: lerp(25, 31, diff), vzBoost: lerp(4.2, 6.8, diff) };
      } else if (bounceOn && roll < 0.27 + diff * 0.08) {
        kind = 'bounce';
      } else if (speedOn && roll < 0.39 + diff * 0.08) {
        kind = 'speed';
      } else if (crumbleOn && prev.kind !== 'launch' && roll < 0.52) {
        kind = 'crumble';
        crumble = { state: 'solid', timer: 0, dropY: 0 };
      } else if (movingChance > 0 && i > 1 && prev.kind !== 'launch' && roll < 0.52 + movingChance) {
        kind = 'moving';
        moving = {
          axis: rnd() < 0.5 ? 'x' : 'z',
          amp: 34 + rnd() * 40,
          spd: 0.017 + rnd() * 0.016,
          phase: rnd() * Math.PI * 2,
          baseX: x,
          baseZ: z,
        };
      } else if (rampsOn && prev.kind !== 'launch' && rnd() < 0.28 + diff * 0.22) {
        kind = 'ramp';
        slopeZ = (rnd() < 0.5 ? -1 : 1) * lerp(0.14, 0.34, diff);
        if (rnd() < 0.3) slopeX = (rnd() < 0.5 ? -1 : 1) * lerp(0.05, 0.13, diff);
      }
    }

    const plat = {
      idx: platforms.length,
      x, z, hx, hz, h,
      kind,
      moving,
      slopeZ, slopeX,
      launch,
      crumble,
      start: false,
      prevX: x,
      prevZ: z,
      shakeX: 0,
    };
    platforms.push(plat);
    prev = plat;
  }

  const last = platforms[platforms.length - 1];
  const goal = { x: last.x, z: last.z, h: last.h };

  // Rings bridging gaps + rare Golden Bonus Rings (worth 3x!)
  const rings = [];
  for (let i = 0; i < platforms.length - 1; i++) {
    const a = platforms[i];
    const b = platforms[i + 1];
    if (rnd() < 0.82) {
      const midZ = (a.z + a.hz + (b.z - b.hz)) / 2;
      const midX = (a.x + b.x) / 2;
      const arcBoost = a.kind === 'launch' ? 118 : (a.kind === 'bounce' ? 95 : 64);
      const midH = Math.max(a.h, b.h) + arcBoost;
      rings.push({
        x: midX,
        y: midH,
        z: midZ,
        r: Math.max(36, 46 - diff * 8),
        gold: i > 1 && rnd() < 0.22,
        passed: false,
      });
    }
  }
  for (let i = 2; i < platforms.length - 1; i += 3) {
    if (rnd() < 0.45) {
      const p = platforms[i];
      rings.push({
        x: p.x + (rnd() * 2 - 1) * p.hx * 0.3,
        y: p.h + 88,
        z: p.z,
        r: 42,
        gold: true,
        passed: false,
      });
    }
  }

  // Checkpoints anchored by platformIdx (never on launch or crumble tiles)
  const checkpoints = [{ platformIdx: 0, x: 0, z: 0, h: 0, hit: true, size: 62 }];
  for (let i = 3; i < platforms.length - 1; i += 3) {
    let pick = platforms[i];
    if (pick.kind === 'launch' || pick.kind === 'crumble' || pick.kind === 'bounce') {
      const fallback = platforms[i + 1];
      if (fallback && fallback.kind !== 'launch' && fallback.kind !== 'crumble' && !fallback.start) {
        pick = fallback;
      } else {
        continue;
      }
    }
    if (!checkpoints.some((c) => c.platformIdx === pick.idx)) {
      checkpoints.push({ platformIdx: pick.idx, x: pick.x, z: pick.z, h: pick.h, hit: false, size: 62 });
    }
  }

  // Carbon v3: Deterministic 3D Wing & Magnet Orbs (isolated RNG so campaign platform layout stays intact)
  const orbs = [];
  if (levelNum >= 2) {
    let orbSeed = levelNum * 4253 + 97;
    const orbRnd = () => {
      orbSeed = (orbSeed * 1103515245 + 12345) & 0x7fffffff;
      return (orbSeed % 1000) / 1000;
    };
    for (let i = 2; i < platforms.length - 2; i += 3) {
      if (orbRnd() < 0.62) {
        const a = platforms[i];
        const b = platforms[i + 1];
        const kind = orbRnd() < 0.55 ? 'wing' : 'magnet';
        if (kind === 'wing') {
          orbs.push({
            id: orbs.length,
            kind: 'wing',
            x: (a.x + b.x) * 0.5,
            y: Math.max(a.h, b.h) + 52,
            z: (a.z + a.hz + (b.z - b.hz)) * 0.5,
            r: 22,
            collected: false,
          });
        } else {
          orbs.push({
            id: orbs.length,
            kind: 'magnet',
            x: a.x + (orbRnd() * 2 - 1) * a.hx * 0.28,
            y: a.h + 52,
            z: a.z,
            r: 22,
            collected: false,
          });
        }
      }
    }
  }

  let minH = 0;
  for (const p of platforms) if (p.h < minH) minH = p.h;
  const deathY = minH - 320;

  return {
    n: levelNum,
    endless: false,
    theme,
    platforms,
    rings,
    orbs,
    checkpoints,
    goal,
    ringCount: rings.length,
    deathY,
  };
}

/**
 * Carbon v3: Endless Skyway streaming procedural course generator.
 */
export function createEndlessCourse(seed = 2027) {
  const startPad = {
    idx: 0,
    x: 0, z: 0, hx: 136, hz: 148, h: 0,
    kind: 'standard',
    moving: null,
    slopeZ: 0, slopeX: 0,
    launch: null,
    crumble: null,
    start: true,
    prevX: 0,
    prevZ: 0,
    shakeX: 0,
  };
  const course = {
    n: 0,
    endless: true,
    rngState: (Math.floor(seed) * 7919 + 131) & 0x7fffffff,
    chunkIdx: 0,
    nextPlatIdx: 1,
    nextOrbId: 0,
    theme: THEMES.space,
    platforms: [startPad],
    rings: [],
    orbs: [],
    checkpoints: [{ platformIdx: 0, x: 0, z: 0, h: 0, hit: true, size: 62 }],
    goal: null,
    ringCount: 0,
    deathY: -420,
  };
  extendEndlessChunk(course);
  extendEndlessChunk(course);
  return course;
}

export function extendEndlessChunk(course, count = 10) {
  const rnd = () => {
    course.rngState = (course.rngState * 1103515245 + 12345) & 0x7fffffff;
    return (course.rngState % 1000) / 1000;
  };

  const chunkIdx = course.chunkIdx++;
  const diff = clamp(0.14 + chunkIdx * 0.11, 0.14, 0.95);
  const themeId = THEME_IDS[Math.floor(chunkIdx / 2) % THEME_IDS.length];
  course.theme = THEMES[themeId];

  let prev = course.platforms[course.platforms.length - 1];

  for (let i = 0; i < count; i++) {
    const hx = clamp(lerp(100, 58, diff) + (rnd() - 0.5) * 18, 52, 126);
    const hz = clamp(lerp(92, 60, diff) + (rnd() - 0.5) * 18, 52, 126);

    let dh = 0;
    let launchVy = JUMP_VY;
    let extraVz = 0;

    if (prev.kind === 'launch' && prev.launch) {
      launchVy = prev.launch.vy;
      extraVz = prev.launch.vzBoost * 0.65;
      dh = lerp(45, 125, diff) * (0.55 + rnd() * 0.45);
    } else if (prev.kind === 'bounce') {
      launchVy = 25.5;
      dh = lerp(36, 104, diff) * (0.5 + rnd() * 0.5);
    } else if (prev.kind === 'speed') {
      extraVz = 2.8;
      dh = rnd() < 0.42 ? lerp(-24, 28, rnd()) : 0;
    } else if (rnd() < 0.54) {
      dh = (rnd() < 0.5 ? -1 : 1) * lerp(18, 46, diff) * (0.5 + rnd() * 0.5);
    }

    let h = clamp(prev.h + dh, -110, prev.kind === 'launch' ? 240 : 155);
    const actualDh = h - prev.h;

    const maxSafeSingle = guaranteedSingleJumpReach(actualDh, launchVy, MAX_SPEED + extraVz) * 0.74;
    let gapMin = lerp(56, 112, diff);
    let gapMax = lerp(96, 205, diff);

    if (prev.kind === 'launch') {
      gapMin = lerp(195, 290, diff);
      gapMax = lerp(240, 355, diff);
    } else if (prev.kind === 'speed') {
      gapMin = lerp(120, 185, diff);
      gapMax = lerp(155, 238, diff);
    } else if (prev.slopeZ < -0.25) {
      gapMin += 16;
      gapMax += 32;
    }

    let gap = gapMin + rnd() * Math.max(10, gapMax - gapMin);
    if (maxSafeSingle > 40) {
      gap = Math.min(gap, Math.max(46, maxSafeSingle));
    } else {
      gap = 55;
      h = prev.h + 14;
    }

    const z = prev.z + prev.hz + gap + hz;
    const targetX = clamp(prev.x + (rnd() * 2 - 1) * lerp(34, 108, diff), -185, 185);
    const maxLat = Math.max(32, Math.min(128, (hx + prev.hx) * 0.75));
    const x = clamp(targetX, prev.x - maxLat, prev.x + maxLat);

    let kind = 'standard';
    let moving = null;
    let slopeZ = 0;
    let slopeX = 0;
    let launch = null;
    let crumble = null;

    const roll = rnd();
    if (prev.kind !== 'launch' && prev.kind !== 'bounce' && roll < 0.14 + diff * 0.1) {
      kind = 'launch';
      launch = { vy: lerp(25.5, 31, diff), vzBoost: lerp(4.4, 6.8, diff) };
    } else if (chunkIdx >= 1 && roll < 0.26 + diff * 0.08) {
      kind = 'bounce';
    } else if (roll < 0.39 + diff * 0.08) {
      kind = 'speed';
    } else if (chunkIdx >= 1 && prev.kind !== 'launch' && roll < 0.50) {
      kind = 'crumble';
      crumble = { state: 'solid', timer: 0, dropY: 0 };
    } else if (chunkIdx >= 1 && prev.kind !== 'launch' && roll < 0.50 + diff * 0.24) {
      kind = 'moving';
      moving = {
        axis: rnd() < 0.5 ? 'x' : 'z',
        amp: 34 + rnd() * 38,
        spd: 0.017 + rnd() * 0.016,
        phase: rnd() * Math.PI * 2,
        baseX: x,
        baseZ: z,
      };
    } else if (prev.kind !== 'launch' && rnd() < 0.32) {
      kind = 'ramp';
      slopeZ = (rnd() < 0.5 ? -1 : 1) * lerp(0.14, 0.32, diff);
      if (rnd() < 0.3) slopeX = (rnd() < 0.5 ? -1 : 1) * lerp(0.05, 0.12, diff);
    }

    const plat = {
      idx: course.nextPlatIdx++,
      x, z, hx, hz, h,
      kind,
      moving,
      slopeZ, slopeX,
      launch,
      crumble,
      start: false,
      prevX: x,
      prevZ: z,
      shakeX: 0,
    };
    course.platforms.push(plat);

    // Gap ring
    if (rnd() < 0.85) {
      const midZ = (prev.z + prev.hz + (plat.z - plat.hz)) * 0.5;
      const midX = (prev.x + plat.x) * 0.5;
      const arcBoost = prev.kind === 'launch' ? 118 : (prev.kind === 'bounce' ? 95 : 64);
      course.rings.push({
        x: midX,
        y: Math.max(prev.h, plat.h) + arcBoost,
        z: midZ,
        r: Math.max(36, 46 - diff * 7),
        gold: rnd() < 0.25,
        passed: false,
      });
    }

    // Bonus ring or 3D Wing/Magnet Orb
    if (i % 3 === 1 && rnd() < 0.55) {
      course.rings.push({
        x: plat.x + (rnd() * 2 - 1) * plat.hx * 0.28,
        y: plat.h + 86,
        z: plat.z,
        r: 42,
        gold: true,
        passed: false,
      });
    } else if (i % 4 === 2 && rnd() < 0.68) {
      const orbKind = rnd() < 0.55 ? 'wing' : 'magnet';
      course.orbs.push({
        id: course.nextOrbId++,
        kind: orbKind,
        x: orbKind === 'wing' ? (prev.x + plat.x) * 0.5 : plat.x,
        y: orbKind === 'wing' ? Math.max(prev.h, plat.h) + 52 : plat.h + 52,
        z: orbKind === 'wing' ? (prev.z + prev.hz + (plat.z - plat.hz)) * 0.5 : plat.z,
        r: 22,
        collected: false,
      });
    }

    if (plat.h - 340 < course.deathY) {
      course.deathY = plat.h - 340;
    }
    prev = plat;
  }

  course.ringCount = course.rings.length;
  return course;
}
