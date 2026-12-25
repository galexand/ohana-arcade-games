export const GROUND_Y = 520;
export const MAX_SAFE_GAP = 220;

export const THEMES = ['hawaii', 'beach', 'alien', 'sunset', 'space'];
export function themeFor(n) { return THEMES[Math.floor((n - 1) / 4) % THEMES.length]; }

export const SKINS = [
  { id: 'stitch', color: '#2563eb', dark: '#1e3a8a', ear: '#f472b6', stripe: '#38bdf8' },
  { id: 'angel',  color: '#ec4899', dark: '#9d174d', ear: '#fbcfe8', stripe: '#f472b6' },
  { id: 'reuben', color: '#eab308', dark: '#92400e', ear: '#fde68a', stripe: '#facc15' },
  { id: 'leroy',  color: '#dc2626', dark: '#7f1d1d', ear: '#fca5a5', stripe: '#ef4444' },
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
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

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

    // Choose enriched platform mechanic progressively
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

    // Aerial ring placed along the natural jump arc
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

  return {
    n,
    theme: themeFor(n),
    platforms,
    rings,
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
    checkpoints: src.checkpoints.map((c) => ({ ...c })),
    goal: { ...src.goal },
  };
}
