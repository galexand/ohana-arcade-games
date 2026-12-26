// 5 handcrafted pseudo-3D synthwave starfighter circuits with Warp Rings,
// Shield Recharge pads, Plasma Ammo pickups, villain drones & Leroy chases.

export const SEGMENT_LENGTH = 200;

export const LEVEL_DEFS = [
  {
    idx: 0, id: 'beach', segCount: 280, music: 'beach',
    skyTop: '#0ea5e9', skyMid: '#f472b6', skyHorizon: '#fde047',
    theme: 'beach',
    roadLight: '#334155', roadDark: '#1e293b', railA: '#38bdf8', railB: '#facc15',
    groundA: '#f59e0b', groundB: '#d97706',
    leroyWaves: [0.55],
    curves: [{ start: 20, len: 50, c: 2.3 }, { start: 95, len: 45, c: -2.6 }, { start: 175, len: 55, c: 2.1 }],
    hills: [{ start: 40, len: 55, h: 1200 }, { start: 150, len: 60, h: -900 }],
  },
  {
    idx: 1, id: 'mountain', segCount: 320, music: 'synth',
    skyTop: '#1e1b4b', skyMid: '#be123c', skyHorizon: '#fb923c',
    theme: 'mountain',
    roadLight: '#3f3f46', roadDark: '#27272a', railA: '#fb923c', railB: '#fde047',
    groundA: '#7c2d12', groundB: '#451a03',
    leroyWaves: [0.45, 0.78],
    curves: [{ start: 22, len: 46, c: -3.1 }, { start: 90, len: 52, c: 3.4 }, { start: 170, len: 50, c: -3.2 }, { start: 245, len: 48, c: 2.8 }],
    hills: [{ start: 35, len: 60, h: 2100 }, { start: 130, len: 65, h: -1500 }, { start: 220, len: 60, h: 1900 }],
  },
  {
    idx: 2, id: 'launch', segCount: 350, music: 'synth',
    skyTop: '#020617', skyMid: '#1d4ed8', skyHorizon: '#38bdf8',
    theme: 'launch',
    roadLight: '#475569', roadDark: '#334155', railA: '#38bdf8', railB: '#e0f2fe',
    groundA: '#0f172a', groundB: '#020617',
    leroyWaves: [0.38, 0.72],
    curves: [{ start: 20, len: 48, c: 3.4 }, { start: 96, len: 54, c: -3.8 }, { start: 185, len: 52, c: 3.6 }, { start: 268, len: 52, c: -3.2 }],
    hills: [{ start: 30, len: 65, h: 2600 }, { start: 140, len: 65, h: -2000 }, { start: 245, len: 65, h: 2400 }],
  },
  {
    idx: 3, id: 'planet', segCount: 380, music: 'synth',
    skyTop: '#1e1b4b', skyMid: '#7e22ce', skyHorizon: '#ec4899',
    theme: 'planet',
    roadLight: '#4c1d95', roadDark: '#2e1065', railA: '#e879f9', railB: '#22d3ee',
    groundA: '#581c87', groundB: '#3b0764',
    leroyWaves: [0.32, 0.62, 0.85],
    curves: [{ start: 18, len: 50, c: -3.9 }, { start: 92, len: 56, c: 4.1 }, { start: 182, len: 54, c: -4.2 }, { start: 274, len: 58, c: 3.8 }],
    hills: [{ start: 25, len: 70, h: 2900 }, { start: 140, len: 70, h: -2300 }, { start: 255, len: 70, h: 2700 }],
  },
  {
    idx: 4, id: 'championship', segCount: 420, music: 'boss',
    skyTop: '#050014', skyMid: '#3b0764', skyHorizon: '#f43f5e',
    theme: 'space',
    roadLight: '#1e293b', roadDark: '#0f172a', railA: '#f43f5e', railB: '#fde047',
    groundA: '#09091f', groundB: '#020617',
    leroyWaves: [0.25, 0.52, 0.78],
    curves: [
      { start: 18, len: 52, c: 4.2 }, { start: 92, len: 50, c: -4.5 },
      { start: 170, len: 58, c: 4.4 }, { start: 258, len: 54, c: -4.3 },
      { start: 336, len: 56, c: 4.0 },
    ],
    hills: [{ start: 28, len: 75, h: 3100 }, { start: 142, len: 75, h: -2600 }, { start: 265, len: 75, h: 3000 }],
  },
];

function hash01(seed) {
  const x = Math.sin(seed * 91.7 + 157.3) * 43758.5453;
  return x - Math.floor(x);
}

export function buildSpaceLevel(levelIdx) {
  const idx = Math.max(0, Math.min(4, levelIdx));
  const def = LEVEL_DEFS[idx];
  const n = def.segCount;
  const segments = [];

  for (let i = 0; i < n; i++) {
    segments.push({
      index: i,
      z: i * SEGMENT_LENGTH,
      curve: 0,
      y: 0,
      warpRingLane: null,
      hasRecharge: false,
      rechargeLane: 0,
    });
  }

  for (const cv of def.curves) {
    for (let j = 0; j < cv.len; j++) {
      const s = segments[(cv.start + j) % n];
      if (s) s.curve += cv.c * Math.sin((j / cv.len) * Math.PI);
    }
  }
  for (const hl of def.hills) {
    for (let j = 0; j < hl.len; j++) {
      const s = segments[(hl.start + j) % n];
      if (s) s.y += hl.h * Math.sin((j / hl.len) * Math.PI);
    }
  }

  // Warp Boost Rings & Shield Recharge strips
  for (let i = 28; i < n - 24; i += 44) {
    const lane = ((i / 44) | 0) % 3 - 1;
    segments[i].warpRingLane = lane * 0.48;
  }
  for (let i = 54; i < n - 30; i += 76) {
    segments[i].hasRecharge = true;
    segments[i].rechargeLane = ((i / 76) | 0) % 2 === 0 ? -0.45 : 0.45;
  }

  // Ammo pickups & Villain Drones / Pods / Asteroids
  const pickups = [];
  const enemies = [];
  for (let i = 22; i < n - 22; i += 34) {
    const r = hash01(i + idx * 31);
    pickups.push({
      id: `ammo_${i}`,
      segIndex: i,
      z: i * SEGMENT_LENGTH,
      x: (r - 0.5) * 1.15,
      collected: false,
    });
  }
  const eTypes = ['pod', 'drone', 'asteroid'];
  for (let i = 32; i < n - 24; i += 24) {
    const r = hash01(i * 3.7 + idx * 17);
    enemies.push({
      id: `en_${i}`,
      type: eTypes[Math.floor(r * eTypes.length)],
      segIndex: i,
      z: i * SEGMENT_LENGTH,
      x: (r - 0.5) * 1.28,
      baseX: (r - 0.5) * 1.28,
      hp: 1,
      alive: true,
      sway: r * 6,
    });
  }

  const totalLength = n * SEGMENT_LENGTH;
  return {
    ...def,
    segmentLength: SEGMENT_LENGTH,
    totalLength,
    finishDist: totalLength - 6 * SEGMENT_LENGTH,
    segments,
    pickups,
    enemies,
  };
}

export function getSegmentAt(level, z) {
  const clamped = Math.max(0, Math.min(level.totalLength - 1, z));
  const idx = Math.floor(clamped / level.segmentLength) % level.segments.length;
  return level.segments[idx];
}
