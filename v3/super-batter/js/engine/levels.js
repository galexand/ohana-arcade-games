export const LEVEL_COUNT = 12;
export const THEMES = ['beach', 'hills', 'alien', 'sunset'];

export const BATTERS = [
  {
    id: 'exp608',
    nameKey: 'batter_exp608',
    perkKey: 'perk_exp608',
    sweetMult: 1.18,
    chargeGainMult: 1.2,
    swingDurMult: 1.0,
    distMult: 1.0,
    extraHearts: 0,
    comboPtsBonus: 0,
    goldLuck: 0,
    powerDurBonus: 0,
  },
  {
    id: 'stitch',
    nameKey: 'batter_stitch',
    perkKey: 'perk_stitch',
    sweetMult: 1.0,
    chargeGainMult: 1.05,
    swingDurMult: 0.74,
    distMult: 1.03,
    extraHearts: 0,
    comboPtsBonus: 0.16,
    goldLuck: 0,
    powerDurBonus: 0,
  },
  {
    id: 'gantu',
    nameKey: 'batter_gantu',
    perkKey: 'perk_gantu',
    sweetMult: 0.96,
    chargeGainMult: 1.0,
    swingDurMult: 1.08,
    distMult: 1.18,
    extraHearts: 1,
    comboPtsBonus: 0,
    goldLuck: 0,
    powerDurBonus: 0,
  },
  {
    id: 'angel',
    nameKey: 'batter_angel',
    perkKey: 'perk_angel',
    sweetMult: 1.08,
    chargeGainMult: 1.1,
    swingDurMult: 0.92,
    distMult: 1.0,
    extraHearts: 0,
    comboPtsBonus: 0,
    goldLuck: 0.08,
    powerDurBonus: 2.5,
  },
];

export const BATTER_MAP = Object.fromEntries(BATTERS.map((b) => [b.id, b]));

export function getBatter(id) {
  return BATTER_MAP[id] || BATTERS[0];
}

const LEVEL_WINDS = [0, 1.8, -1.6, 2.8, -2.5, 3.4, -3.2, 4.2, -3.8, 4.8, -4.6, 5.4];

export function getLevelConfig(n) {
  const level = Math.min(LEVEL_COUNT, Math.max(1, Math.floor(n || 1)));
  const t = (level - 1) / (LEVEL_COUNT - 1);

  return {
    n: level,
    target: 6 + level,
    minGapSec: Number((2.05 - t * 1.15).toFixed(2)),
    maxGapSec: Number((2.65 - t * 1.38).toFixed(2)),
    speedMin: Math.round(320 + t * 230),
    speedMax: Math.round(375 + t * 285),
    arcMin: Math.round(355 + t * 90),
    arcMax: Math.round(425 + t * 130),
    curveChance: level >= 4 ? Number((0.18 + t * 0.16).toFixed(2)) : 0,
    changeupChance: level >= 6 ? Number((0.14 + t * 0.12).toFixed(2)) : 0,
    fireChance: level >= 8 ? Number((0.1 + t * 0.12).toFixed(2)) : 0,
    goldChance: level >= 9 ? Number((0.08 + (level - 9) * 0.025).toFixed(3)) : 0,
    splitterChance: level >= 10 ? Number((0.1 + (level - 10) * 0.04).toFixed(2)) : 0,
    windMps: LEVEL_WINDS[level - 1] || 0,
    maxConcurrent: level < 4 ? 1 : (level < 8 ? 2 : 3),
    themeIndex: (level - 1) % THEMES.length,
    theme: THEMES[(level - 1) % THEMES.length],
  };
}
