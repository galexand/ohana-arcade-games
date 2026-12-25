import { themeForLevel } from '../data/themes.js';

export const BALL_R = 20;
export const GRAVITY = 0.85;
export const JUMP_VY = 17.6;
export const MAX_SPEED = 6.2;

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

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
      // Keep lateral offset comfortable relative to horizontal reach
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

  let minH = 0;
  for (const p of platforms) if (p.h < minH) minH = p.h;
  const deathY = minH - 320;

  return {
    n: levelNum,
    theme,
    platforms,
    rings,
    checkpoints,
    goal,
    ringCount: rings.length,
    deathY,
  };
}
