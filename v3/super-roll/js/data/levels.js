import { clamp } from '../../../shared/engine.js';

export const GROUND_Y = 520;
export const MAX_SAFE_GAP = 220;

export const THEMES = ['hawaii', 'beach', 'alien', 'sunset', 'space'];
export function themeFor(n) { return THEMES[Math.floor((n - 1) / 4) % THEMES.length]; }

export const SKINS = [
  {
    id: 'stitch',
    color: '#2563eb',
    dark: '#1e3a8a',
    ear: '#f472b6',
    stripe: '#38bdf8',
    perkKey: 'perk_stitch',
    speedMult: 1.0,
    gravMult: 1.0,
    dashCdMult: 1.0,
    slopeMult: 1.0,
    bounceMult: 1.0,
    coyoteMult: 1.15,
    ringMagnetR: 0,
    ringTolBonus: 4,
  },
  {
    id: 'angel',
    color: '#ec4899',
    dark: '#9d174d',
    ear: '#fbcfe8',
    stripe: '#f472b6',
    perkKey: 'perk_angel',
    speedMult: 1.0,
    gravMult: 0.86,
    dashCdMult: 1.0,
    slopeMult: 1.0,
    bounceMult: 1.04,
    coyoteMult: 1.0,
    ringMagnetR: 95,
    ringTolBonus: 3,
  },
  {
    id: 'reuben',
    color: '#eab308',
    dark: '#92400e',
    ear: '#fde68a',
    stripe: '#facc15',
    perkKey: 'perk_reuben',
    speedMult: 1.0,
    gravMult: 1.04,
    dashCdMult: 1.0,
    slopeMult: 1.45,
    bounceMult: 1.18,
    coyoteMult: 1.0,
    ringMagnetR: 0,
    ringTolBonus: 2,
  },
  {
    id: 'leroy',
    color: '#dc2626',
    dark: '#7f1d1d',
    ear: '#fca5a5',
    stripe: '#ef4444',
    perkKey: 'perk_leroy',
    speedMult: 1.12,
    gravMult: 1.0,
    dashCdMult: 0.70,
    slopeMult: 1.05,
    bounceMult: 1.0,
    coyoteMult: 1.0,
    ringMagnetR: 0,
    ringTolBonus: 0,
  },
];

export function getSkin(id) { return SKINS.find((s) => s.id === id) || SKINS[0]; }

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildLevel(n) {
  const rng = mulberry32(1400 + n * 733);
  const diff = (n - 1) / 19;
  const segCount = 7 + Math.floor(n * 0.9);
  const checkpointEvery = Math.max(3, 5 - Math.floor(diff * 2));
  const platforms = [];
  const rings = [];
  const checkpoints = [];

  platforms.push({ x: 0, y: GROUND_Y, w: 300, h: 28, kind: 'normal', slopeDy: 0 });
  checkpoints.push({ x: 140, y: GROUND_Y });

  let rightEdge = 300;
  let curY = GROUND_Y;
  let sinceCp = 0;

  for (let i = 0; i < segCount; i++) {
    const gap = Math.min(MAX_SAFE_GAP - 28, 52 + diff * 40 + rng() * (55 + diff * 95));
    const gapStart = rightEdge;
    const x = rightEdge + gap;
    const dy = (rng() * 2 - 1) * (20 + diff * 72);
    curY = clamp(curY + dy, GROUND_Y - 145, GROUND_Y + 75);
    const w = Math.max(105, 200 - diff * 75 + rng() * 45);

    let kind = 'normal';
    let slopeDy = 0;
    let moveAxis = null;
    let moveAmp = 0;
    let moveSpeed = 0;
    const roll = rng();

    if (n >= 8 && roll < 0.14) {
      kind = 'crumble';
    } else if (n >= 6 && roll < 0.28) {
      kind = 'moving';
      moveAxis = rng() < 0.5 ? 'x' : 'y';
      moveAmp = moveAxis === 'x' ? 42 : 48;
      moveSpeed = 1.15 + rng() * 0.65;
    } else if (n >= 4 && roll < 0.42) {
      kind = 'boost';
    } else if (n >= 3 && roll < 0.56) {
      kind = 'bounce';
    } else if (n >= 2 && roll < 0.72) {
      kind = 'slope';
      slopeDy = rng() < 0.55 ? 36 : -30;
    }

    const plat = {
      x,
      y: curY,
      w: kind === 'moving' ? Math.max(115, w * 0.85) : w,
      h: 28,
      kind,
      slopeDy,
      baseX: x,
      baseY: curY,
      moveAxis,
      moveAmp,
      moveSpeed,
      phase: rng() * Math.PI * 2,
      dx: 0,
      dy: 0,
      crumbleState: 'solid',
      crumbleTimer: 0,
    };
    platforms.push(plat);

    if (rng() < 0.58 + diff * 0.28) {
      const rx = gapStart + gap * 0.5;
      const ry = Math.min(curY, plat.y + Math.min(0, slopeDy)) - 86 - rng() * 34;
      const gold = n >= 5 && rng() < 0.26;
      const moving = n >= 10 && rng() < 0.45;
      rings.push({
        x: rx, y: ry, baseY: ry, r: 34, gold, moving,
        amp: 26 + rng() * 24, speed: 1.3 + rng() * 1.1,
        phase: rng() * Math.PI * 2, passed: false,
      });
    }

    sinceCp += 1;
    if (sinceCp >= checkpointEvery && i < segCount - 1 && kind !== 'crumble' && kind !== 'moving') {
      checkpoints.push({ x: plat.x + plat.w * 0.5, y: plat.y + Math.min(0, plat.slopeDy) });
      sinceCp = 0;
    }
    rightEdge = plat.x + plat.w;
    curY = plat.y + (kind === 'slope' ? slopeDy : 0);
  }

  const goalGap = Math.min(95 + diff * 50, MAX_SAFE_GAP - 30);
  const goalX = rightEdge + goalGap;
  const goalY = clamp(curY, GROUND_Y - 120, GROUND_Y + 45);
  platforms.push({ x: goalX, y: goalY, w: 280, h: 28, kind: 'normal', slopeDy: 0 });

  // Carbon v3: Deterministic Wing/Magnet Orbs & Jumba Pinball Bumpers (isolated RNG preserves campaign layout!)
  const orbs = [];
  const bumpers = [];
  if (n >= 2) {
    const extraRng = mulberry32(9200 + n * 617);
    for (let i = 2; i < platforms.length - 2; i += 3) {
      const a = platforms[i - 1];
      const b = platforms[i];
      const midX = ((a.x + a.w) + b.x) * 0.5;
      const topY = Math.min(a.y, b.y);
      const roll = extraRng();
      if (roll < 0.48) {
        const kind = extraRng() < 0.55 ? 'wing' : 'magnet';
        orbs.push({
          id: orbs.length,
          kind,
          x: kind === 'wing' ? midX : b.x + b.w * 0.5,
          y: kind === 'wing' ? topY - 62 : b.y - 64,
          r: 20,
          collected: false,
        });
      } else if (n >= 5 && roll < 0.78) {
        bumpers.push({
          id: bumpers.length,
          x: midX,
          y: topY - 128,
          r: 24,
          hitFlash: 0,
        });
      }
    }
  }

  return {
    n,
    endless: false,
    theme: themeFor(n),
    platforms,
    rings,
    orbs,
    bumpers,
    checkpoints,
    goal: { x: goalX + 185, y: goalY - 46 },
    startX: 140,
    startY: GROUND_Y - 28,
    width: goalX + 340,
    ringTotal: rings.length,
    targetTime: Number((10 + n * 1.85).toFixed(1)),
  };
}

export const LEVELS = Array.from({ length: 20 }, (_, i) => buildLevel(i + 1));

export function cloneLevel(idx) {
  const src = LEVELS[Math.max(0, Math.min(19, idx))];
  return {
    ...src,
    platforms: src.platforms.map((p) => ({ ...p, dx: 0, dy: 0, crumbleState: 'solid', crumbleTimer: 0 })),
    rings: src.rings.map((r) => ({ ...r, y: r.baseY, passed: false })),
    orbs: (src.orbs || []).map((o) => ({ ...o, collected: false })),
    bumpers: (src.bumpers || []).map((bm) => ({ ...bm, hitFlash: 0 })),
    checkpoints: src.checkpoints.map((c) => ({ ...c })),
    goal: { ...src.goal },
  };
}

/**
 * Carbon v3: Infinite streaming procedural side-scroller for Endless Momentum Rush.
 */
export function createEndlessLevel(seed = 2027) {
  const rng = mulberry32((Math.floor(seed) * 1999 + 77) >>> 0);
  const startPlat = {
    x: 0, y: GROUND_Y, w: 320, h: 28, kind: 'normal', slopeDy: 0,
    baseX: 0, baseY: GROUND_Y, moveAxis: null, moveAmp: 0, moveSpeed: 0, phase: 0,
    dx: 0, dy: 0, crumbleState: 'solid', crumbleTimer: 0,
  };
  const level = {
    n: 0,
    endless: true,
    rng,
    chunkIdx: 0,
    rightEdge: 320,
    curY: GROUND_Y,
    nextOrbId: 0,
    nextBumperId: 0,
    theme: THEMES[0],
    platforms: [startPlat],
    rings: [],
    orbs: [],
    bumpers: [],
    checkpoints: [{ x: 140, y: GROUND_Y }],
    goal: null,
    startX: 140,
    startY: GROUND_Y - 28,
    width: 4000,
    ringTotal: 0,
    targetTime: 0,
  };
  extendEndlessLevel(level, 10);
  extendEndlessLevel(level, 10);
  return level;
}

export function extendEndlessLevel(level, count = 10) {
  const rng = level.rng;
  const chunkIdx = level.chunkIdx++;
  const diff = clamp(0.14 + chunkIdx * 0.11, 0.14, 0.96);
  level.theme = THEMES[Math.floor(chunkIdx / 2) % THEMES.length];

  for (let i = 0; i < count; i++) {
    const gap = Math.min(MAX_SAFE_GAP - 28, 56 + diff * 42 + rng() * (55 + diff * 92));
    const gapStart = level.rightEdge;
    const x = level.rightEdge + gap;
    const dy = (rng() * 2 - 1) * (22 + diff * 70);
    const curY = clamp(level.curY + dy, GROUND_Y - 145, GROUND_Y + 75);
    const w = Math.max(106, 198 - diff * 72 + rng() * 44);

    let kind = 'normal';
    let slopeDy = 0;
    let moveAxis = null;
    let moveAmp = 0;
    let moveSpeed = 0;
    const roll = rng();

    if (chunkIdx >= 1 && roll < 0.14) {
      kind = 'crumble';
    } else if (chunkIdx >= 1 && roll < 0.28) {
      kind = 'moving';
      moveAxis = rng() < 0.5 ? 'x' : 'y';
      moveAmp = moveAxis === 'x' ? 42 : 46;
      moveSpeed = 1.2 + rng() * 0.65;
    } else if (roll < 0.43) {
      kind = 'boost';
    } else if (roll < 0.57) {
      kind = 'bounce';
    } else if (roll < 0.75) {
      kind = 'slope';
      slopeDy = rng() < 0.58 ? 38 : -30;
    }

    const platW = kind === 'moving' ? Math.max(115, w * 0.85) : w;
    const plat = {
      x,
      y: curY,
      w: platW,
      h: 28,
      kind,
      slopeDy,
      baseX: x,
      baseY: curY,
      moveAxis,
      moveAmp,
      moveSpeed,
      phase: rng() * Math.PI * 2,
      dx: 0,
      dy: 0,
      crumbleState: 'solid',
      crumbleTimer: 0,
    };
    level.platforms.push(plat);

    if (rng() < 0.76) {
      const rx = gapStart + gap * 0.5;
      const ry = Math.min(curY, plat.y + Math.min(0, slopeDy)) - 86 - rng() * 34;
      level.rings.push({
        x: rx,
        y: ry,
        baseY: ry,
        r: 34,
        gold: rng() < 0.28,
        moving: chunkIdx >= 1 && rng() < 0.42,
        amp: 24 + rng() * 24,
        speed: 1.3 + rng() * 1.1,
        phase: rng() * Math.PI * 2,
        passed: false,
      });
    }

    if (i % 3 === 1 && rng() < 0.62) {
      const orbKind = rng() < 0.55 ? 'wing' : 'magnet';
      level.orbs.push({
        id: level.nextOrbId++,
        kind: orbKind,
        x: orbKind === 'wing' ? gapStart + gap * 0.5 : plat.x + plat.w * 0.5,
        y: orbKind === 'wing' ? curY - 64 : plat.y - 64,
        r: 20,
        collected: false,
      });
    } else if (i % 4 === 2 && rng() < 0.64) {
      level.bumpers.push({
        id: level.nextBumperId++,
        x: gapStart + gap * 0.5,
        y: curY - 126,
        r: 24,
        hitFlash: 0,
      });
    }

    level.rightEdge = plat.x + plat.w;
    level.curY = plat.y + (kind === 'slope' ? slopeDy : 0);
  }

  level.width = level.rightEdge + 1200;
  level.ringTotal = level.rings.length;
  return level;
}
